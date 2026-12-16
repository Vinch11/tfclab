/**
 * RÉCAPITULATIF « INTENSITÉ ET GLUCIDES EN COURSE » (15/12/2026, deux scénarios le 16/12/2026).
 *
 * Une ligne par discipline de l'épreuve, dans l'ordre et sans les transitions : intensité,
 * glucides dépensés estimés et apport. Deux scénarios distincts, jamais fusionnés :
 * - « Prévision TFCL » : projection en lecture seule de la carte de course (`buildRaceCard`) :
 *   cible = `target.text`, dépense = `burnGH` du segment à la cible centrale (quelle que soit la
 *   durée, même sans apport prescrit), apport = `carbs.gh`. Aucun calcul physiologique ici.
 * - « Objectif du coach » (facultatif) : chrono et puissance enregistrés dans le Compass pour la même
 *   épreuve et la même ambition (`refs.compassPerformance`). Allures = temps saisi ÷ distance de la
 *   carte ; dépense et apport recalculés à CETTE intensité par les mêmes fonctions (`carbBurnGH`,
 *   `planRaceFuel`) et le même profil que la carte (`card.fuelProfile`). Affichage seul : ni consigne
 *   validée, ni résultat de test, aucune écriture.
 * Une donnée absente garde son état (« À compléter », « Non renseigné »…) et n'est jamais remplacée par 0.
 * Lu par la page Simulation, la carte de course exportée et les rapports athlète (standard et Express).
 */
import type { PerformanceGoal } from "@/lib/coachingCompass/performanceComparison";
import { carbBurnGH, durationCeiling, planRaceFuel, type FuelPlan } from "./raceFuel";
import { fmtDuration, isTriathlon, type RaceCard, type RaceSegment } from "./raceCard";

export const INTENSITY_CARBS_TITLE = "Intensité et glucides en course";
export const INTENSITY_CARBS_COLUMNS = ["Discipline", "Intensité de course visée", "Glucides dépensés estimés", "Apport conseillé"] as const;
/** En-têtes quand les deux scénarios sont affichés : l'apport de chaque scénario est indicatif. */
export const SCENARIO_COLUMNS = ["Scénario", "Intensité de course", "Glucides dépensés estimés", "Apport indicatif"] as const;
export const FORECAST_LABEL = "Prévision TFCL";
export const COACH_LABEL = "Objectif du coach";
/** État de la puissance vélo envisagée par le coach : jamais une consigne validée ni un test. */
export const COACH_BIKE_STATE = "Objectif vélo à valider en sortie longue";
export const COACH_NOT_SET = "Non renseigné";
export const SWIM_BURN_STATE = "Non modélisé";
export const SWIM_INTAKE_STATE = "Non prévu pendant la nage";
export const TO_COMPLETE = "À compléter";
export const INTAKE_UNDETERMINED = "Indéterminé";

export type IntensitySport = "swim" | "bike" | "run";
/** Une cellule : une valeur réelle (`known`) ou un état lisible. */
export interface IntensityCell { text: string; known: boolean; hint?: string }
/** Les trois valeurs d'un scénario pour une discipline. */
export interface ScenarioCells {
  intensity: IntensityCell;
  burn: IntensityCell;
  intake: IntensityCell;
  /** Raison de l'apport (dépense + marge, plafond…). */
  intakeWhy: string | null;
  /** Valeurs brutes, pour les exemples ; null si absentes. */
  burnGH: number | null;
  gh: [number, number] | null;
  minutes: number | null;
}
export interface IntensityCarbRow extends ScenarioCells {
  sport: IntensitySport;
  /** Natation, Vélo, Course à pied (précédé du jour en Long Course Weekend). */
  discipline: string;
  /** Libellé du segment de la carte (avec la distance). */
  label: string;
  /** Objectif du coach pour cette discipline ; absent quand aucun objectif n'est affiché. */
  coach?: ScenarioCells;
}
export interface IntensityCarbSummary {
  title: string;
  raceLabel: string;
  rows: IntensityCarbRow[];
  /** Au moins une intensité de course connue. */
  hasRaceData: boolean;
  /** Épreuve de course à pied seule (pas de natation ni de vélo). */
  runOnly: boolean;
  /** Objectif du coach affiché à côté de la prévision, sinon null. */
  coach: { partial: boolean; bikeToValidate: boolean; notes: string[] } | null;
  notes: string[];
}

const SPORT_NAME: Record<IntensitySport, string> = { swim: "Natation", bike: "Vélo", run: "Course à pied" };
type SportSegment = RaceSegment & { sport: IntensitySport };
const isSport = (s: RaceSegment): s is SportSegment => s.sport === "swim" || s.sport === "bike" || s.sport === "run";
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const positive = (v: unknown): v is number => finite(v) && v > 0;
/** Fourchette d'apport réellement prévue (pas une absence déguisée en 0). */
const validRange = (gh: unknown): gh is [number, number] => Array.isArray(gh) && gh.length === 2 && finite(gh[0]) && finite(gh[1]) && gh[1] > 0 && gh[0] >= 0;
const rangeText = (gh: [number, number]) => { const lo = Math.round(gh[0]), hi = Math.round(gh[1]); return lo === hi ? `${hi} g/h` : `${lo}–${hi} g/h`; };
/** Même fourchette que la carte, avec l'unité écrite en entier (min/km, min/100 m). */
const intensityText = (s: RaceSegment) => s.target!.unit === "s/km" ? s.target!.text.replace(/\/km$/, " min/km")
  : s.target!.unit === "s/100m" ? s.target!.text.replace(/\/100\s?m$/, " min/100\u00a0m") : s.target!.text;
const paceText = (sec: number) => { const t = Math.round(sec); return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, "0")}`; };

interface CellInput {
  sport: IntensitySport; intensity: IntensityCell;
  /** Intensité et durée connues pour ce scénario. */
  hasTarget: boolean;
  burnRaw: unknown; burnHint: string;
  /** Apport prévu par le plan de ravitaillement du scénario, sinon null. */
  carbs: { gh: unknown; why?: string } | null;
  minutes: number | null; short: boolean; totalUnknown: boolean;
  missing: { text: string; hint: string };
}
/** États communs aux deux scénarios : valeur réelle, ou état nommé (jamais 0 pour une absence). */
function scenarioCells(x: CellInput): ScenarioCells {
  const burnGH = finite(x.burnRaw) && x.burnRaw >= 0 ? x.burnRaw : null;
  const gh = validRange(x.carbs?.gh) ? [x.carbs!.gh[0], x.carbs!.gh[1]] as [number, number] : null;
  let burn: IntensityCell, intake: IntensityCell;
  if (burnGH != null) burn = { text: `≈ ${Math.round(burnGH)} g/h`, known: true, hint: x.burnHint };
  else if (x.sport === "swim") burn = { text: SWIM_BURN_STATE, known: false };
  else if (!x.hasTarget) burn = { text: x.missing.text, known: false, hint: x.missing.hint };
  else burn = { text: "Non calculable", known: false, hint: "VO₂max, VLamax ou poids manquant" };

  if (gh) intake = { text: rangeText(gh), known: true, ...(x.totalUnknown ? { hint: "calculé sur les segments connus" } : {}) };
  else if (x.sport === "swim") intake = { text: SWIM_INTAKE_STATE, known: false };
  else if (!x.hasTarget) intake = { text: x.missing.text, known: false, hint: x.missing.hint };
  else if (x.totalUnknown && x.short) intake = { text: INTAKE_UNDETERMINED, known: false, hint: "durée totale de l'épreuve inconnue" };
  else if (x.short) intake = { text: "Pas besoin de manger", known: false, hint: "moins d'une heure : rinçage de bouche avec une boisson sucrée" };
  else if (!x.carbs) intake = { text: "Pas d'apport prévu", known: false, hint: "segment de moins de 30 min" };
  else intake = { text: "Non calculable", known: false };
  return { intensity: x.intensity, burn, intake, intakeWhy: gh && x.carbs?.why ? x.carbs.why : null, burnGH, gh, minutes: x.minutes };
}

/**
 * Objectif du coach, discipline par discipline, sur les distances de la carte. null = rien à afficher
 * (pas d'objectif, aucune intensité saisie, ou parcours d'une autre distance).
 */
function coachScenario(card: RaceCard, goal: PerformanceGoal, segs: SportSegment[]): { cells: ScenarioCells[]; partial: boolean; bikeToValidate: boolean; notes: string[] } | null {
  const tri = isTriathlon(card.kind);
  const runKm = segs.find(s => s.sport === "run")?.distanceKm ?? null;
  // Un parcours saisi avec sa propre distance (trail) ne se transpose pas sur une autre épreuve.
  if (positive(goal.distanceKm) && (tri || !positive(runKm) || Math.abs(goal.distanceKm - runKm) > 0.5)) return null;
  const profile = card.fuelProfile;

  const legs = segs.map(seg => {
    if (seg.sport === "bike") {
      const watts = positive(goal.bikeWatts) ? goal.bikeWatts : null, own = positive(goal.bikeMinutes) ? goal.bikeMinutes : null;
      const dur = own != null ? `durée visée ${fmtDuration(own)}` : null;
      return { seg, target: watts, minutes: own ?? (watts != null ? seg.timeMin : null), ownMinutes: own != null, missingHint: "puissance du coach non saisie",
        intensity: watts != null ? { text: `${Math.round(watts)} W`, known: true, hint: [COACH_BIKE_STATE, dur].filter(Boolean).join(" · ") }
          : { text: COACH_NOT_SET, known: false, hint: dur ? `${dur}, puissance non saisie` : "puissance du coach non saisie" } as IntensityCell };
    }
    const min = seg.sport === "swim" ? goal.swimMinutes : tri ? goal.runMinutes : goal.minutes;
    const km = seg.distanceKm;
    if (!positive(min) || !positive(km)) return { seg, target: null, minutes: null, ownMinutes: false, missingHint: "temps du coach non saisi",
      intensity: { text: COACH_NOT_SET, known: false, hint: "temps du coach non saisi" } as IntensityCell };
    const pace = seg.sport === "swim" ? (min * 60) / (km * 10) : (min * 60) / km;
    return { seg, target: pace, minutes: min, ownMinutes: true, missingHint: "temps du coach non saisi",
      intensity: { text: `${paceText(pace)} ${seg.sport === "swim" ? "min/100\u00a0m" : "min/km"}`, known: true, hint: `${fmtDuration(min)} sur ${km.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km` } as IntensityCell };
  });
  if (!legs.some(l => l.target != null)) return null;

  // Ravitaillement du scénario : mêmes fonctions et même profil que la carte, avec les durées du scénario.
  const known = legs.filter(l => l.target != null && l.minutes != null);
  const partial = known.length < legs.length;
  const fuelIn = (l: typeof legs[number]) => ({ sport: l.seg.sport, minutes: l.minutes!, target: l.target });
  const plans: { legs: typeof legs; plan: FuelPlan }[] = card.lcw
    ? known.map(l => ({ legs: [l], plan: planRaceFuel([fuelIn(l)], l.minutes!, profile) }))
    : known.length ? [{ legs: known, plan: planRaceFuel(known.map(fuelIn), goal.minutes, profile, !partial) }] : [];

  const cells = legs.map(l => {
    const sp = l.seg.sport;
    const plan = plans.find(p => p.legs.includes(l))?.plan;
    const f = plan && sp !== "swim" ? plan.segments[sp] : undefined;
    const burnRaw = sp !== "swim" && l.target != null ? f?.burnGH ?? carbBurnGH(sp, l.target, profile) : undefined;
    return scenarioCells({ sport: sp, intensity: l.intensity, hasTarget: l.target != null && l.minutes != null, burnRaw, burnHint: "à l'intensité de l'objectif",
      carbs: f ? { gh: f.intake, why: f.why } : null, minutes: l.minutes, short: durationCeiling(card.lcw ? l.minutes ?? 0 : goal.minutes, null) == null, totalUnknown: false,
      missing: { text: COACH_NOT_SET, hint: l.missingHint } });
  });

  const bike = legs.find(l => l.seg.sport === "bike");
  const bikeToValidate = !!bike && bike.target != null;
  const notSet = legs.filter(l => !known.includes(l)).map(l => SPORT_NAME[l.seg.sport].toLowerCase());
  const notes = [
    `${COACH_LABEL} : chrono et puissance saisis dans le Compass pour cette épreuve et cette ambition. Ce n'est ni une consigne validée ni un résultat de test.`,
    "Allures de l'objectif : temps saisi divisé par la distance de la carte de course. La dépense et l'apport sont recalculés à cette intensité, avec le même modèle et le même profil que la prévision ; les deux scénarios se lisent séparément.",
    ...(bikeToValidate ? [`${COACH_BIKE_STATE} : la puissance envisagée par le coach n'a pas encore été confirmée à l'entraînement.`] : []),
    ...(bikeToValidate && !bike!.ownMinutes && bike!.minutes != null ? ["Durée vélo du coach non saisie : la durée de la prévision TFCL est reprise pour calculer l'apport de l'objectif."] : []),
    ...(partial ? [`${COACH_LABEL} partiel (${notSet.join(", ")} : non renseigné) : apport calculé sur les disciplines saisies, sans bilan de glycogène sur l'épreuve entière.`] : []),
    ...plans.flatMap(p => p.plan.warning ? [`${COACH_LABEL} · ${p.plan.warning}`] : []),
    ...plans.flatMap(p => p.plan.notes),
  ];
  return { cells, partial, bikeToValidate, notes };
}

/**
 * @param coachGoal objectif personnel du Compass DÉJÀ rattaché à cette épreuve et à cette ambition
 *   (`coachGoalForRace`) ; absent ou null = prévision seule.
 */
export function raceIntensityCarbs(card: RaceCard, raceLabel?: string, coachGoal?: PerformanceGoal | null): IntensityCarbSummary {
  const segs = card.segments.filter(isSport);
  const totalMin = card.segments.reduce((a, s) => a + (s.timeMin ?? 0), 0);
  // Épreuve enchaînée incomplète : la durée totale est inconnue, donc pas de conclusion « moins d'une heure ».
  const totalUnknown = !card.lcw && card.segments.some(x => x.timeMin == null);
  const coach = coachGoal && segs.length ? coachScenario(card, coachGoal, segs) : null;
  const rows = segs.map((s, i): IntensityCarbRow => {
    // Même durée de référence que la carte : l'épreuve entière, ou la journée en Long Course Weekend.
    const raceMin = card.lcw ? s.timeMin ?? 0 : totalMin;
    const forecast = scenarioCells({
      sport: s.sport, hasTarget: !!s.target && s.timeMin != null,
      intensity: s.target ? { text: intensityText(s), known: true } : { text: TO_COMPLETE, known: false, hint: s.source },
      // Champ commun du segment ; `carbs.burnGH` seulement pour une carte qui ne le porte pas.
      burnRaw: s.burnGH !== undefined ? s.burnGH : s.carbs?.burnGH, burnHint: "à la cible centrale",
      carbs: s.carbs, minutes: s.timeMin, short: durationCeiling(raceMin, null) == null, totalUnknown,
      missing: { text: TO_COMPLETE, hint: "cible de course manquante" },
    });
    return { sport: s.sport, discipline: `${s.day ? `Jour ${s.day} · ` : ""}${SPORT_NAME[s.sport]}`, label: s.label, ...forecast, ...(coach ? { coach: coach.cells[i] } : {}) };
  });
  return {
    title: INTENSITY_CARBS_TITLE, raceLabel: raceLabel ?? card.label, rows,
    hasRaceData: rows.some(r => r.intensity.known), runOnly: rows.length > 0 && rows.every(r => r.sport === "run"),
    coach: coach ? { partial: coach.partial, bikeToValidate: coach.bikeToValidate, notes: coach.notes } : null,
    notes: [...new Set([
      `${FORECAST_LABEL} : intensité et durée calculées par la simulation à partir du bilan. C'est une prévision, pas une consigne validée.`,
      "Glucides dépensés : estimation du modèle à la cible centrale, pas une mesure.",
      "Apport : ce qu'il est prévu de manger et de boire pendant l'effort. Il peut rester sous la dépense : la réserve de glycogène couvre le reste.",
      ...card.fuel.notes,
      ...(coach?.notes ?? []),
    ])],
  };
}
