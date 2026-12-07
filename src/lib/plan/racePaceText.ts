/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * ALLURES DE COURSE (course sur route) — rendu à partir de l'objectif du plan
 * ═══════════════════════════════════════════════════════════════════════════════
 * Les fiches écrivent l'allure spécifique comme une étiquette de zone
 * (« 3x10' Z4b (Allure Semi) », « 12 km allure semi Z4a ») et le validateur
 * remplace une allure absolue proche de la cible par le jeton « @ allure course ».
 * Rendue comme une zone, l'allure spécifique ne correspondait plus à l'objectif
 * (cible 4:36/km affichée 4:50-4:59/km), et « @ allure course » restait sans
 * valeur le jour de la course.
 *
 * Règle : pour un objectif course sur route (5 km, 10 km, semi, marathon), une
 * consigne « allure semi / marathon / 10 km / 5 km / course » se lit sur
 * l'allure de l'objectif (`targetTable.racePaceSecPerKm`) ; une autre distance
 * est dérivée du même temps cible (Riegel, exposant 1,06). L'étiquette de zone
 * accolée à la consigne est retirée (une seule valeur affichée).
 * Triathlon, trail et objectifs inconnus : texte inchangé (voies dédiées).
 * Fonctions pures, idempotentes.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
import type { TargetTable } from "@/lib/plan/targetTable";
import { normalizeAmb } from "@/lib/deriveRaceTargets";

const RIEGEL_EXPONENT = 1.06;

/** Distance (km) d'un objectif course sur route, sinon null (triathlon, trail, autres). */
export function roadRunObjectiveDistanceKm(objective: string | null | undefined): number | null {
  const s = (objective ?? "").trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (!s) return null;
  if (/triath|iron|\bim\b|70[.,]?3|half[\s-]*iron|duath|trail|ultra|lcw|long\s*course|swim|natation|velo|bike|cycl|sprint|olymp|xc|cross/.test(s)) return null;
  if (/semi|half/.test(s)) return 21.0975;
  if (/marathon/.test(s)) return 42.195;
  if (/(^|\D)10\s*(k|km)\b/.test(s)) return 10;
  if (/(^|\D)5\s*(k|km)\b/.test(s)) return 5;
  return null;
}

/** Allure (s/km) visée sur `distanceKm`, dérivée de l'allure de l'objectif du plan. */
export function racePaceForDistance(t: TargetTable | null | undefined, distanceKm: number): number | null {
  if (!t?.racePaceSecPerKm || !(distanceKm > 0)) return null;
  const objKm = roadRunObjectiveDistanceKm(t.meta?.objective);
  if (!objKm) return null;
  if (Math.abs(objKm - distanceKm) < 0.05) return Math.round(t.racePaceSecPerKm);
  return Math.round(t.racePaceSecPerKm * Math.pow(distanceKm / objKm, RIEGEL_EXPONENT - 1));
}

function fmt(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec - m * 60);
  return s === 60 ? `${m + 1}:00` : `${m}:${String(s).padStart(2, "0")}`;
}

const ZONE = String.raw`Z(?:1|2|3|4a|4b|4|5|6|7)`;
const ZONE_GROUP = String.raw`${ZONE}(?:\s*[-/]\s*${ZONE})?`;
/** « allure semi(-marathon) / marathon / 10 km / 5 km / course / compétition / objectif ». */
const PHRASE = String.raw`allure\s+(?:de\s+)?(?:semi(?:[\s-]?marathon)?|marathon|10\s?km|10\s?k|5\s?km|5\s?k|course|comp[ée]tition|objectif)(?![\p{L}\d])`;

function distanceOfPhrase(phrase: string, objectiveKm: number): number {
  const p = phrase.toLowerCase();
  if (/semi/.test(p)) return 21.0975;
  if (/marathon/.test(p)) return 42.195;
  if (/10\s?k/.test(p)) return 10;
  if (/5\s?k/.test(p)) return 5;
  return objectiveKm; // course / compétition / objectif
}

// 1) « Z4b (Allure Semi) »      → « allure semi (4:36/km) »
const ZONE_THEN_PHRASE = new RegExp(String.raw`\b${ZONE_GROUP}(?:\s*\([^()]*\/km\))?\s*\(\s*(${PHRASE})\s*\)`, "giu");
// 2) « (@ allure course) »       → « (allure course : 4:36/km) »
const PAREN_PHRASE = new RegExp(String.raw`\(\s*@?\s*(${PHRASE})\s*\)`, "giu");
// 3) « [@ ]allure semi [+10"/km] [(]Z4b[)] » (+ annotation éventuelle) → « allure semi (4:36/km) »
const OFFSET = String.raw`(?:\s*([+\-−])\s*(\d{1,2})\s*(?:"|''|s(?![\p{L}])|sec(?![\p{L}]))(?:\s*\/\s*km)?)?`;
const PHRASE_THEN_ZONE = new RegExp(String.raw`(?:@\s*)?(${PHRASE})${OFFSET}(\s*\(\s*${ZONE_GROUP}\s*\)|\s+${ZONE_GROUP}(?![\p{L}\d]))?(?:\s*\([^()]*\/km\))?`, "giu");

/**
 * Remplace les consignes d'allure spécifique par l'allure de l'athlète.
 * Sans objectif course sur route ou sans allure cible : texte inchangé.
 */
export function annotateRacePaces(text: string, t: TargetTable | null | undefined): string {
  if (!text || !t?.racePaceSecPerKm) return text;
  const objKm = roadRunObjectiveDistanceKm(t.meta?.objective);
  if (!objKm) return text;
  const paceOf = (phrase: string) => {
    const sec = racePaceForDistance(t, distanceOfPhrase(phrase, objKm));
    return sec ? `${fmt(sec)}/km` : null;
  };
  const clean = (phrase: string) => phrase.replace(/\s+/g, " ").trim();
  let out = text.replace(ZONE_THEN_PHRASE, (whole, phrase: string) => {
    const pace = paceOf(phrase);
    return pace ? `${clean(phrase)} (${pace})` : whole;
  });
  out = out.replace(PAREN_PHRASE, (whole, phrase: string) => {
    const pace = paceOf(phrase);
    return pace ? `(${clean(phrase)} : ${pace})` : whole;
  });
  out = out.replace(PHRASE_THEN_ZONE, (whole, phrase: string, sign: string | undefined, delta: string | undefined, zonePart: string | undefined, offset: number, all: string) => {
    // Déjà résolu (« (allure course : 4:36/km) »).
    const after = all.slice(offset + whole.length, offset + whole.length + 14);
    if (/^\s*:\s*\d{1,2}:\d{2}\/km/.test(after)) return whole;
    const base = racePaceForDistance(t, distanceOfPhrase(phrase, objKm));
    if (!base) return whole;
    const shift = delta ? (sign === "+" ? 1 : -1) * Number(delta) : 0;
    const pace = `${fmt(base + shift)}/km`;
    const offsetText = delta ? ` ${sign === "+" ? "+" : "-"}${delta}"/km` : "";
    const own = whole.match(/\((\d{1,2}:\d{2})\/km\)\s*$/);
    if (own && `${own[1]}/km` === pace && !zonePart) return whole;
    const at = /^@/.test(whole) ? "à " : "";
    return `${at}${clean(phrase)}${offsetText} (${pace})`;
  });
  return out;
}

/**
 * Texte d'une séance envoyée à Nolio : seule l'allure spécifique est résolue (la
 * cible de pas Nolio lit alors une allure, pas la zone FC de l'étiquette) ; les
 * zones restent des zones, interprétées par l'export comme aujourd'hui.
 */
export function resolveRacePacesForExport(text: string | null | undefined, sport: string | null | undefined, t: TargetTable | null | undefined): string {
  const s = text ?? "";
  if (!s || !t) return s;
  const sp = (sport ?? "").toLowerCase();
  if (sp !== "run" && sp !== "course" && sp !== "running") return s;
  return annotateRacePaces(s, t);
}

export interface RaceTargetCoherence {
  objectivePaceSecPerKm: number;
  criticalPaceSecPerKm: number;
  /** Vitesse de l'objectif en fraction de la vitesse critique. */
  fractionOfCs: number;
  objectiveTimeMin: number;
  /** Temps prévu par le modèle de la simulation de course (même CS, même fatigue). */
  predictedTimeMin: number;
  /** Écart objectif vs prédiction, en % du temps prédit (positif = objectif plus rapide). */
  gapPct: number;
  message: string | null;
}

const RUN_FATIGUE_K_BY_AMBITION: Record<string, number> = { world_class: 0.03, elite: 0.04, sub: 0.06, competitor: 0.06, perf: 0.085, age_group: 0.085, finish: 0.1, finisher: 0.1 };

/**
 * Cohérence entre l'allure de l'objectif (plan) et la vitesse critique de la grille ancrée.
 * Même modèle que la simulation de course (`raceCard.standaloneRun`) : CS × (durée/40 min)^−k.
 * Signal pour le coach uniquement : ne modifie ni l'objectif ni les séances.
 */
export function raceTargetCoherence(t: TargetTable | null | undefined, ambition?: string | null): RaceTargetCoherence | null {
  if (!t?.racePaceSecPerKm || t.meta?.zoneSource?.run !== "anchored") return null;
  const distanceKm = roadRunObjectiveDistanceKm(t.meta.objective);
  const cs = t.runPacesSecPerKm?.Z5?.[0];
  if (!distanceKm || !cs || cs <= 0) return null;
  const csKmh = 3600 / cs;
  const raw = ambition ?? t.meta.ambition ?? "";
  const key = raw ? normalizeAmb(raw) : "perf";
  const k = RUN_FATIGUE_K_BY_AMBITION[key] ?? RUN_FATIGUE_K_BY_AMBITION.age_group;
  let time = (distanceKm / csKmh) * 60;
  for (let i = 0; i < 30; i++) {
    const f = Math.min(1.05, Math.pow(Math.max(time, 10) / 40, -k));
    time = (distanceKm / (csKmh * f)) * 60;
  }
  const objectiveTimeMin = (t.racePaceSecPerKm * distanceKm) / 60;
  const gapPct = ((time - objectiveTimeMin) / time) * 100;
  const fractionOfCs = cs / t.racePaceSecPerKm;
  const hm = (min: number) => { const r = Math.round(min); return `${Math.floor(r / 60)}h${String(r % 60).padStart(2, "0")}`; };
  const message = Math.abs(gapPct) >= 2
    ? gapPct > 0
      ? `Objectif ${hm(objectiveTimeMin)} (${fmt(Math.round(t.racePaceSecPerKm))}/km = ${Math.round(fractionOfCs * 100)} % de la vitesse critique) plus rapide que la prédiction ${hm(time)} du modèle de course : objectif ambitieux, ou seuil/vitesse critique sous-estimé (à vérifier par un test).`
      : `Objectif ${hm(objectiveTimeMin)} plus lent que la prédiction ${hm(time)} du modèle de course : objectif prudent, ou seuil/vitesse critique surestimé.`
    : null;
  return { objectivePaceSecPerKm: Math.round(t.racePaceSecPerKm), criticalPaceSecPerKm: cs, fractionOfCs, objectiveTimeMin, predictedTimeMin: time, gapPct, message };
}
