import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import { groupReportIntroductions } from "@/lib/print/groupReportIntroductions";

/**
 * Page d'impression dédiée — décision coach explicite (2026-10-22, suite à
 * un retour de PDF ENTIÈREMENT VIDE à l'impression sur PC). Remplace le
 * mécanisme `blob:` + `window.open()` (et, avant lui pour iOS, la surcouche
 * iframe plein écran) par une VRAIE page du site, chargée par une
 * navigation normale (même origine, pas de `blob:`) : voir le commentaire
 * de `openPrintPreviewDocument` dans `src/lib/openPrintableHTML.ts` pour le
 * détail du raisonnement.
 *
 * Volontairement hors `ProtectedRoute` (même traitement que `/mini-rapport`) :
 * le contenu provient uniquement de `sessionStorage` (relayé par l'onglet
 * qui a ouvert celui-ci), aucun appel Supabase n'est nécessaire — exiger une
 * session authentifiée ici ne ferait que retarder l'impression sans rien
 * protéger de plus.
 */
export default function PrintPreviewPage() {
  const [params] = useSearchParams();
  const [missing, setMissing] = useState(false);

  useEffect(() => {
    const key = params.get("d");
    if(!key?.startsWith("tfc:printPreview:")){setMissing(true);return;}
    const stored = (()=>{try{return sessionStorage.getItem(key);}catch{return null;}})();
    const autoPrint = params.get("autoPrint") === "1";
    const show = (html: string) => {
      document.open();
      document.write(html);
      document.close();

      // A stylesheet before the helper script can defer parsing the report body.
      const prepare = () => {
        groupReportIntroductions(document);
        if (autoPrint) setTimeout(() => window.print(), 300);
      };
      if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", prepare, { once: true });
      } else {
        prepare();
      }
    };
    if (stored) return show(stored);
    const opener=window.opener as Window|null;
    if (!opener) { setMissing(true); return; }
    // WebKit can open a fresh sessionStorage. Read only the exact existing
    // session key from the same-origin opener; never persist the HTML elsewhere.
    try{
      if(opener.location.origin===window.location.origin){
        const original=opener.sessionStorage.getItem(key);
        if(original)return show(original);
      }
    }catch{/* opener storage inaccessible: use the existing bounded relay */}
    // Some embedded previews partition storage and temporarily delay events.
    // Retry the same scoped request until the existing four-second deadline.
    let finished=false;
    const request=()=>{try{opener.postMessage({type:"tfcl-print-request",key},window.location.origin);}catch{/* inaccessible */}};
    const cleanup=()=>{
      finished=true;
      window.removeEventListener("message",onMessage);
      clearTimeout(timer);clearInterval(retry);
    };
    const onMessage=(event:MessageEvent)=>{
      const d=event.data as {type?:string;key?:string;html?:string}|null;
      if(finished||event.source!==opener||event.origin!==window.location.origin||d?.type!=="tfcl-print-document"||d.key!==key||typeof d.html!=="string"||!d.html)return;
      cleanup();show(d.html);
    };
    window.addEventListener("message",onMessage);
    const timer=setTimeout(()=>{cleanup();setMissing(true);},4000);
    const retry=setInterval(request,250);
    request();
    return cleanup;
  }, [params]);

  if (!missing) return null;

  return (
    <div style={{ padding: 32, fontFamily: "system-ui, -apple-system, sans-serif", maxWidth: 560, margin: "40px auto", color: "#333" }}>
      <h1 style={{ fontSize: 18, marginBottom: 8 }}>Document introuvable</h1>
      <p style={{ fontSize: 14, lineHeight: 1.5 }}>
        Ce document d'impression n'est plus disponible dans cet onglet (fermé, rechargé après
        expiration, ou ouvert dans un autre navigateur). Retournez à l'onglet d'origine et
        relancez l'export.
      </p>
    </div>
  );
}
