import { useMemo } from "react";
import { useAthletes } from "@/contexts/AthleteContext";
import { useCloudDataContext } from "@/contexts/CloudDataContext";
import { buildDashboardAnalysis } from "@/lib/diagnostic/dashboardAnalysis";
import { pickReferenceSnapshot } from "@/lib/referenceSnapshot";
import { useAthleteRaceRecordsQuery } from "./useAthleteRaceRecords";
import type { DbAthlete } from "./useCloudData";
import { useRunDurabilityProxyQuery } from "./useRunDurabilityProxy";
import { useRunningFocusMode } from "./useRunningFocusMode";

/** Les deux pages lisent le même bilan et les mêmes chronos, y compris au changement d’athlète. */
export function useDashboardAnalysis() {
  const { currentAthlete: selected } = useAthletes();
  const { snapshots, tests, checkins, loading } = useCloudDataContext();
  const { isRunningOnly } = useRunningFocusMode();
  const athlete = useMemo<DbAthlete | null>(() => selected && ({
    id: selected.id, name: selected.nom, goal: selected.objectif, refs: selected.refs,
    vo2max: selected.vo2max, active_snapshot_id: selected.active_snapshot_id,
    birth_date: selected.dateNaissance, sex: ["M", "F"].includes(selected.sexe) ? selected.sexe : null,
    is_hidden: selected.is_hidden ?? false, coach_id: "", created_at: "",
  }), [selected]);
  const snapshot = useMemo(() => pickReferenceSnapshot(snapshots, athlete?.id, athlete?.active_snapshot_id),
    [snapshots, athlete]);
  const months = selected?.refs?.raceRecordsWindowMonths;
  const windowMonths = months === null ? null : Number.isFinite(months) && months > 0 ? months : 12;
  const records = useAthleteRaceRecordsQuery(athlete?.id, snapshot?.vma ?? null, windowMonths);
  const durability = useRunDurabilityProxyQuery(athlete?.id, snapshot?.pace_threshold_sec_per_km, snapshot?.vma);
  const pending = loading || records.isLoading || durability.isLoading;
  return useMemo(() => ({
    ...buildDashboardAnalysis({
      athlete, snapshots, tests, checkins, isRunningOnly,
      raceRecordsForVlamax: records.data ?? null,
      runDurabilityProxy: durability.data ?? null,
    }),
    pending,
  }), [athlete, snapshots, tests, checkins, isRunningOnly, records.data, durability.data, pending]);
}
