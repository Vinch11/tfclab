/**
 * RÉCAPITULATIF « INTENSITÉ ET GLUCIDES EN COURSE » (15/12/2026).
 *
 * Une ligne par discipline de l'épreuve, dans l'ordre et sans les transitions : intensité visée,
 * glucides dépensés estimés et apport conseillé. Projection en lecture seule de la carte de course
 * (`buildRaceCard`) : cible = `target.text`, dépense = `burnGH` du segment à la cible centrale
 * (quelle que soit la durée, même sans apport prescrit),
 * apport = `carbs.gh`. Aucun calcul physiologique ici. Une donnée absente garde son état
 * (« À compléter », « Non calculable »…) et n'est jamais remplacée par 0.
 * Lu par la page Simulation, la carte de course exportée et les rapports athlète (standard et Express).
 */
import { durationCeiling } from "./raceFuel";
import type { RaceCard, RaceSegment } from "./raceCard";

export const INTENSITY_CARBS_TITLE = "Intensité et glucides en course";
export const INTENSITY_CARBS_COLUMNS = ["Discipline", "Intensité de course visée", "Glucides dépensés estimés", "Apport conseillé"] as const;
export const SWIM_BURN_STATE = "Non modélisé";
export const SWIM_INTAKE_STATE = "Non prévu pendant la nage";
export const TO_COMPLETE = "À compléter";
export const INTAKE_UNDETERMINED = "Indéterminé";

export type IntensitySport = "swim" | "bike" | "run";
/** Une cellule : une valeur réelle de la carte (`known`) ou un état lisible. */
export interface IntensityCell { text: string; known: boolean; hint?: string }
export interface IntensityCarbRow {
  sport: IntensitySport;
  /** Natation, Vélo, Course à pied (précédé du jour en Long Course Weekend). */
  discipline: string;
  /** Libellé du segment de la carte (avec la distance). */
  label: string;
  intensity: IntensityCell;
  burn: IntensityCell;
  intake: IntensityCell;
  /** Raison de l'apport donnée par la carte (dépense + marge, plafond…). */
  intakeWhy: string | null;
  /** Valeurs brutes de la carte, pour les exemples ; null si absentes. */
  burnGH: number | null;
  gh: [number, number] | null;
  minutes: number | null;
}
export interface IntensityCarbSummary {
  title: string;
  raceLabel: string;
  rows: IntensityCarbRow[];
  /** Au moins une intensité de course connue. */
  hasRaceData: boolean;
  /** Épreuve de course à pied seule (pas de natation ni de vélo). */
  runOnly: boolean;
  notes: string[];
}

const SPORT_NAME: Record<IntensitySport, string> = { swim: "Natation", bike: "Vélo", run: "Course à pied" };
const isSport = (s: RaceSegment): s is RaceSegment & { sport: IntensitySport } => s.sport === "swim" || s.sport === "bike" || s.sport === "run";
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
/** Fourchette d'apport réellement prévue (pas une absence déguisée en 0). */
const validRange = (gh: unknown): gh is [number, number] => Array.isArray(gh) && gh.length === 2 && finite(gh[0]) && finite(gh[1]) && gh[1] > 0 && gh[0] >= 0;
const rangeText = (gh: [number, number]) => { const lo = Math.round(gh[0]), hi = Math.round(gh[1]); return lo === hi ? `${hi} g/h` : `${lo}–${hi} g/h`; };
/** Même fourchette que la carte, avec l'unité écrite en entier (min/km, min/100 m). */
const intensityText = (s: RaceSegment) => s.target!.unit === "s/km" ? s.target!.text.replace(/\/km$/, " min/km")
  : s.target!.unit === "s/100m" ? s.target!.text.replace(/\/100\s?m$/, " min/100\u00a0m") : s.target!.text;

export function raceIntensityCarbs(card: RaceCard, raceLabel?: string): IntensityCarbSummary {
  const segs = card.segments.filter(isSport);
  const totalMin = card.segments.reduce((a, s) => a + (s.timeMin ?? 0), 0);
  const rows = segs.map((s): IntensityCarbRow => {
    // Même durée de référence que la carte : l'épreuve entière, ou la journée en Long Course Weekend.
    const raceMin = card.lcw ? s.timeMin ?? 0 : totalMin;
    const short = durationCeiling(raceMin, null) == null;
    // Épreuve enchaînée incomplète : la durée totale est inconnue, donc pas de conclusion « moins d'une heure ».
    const totalUnknown = !card.lcw && card.segments.some(x => x.timeMin == null);
    const hasTarget = !!s.target && s.timeMin != null;
    // Champ commun du segment ; `carbs.burnGH` seulement pour une carte qui ne le porte pas.
    const rawBurn = s.burnGH !== undefined ? s.burnGH : s.carbs?.burnGH;
    const burnGH = finite(rawBurn) && rawBurn >= 0 ? rawBurn : null;
    const gh = validRange(s.carbs?.gh) ? [s.carbs!.gh[0], s.carbs!.gh[1]] as [number, number] : null;
    const intensity: IntensityCell = s.target ? { text: intensityText(s), known: true } : { text: TO_COMPLETE, known: false, hint: s.source };

    let burn: IntensityCell, intake: IntensityCell;
    if (burnGH != null) burn = { text: `≈ ${Math.round(burnGH)} g/h`, known: true, hint: "à la cible centrale" };
    else if (s.sport === "swim") burn = { text: SWIM_BURN_STATE, known: false };
    else if (!hasTarget) burn = { text: TO_COMPLETE, known: false, hint: "cible de course manquante" };
    else burn = { text: "Non calculable", known: false, hint: "VO₂max, VLamax ou poids manquant" };

    if (gh) intake = { text: rangeText(gh), known: true, ...(totalUnknown ? { hint: "calculé sur les segments connus" } : {}) };
    else if (s.sport === "swim") intake = { text: SWIM_INTAKE_STATE, known: false };
    else if (!hasTarget) intake = { text: TO_COMPLETE, known: false, hint: "cible de course manquante" };
    else if (totalUnknown && short) intake = { text: INTAKE_UNDETERMINED, known: false, hint: "durée totale de l'épreuve inconnue" };
    else if (short) intake = { text: "Pas besoin de manger", known: false, hint: "moins d'une heure : rinçage de bouche avec une boisson sucrée" };
    else if (!s.carbs) intake = { text: "Pas d'apport prévu", known: false, hint: "segment de moins de 30 min" };
    else intake = { text: "Non calculable", known: false };

    return { sport: s.sport, discipline: `${s.day ? `Jour ${s.day} · ` : ""}${SPORT_NAME[s.sport]}`, label: s.label, intensity, burn, intake,
      intakeWhy: gh && s.carbs?.why ? s.carbs.why : null, burnGH, gh, minutes: s.timeMin };
  });
  return {
    title: INTENSITY_CARBS_TITLE, raceLabel: raceLabel ?? card.label, rows,
    hasRaceData: rows.some(r => r.intensity.known), runOnly: rows.length > 0 && rows.every(r => r.sport === "run"),
    notes: [
      "Glucides dépensés : estimation du modèle à la cible centrale, pas une mesure.",
      "Apport conseillé : ce qu'il est prévu de manger et de boire pendant l'effort. Il peut rester sous la dépense : la réserve de glycogène couvre le reste.",
      ...card.fuel.notes,
    ],
  };
}
