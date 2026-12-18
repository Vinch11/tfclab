import { parseStoredCriticalMetrics, recentRunningSpeed } from "@/lib/criticalMetrics";
import { fieldTestDates } from "@/lib/diagnostic/daySnapshot";
import { readThresholdOrigin } from "@/lib/zones/thresholdOrigin";
import { CRITICAL_POLICY } from "@/lib/criticalEfforts";

/**
 * Vitesse critique course (VC/CS) rapportée à la VMA. Source unique partagée par le Compass
 * (affichage), le moteur de limiteurs (plans IA, Brief IA) et la vue du plan Nolio.
 *
 * Repère : 86,1 ± 1,5 % de vVO₂max chez 14 coureurs de fond de haut niveau (Billat et al., 1998,
 * VC tirée de courses à épuisement à 90, 100 et 105 % de vVO₂max sur tapis). Zone de lecture =
 * moyenne ± ½ écart-type ; sous sa borne basse, la VC est « en retrait » de la VMA.
 */
export const CS_VMA_COHORT = { mean: 86.1, sd: 1.5 } as const;
export const CS_VMA_ZONE = {
  low: Math.round((CS_VMA_COHORT.mean - CS_VMA_COHORT.sd / 2) * 10) / 10,
  high: Math.round((CS_VMA_COHORT.mean + CS_VMA_COHORT.sd / 2) * 10) / 10,
  point: CS_VMA_COHORT.mean,
} as const;
/** Hors de cette plage, VMA ou VC est très probablement mal mesurée : rien n'est lu. */
export const CS_VMA_PLAUSIBLE = { low: 70, high: 98 } as const;
/** % VMA usuels des séances écrites avant le TFCL Day. */
export const VMA_PERCENT_STEPS = [70, 75, 80, 85, 90, 95, 100] as const;
/** Nom de la métrique dans le moteur de limiteurs (plans IA, Brief IA, plan Nolio). */
export const CS_LIMITER_METRIC = "Vitesse critique";
/** Clé de la métrique Nolio de vitesse critique course (cible de séance lisible par la montre). */
export const NOLIO_RUN_CS_METRIC = "VITESSECRITIQUERUNNING";

export interface RunningCriticalSpeed {
  csKmh: number;
  vmaKmh: number;
  /** VC / VMA, en %, arrondi au dixième. */
  ratioPct: number;
  status: "confirmed" | "estimate";
  coachReserve: boolean;
  latestEffortDate: string | null;
  /** Lisible pour classer un limiteur et écrire des séances en % VC. */
  usable: boolean;
  /** Raisons qui empêchent l'usage (rapport implausible, tests éloignés). */
  blocking: string[];
}

const DAY_MS = 86400000;
const daysApart = (a: string, b: string) => Math.abs(Date.parse(a.slice(0, 10) + "T00:00:00Z") - Date.parse(b.slice(0, 10) + "T00:00:00Z")) / DAY_MS;
const dayLabel = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");

/**
 * Lit la VC course enregistrée (tests ou records Nolio) face à la VMA. Null sans VC, sans VMA ou
 * quand le coach a écarté la VC. Une VC estimée reste lisible (choix du coach, 11/12/2026) ;
 * un rapport implausible ou des tests à plus de 42 jours d'écart ne sont pas utilisés.
 */
export function readRunningCriticalSpeed(criticalMetrics: unknown, vmaKmh: number | null | undefined, vmaDate?: string | null, today = new Date().toISOString().slice(0, 10), vmaSource?: string | null): RunningCriticalSpeed | null {
  const c = parseStoredCriticalMetrics(criticalMetrics).running;
  if (!c || c.coachReview?.verdict === "reject") return null;
  if (vmaKmh == null || !Number.isFinite(vmaKmh) || vmaKmh <= 0) return null;
  const csKmh = c.critical * 3.6;
  const ratioPct = Math.round(csKmh / vmaKmh * 1000) / 10;
  const blocking: string[] = [];
  if (c.status !== 'confirmed') blocking.push('VC estimée. Validation du coach requise avant utilisation.');
  else if (!recentRunningSpeed(c, today)) blocking.push('VC expirée, datée dans le futur ou à vérifier.');
  if (vmaSource && /estimated_1500|track_day_1500|estimation sur 1 500 m/i.test(vmaSource))
    blocking.push('VMA déduite du 1 500 m. Vérifier le rapport avec un test VMA indépendant.');
  else if (vmaSource && /estimated|estimé|estimation|track_day_cs|watch|montre|garmin|calcul/i.test(vmaSource))
    blocking.push('VMA estimée. Confirmer la VMA avec un test indépendant avant de classer le rapport.');
  if (ratioPct < CS_VMA_PLAUSIBLE.low || ratioPct > CS_VMA_PLAUSIBLE.high)
    blocking.push(`Rapport VC/VMA de ${ratioPct.toLocaleString("fr-BE")} % hors de la plage plausible (${CS_VMA_PLAUSIBLE.low}–${CS_VMA_PLAUSIBLE.high} %) : vérifier la VMA et les efforts de la VC.`);
  const latest = c.latestEffortDate || null;
  if (vmaDate && latest && daysApart(vmaDate, latest) > CRITICAL_POLICY.maxAgeDays)
    blocking.push(`VMA (${dayLabel(vmaDate)}) et VC (${dayLabel(latest)}) mesurées à plus de ${CRITICAL_POLICY.maxAgeDays} jours d'écart : le rapport mélange deux états de forme.`);
  return { csKmh, vmaKmh, ratioPct, status: c.status, coachReserve: c.coachReview?.verdict === "reserve", latestEffortDate: latest, usable: blocking.length === 0, blocking };
}

/** The dashboard and plan diagnostics must rank the same eligible running test. */
export function criticalSpeedDiagnosticFields(snapshot: { critical_metrics?: unknown; field_sources?: unknown; date?: string | null }, vma: number | null | undefined) {
  const sources = snapshot.field_sources as { vma?: { source?: string } } | null;
  const source = readThresholdOrigin(snapshot.field_sources, "vma") ?? sources?.vma?.source;
  const speed = readRunningCriticalSpeed(snapshot.critical_metrics, vma, fieldTestDates(snapshot).vma ?? snapshot.date, undefined, source);
  return {
    criticalSpeedVmaPct: speed?.usable ? speed.ratioPct : null,
    criticalSpeedStatus: speed?.usable ? speed.status : null,
  };
}

/** Une séance écrite à `pctVma` % de VMA, exprimée en % de la vitesse critique de l'athlète. */
export function vmaPercentToCs(pctVma: number, csVmaPercent: number): number {
  return Math.round(pctVma / csVmaPercent * 1000) / 10;
}

export function csEquivalences(csVmaPercent: number): { vma: number; cs: number }[] {
  return VMA_PERCENT_STEPS.map(p => ({ vma: p, cs: vmaPercentToCs(p, csVmaPercent) }));
}
