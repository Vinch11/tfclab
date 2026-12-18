import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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
  SnapshotTestDays: ({ formData }: { formData: Record<string, string> }) => <output aria-label="FTP du bilan">{formData.ftp}</output>,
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
  fireEvent.click(dialog.getByRole("checkbox",{name:/Je confirme/}));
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
