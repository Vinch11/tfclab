import { describe, expect, it, vi } from "vitest";
import { persistLegacyTestingBilan } from "../legacyTestingBilan";
import type { DbSnapshot } from "@/hooks/useCloudData";

const selected: DbSnapshot = { id: "reference", athlete_id: "athlete", coach_id: "coach",
  date: "2026-12-01", source: "manual" };
function setup(overrides: Partial<Parameters<typeof persistLegacyTestingBilan>[0]> = {}) {
  const addSnapshot = vi.fn(async () => ({ id: "new", athlete_id: "athlete", coach_id: "coach" }));
  const updateSnapshot = vi.fn(async () => true);
  const input = {
    snapshot: null, athleteId: "athlete", coachId: "coach", date: "2026-12-30",
    source: "cap_testing_week", updates: { sprint_15s_distance: 106, protocol_quality: 4, sport_main: "run" },
    addSnapshot, updateSnapshot, ...overrides,
  } satisfies Parameters<typeof persistLegacyTestingBilan>[0];
  return { input, addSnapshot, updateSnapshot };
}

describe("legacy Testing Week reference bilan", () => {
  it("creates the first CAP bilan rather than saving solely to the archive", async () => {
    const { input, addSnapshot, updateSnapshot } = setup();
    expect(await persistLegacyTestingBilan(input)).toBe("created");
    expect(updateSnapshot).not.toHaveBeenCalled();
    expect(addSnapshot).toHaveBeenCalledWith({
      athlete_id: "athlete", coach_id: "coach", date: "2026-12-30", source: "cap_testing_week",
      sprint_15s_distance: 106, protocol_quality: 4, sport_main: "run",
    });
  });
  it("preserves the selected reference and stops on a rejected write", async () => {
    const { input, addSnapshot, updateSnapshot } = setup({ snapshot: selected });
    updateSnapshot.mockResolvedValueOnce(false);
    expect(await persistLegacyTestingBilan(input)).toBe("failed");
    expect(addSnapshot).not.toHaveBeenCalled();
    expect(updateSnapshot).toHaveBeenCalledWith("reference", input.updates);
  });
  it("requires a confirmed new bike bilan", async () => {
    const { input } = setup({ source: "tfcl_testing_week", updates: { p30s_w: 600 },
      addSnapshot: async () => null });
    expect(await persistLegacyTestingBilan(input)).toBe("failed");
  });
  it("does not claim success for an unrelated returned row", async () => {
    const { input } = setup({ addSnapshot: async () => ({ id: "wrong", athlete_id: "other", coach_id: "coach" }) });
    expect(await persistLegacyTestingBilan(input)).toBe("failed");
  });
  it("never writes another athlete's reference", async () => {
    const { input, addSnapshot, updateSnapshot } = setup({ snapshot: { ...selected, athlete_id: "other" } });
    expect(await persistLegacyTestingBilan(input)).toBe("wrong_dossier");
    expect(addSnapshot).not.toHaveBeenCalled();
    expect(updateSnapshot).not.toHaveBeenCalled();
  });
  it("does not create an empty profile on a notes-only day", async () => {
    const { input, addSnapshot } = setup({ updates: { protocol_quality: 4, sport_main: "run" } });
    expect(await persistLegacyTestingBilan(input)).toBe("no_data");
    expect(addSnapshot).not.toHaveBeenCalled();
  });
  it("retains normal reference update without creating a second bilan", async () => {
    const { input, addSnapshot, updateSnapshot } = setup({ snapshot: selected, source: "tfcl_testing_week", updates: { p30s_w: 600 } });
    expect(await persistLegacyTestingBilan(input)).toBe("updated");
    expect(addSnapshot).not.toHaveBeenCalled();
    expect(updateSnapshot).toHaveBeenCalledExactlyOnceWith("reference", { p30s_w: 600 });
  });
});
