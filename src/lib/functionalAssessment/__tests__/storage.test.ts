import { beforeEach, describe, expect, it, vi } from "vitest";
import { emptyResults, emptyResting } from "../model";
import { PROTOCOL_VERSION } from "../protocol";

const { from, insert, update, eq, single } = vi.hoisted(() => {
  const single = vi.fn();
  const eq = vi.fn(() => ({ select: () => ({ single }) }));
  const insert = vi.fn(() => ({ select: () => ({ single }) }));
  const update = vi.fn((_changes: Record<string, unknown>) => ({ eq }));
  const from = vi.fn(() => ({ insert, update }));
  return { from, insert, update, eq, single };
});
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
import { createAssessment, updateAssessment } from "../storage";

const input = () => ({ athleteId: "10000000-0000-4000-8000-000000000001", date: "2026-12-18", status: "draft" as const, protocolVersion: PROTOCOL_VERSION, results: emptyResults(), resting: emptyResting(), coachNotes: "" });
beforeEach(() => { vi.clearAllMocks(); });

describe("Bilan fonctionnel — enregistrement", () => {
  it("refuse une mesure HRV sans métrique avant toute requête", async () => {
    const x = input(); x.resting.hrvValue = 42;
    await expect(createAssessment(x)).rejects.toThrow();
    expect(from).not.toHaveBeenCalled();
  });
  it("refuse un score hors 0–3 avant toute requête", async () => {
    const x = input(); x.results.tests.deep_squat.score = 4 as never;
    await expect(createAssessment(x)).rejects.toThrow();
    expect(from).not.toHaveBeenCalled();
  });
  it("enregistre un brouillon partiel avec mesures absentes à null", async () => {
    const x = input(); x.results.tests.deep_squat.score = 2;
    single.mockResolvedValue({ data: { id: "example", athlete_id: x.athleteId, assessment_date: x.date, status: x.status, protocol_version: x.protocolVersion, results: x.results, resting: null, coach_notes: null, created_at: "2026-12-18", updated_at: "2026-12-18" }, error: null });
    const saved = await createAssessment(x);
    expect(insert).toHaveBeenCalledWith(expect.objectContaining({ resting: null, coach_notes: null, results: x.results }));
    expect(saved.results.tests.deep_squat.score).toBe(2);
    expect(saved.results.tests.aslr.left).toBeNull();
    expect(saved.resting.hr).toBeNull();
  });
  it("modifie seulement le bilan identifié, sans changer de propriétaire", async () => {
    single.mockResolvedValue({ data: null, error: { message: "denied" } });
    await expect(updateAssessment("bilan-cible", input())).rejects.toThrow("modifications");
    expect(eq).toHaveBeenCalledWith("id", "bilan-cible");
    expect(update.mock.calls[0][0]).not.toHaveProperty("athlete_id");
    expect(update.mock.calls[0][0]).not.toHaveProperty("coach_id");
  });
});
