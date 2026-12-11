import type { CoachingCompassInput } from "./types";
import type { FactorRow } from "./factorStates";
import { parseStoredCriticalMetrics } from "@/lib/criticalMetrics";
import { CRITICAL_POLICY } from "@/lib/criticalEfforts";

/**
 * Vitesse critique (VC/CS) en % de la VMA : fraction de la vitesse maximale aérobie que
 * l'athlète peut exploiter à la frontière du domaine sévère. Affichage seul (Compass) :
 * classée dans la hiérarchie du tableau de bord, jamais lue par le moteur de plans, le
 * Brief IA ni la prescription.
 *
 * Repère : 86,1 ± 1,5 % de vVO₂max chez 14 coureurs de fond de haut niveau (Billat et al.,
 * 1998, VC tirée de courses à épuisement à 90, 100 et 105 % de vVO₂max sur tapis). Zone de
 * lecture = moyenne ± ½ écart-type, comme les autres cohortes du Compass.
 */
export const CS_VMA_COHORT = { mean: 86.1, sd: 1.5 } as const;
export const CS_VMA_ZONE = {
  low: Math.round((CS_VMA_COHORT.mean - CS_VMA_COHORT.sd / 2) * 10) / 10,
  high: Math.round((CS_VMA_COHORT.mean + CS_VMA_COHORT.sd / 2) * 10) / 10,
  point: CS_VMA_COHORT.mean,
} as const;
/** Hors de cette plage, VMA ou VC est très probablement mal mesurée : rien n'est classé. */
const PLAUSIBLE = { low: 70, high: 98 } as const;
/** % VMA usuels des séances écrites avant le TFCL Day. */
export const VMA_PERCENT_STEPS = [70, 75, 80, 85, 90, 95, 100] as const;

const DAY_MS = 86400000;
const days = (a: string, b: string) => Math.abs(Date.parse(a.slice(0, 10) + "T00:00:00Z") - Date.parse(b.slice(0, 10) + "T00:00:00Z")) / DAY_MS;
const dayLabel = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
const kmh = (v: number) => (Math.round(v * 10) / 10).toLocaleString("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

/** Une séance écrite à `pctVma` % de VMA, exprimée en % de la vitesse critique de l'athlète. */
export function vmaPercentToCs(pctVma: number, csVmaPercent: number): number {
  return Math.round(pctVma / csVmaPercent * 1000) / 10;
}

export function criticalSpeedFractionRow(input: CoachingCompassInput, vmaRow: FactorRow | undefined, today: string): FactorRow | null {
  const critical = parseStoredCriticalMetrics(input.criticalMetrics).running;
  const vma = vmaRow?.value ?? input.vma;
  // Une VC écartée par le coach n'est pas une mesure : aucun rapport calculé.
  if (!critical || critical.coachReview?.verdict === "reject" || vma == null || !Number.isFinite(vma) || vma <= 0) return null;
  const cs = critical.critical * 3.6;
  const value = Math.round(cs / vma * 1000) / 10;
  const plausible = value >= PLAUSIBLE.low && value <= PLAUSIBLE.high;

  const notes: string[] = [];
  if (critical.status !== "confirmed") notes.push("VC estimée, non validée par le coach.");
  if (critical.coachReview?.verdict === "reserve") notes.push("Le coach a émis une réserve sur la VC.");
  if (critical.latestEffortDate && days(critical.latestEffortDate, today) > CRITICAL_POLICY.maxAgeDays)
    notes.push(`Efforts VC de plus de ${CRITICAL_POLICY.maxAgeDays} jours : à refaire.`);
  const vmaDate = input.fieldTestDates?.vma ?? input.snapshotDate;
  if (vmaDate && critical.latestEffortDate && days(vmaDate, critical.latestEffortDate) > CRITICAL_POLICY.maxAgeDays)
    notes.push(`VMA (${dayLabel(vmaDate)}) et VC (${dayLabel(critical.latestEffortDate)}) mesurées à plus de ${CRITICAL_POLICY.maxAgeDays} jours d’écart : le rapport mélange deux états de forme.`);
  if (input.vmaSource && /estim|garmin|montre|calcul/i.test(input.vmaSource)) notes.push(`VMA d’origine « ${input.vmaSource} » : un test VMA rendrait le rapport fiable.`);
  if (!plausible) notes.push(`Rapport de ${value.toLocaleString("fr-BE")} % hors de la plage plausible (${PLAUSIBLE.low}–${PLAUSIBLE.high} %) : vérifier la VMA et les efforts de la VC avant toute lecture.`);

  const vmaBelow = vmaRow?.state === "below";
  const reading = !plausible ? null
    : value < CS_VMA_ZONE.low
      ? (vmaBelow
        ? "VMA et VC sont toutes deux en retrait : la VC l’est davantage. Les deux chantiers sont classés séparément."
        : "La VMA ne ressort pas comme frein, mais la VC n’en exploite qu’une fraction réduite : la vitesse critique est à développer (blocs autour de la VC, volume sous-seuil).")
      : vmaBelow
        ? "La VC exploite déjà bien la VMA, mais la VMA est sous son repère : c’est elle qu’il faut examiner en priorité. Un pourcentage élevé peut coexister avec une VC trop basse en km/h."
        : value > CS_VMA_ZONE.high
          ? "Fraction élevée : la marge de progrès se trouve surtout du côté de la VMA si le chrono visé n’est pas atteint."
          : "Fraction comparable à celle de coureurs de fond de haut niveau : la VC n’est pas en retrait de la VMA.";

  return {
    key: "csvma", label: "Vitesse critique en % de la VMA", unit: "%", value,
    zone: plausible ? { low: CS_VMA_ZONE.low, high: CS_VMA_ZONE.high, point: CS_VMA_ZONE.point } : null,
    tier: "cohort", state: plausible ? (value < CS_VMA_ZONE.low ? "below" : value > CS_VMA_ZONE.high ? "above" : "inside") : "none",
    stateText: { below: "VC en retrait de la VMA", inside: "Comme des coureurs de haut niveau", above: "Fraction élevée" },
    caption: `VC ${kmh(cs)} km/h (${critical.status === "confirmed" ? "confirmée" : "estimée"}) · VMA ${kmh(vma)} km/h`,
    basis: `Rapport entre la vitesse critique issue des tests (efforts de 2 à 15 min) et la VMA du bilan. Repère : ${CS_VMA_COHORT.mean.toLocaleString("fr-BE")} ± ${CS_VMA_COHORT.sd.toLocaleString("fr-BE")} % chez 14 coureurs de fond de haut niveau (VC et vVO₂max mesurées sur tapis) ; la plupart des coureurs se situent entre 80 et 90 %. Une VMA de terrain (VAMEVAL, test de 6 min, estimation de montre) et le modèle d’ajustement de la VC déplacent ce rapport de quelques points. Ce rapport décrit le profil ; il ne remplace pas le temps tenu au seuil (TTE), qui dit combien de temps une intensité est soutenue.`,
    evidence: ["cs-vvo2max-1998", "cs-mlss-2021"],
    engineNote: reading,
    reliability: { level: notes.length ? "review" : "ok", notes },
    conversions: plausible ? {
      title: "Séances écrites en % VMA, lues en % de la VC",
      from: "% VMA", to: "% VC",
      rows: VMA_PERCENT_STEPS.map(p => ({ from: p, to: vmaPercentToCs(p, value) })),
      note: "Équivalence individuelle : la séance n’est pas réécrite. Au-dessus de 100 % VC, l’effort est dans le domaine sévère.",
    } : undefined,
  };
}
