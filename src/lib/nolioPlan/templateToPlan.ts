/**
 * Modèle de plan Nolio → plan TFCL (07/12/2026).
 *
 * Un plan écrit par une IA externe est rangé par le coach comme modèle dans sa
 * bibliothèque Nolio. TFCL le relit (fonction `nolio-v2-oauth`, action `plan_template`)
 * et le convertit au format des plans du moteur IA (`ParsedPlan`) pour l'afficher
 * avec la même ligne du temps et l'imprimer avec le même export PDF.
 * Lecture seule : rien n'est écrit dans Nolio ni dans les plans TFCL. Le texte des
 * séances est repris tel quel ; aucune durée, zone ou séance n'est inventée.
 */
import type { ParsedPlan, ParsedSession, ParsedWeek } from "@/lib/aiPlanParser";
import { GRID_FRACTIONS, THRESHOLD_TO_CRITICAL } from "@/lib/zones/anchoredZoneGrid";

export type TemplateSport = "swim" | "bike" | "run" | "strength" | "other";
export interface TemplateSession {
  /** Id Nolio de la séance du modèle (ptrn_…) : clé du cache des déroulés. */
  id?: string | null;
  week: number; day: number; kind: "training" | "competition";
  name: string; sport: TemplateSport; sportName: string | null; description: string;
  durationSec: number | null; distanceKm: number | null; rpe: number | null; goalType: "a" | "b" | null;
  /** Déroulé structuré relu dans Nolio (échauffement, répétitions, cibles, exercices) ; absent ou vide sinon. */
  steps?: string;
  /** Temps et distances du déroulé par cible Nolio (répétitions dépliées) ; absent ou vide sans structure. */
  parts?: WorkoutPart[];
}
/** Morceau du déroulé : durée (s) ou distance (m) sur une même cible (VMA, FCMAX, FTP… en %, ou RPE). */
export interface WorkoutPart { sec: number; m: number; metric: string | null; lo: number | null; hi: number | null; rest: boolean }
export interface TemplateCycle { name: string; description: string; week: number; day: number; endWeek: number; endDay: number }
export interface TemplateNote { week: number; day: number; text: string }
export interface TemplateContent { id: string; name: string; description: string; nbWeeks: number; sessions: TemplateSession[]; cycles: TemplateCycle[]; notes: TemplateNote[] }
export interface TemplateSummary { id: string; name: string; description: string; nbWeeks: number; hourPerWeek: number | null; updatedAt: string | null }

/** Titre du déroulé Nolio ajouté au texte d'une séance (voir `prescriptionText`). */
export const STEPS_HEADING = "Déroulé :";

const DAY_NAMES = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const SPORT_LABEL: Record<TemplateSport, string> = { swim: "Natation", bike: "Vélo", run: "Course", strength: "Renforcement", other: "Autre" };
/** Convention des plans écrits depuis le Brief IA : « Cette semaine · <thème>. <consigne> » à la fin d'une séance. */
const WEEK_NOTE = /\n*\s*Cette semaine\s*·\s*([\s\S]+)$/;

export function splitWeekNote(text: string): { details: string; theme: string | null; note: string | null } {
  const m = text.match(WEEK_NOTE);
  if (!m) return { details: text.trim(), theme: null, note: null };
  const rest = m[1].trim();
  const dot = rest.search(/\.\s/);
  return { details: text.slice(0, m.index).trim(), theme: (dot > 0 ? rest.slice(0, dot) : rest).trim(), note: dot > 0 ? rest.slice(dot + 1).trim() : null };
}

/**
 * Zone TFCL de l'effort le plus intense d'une séance vélo écrite en « % FTP » (borne haute de
 * la plage la plus élevée), placée sur la grille ancrée (CP ≈ FTP / 0,965). Sert seulement à
 * colorer la ligne du temps ; null si le texte ne donne aucun % FTP.
 */
export function bikeZoneFromText(text: string): string | null {
  let top = 0;
  for (const m of text.matchAll(/(\d{2,3})(?:\s*[–-]\s*(\d{2,3}))?\s*%\s*(?:de\s+(?:la\s+)?)?FTP/gi)) top = Math.max(top, Number(m[2] ?? m[1]));
  if (!top) return null;
  const ofCritical = (top / 100) / THRESHOLD_TO_CRITICAL.bike;
  const f = GRID_FRACTIONS.bike;
  return ofCritical < f.Z1 ? "Z1" : ofCritical < f.Z2 ? "Z2" : ofCritical < f.Z3 ? "Z3" : ofCritical < f.Z4a ? "Z4a" : ofCritical < f.Z4b ? "Z4b" : ofCritical < f.Z5 ? "Z5" : "Z6";
}

/** Phase de la semaine : le cycle Nolio qui la couvre (le premier si plusieurs). */
export function phaseForWeek(cycles: TemplateCycle[], week: number): TemplateCycle | null {
  return cycles.find(c => week >= c.week && week <= c.endWeek) ?? null;
}

export function templateToParsedPlan(t: TemplateContent): ParsedPlan {
  const lastWeek = Math.max(t.nbWeeks, ...t.sessions.map(s => s.week), 0);
  const weeks: ParsedWeek[] = [];
  for (let n = 1; n <= lastWeek; n++) {
    const cycle = phaseForWeek(t.cycles, n);
    const phase = cycle?.name ?? "Sans phase";
    let theme: string | null = null;
    const notes = new Set<string>();
    const sessions: ParsedSession[] = t.sessions.filter(s => s.week === n).sort((a, b) => a.day - b.day).map(s => {
      const split = splitWeekNote(s.description);
      theme ??= split.theme;
      if (split.note) notes.add(split.note);
      const race = s.kind === "competition";
      const steps = (s.steps ?? "").trim();
      return {
        weekNumber: n, weekTheme: "", phase,
        dayIndex: s.day - 1, dayName: DAY_NAMES[s.day - 1] ?? "",
        sport: race ? (s.sportName ?? "Compétition") : s.sport === "other" ? (s.sportName ?? SPORT_LABEL.other) : SPORT_LABEL[s.sport],
        title: race ? `🏁 ${s.name}` : s.name,
        // Le déroulé vient après la prescription ; la ligne du temps ne lit que la prescription
        // (un footing avec lignes droites à 88–100 % VMA reste un footing).
        details: [split.details, steps ? `${STEPS_HEADING}\n${steps}` : null, s.distanceKm && race ? `Distance : ${s.distanceKm.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} km` : null].filter(Boolean).join("\n\n"),
        isRest: false,
        ...(!race && s.sport === "bike" && bikeZoneFromText(split.details) ? { zones: [bikeZoneFromText(split.details)!] } : {}),
        ...(s.durationSec && s.durationSec > 0 ? { durationMin: Math.round(s.durationSec / 60) } : {}),
      };
    });
    for (const note of t.notes.filter(x => x.week === n)) notes.add(note.text);
    const weekTheme = theme ?? phase;
    for (const s of sessions) s.weekTheme = weekTheme;
    const minutes = sessions.reduce((a, s) => a + (s.durationMin ?? 0), 0);
    weeks.push({
      weekNumber: n, theme: weekTheme, phase,
      ...(cycle?.description ? { phaseObjective: cycle.description } : {}),
      ...(notes.size ? { coachNotes: [...notes].join("\n") } : {}),
      computedVolumeMin: minutes,
      computedVolumeStr: `${Math.floor(minutes / 60)}h${String(minutes % 60).padStart(2, "0")}`,
      sessions,
    });
  }
  return {
    // La description du modèle n'est pas un diagnostic TFCL : la page l'affiche à part.
    title: t.name,
    phases: t.cycles.map(c => ({ name: c.name, weeks: c.week === c.endWeek ? `${c.week}` : `${c.week}-${c.endWeek}`, ...(c.description ? { objective: c.description } : {}) })),
    weeks,
    totalWeeks: lastWeek,
  };
}

const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

/**
 * Lundi de la semaine 1, calé sur la date de la course A : la compétition « objectif A »
 * du modèle (sinon la dernière compétition) tombe le jour prévu. `consistent` = la date
 * de course tombe bien le jour de semaine prévu par le modèle.
 */
export function templateStartDate(t: TemplateContent, raceDate: string | null): { start: string; consistent: boolean } | null {
  if (!raceDate || !/^\d{4}-\d{2}-\d{2}$/.test(raceDate)) return null;
  const races = t.sessions.filter(s => s.kind === "competition");
  const race = races.find(s => s.goalType === "a") ?? races[races.length - 1];
  if (!race) return null;
  const start = addDays(raceDate, -((race.week - 1) * 7 + (race.day - 1)));
  const weekday = (new Date(start + "T00:00:00Z").getUTCDay() + 6) % 7;
  return { start, consistent: weekday === 0 };
}

/** Choix du coach rangé dans la fiche : modèle Nolio et lundi de la semaine 1. */
export interface ExternalPlanRef { template: string; startDate: string | null; name: string }
const obj = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
export function readExternalPlanRef(refs: unknown): ExternalPlanRef | null {
  const v = obj(obj(refs).externalPlan);
  if (typeof v.template !== "string" || !/^pfr_[A-Za-z0-9_-]+$/.test(v.template)) return null;
  return { template: v.template, startDate: typeof v.startDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.startDate) ? v.startDate : null, name: typeof v.name === "string" ? v.name : "" };
}
export function withExternalPlanRef(refs: unknown, ref: ExternalPlanRef | null): Record<string, unknown> {
  const next = { ...obj(refs) };
  if (ref) next.externalPlan = { ...ref }; else delete next.externalPlan;
  return next;
}

const frDay = (iso: string) => iso.split("-").reverse().join("/");

/**
 * Page de garde du PDF d'un modèle Nolio : titre du plan, athlète, course A et dates,
 * durée et phases. Uniquement des données du modèle et du choix du coach ; l'illustration
 * suit le sport qui pèse le plus (minutes prévues, hors force et compétition).
 */
export function templateCover(t: TemplateContent, o: { athleteName?: string | null; start: string | null; edition: string; stepsMissing?: number }): {
  name: string; title: string; intro: string; meta: [string, string][]; sport?: "bike" | "run" | "swim";
} {
  const races = t.sessions.filter(s => s.kind === "competition");
  const race = races.find(s => s.goalType === "a") ?? races[races.length - 1];
  const raceDay = race && o.start ? addDays(o.start, (race.week - 1) * 7 + race.day - 1) : null;
  const weeks = Math.max(t.nbWeeks, ...t.sessions.map(s => s.week), 0);
  const minutes = { run: 0, bike: 0, swim: 0 };
  for (const s of t.sessions) if (s.kind === "training" && (s.sport === "run" || s.sport === "bike" || s.sport === "swim")) minutes[s.sport] += (s.durationSec ?? 0) / 60;
  const top = (Object.entries(minutes) as ["run" | "bike" | "swim", number][]).sort((a, b) => b[1] - a[1])[0];
  const phases = t.cycles.map(c => c.name);
  const missing = Math.max(0, Math.round(o.stepsMissing ?? 0));
  // Sans déroulé relu, une séance n'est imprimée qu'avec sa description : la page de garde le dit.
  const kept = missing > 0
    ? `Chaque séance garde sa prescription telle qu'elle est écrite dans Nolio ; ${missing} séance${missing > 1 ? "s sont imprimées" : " est imprimée"} sans ${missing > 1 ? "leur" : "son"} déroulé (étapes et cibles), que Nolio n'a pas transmis au moment de l'édition.`
    : "Chaque séance garde sa prescription et son déroulé, tels qu'ils sont écrits dans Nolio.";
  const intro = `${weeks} semaines de préparation${race ? ` vers ${race.name}` : ""}${phases.length ? `, en ${phases.length} phase${phases.length > 1 ? "s" : ""} : ${phases.join(", ")}` : ""}. ${kept}`;
  return {
    name: (o.athleteName ?? "").trim(),
    title: t.name,
    intro,
    meta: [
      ["Course A", race?.name ?? ""],
      ["Jour de course", raceDay ? frDay(raceDay) : ""],
      ["Début du plan", o.start ? frDay(o.start) : ""],
      ["Durée", `${weeks} semaines`],
      ["Séances", String(t.sessions.filter(s => s.kind === "training").length)],
      ["Édition du", o.edition],
    ],
    ...(top && top[1] > 0 ? { sport: top[0] } : {}),
  };
}
