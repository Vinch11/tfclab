import type { ParsedPlan } from "@/lib/aiPlanParser";
import { archivedSessionDayLabel } from "@/lib/plan/archivedSessionDayLabel";
import {
  phaseForWeek,
  splitWeekNote,
  type TemplateContent,
  type WorkoutPart,
} from "@/lib/nolioPlan/templateToPlan";
import { normalizeRepairSport } from "../../../supabase/functions/_shared/repairSportingEquivalence";
import { isRaceDaySession } from "../../../supabase/functions/_shared/raceDayIdentity";

export type SheetSource =
  | { template: TemplateContent; stepsMissing: number }
  | { plan: ParsedPlan; origin: "Plan IA" | "Plan enregistré" | "DET" };

export type SheetOptions = {
  name: string;
  start: string;
  focus: string;
  from: number;
  to: number;
  note: string;
  selectedKeys?: ReadonlySet<string>;
};
export const sports: Record<string, string> = {
  run: "Course",
  bike: "Vélo",
  swim: "Natation",
  strength: "Renforcement",
  brick: "Enchaînement",
  other: "Autre",
  recovery: "Récupération",
  unknown: "Autre",
};
const days = ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi", "Samedi", "Dimanche"];
const labels: Record<string, string> = {
  FCMAX: "FC max",
  VMA: "VMA",
  FTP: "FTP",
  VITESSECRITIQUERUNNING: "VC",
  VITESSECRITIQUENATATION: "CSS",
};
const positive = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n) && n > 0;
const unique = (values: string[]) => [...new Set(values.filter(Boolean))];
const num = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
const sum = (items: Entry[]) => Math.round(items.reduce((total, e) => total + (e.min ?? 0), 0));
export function minutes(n: number) {
  const m = Math.round(n);
  return m >= 60 ? Math.floor(m / 60) + " h " + String(m % 60).padStart(2, "0") : m + " min";
}
export function monday(s: string) {
  const d = new Date(s + "T00:00:00Z");
  return Number.isFinite(+d) && d.toISOString().slice(0, 10) === s && d.getUTCDay() === 1;
}
const dateAt = (start: string, w: number, d = 0) => {
  if (!monday(start) || d < 0) return "";
  return new Date(Date.parse(start) + ((w - 1) * 7 + d) * 86400000).toISOString().slice(0, 10);
};
export const fr = (date: string) => date.split("-").reverse().join("/");
export const when = (e: Entry) =>
  e.date
    ? fr(e.date).slice(0, 5)
    : "S" + e.week + (e.day >= 0 ? " " + days[e.day].slice(0, 3).toLowerCase() : " · jour ?");

function partTarget(p: WorkoutPart) {
  if (p.rest || !p.metric || (!positive(p.lo) && !positive(p.hi))) return "";
  const range = p.lo != null && p.hi != null && p.lo !== p.hi ? num(p.lo) + "–" + num(p.hi) : num(p.lo ?? p.hi!);
  if (p.metric === "RPE") return "RPE " + range + "/10";
  return labels[p.metric] ? range + " % " + labels[p.metric] : "";
}
export interface Entry {
  id: string;
  week: number;
  day: number;
  date: string;
  sport: string;
  title: string;
  details: string;
  min: number | null;
  race: boolean;
  priority: string;
  key: boolean;
  targets: string[];
}
export function readSheetSource(source: SheetSource) {
  const weeks: { n: number; theme: string; entries: Entry[] }[] = [];
  if ("template" in source) {
    const t = source.template;
    // Keep Nolio's own competition flag, day and target units. Never reparse its prose as a duration.
    const last = Math.max(t.nbWeeks, ...t.sessions.map((s) => s.week), 0);
    for (let n = 1; n <= last; n++) {
      const entries = t.sessions
        .filter((s) => s.week === n)
        .map((s, j) => ({
          id: n + "-" + j,
          week: n,
          day: s.day >= 1 && s.day <= 7 ? s.day - 1 : -1,
          date: "",
          sport: s.sport,
          title: s.name,
          details: splitWeekNote(s.description || "").details || s.steps || "",
          min: positive(s.durationSec) ? s.durationSec / 60 : null,
          race: s.kind === "competition",
          priority: s.goalType?.toUpperCase() ?? "",
          key: false,
          targets: unique([
            ...(s.parts ?? []).map(partTarget),
            positive(s.rpe) ? "RPE " + num(s.rpe) + "/10" : "",
          ]),
        }));
      weeks.push({ n, theme: phaseForWeek(t.cycles, n)?.name || "", entries });
    }
  } else {
    source.plan.weeks.forEach((week, i) => {
      const n = week.weekNumber || i + 1;
      const entries = week.sessions
        .filter((s) => !s.isRest && !/^(repos|rest)$/i.test(s.sport))
        .map((s, j) => ({
          id: n + "-" + j,
          week: n,
          day: days.indexOf(archivedSessionDayLabel(s)),
          date: "",
          sport: normalizeRepairSport(s.sport),
          title: s.title || s.sport || "Séance",
          details: s.details || "",
          min: positive(s.durationMin) ? s.durationMin : null,
          race: isRaceDaySession(s),
          priority: "",
          key: s.isKeySession === true,
          targets: unique(s.zones ?? []),
        }));
      weeks.push({ n, theme: week.theme || week.phase || "", entries });
    });
  }
  const bySport = new Map<string, number>();
  for (const e of weeks.flatMap((w) => w.entries)) {
    if (!e.race) bySport.set(e.sport, (bySport.get(e.sport) || 0) + (e.min ?? 0));
  }
  const disciplines = [...bySport.keys()].sort((a, b) => bySport.get(b)! - bySport.get(a)!);
  const title = "template" in source ? source.template.name : source.plan.title;
  const origin = "template" in source ? "Modèle Nolio" : source.origin;
  const missingSteps = "template" in source ? source.stepsMissing : 0;
  const review =
    "plan" in source &&
    (source.origin === "DET" ||
      !!source.plan.finalValidationIssues?.some((i) => i.severity === "error") ||
      !!source.plan.catalogIdIssues?.length);
  return { weeks, disciplines, title, origin, missingSteps, review };
}

export type SheetInput = ReturnType<typeof readSheetSource>;
export const sportName = (id: string) => sports[id] ?? id;
export const longest = (entries: Entry[]) =>
  entries.filter((s) => s.min != null).sort((a, b) => b.min! - a.min!)[0];
const special =
  /(?:\btest\b|contrôle|répétition|enchaînement|transition|simulation|allure spécifique|calibrage|reconnaissance)/i;
export function makeSheet(input: SheetInput, options: SheetOptions) {
  const { focus, start, from, to } = options;
  const weeks = input.weeks
    .filter((w) => w.n >= from && w.n <= to)
    .map((w) => {
      const entries = w.entries
        .map((s) => ({ ...s, date: dateAt(start, w.n, s.day) }))
        .sort((a, b) => a.day - b.day);
      const training = entries.filter((s) => !s.race);
      const races = entries.filter((s) => s.race);
      const selected = training.filter((s) => s.sport === focus);
      const main = longest(selected);
      const key =
        selected.find((s) => s.key) ??
        main ??
        selected.find((s) => special.test(s.title)) ??
        selected[0] ??
        training.find((s) => s.key || special.test(s.title)) ??
        longest(training) ??
        training[0];
      // One representative session per week, plus all races and same-day brick partners.
      const highlights = entries.filter(
        (s) =>
          s.race ||
          (options.selectedKeys
            ? options.selectedKeys.has(s.id)
            : s === key ||
              s === main ||
              (key &&
                key.day >= 0 &&
                s.day === key.day &&
                [s, key].some((e) => /transition|enchaînement|brick/i.test(e.title)) &&
                ["run", "bike"].includes(s.sport))),
      );
      return {
        n: w.n,
        theme: w.theme,
        start: dateAt(start, w.n),
        training,
        races,
        selected,
        highlights,
        total: sum(training),
        volume: sum(selected),
        longest: Math.round(main?.min ?? 0),
        missing: training.filter((s) => s.min == null).length,
        partial: selected.some((s) => s.min == null),
      };
    });
  const training = weeks.flatMap((w) => w.training);
  const races = weeks.flatMap((w) => w.races);
  const peak = [...weeks].sort((a, b) => b.volume - a.volume)[0];
  const focusSessions = weeks.flatMap((w) => w.selected);
  const long = longest(focusSessions);
  const missing = weeks.reduce((acc, w) => acc + w.missing, 0);
  const highlights = weeks.flatMap((w) => w.highlights);
  const targets = new Map<string, Entry>();
  for (const s of [...highlights, ...training]) {
    if (s.race || !s.targets.length) continue;
    const k = s.sport + "/" + s.targets.join("/");
    if (!targets.has(k)) targets.set(k, s);
  }
  // Lead with representative effort ranges for the selected sport, then show other sports when present.
  const sorted = [...targets.values()].sort(
    (a, b) =>
      Number(b.sport === focus) - Number(a.sport === focus) ||
      Number(b.targets.some((t) => !t.startsWith("RPE"))) - Number(a.targets.some((t) => !t.startsWith("RPE"))),
  );
  const lead = sorted.filter((e) => e.sport === focus).slice(0, 3);
  const sportsShown = new Set(lead.map((e) => e.sport));
  const sortedTargets = [...lead];
  for (const entry of sorted)
    if (!sportsShown.has(entry.sport)) {
      sortedTargets.push(entry);
      sportsShown.add(entry.sport);
    }
  sortedTargets.push(...sorted.filter((e) => !sortedTargets.includes(e)));
  return {
    ...input,
    ...options,
    weeks,
    training,
    races,
    peak,
    long,
    missing,
    highlights,
    targets: sortedTargets,
    last: weeks.length ? dateAt(start, weeks[weeks.length - 1].n, 6) : "",
    focusCount: focusSessions.length,
  };
}
export type CoachSheet = ReturnType<typeof makeSheet>;
