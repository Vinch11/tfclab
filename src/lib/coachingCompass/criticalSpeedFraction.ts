import type { CoachingCompassInput } from "./types";
import type { FactorRow } from "./factorStates";
import { parseStoredCriticalMetrics } from "@/lib/criticalMetrics";
import { csVmaReferenceBand, CS_VMA_REFERENCE_NOTE } from "@/lib/criticalSpeedVmaReference";
import { CRITICAL_POLICY } from "@/lib/criticalEfforts";
import { CS_VMA_ZONE, CS_VMA_PLAUSIBLE, VMA_PERCENT_STEPS, readRunningCriticalSpeed, vmaPercentToCs } from "@/lib/criticalSpeedVma";

/**
 * Vitesse critique (VC/CS) en % de la VMA, ligne du Compass. Constantes et lecture partagées
 * avec le moteur de limiteurs (`@/lib/criticalSpeedVma`) : le tableau de bord, les plans IA et
 * le Brief IA lisent le même rapport.
 */
export { CS_VMA_COHORT, CS_VMA_ZONE, VMA_PERCENT_STEPS, vmaPercentToCs } from "@/lib/criticalSpeedVma";

const DAY_MS = 86400000;
const days = (a: string, b: string) => Math.abs(Date.parse(a.slice(0, 10) + "T00:00:00Z") - Date.parse(b.slice(0, 10) + "T00:00:00Z")) / DAY_MS;
const kmh = (v: number) => (Math.round(v * 10) / 10).toLocaleString("fr-BE", { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export function criticalSpeedFractionRow(input: CoachingCompassInput, vmaBelow: boolean, today: string): FactorRow & { source: string; provisionalComparison?: boolean } {
  const critical = parseStoredCriticalMetrics(input.criticalMetrics).running;
  const vma = input.vma;
  const vmaDate = input.fieldTestDates?.vma ?? input.snapshotDate;
  const speed = readRunningCriticalSpeed(input.criticalMetrics, vma, vmaDate, today, input.vmaSource);
  const base = { key: "csvma", label: "Vitesse critique en % de la VMA", unit: "%", evidence: ["cs-vvo2max-1998", "cs-mlss-2021"] };
  const declared = input.declaredRunCs;
  if (!critical && declared && Number.isFinite(declared.value) && declared.value > 0 && declared.date <= today && vma && Number.isFinite(vma) && vma > 0) {
    return { ...base, source: "estimated", value: Math.round(declared.value / vma * 1000) / 10,
      zone: null, tier: "coaching", state: "none", basis: null, engineNote: null,
      caption: `VC déclarée dans Nolio le ${declared.date} · ${kmh(declared.value)} km/h · VMA ${kmh(vma)} km/h`,
      reliability: { level: "review", notes: ["Protocole de la vitesse critique à confirmer avant de classer ce facteur."] },
      action: { label: "Ouvrir le Track Day", href: "/diagnostic/track-day" } };
  }
  if (!speed || !critical) {
    const missing = [];
    if (!critical && !(declared && declared.date <= today)) missing.push("vitesse critique à renseigner");
    else if (critical?.coachReview?.verdict === "reject") missing.push("vitesse critique écartée par le coach");
    if (vma == null || !Number.isFinite(vma) || vma <= 0) missing.push("VMA à renseigner");
    else missing.unshift(`VMA du bilan · ${kmh(vma)} km/h`);
    return { ...base, source: "unknown", value: null, zone: null, tier: "cohort", state: "missing", basis: null, engineNote: null,
      caption: missing.join(" · "), action: { label: "Ouvrir le Track Day", href: "/diagnostic/track-day" } };
  }
  const { csKmh: cs, vmaKmh, ratioPct: value, usable } = speed;
  const notes = [...speed.blocking];
  if (critical.coachReview?.verdict === "reserve") notes.push("Le coach a émis une réserve sur la VC.");
  if (critical.latestEffortDate && days(critical.latestEffortDate, today) > CRITICAL_POLICY.maxAgeDays)
    notes.push(`Efforts VC de plus de ${CRITICAL_POLICY.maxAgeDays} jours : à refaire.`);
  const band = csVmaReferenceBand(value);
  // Estimates can be placed against the reference as an explicitly provisional reading only.
  // Never do this for out-of-range values, old/future or mismatched tests.
  const circular = /estimated_1500|track_day_1500|estimation sur 1 500 m|track_day_cs/i.test(input.vmaSource ?? "");
  const comparable = !circular && (!vmaDate || vmaDate.slice(0, 10) <= today) && value >= CS_VMA_PLAUSIBLE.low && value <= CS_VMA_PLAUSIBLE.high &&
    (!critical.latestEffortDate || (critical.latestEffortDate.slice(0, 10) <= today && days(critical.latestEffortDate, today) <= CRITICAL_POLICY.maxAgeDays)) &&
    (!vmaDate || !critical.latestEffortDate || days(vmaDate, critical.latestEffortDate) <= CRITICAL_POLICY.maxAgeDays);
  const reading = !usable ? (comparable ? `Lecture indicative : ${band.label}. ${band.meaning} Aucun classement avant validation.` : null)
    : value < CS_VMA_ZONE.low
      ? (vmaBelow
        ? "VMA et VC sont toutes deux en retrait : la VC l’est davantage. Les deux chantiers sont classés séparément."
        : "La VMA ne ressort pas comme frein, mais la VC n’en exploite qu’une fraction réduite : la vitesse critique est à développer si les autres observations le confirment (blocs autour de la VC, volume sous-seuil).")
      : vmaBelow
        ? "La VC exploite déjà bien la VMA, mais la VMA est sous son repère : c’est elle qu’il faut examiner en priorité. Un pourcentage élevé peut coexister avec une VC trop basse en km/h."
        : value > CS_VMA_ZONE.high
          ? "Fraction élevée : vérifier la VMA et la VC si cette valeur est inattendue. Un ratio élevé ne prouve pas une endurance optimale."
          : "Fraction dans le repère TFCL : la VC n’est pas en retrait relatif de la VMA. Examiner aussi les vitesses absolues et la durabilité.";

  return {
    ...base, source: critical.status === "confirmed" && !/estimated|estimé|estimation|track_day_cs|watch|montre|garmin|calcul|track_day_1500/i.test(input.vmaSource ?? "") ? "observed" : "estimated", value, provisionalComparison: !usable && comparable,
    zone: usable ? { low: CS_VMA_ZONE.low, high: CS_VMA_ZONE.high, point: CS_VMA_ZONE.point } : null,
    tier: "coaching", state: usable ? (value < CS_VMA_ZONE.low ? "below" : value > CS_VMA_ZONE.high ? "above" : "inside") : "none",
    stateText: { below: band.label, inside: "Dans le repère TFCL", above: "Fraction élevée" },
    caption: `VC ${kmh(cs)} km/h (${critical.status === "confirmed" ? "confirmée" : "estimée"}) · VMA ${kmh(vmaKmh)} km/h`,
    basis: CS_VMA_REFERENCE_NOTE + " La CS n’est ni le MLSS ni une vitesse soutenable indéfiniment. Le ratio n’est pas un % de VO₂max. Comparer les protocoles et le TTE/durabilité séparément.",
    engineNote: reading,
    reliability: { level: notes.length ? "review" : "ok", notes },
    action: !usable ? { label: "Ouvrir le Track Day", href: "/diagnostic/track-day" } : undefined,
    conversions: usable ? {
      title: "Séances écrites en % VMA, lues en % de la VC",
      from: "% VMA", to: "% VC",
      rows: VMA_PERCENT_STEPS.map(p => ({ from: p, to: vmaPercentToCs(p, value) })),
      note: "Équivalence individuelle : la séance n’est pas réécrite. Au-dessus de 100 % VC, l’effort est dans le domaine sévère.",
    } : undefined,
  };
}
