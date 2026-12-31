import type { DbSnapshot } from "@/hooks/useCloudData";

/** A factual reading of the selected assessment only; no targets, estimates or cross-sport inference. */
const FIELDS = [
  ["weight_kg", "Poids", "kg"],
  ["fc_max", "FC maximale", "bpm"],
  ["fc_repos", "FC repos", "bpm"],
  ["vo2max", "VO₂max", "ml/kg/min"],
  ["ftp", "FTP vélo", "W"],
  ["pmax_5s", "Puissance vélo 5 s", "W"],
  ["p30s_w", "Puissance vélo 30 s", "W"],
  ["p60s_w", "Puissance vélo 60 s", "W"],
  ["map5min_w", "Puissance vélo 5 min", "W"],
  ["tte_observed_min", "Durée observée vélo", "min"],
  ["vma", "VMA course", "km/h"],
  ["pace_threshold_sec_per_km", "Allure seuil course", "s/km"],
  ["sprint_15s_distance", "Sprint course 15 s", "m"],
  ["tte_observed_min_run", "Durée observée course", "min"],
  ["css", "CSS natation", "s/100 m"],
] as const satisfies readonly (readonly [keyof DbSnapshot, string, string])[];

export function unassignedObjectiveFacts(snapshot: DbSnapshot | null) {
  return FIELDS.flatMap(([key, label, unit]) => {
    const value = snapshot?.[key];
    return typeof value === "number" && Number.isFinite(value) && value > 0
      ? [{ key, label, unit, value, display: value.toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " " + unit }]
      : [];
  });
}
