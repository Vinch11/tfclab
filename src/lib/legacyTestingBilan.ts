import type { DbSnapshot } from "@/hooks/useCloudData";

type NewBilan = Omit<DbSnapshot, "id" | "created_at" | "updated_at">;
type SavedBilan = Pick<DbSnapshot, "id" | "athlete_id" | "coach_id">;
type SaveResult = "updated" | "created" | "failed" | "no_data" | "wrong_dossier";

const RESULT_FIELDS = [
  "p30s_w", "p60s_w", "map5min_w", "ftp", "fc_max", "tte_observed_min",
  "bike_hr_drift_flag", "bike_cadence_rpm", "sprint_15s_distance", "vma",
  "pace_threshold_sec_per_km", "running_power_max", "running_power_threshold",
  "run_hr_drift_pct", "tte_observed_min_run",
] as const satisfies readonly (keyof DbSnapshot)[];

/**
 * Successful legacy Testing Week save must mean a confirmed write to the
 * selected athlete's reference bilan, not merely an archive or local draft.
 * Do not turn old form inputs into documented maximal efforts or infer dates.
 * Never choose or merge a different historical bilan.
 */
export async function persistLegacyTestingBilan(opts: {
  snapshot: DbSnapshot | null;
  athleteId: string;
  coachId: string;
  date: string;
  source: "tfcl_testing_week" | "cap_testing_week";
  updates: Partial<DbSnapshot>;
  updateSnapshot: (id: string, updates: Partial<DbSnapshot>) => Promise<boolean>;
  addSnapshot: (payload: NewBilan) => Promise<SavedBilan | null>;
}): Promise<SaveResult> {
  const { snapshot, athleteId, coachId, updates } = opts;
  if (snapshot) {
    if (snapshot.athlete_id !== athleteId || snapshot.coach_id !== coachId) return "wrong_dossier";
    return (await opts.updateSnapshot(snapshot.id, updates)) === true ? "updated" : "failed";
  }
  // No empty reference created by a recovery/notes-only day.
  if (!RESULT_FIELDS.some(field => {
    const value = updates[field];
    return typeof value === "boolean" || (typeof value === "number" && Number.isFinite(value));
  })) return "no_data";
  const saved = await opts.addSnapshot({
    ...updates, athlete_id: athleteId, coach_id: coachId, date: opts.date, source: opts.source,
  });
  return saved?.id && saved.athlete_id === athleteId && saved.coach_id === coachId ? "created" : "failed";
}
