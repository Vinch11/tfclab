/**
 * useRunDurabilityProxy
 *
 * Charge les chronos longs course (≥ 3 km) de l'athlète actif et en dérive un
 * proxy de durabilité (TTE au seuil) via la loi de puissance de Riegel.
 * Retourne `null` tant qu'il n'y a pas assez de données (pas de valeur par défaut).
 */

import { useQuery } from "@tanstack/react-query";
import {
  computeRunDurabilityProxy,
  fetchRunLongRecords,
  resolveThresholdSpeedMps,
  type RunDurabilityProxy,
} from "@/lib/durability/runDurabilityFromRecords";

export function useRunDurabilityProxyQuery(
  athleteId: string | null | undefined,
  paceThresholdSecPerKm: number | null | undefined,
  vmaKmh: number | null | undefined,
  windowMonths: number | null = 18,
) {
  const thresholdSpeed = resolveThresholdSpeedMps(paceThresholdSecPerKm, vmaKmh);
  return useQuery({
    queryKey: ["run-durability", athleteId, thresholdSpeed, windowMonths],
    enabled: !!athleteId && !!thresholdSpeed,
    queryFn: async () => computeRunDurabilityProxy(await fetchRunLongRecords(athleteId, windowMonths), thresholdSpeed),
    retry: false,
    refetchOnWindowFocus: false,
  });
}

export function useRunDurabilityProxy(
  athleteId: string | null | undefined,
  paceThresholdSecPerKm: number | null | undefined,
  vmaKmh: number | null | undefined,
  windowMonths: number | null = 18,
): RunDurabilityProxy | null {
  return useRunDurabilityProxyQuery(athleteId, paceThresholdSecPerKm, vmaKmh, windowMonths).data ?? null;
}
