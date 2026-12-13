/**
 * useAthleteRaceRecords
 *
 * Récupère depuis `nolio_records` (sport_id=2, cat="par") les records de
 * performance course (400m, 1km, 5km, 10km) pour l'athlète actif et les
 * expose sous la forme `RaceRecordsInput` consommée par
 * `calibrateVLamaxFromRaceRecords` (moteur `vlamaxRunV2Enhanced`).
 *
 * Pass-through standard : injecter `raceRecords` dans `computeVLamaxEffectif`
 * pour améliorer la précision VLamax course (M3 — calibration croisée par
 * temps de référence).
 */

import { useQuery } from "@tanstack/react-query";
import { fetchAthleteRaceRecords } from "@/lib/effectiveRefs";
import type { RaceRecordsInput } from "@/lib/v2/vlamaxRunV2Enhanced";

export function useAthleteRaceRecordsQuery(
  athleteId: string | null | undefined,
  vma: number | null,
  windowMonths: number | null = 12,
) {
  return useQuery({
    queryKey: ["athlete-race-records", athleteId, vma, windowMonths],
    enabled: !!athleteId && !!vma && vma > 0,
    queryFn: () => fetchAthleteRaceRecords(athleteId, vma, windowMonths),
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useAthleteRaceRecords(
  athleteId: string | null | undefined,
  vma: number | null,
  windowMonths: number | null = 12,
): RaceRecordsInput | null {
  return useAthleteRaceRecordsQuery(athleteId, vma, windowMonths).data ?? null;
}
