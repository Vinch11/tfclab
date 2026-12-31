import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import type { DbSnapshot } from "@/contexts/CloudDataContext";
import { SnapshotManager } from "../SnapshotManager";

const { invoke, getSnapshotsForAthlete, addSnapshot, updateSnapshot } = vi.hoisted(() => ({
  invoke: vi.fn(), getSnapshotsForAthlete: vi.fn(), addSnapshot: vi.fn(), updateSnapshot: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke } } }));
vi.mock("@/contexts/CloudDataContext", () => ({
  useCloudData: () => ({ getSnapshotsForAthlete, addSnapshot, updateSnapshot, tests: [], athletes: [] }),
}));
vi.mock("@/hooks/useRaceProductLibrary", () => ({ useRaceProductLibrary: () => ({ stored: [], remember: vi.fn() }) }));
vi.mock("@/components/LabImportDialog", () => ({ LabImportDialog: () => null }));
vi.mock("@/components/NolioRestingHrHint", () => ({ NolioRestingHrHint: () => null }));
vi.mock("@/components/SnapshotTestDays", () => ({
  SnapshotTestDays: ({ formData,onChange,renderExtra }: { formData: Record<string, string>;onChange:(k:string,v:string)=>void;renderExtra:(k:string)=>ReactNode }) => <><output aria-label="FTP du bilan">{formData.ftp}</output><input aria-label="Masse fictive" value={formData.weight_kg??""} onChange={e=>onChange("weight_kg",e.target.value)}/>{renderExtra("weight_kg")}</>,
}));

const fixture = { id: "reference", athlete_id: "demo", coach_id: "demo-coach", date: "2026-09-10", updated_at: "2026-09-10T12:05:00Z", source: "manual", ftp: 180 } as DbSnapshot;
const latest = { ...fixture, id: "newer", date: "2026-10-10", ftp: 200 };

function openManager(activeSnapshotId?: string) {
  render(<MemoryRouter initialEntries={["/?vue=bilans&fiche=terrain"]}>
    <SnapshotManager athleteId="demo" athleteName="Athlète fictif" athleteGoal="IM" activeSnapshotId={activeSnapshotId} />
  </MemoryRouter>);
}

describe("Raccourci du profil de terrain", () => {
  beforeEach(() => {
    sessionStorage.clear();
    localStorage.clear();
    vi.clearAllMocks();
    invoke.mockResolvedValue({ data: { complete: true, athletes: [] }, error: null });
    getSnapshotsForAthlete.mockReturnValue([]);
  });
  afterEach(cleanup);

  it("ouvre le premier bilan directement sur l'assistant, sans enregistrer", async () => {
    openManager();
    const dialog = await screen.findByRole("dialog", { name: /Créer un Profil Référence/ });
    expect(within(dialog).getByLabelText("Athlète Nolio")).toBeVisible();
    await waitFor(() => expect(invoke).toHaveBeenCalledWith("nolio-v2-oauth", { body: { action: "catalogues" } }));
    expect(within(dialog).getByRole("button", { name: "Analyser le profil" })).toBeDisabled();
    expect(addSnapshot).not.toHaveBeenCalled();
    expect(updateSnapshot).not.toHaveBeenCalled();
  });

  it("ouvre le bilan actif, et non le bilan le plus récent, en conservant ses données", async () => {
    getSnapshotsForAthlete.mockReturnValue([latest, fixture]);
    openManager(fixture.id);
    const dialog = await screen.findByRole("dialog", { name: /Modifier le Profil Référence/ });
    expect(within(dialog).getByLabelText("Athlète Nolio")).toBeVisible();
    expect(within(dialog).getByLabelText("FTP du bilan")).toHaveTextContent("180");
    expect(addSnapshot).not.toHaveBeenCalled();
    expect(updateSnapshot).not.toHaveBeenCalled();
  });
});

it("ajoute uniquement le poids sélectionné au bilan actif et protège la version lue",async()=>{
  sessionStorage.clear(); localStorage.clear();
  getSnapshotsForAthlete.mockReturnValue([latest,fixture]);
  updateSnapshot.mockResolvedValue(true);
  invoke.mockImplementation(async (_name,{body}) => {
    if(body.action==='catalogues') return {data:{complete:true,athletes:[{id:"usr_demo",name:"Athlète fictif",has_api_access:true}]}};
    if(body.action==='athlete_targets') return {data:{targets:[]}};
    return {data:{complete:true,athlete:body.athlete,from:body.from,to:body.to,records:[],metrics:[
      {key:"POIDS",unit:"kg",values:[{value:65,date:body.to,source:"nolio"}]},
      {key:"FTP",unit:"W",values:[{value:250,date:body.to,source:"nolio"}]}]}};
  });
  openManager(fixture.id);
  const dialog=within(await screen.findByRole("dialog"));
  await waitFor(()=>expect(dialog.getByLabelText("Athlète Nolio")).toHaveValue("usr_demo"));
  fireEvent.click(dialog.getByRole("checkbox",{name:/Je confirme que cet athlète Nolio/}));
  fireEvent.click(dialog.getByRole("button",{name:"Analyser le profil"}));
  expect(await dialog.findByRole("checkbox",{name:"FTP déclarée"})).toBeDisabled();
  fireEvent.click(dialog.getByRole("checkbox",{name:"Poids"}));
  fireEvent.click(dialog.getByRole("button",{name:"Ajouter la sélection au bilan existant"}));
  await dialog.findByText(/Sélection enregistrée/);
  const [id,patch,version]=updateSnapshot.mock.calls.at(-1)!;
  expect([id,version]).toEqual([fixture.id,fixture.updated_at]);
  expect(Object.keys(patch).sort()).toEqual(["field_sources","weight_kg"]);
  expect(patch.weight_kg).toBe(65);
  expect(addSnapshot).not.toHaveBeenCalled();
});

it("modifier seulement une note conserve toutes les preuves et écrit un patch ciblé sous verrou",async()=>{
  sessionStorage.clear(); localStorage.clear(); vi.clearAllMocks();
  getSnapshotsForAthlete.mockReturnValue([{...fixture,vo2max:52,field_sources:{ftp:{source:"cp_test",testDate:"2026-09-10",raw:{fictif:true}},vo2max:{source:"lab",testDate:"2026-09-09"}},coach_notes:"Avant"}]);
  invoke.mockResolvedValue({data:{complete:true,athletes:[]},error:null});
  updateSnapshot.mockResolvedValue(true);
  openManager(fixture.id);
  const dialog=within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Notes coach"),{target:{value:"Nouvelle note"}});
  fireEvent.click(dialog.getByRole("button",{name:"Sauvegarder"}));
  await waitFor(()=>expect(updateSnapshot).toHaveBeenCalledWith(fixture.id,{coach_notes:"Nouvelle note"},fixture.updated_at));
  expect(addSnapshot).not.toHaveBeenCalled();
});

it("une nouvelle révision du bilan ne peut pas être remplacée par un ancien formulaire",async()=>{
  sessionStorage.clear(); localStorage.clear(); vi.clearAllMocks();
  getSnapshotsForAthlete.mockReturnValue([fixture]);
  invoke.mockResolvedValue({data:{complete:true,athletes:[]},error:null});
  const tree=<MemoryRouter initialEntries={["/?vue=bilans&fiche=terrain"]}><SnapshotManager athleteId="demo" athleteName="Athlète fictif" athleteGoal="IM" activeSnapshotId={fixture.id}/></MemoryRouter>;
  const view=render(tree);
  const dialog=within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Notes coach"),{target:{value:"ancienne note"}});
  getSnapshotsForAthlete.mockReturnValue([{...fixture,ftp:200,updated_at:"2026-09-11T12:05:00Z"}]);
  view.rerender(<MemoryRouter initialEntries={["/?vue=bilans&fiche=terrain"]}><SnapshotManager athleteId="demo" athleteName="Athlète fictif" athleteGoal="IM" activeSnapshotId={fixture.id}/></MemoryRouter>);
  fireEvent.click(dialog.getByRole("button",{name:"Sauvegarder"}));
  expect(updateSnapshot).not.toHaveBeenCalled();
  expect(dialog.getByLabelText("Notes coach")).toHaveValue("ancienne note");
});

it("une sélection terrain confirmée peut avancer la version sans effacer une note indépendante",async()=>{
  sessionStorage.clear(); localStorage.clear(); vi.clearAllMocks();
  getSnapshotsForAthlete.mockReturnValue([fixture]);
  const nextVersion="2026-09-11T12:05:00Z";
  updateSnapshot.mockImplementation(async (_id,patch)=>{
    if(patch.weight_kg===65)getSnapshotsForAthlete.mockReturnValue([{...fixture,...patch,updated_at:nextVersion}]);
    return true;
  });
  invoke.mockImplementation(async (_name,{body}) => {
    if(body.action==='catalogues') return {data:{complete:true,athletes:[{id:"usr_demo",name:"Athlète fictif",has_api_access:true}]}};
    if(body.action==='athlete_targets') return {data:{targets:[]}};
    return {data:{complete:true,athlete:body.athlete,from:body.from,to:body.to,records:[],metrics:[{key:"POIDS",unit:"kg",values:[{value:65,date:body.to,source:"nolio"}]}]}};
  });
  openManager(fixture.id);
  const dialog=within(await screen.findByRole("dialog"));
  fireEvent.change(dialog.getByLabelText("Notes coach"),{target:{value:"Note indépendante"}});
  await waitFor(()=>expect(dialog.getByLabelText("Athlète Nolio")).toHaveValue("usr_demo"));
  fireEvent.click(dialog.getByRole("checkbox",{name:/Je confirme que cet athlète Nolio/}));
  fireEvent.click(dialog.getByRole("button",{name:"Analyser le profil"}));
  fireEvent.click(await dialog.findByRole("checkbox",{name:"Poids"}));
  fireEvent.click(dialog.getByRole("button",{name:"Ajouter la sélection au bilan existant"}));
  await dialog.findByText(/Sélection enregistrée/);
  fireEvent.click(dialog.getByRole("button",{name:"Sauvegarder"}));
  await waitFor(()=>expect(updateSnapshot).toHaveBeenLastCalledWith(fixture.id,{coach_notes:"Note indépendante"},nextVersion));
});

it("documente une masse existante sans réécrire sa valeur ni la date du bilan",async()=>{
  sessionStorage.clear(); localStorage.clear(); vi.clearAllMocks();
  getSnapshotsForAthlete.mockReturnValue([{...fixture,weight_kg:65,field_sources:{ftp:{source:"cp_test",testDate:"2026-09-10",raw:{fictif:true}}}}]);
  invoke.mockResolvedValue({data:{complete:true,athletes:[]},error:null});
  updateSnapshot.mockResolvedValue(true);
  openManager(fixture.id);
  const dialog=within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByText("Documenter la mesure de masse (facultatif)"));
  fireEvent.change(dialog.getByLabelText("Origine de la mesure"),{target:{value:"manual"}});
  fireEvent.change(dialog.getByLabelText("Date réelle de la mesure de masse"),{target:{value:"2026-09-08"}});
  fireEvent.click(dialog.getByLabelText("Je confirme la valeur et la date de cette mesure."));
  fireEvent.click(dialog.getByRole("button",{name:"Sauvegarder"}));
  await waitFor(()=>expect(updateSnapshot).toHaveBeenCalledWith(fixture.id,{field_sources:{
    ftp:{source:"cp_test",testDate:"2026-09-10",raw:{fictif:true}},
    weight_kg:{captureProtocol:"tfcl-mass-v1",source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:"2026-09-08",value:65,confirmed:true}
  }},fixture.updated_at));
});
it("une déclaration incomplète bloque l'enregistrement, puis une nouvelle valeur ne reprend pas une date antérieure",async()=>{
  sessionStorage.clear(); localStorage.clear(); vi.clearAllMocks();
  getSnapshotsForAthlete.mockReturnValue([{...fixture,weight_kg:65,field_sources:{weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:"2026-09-08"}}}]);
  invoke.mockResolvedValue({data:{complete:true,athletes:[]},error:null});
  updateSnapshot.mockResolvedValue(true);
  openManager(fixture.id);
  const dialog=within(await screen.findByRole("dialog"));
  fireEvent.click(dialog.getByText("Documenter la mesure de masse (facultatif)"));
  fireEvent.change(dialog.getByLabelText("Origine de la mesure"),{target:{value:"manual"}});
  fireEvent.change(dialog.getByLabelText("Date réelle de la mesure de masse"),{target:{value:"2026-09-09"}});
  fireEvent.click(dialog.getByRole("button",{name:"Sauvegarder"}));
  expect(updateSnapshot).not.toHaveBeenCalled();
  fireEvent.click(dialog.getByLabelText("Je confirme la valeur et la date de cette mesure."));
  fireEvent.change(dialog.getByLabelText("Masse fictive"),{target:{value:"66"}});
  expect(dialog.getByLabelText("Date réelle de la mesure de masse")).toHaveValue("");
  fireEvent.click(dialog.getByRole("button",{name:"Sauvegarder"}));
  await waitFor(()=>expect(updateSnapshot).toHaveBeenCalledWith(fixture.id,{weight_kg:66,field_sources:{weight_kg:{testDate:null}}},fixture.updated_at));
});
