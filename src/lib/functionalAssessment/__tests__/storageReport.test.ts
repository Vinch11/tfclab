import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyResults } from "../model";
import { PROTOCOL_VERSION } from "../protocol";

const { from, eq, result } = vi.hoisted(() => {
  const result = { value: { data: [] as unknown[], error: null as unknown } };
  const chain: Record<string, unknown> = {};
  const eq = vi.fn(() => chain);
  Object.assign(chain, { select: () => chain, eq, order: () => chain, limit: () => Promise.resolve(result.value) });
  const from = vi.fn(() => chain);
  return { from, eq, result };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
import { listReportAssessments } from "../storage";

const ATHLETE = "10000000-0000-4000-8000-000000000001";
const row = (athlete_id: string, id: string) => ({
  id, athlete_id, assessment_date: "2026-12-01", status: "completed", protocol_version: PROTOCOL_VERSION, results: emptyResults(), resting: null,
  coach_notes: null, athlete_note: null, shared_resting: ["hr", "inconnu"], next_review_date: null, created_at: "2026-12-01T10:00:00+00:00", updated_at: "2026-12-01T10:00:00+00:00",
});
beforeEach(() => { vi.clearAllMocks(); });

describe("Bilan fonctionnel — lecture pour les rapports", () => {
  it("ne lit que l'athlète demandé et écarte toute ligne d'un autre athlète", async () => {
    result.value = { data: [row(ATHLETE, "a"), row("20000000-0000-4000-8000-000000000002", "b")], error: null };
    const list = await listReportAssessments(ATHLETE);
    expect(from).toHaveBeenCalledWith("functional_assessments");
    expect(eq).toHaveBeenCalledWith("athlete_id", ATHLETE);
    expect(list.map((a) => a.id)).toEqual(["a"]);
    expect(list[0].sharedResting).toEqual(["hr"]);
  });
  it("sans athlète, ne fait aucune requête", async () => {
    expect(await listReportAssessments("")).toEqual([]);
    expect(from).not.toHaveBeenCalled();
  });
  it("une erreur de lecture remonte un message générique, sans détail de la base", async () => {
    result.value = { data: [], error: { message: "permission denied for table functional_assessments", details: "coach_id=abc" } };
    await expect(listReportAssessments(ATHLETE)).rejects.toThrow("Impossible de lire les bilans de cet athlète.");
    await expect(listReportAssessments(ATHLETE)).rejects.not.toThrow(/permission|coach_id/);
  });
});
