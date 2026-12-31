/** Relecture technique d'un ajustement déjà enregistré, sans nouveau seuil physiologique. */
import { CRITICAL_POLICY, fitCriticalEfforts, type CriticalFit } from "@/lib/criticalEfforts";
import type { StoredCriticalSport } from "@/lib/criticalMetrics";
import { validTestDate } from "@/lib/testMeasurementReview";

export function dateLimits(date: unknown, today: string, label: string): string[] {
  if (!validTestDate(date)) return [`Date du test ${label} absente ou invalide.`];
  if (date > today) return [`Date du test ${label} dans le futur.`];
  if ((Date.parse(today) - Date.parse(date))/86400000 > CRITICAL_POLICY.maxAgeDays)
    return [`${label} : plus de ${CRITICAL_POLICY.maxAgeDays} jours (garde technique de fraîcheur existante).`];
  return [];
}

// StoredCriticalSport stores both fit outputs at full precision. Only floating point
// round-off from evaluation order is allowed here, not a physiological tolerance.
const sameFitNumber = (a: number,b: number) => Number.isFinite(a) && Number.isFinite(b)
  && Math.abs(a-b) <= 32*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b));

export function reviewCriticalFit(m: StoredCriticalSport, today: string, sport: "bike"|"run"): {limits:string[];fit:CriticalFit|null} {
  const limits = dateLimits(m.latestEffortDate,today,"critique");
  let fit: CriticalFit|null = null;
  if (!m.efforts.length) limits.push("Efforts critiques non documentés dans le bilan.");
  else if (m.efforts.some(e => !e || typeof e !== "object" || Array.isArray(e) || typeof e.id !== "string" || !e.id.trim()
    || typeof e.session !== "string" || typeof e.conditions !== "string" || !validTestDate(e.date) || !Number.isFinite(e.durationSec)
    || !Number.isFinite(e.value) || typeof e.confirmed !== "boolean" || !["manual","nolio"].includes(e.source)
    || (sport==="bike" ? e.measurement!=="power" : e.measurement==="power" || (e.measurement!=null && e.measurement!=="distance"))))
    limits.push("Efforts critiques malformés, incomplets ou unité/domaine non admissible.");
  else {
    fit = fitCriticalEfforts(m.efforts,sport==="bike"?"cycling":"running",today);
    if(fit.status!=="eligible") limits.push("Ajustement des efforts non admissible au rejeu du protocole TFCL existant.",...fit.errors,...fit.warnings);
    if(m.efforts.map(e=>e.date).sort().at(-1)!==m.latestEffortDate) limits.push("Date du dernier effort différente de celle enregistrée pour l’ajustement.");
    if (!sameFitNumber(m.critical,fit.critical) || !sameFitNumber(m.reserve,fit.reserve))
      limits.push("Paramètres critiques enregistrés différents de l’ajustement rejoué ; ne pas substituer de valeur.");
  }
  if(m.coachReview?.verdict==="reserve") limits.push("Réserve exprimée par le coach.");
  if(m.coachReview?.verdict==="reject") limits.push("Ajustement écarté par le coach.");
  return {limits,fit};
}
