import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import PrintPreviewPage from "../PrintPreviewPage";
import { groupReportIntroductions } from "@/lib/print/groupReportIntroductions";

/**
 * `PrintPreviewPage` est la page qui remplace, depuis le 2026-10-22, le
 * mécanisme `blob:` + `window.open()` responsable d'un retour coach de PDF
 * ENTIÈREMENT VIDE à l'impression sur PC (voir le commentaire de
 * `openPrintPreviewDocument` dans `src/lib/openPrintableHTML.ts`). Cette
 * page lit le document déjà généré depuis `sessionStorage` (relayé par
 * l'onglet d'origine) et remplace entièrement le document courant par
 * celui-ci — exactement comme une navigation normale vers une page qui
 * contiendrait ce HTML, ce qui élimine toute dépendance à une `blob:` URL.
 */
describe("PrintPreviewPage", () => {
  let writeSpy: ReturnType<typeof vi.spyOn>;
  let openDocSpy: ReturnType<typeof vi.spyOn>;
  let closeDocSpy: ReturnType<typeof vi.spyOn>;
  let printSpy: ReturnType<typeof vi.spyOn>;
  const originalOpener=Object.getOwnPropertyDescriptor(window,"opener");

  beforeEach(() => {
    sessionStorage.clear();
    // `document.write` remplacerait le DOM du test runner lui-même —
    // espionné sans exécution réelle (comportement réel couvert par le
    // test Playwright e2e/print-plan-export.spec.ts).
    writeSpy = vi.spyOn(document, "write").mockImplementation(() => {});
    openDocSpy = vi.spyOn(document, "open").mockImplementation(() => document as unknown as Window);
    closeDocSpy = vi.spyOn(document, "close").mockImplementation(() => {});
    printSpy = vi.fn();
    window.print = printSpy as typeof window.print;
  });

  afterEach(() => {
    cleanup();
    sessionStorage.clear();
    vi.restoreAllMocks();
    if(originalOpener)Object.defineProperty(window,"opener",originalOpener);else Reflect.deleteProperty(window,"opener");
  });

  function renderAt(path: string) {
    return render(
      <MemoryRouter initialEntries={[path]}>
        <PrintPreviewPage />
      </MemoryRouter>,
    );
  }

  it("lit le document depuis sessionStorage (clé du paramètre ?d=) et remplace le document courant", async () => {
    sessionStorage.setItem("tfc:printPreview:abc", "<html><body>Rapport Semaine 34</body></html>");

    renderAt("/print-preview?d=tfc%3AprintPreview%3Aabc");

    await vi.waitFor(() => expect(openDocSpy).toHaveBeenCalledTimes(1));
    expect(writeSpy).toHaveBeenCalledWith("<html><body>Rapport Semaine 34</body></html>");
    expect(closeDocSpy).toHaveBeenCalledTimes(1);
  });

  it("n'imprime pas automatiquement sans ?autoPrint=1", async () => {
    sessionStorage.setItem("tfc:printPreview:abc", "<html><body>Rapport</body></html>");

    renderAt("/print-preview?d=tfc%3AprintPreview%3Aabc");

    await vi.waitFor(() => expect(writeSpy).toHaveBeenCalledTimes(1));
    await new Promise((r) => setTimeout(r, 350));
    expect(printSpy).not.toHaveBeenCalled();
  });

  it("déclenche window.print() après coup avec ?autoPrint=1", async () => {
    sessionStorage.setItem("tfc:printPreview:abc", "<html><body>Rapport</body></html>");

    renderAt("/print-preview?d=tfc%3AprintPreview%3Aabc&autoPrint=1");

    await vi.waitFor(() => expect(writeSpy).toHaveBeenCalledTimes(1));
    await vi.waitFor(() => expect(printSpy).toHaveBeenCalledTimes(1));
  });

  it("si la clé est absente de sessionStorage (onglet rechargé/expiré), affiche un message clair au lieu d'une page vide sans explication", async () => {
    const { findByText } = renderAt("/print-preview?d=tfc%3AprintPreview%3Ainconnu");

    await findByText(/document introuvable/i);
    expect(writeSpy).not.toHaveBeenCalled();
  });

  it("sans paramètre ?d= du tout, affiche le même message clair", async () => {
    const { findByText } = renderAt("/print-preview");

    await findByText(/document introuvable/i);
    expect(writeSpy).not.toHaveBeenCalled();
  });
  it("sessionStorage séparé : lit la clé exacte dans l'onglet d'origine de même origine",async()=>{
    const read=vi.fn().mockReturnValue("<html><body>Rapport original</body></html>");
    const original={location:{origin:location.origin},sessionStorage:{getItem:read},postMessage:vi.fn()};
    Object.defineProperty(window,"opener",{configurable:true,value:original});
    renderAt("/print-preview?d=tfc%3AprintPreview%3Aabc");
    expect(read).toHaveBeenCalledWith("tfc:printPreview:abc");
    await vi.waitFor(()=>expect(writeSpy).toHaveBeenCalledWith("<html><body>Rapport original</body></html>"));
    expect(original.postMessage).not.toHaveBeenCalled();
  });

  it("rejoue la demande si le stockage est inaccessible et accepte seulement la réponse de l'onglet d'origine",async()=>{
    const source={location:{origin:location.origin},sessionStorage:{getItem:()=>{throw Error("storage partitionné");}},postMessage:vi.fn()};
    Object.defineProperty(window,"opener",{configurable:true,value:source});
    renderAt("/print-preview?d=tfc%3AprintPreview%3Aabc");
    await vi.waitFor(()=>expect(source.postMessage.mock.calls.length).toBeGreaterThanOrEqual(2),{timeout:1000});
    const message=(origin:string,sender:unknown,key:string,html:string)=>{
      const event=new Event("message");
      Object.defineProperties(event,{origin:{value:origin},source:{value:sender},data:{value:{type:"tfcl-print-document",key,html}}});
      window.dispatchEvent(event);
    };
    message(location.origin,{},"tfc:printPreview:abc","FAUX");
    message("https://example.invalid",source,"tfc:printPreview:abc","FAUX");
    message(location.origin,source,"tfc:printPreview:autre","FAUX");
    expect(writeSpy).not.toHaveBeenCalled();
    message(location.origin,source,"tfc:printPreview:abc","<html><body>Rapport relayé</body></html>");
    expect(writeSpy).toHaveBeenCalledTimes(1);
    expect(writeSpy).toHaveBeenCalledWith("<html><body>Rapport relayé</body></html>");
    const count=source.postMessage.mock.calls.length;
    await new Promise(resolve=>setTimeout(resolve,300));
    expect(source.postMessage).toHaveBeenCalledTimes(count);
  });

});

describe("groupement natif des introductions", () => {
  const visual = '<section class="visual-chapter"><h2>Chapitre</h2><p class="edition-deck">Introduction</p><div class="lab-figure">Graphique</div><p>Suite libre</p></section>';
  it("groupe une fois les introductions de la couverture Bêta, sans toucher les autres éditions", () => {
    const doc = new DOMParser().parseFromString(
      '<main id="coach" class="edition"><header class="folio-cover"></header>'+visual+'</main>'+
      '<main id="athlete" class="edition"><div class="athlete-first-page"><header class="folio-cover"></header></div>'+visual+'</main>'+
      '<main id="other" class="edition"><div><header class="folio-cover"></header></div>'+visual+'</main>', "text/html");
    groupReportIntroductions(doc);
    groupReportIntroductions(doc);
    for(const id of ["athlete"]){
      const chapter=doc.querySelector("#"+id+" .visual-chapter")!;
      expect(chapter.querySelectorAll(".print-introduction")).toHaveLength(1);
      expect(Array.from(chapter.children[0].children).map(el=>el.tagName)).toEqual(["H2","P","DIV"]);
      expect(chapter.children[1].textContent).toBe("Suite libre");
    }
    expect(doc.querySelector("#other .print-introduction")).toBeNull();
    expect(doc.querySelector("#coach .print-introduction")).toBeNull();
  });
});
