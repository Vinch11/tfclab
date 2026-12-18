import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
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

const fixture = { id: "reference", athlete_id: "demo", coach_id: "demo-coach", date: "2026-09-10", source: "manual", ftp: 180 } as DbSnapshot;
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
