/**
 * Vue d'ensemble d'un modèle de plan Nolio (09/12/2026) : charge par semaine, chantiers par
 * bloc et limiteurs travaillés. Lecture seule, pour le coach.
 *
 * - Domaines d'intensité (modéré / lourd / sévère, Poole & Jones) : chaque pas du déroulé Nolio
 *   est placé sur la grille TFCL de l'athlète (premier seuil, seuil critique) à partir de sa
 *   cible (% VMA, % FC max, % FTP). Sans déroulé exploitable, la séance garde le classement
 *   par son texte (même règle que la ligne du temps). Rien n'est extrapolé : ce qui ne se
 *   place pas reste « non classé ».
 * - Charge : RPE de séance × minutes (Foster 2001), en unités arbitraires (UA).
 * - Limiteurs : ceux du diagnostic TFCL (même classement que le Brief IA). Une séance « travaille »
 *   un limiteur selon une règle explicite et affichée (`LIMITER_RULES`), jamais par avis.
 */
import type { ParsedSession } from "@/lib/aiPlanParser";
import { ANCHOR_SOURCE_LABELS, anchoredBikeGrid, anchoredRunGrid, type AnchoredGrid } from "@/lib/zones/anchoredZoneGrid";
import { getEffectiveRefs, getEffectiveSnapshot } from "@/lib/effectiveRefs";
import type { DbAthlete, DbSnapshot } from "@/hooks/useCloudData";
import { classifySession } from "@/lib/plan/timeline/planTimeline";
import { extractLimiterKeywords } from "@/lib/plan/limiterKeywords";
import { fieldTestDates } from "@/lib/diagnostic/daySnapshot";
import { NOLIO_RUN_CS_METRIC, readRunningCriticalSpeed } from "@/lib/criticalSpeedVma";
import { bikeZoneFromText, splitWeekNote, type TemplateContent, type TemplateCycle, type TemplateSession, type WorkoutPart } from "@/lib/nolioPlan/templateToPlan";

export type Domain = "moderate" | "heavy" | "severe";
export const DOMAIN_TEXT: Record<Domain | "strength" | "unclassified", string> = {
  moderate: "Modéré (sous le 1er seuil)",
  heavy: "Lourd (1er seuil → seuil critique)",
  severe: "Sévère (au-dessus du seuil critique)",
  strength: "Force",
  unclassified: "Non classé",
};

export interface OverviewRefs {
  /** Grilles TFCL de l'athlète (null si le bilan ne permet pas de les calculer). */
  run: AnchoredGrid | null;
  bike: AnchoredGrid | null;
  /** Valeurs auxquelles se rapportent les % des cibles Nolio. */
  vma: number | null;
  ftp: number | null;
  fcMax: number | null;
  /** Vitesse critique course (km/h) pour les cibles en % de « VITESSECRITIQUERUNNING ». */
  cs?: number | null;
}

export interface SessionLoad {
  week: number; day: number; name: string; sport: TemplateSession["sport"];
  minutes: number; rpe: number | null;
  /** RPE × minutes ; null sans RPE ou sans durée. */
  foster: number | null;
  domains: Record<Domain, number>;
  unclassified: number;
  /** « structure » : minutes calculées depuis les cibles du déroulé ; « texte » : séance entière classée par son texte. */
  source: "structure" | "texte" | "force";
  text: string;
}

const mid = (p: WorkoutPart) => (p.lo != null && p.hi != null ? (p.lo + p.hi) / 2 : p.lo ?? p.hi);
const zoneDomain = (id: string): Domain => (/^Z[12]$/.test(id) ? "moderate" : /^Z(6|7)/.test(id) ? "severe" : "heavy");
function bySpeed(grid: AnchoredGrid, v: number): Domain {
  return v < grid.firstThreshold ? "moderate" : v < grid.critical ? "heavy" : "severe";
}

/** Domaine et minutes d'une part du déroulé, ou null si elle ne se place pas sur la grille. */
export function partDomain(p: WorkoutPart, sport: TemplateSession["sport"], r: OverviewRefs): { domain: Domain; minutes: number } | null {
  const pct = mid(p);
  const grid = sport === "bike" ? r.bike : sport === "run" ? r.run : null;
  let domain: Domain | null = null;
  let speed: number | null = null; // km/h, pour convertir une distance en minutes (course)
  if (pct != null && p.metric === "VMA" && sport === "run" && grid && r.vma) {
    speed = (pct / 100) * r.vma;
    domain = bySpeed(grid, speed);
  } else if (pct != null && p.metric === NOLIO_RUN_CS_METRIC && sport === "run" && grid && r.cs) {
    // % de vitesse : 100 % = allure VC (même convention que la CSS en natation).
    speed = (pct / 100) * r.cs;
    domain = bySpeed(grid, speed);
  } else if (pct != null && p.metric === "FTP" && sport === "bike" && grid && r.ftp) {
    domain = bySpeed(grid, (pct / 100) * r.ftp);
  } else if (pct != null && p.metric === "FCMAX" && grid && r.fcMax) {
    const bpm = (pct / 100) * r.fcMax;
    const z = grid.zones.find(z => z.hr && bpm >= z.hr[0] && bpm <= z.hr[1]) ?? (grid.zones.filter(z => z.hr && bpm > z.hr[1]).pop() ?? null);
    if (z) {
      domain = zoneDomain(z.id);
      if (sport === "run" && z.max != null) speed = (z.min + z.max) / 2;
    }
  } else if (pct != null && p.metric === "RPE") {
    domain = pct <= 4 ? "moderate" : pct <= 7 ? "heavy" : "severe";
  }
  if (p.rest) domain = "moderate";
  if (!domain) return null;
  const minutes = p.sec / 60 + (p.m > 0 && speed ? p.m / 1000 / speed * 60 : 0);
  if (p.m > 0 && !speed && p.sec === 0) return null;
  return { domain, minutes };
}

const isEndurance = (s: TemplateSession) => s.sport === "run" || s.sport === "bike" || s.sport === "swim";

export function sessionLoad(s: TemplateSession, r: OverviewRefs): SessionLoad {
  const minutes = s.durationSec && s.durationSec > 0 ? s.durationSec / 60 : 0;
  const text = `${s.name} ${splitWeekNote(s.description).details}`;
  const base = { week: s.week, day: s.day, name: s.name, sport: s.sport, minutes, rpe: s.rpe, foster: s.rpe && minutes ? Math.round(s.rpe * minutes) : null, text };
  const domains: Record<Domain, number> = { moderate: 0, heavy: 0, severe: 0 };
  if (s.sport === "strength") return { ...base, domains, unclassified: 0, source: "force" };
  let placed = 0;
  for (const p of s.parts ?? []) {
    const d = partDomain(p, s.sport, r);
    if (!d) continue;
    domains[d.domain] += d.minutes;
    placed += d.minutes;
  }
  if (placed > 0 && (minutes === 0 || placed >= minutes * 0.5)) {
    return { ...base, minutes: minutes || placed, domains, unclassified: Math.max(0, minutes - placed), source: "structure" };
  }
  const pseudo = { sport: s.sport, title: s.name, details: splitWeekNote(s.description).details, ...(s.sport === "bike" && bikeZoneFromText(text) ? { zones: [bikeZoneFromText(text)!] } : {}) } as unknown as ParsedSession;
  const d = classifySession(pseudo);
  const out: Record<Domain, number> = { moderate: 0, heavy: 0, severe: 0 };
  if (d === "moderate" || d === "heavy" || d === "severe") out[d] = minutes;
  return { ...base, domains: out, unclassified: d === "moderate" || d === "heavy" || d === "severe" ? 0 : minutes, source: "texte" };
}

export interface WeekOverview {
  week: number;
  block: string | null;
  /** Thème de la semaine (« Cette semaine · … » des séances), s'il y en a un. */
  theme: string | null;
  enduranceMin: number;
  strengthMin: number;
  strengthSessions: number;
  domains: Record<Domain, number>;
  unclassified: number;
  foster: number;
  /** Hausse du volume d'endurance par rapport à la plus grosse des 3 semaines précédentes (%), si > 0. */
  rise: number | null;
  /** Semaine allégée : volume ≥ 25 % sous la moyenne des 3 précédentes. */
  lighter: boolean;
  race: string | null;
  notes: string[];
  sessions: SessionLoad[];
}

export interface BlockOverview {
  name: string; description: string; start: number; end: number;
  avgEnduranceMin: number;
  /** Part du temps classé passé en lourd / sévère (0–1). */
  heavyShare: number; severeShare: number;
  strengthSessions: number;
  /** Séances de qualité du bloc (≥ 10 min en lourd ou ≥ 4 min en sévère), dans l'ordre. */
  quality: { week: number; name: string }[];
  notes: { week: number; text: string }[];
}

export interface LimiterInput { metric: string; status: "limiting" | "acceptable" | "optimal" | "unknown" }
export interface LimiterOverview {
  rank: number; metric: string; status: LimiterInput["status"];
  /** Règle de comptage, en clair. */
  rule: string;
  perWeek: number[];
  sessions: { week: number; name: string }[];
  /** Blocs dont la description Nolio nomme ce limiteur. */
  namedIn: string[];
}

export interface PlanOverview {
  weeks: WeekOverview[];
  blocks: BlockOverview[];
  limiters: LimiterOverview[];
  /** Part des minutes d'endurance placées depuis le déroulé (0–1). */
  structuredShare: number;
}

interface LimiterRule { test: RegExp; rule: string; works: (s: SessionLoad) => boolean; name: RegExp }
const severe = (s: SessionLoad) => s.domains.severe >= 4;
const heavyMin = (s: SessionLoad, n: number) => s.domains.heavy >= n;
const ECONOMY = /lignes? droites?|gammes|éducatifs?|educatifs?|côtes?|cotes?|foulée|cadence|strides?/i;

/** Règles de comptage des limiteurs, de la plus spécifique à la plus générale. */
export const LIMITER_RULES: LimiterRule[] = [
  { test: /vlamax/i, name: /vlamax/i, rule: "séance d'endurance avec ≥ 45 min en modéré sans travail sévère, ou ≥ 20 min en lourd sous le seuil critique",
    works: s => s.sport !== "strength" && ((s.domains.moderate >= 45 && !severe(s)) || heavyMin(s, 20)) },
  { test: /^vma|vo2/i, name: /\bvma\b|vo2|vo₂/i, rule: "≥ 4 min au-dessus du seuil critique dans la séance (lignes droites exclues)",
    works: s => s.sport !== "strength" && severe(s) },
  { test: /ftp/i, name: /\bftp\b|seuil vélo|puissance/i, rule: "séance vélo avec ≥ 10 min en lourd ou ≥ 4 min en sévère",
    works: s => s.sport === "bike" && (heavyMin(s, 10) || severe(s)) },
  { test: /^w'|w′|capacité anaérobie/i, name: /\bw['′]|anaérobie|sprint/i, rule: "≥ 4 min au-dessus du seuil critique, ou sprints",
    works: s => s.sport !== "strength" && (severe(s) || /sprint|pmax/i.test(s.text)) },
  { test: /vitesse critique/i, name: /vitesse critique|\bvc\b|seuil|sous-seuil/i, rule: "séance course avec ≥ 20 min en lourd (entre le 1er seuil et la vitesse critique)",
    works: s => s.sport === "run" && heavyMin(s, 20) },
  { test: /tte/i, name: /\btte\b|seuil|sous-seuil/i, rule: "≥ 20 min en lourd dans la séance (seuil, sous-seuil, tempo)",
    works: s => s.sport !== "strength" && heavyMin(s, 20) },
  { test: /durabilit/i, name: /durabilit|sortie longue|longue/i, rule: "séance d'endurance de ≥ 90 min (vélo ≥ 150 min)",
    works: s => (s.sport === "run" || s.sport === "swim") ? s.minutes >= 90 : s.sport === "bike" ? s.minutes >= 150 : false },
  { test: /fatmax/i, name: /fatmax|lipid/i, rule: "≥ 75 min en modéré dans la séance",
    works: s => s.sport !== "strength" && s.domains.moderate >= 75 },
  { test: /économie|economie/i, name: /économie|economie|foulée/i, rule: "lignes droites, gammes, éducatifs ou côtes dans la séance, ou séance de force",
    works: s => s.sport === "strength" || (s.sport === "run" && ECONOMY.test(s.text)) },
];

function ruleFor(metric: string): LimiterRule {
  const known = LIMITER_RULES.find(r => r.test.test(metric));
  if (known) return known;
  const kw = extractLimiterKeywords(metric);
  return { test: /.*/, name: new RegExp(kw.map(k => k.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|") || "$^", "i"), rule: `mots-clés dans le texte de la séance : ${kw.slice(0, 5).join(", ")}`,
    works: s => kw.some(k => s.text.toLowerCase().includes(k)) };
}

const cycleFor = (cycles: TemplateCycle[], week: number) => cycles.find(c => week >= c.week && week <= c.endWeek) ?? null;

export function buildPlanOverview(t: TemplateContent, refs: OverviewRefs, limiters: LimiterInput[] = []): PlanOverview {
  const last = Math.max(t.nbWeeks, ...t.sessions.map(s => s.week), 0);
  const loads = t.sessions.filter(s => s.kind === "training").map(s => sessionLoad(s, refs));
  const weeks: WeekOverview[] = [];
  for (let n = 1; n <= last; n++) {
    const ss = loads.filter(l => l.week === n).sort((a, b) => a.day - b.day);
    const end = ss.filter(l => isEndurance({ sport: l.sport } as TemplateSession));
    const domains: Record<Domain, number> = { moderate: 0, heavy: 0, severe: 0 };
    for (const l of end) for (const k of Object.keys(domains) as Domain[]) domains[k] += l.domains[k];
    const race = t.sessions.find(s => s.kind === "competition" && s.week === n);
    weeks.push({
      week: n, block: cycleFor(t.cycles, n)?.name ?? null,
      theme: t.sessions.filter(s => s.week === n).map(s => splitWeekNote(s.description).theme).find(Boolean) ?? null,
      enduranceMin: end.reduce((a, l) => a + l.minutes, 0),
      strengthMin: ss.filter(l => l.sport === "strength").reduce((a, l) => a + l.minutes, 0),
      strengthSessions: ss.filter(l => l.sport === "strength").length,
      domains, unclassified: end.reduce((a, l) => a + l.unclassified, 0),
      foster: ss.reduce((a, l) => a + (l.foster ?? 0), 0),
      rise: null, lighter: false, race: race?.name ?? null,
      notes: t.notes.filter(x => x.week === n).map(x => x.text),
      sessions: ss,
    });
  }
  weeks.forEach((w, i) => {
    const prev = weeks.slice(Math.max(0, i - 3), i).map(p => p.enduranceMin).filter(v => v > 0);
    if (!prev.length || w.enduranceMin <= 0) return;
    const peak = Math.max(...prev);
    w.rise = w.enduranceMin > peak ? Math.round((w.enduranceMin / peak - 1) * 100) : null;
    if (prev.length === 3) w.lighter = w.enduranceMin <= (prev.reduce((a, b) => a + b, 0) / 3) * 0.75;
  });

  const cycles = t.cycles.length ? t.cycles : [{ name: "Plan", description: "", week: 1, day: 1, endWeek: last, endDay: 7 }];
  const blocks: BlockOverview[] = cycles.map(c => {
    const ws = weeks.filter(w => w.week >= c.week && w.week <= c.endWeek);
    const sum = (k: Domain) => ws.reduce((a, w) => a + w.domains[k], 0);
    const classified = sum("moderate") + sum("heavy") + sum("severe");
    return {
      name: c.name, description: c.description, start: c.week, end: c.endWeek,
      avgEnduranceMin: ws.length ? ws.reduce((a, w) => a + w.enduranceMin, 0) / ws.length : 0,
      heavyShare: classified ? sum("heavy") / classified : 0,
      severeShare: classified ? sum("severe") / classified : 0,
      strengthSessions: ws.reduce((a, w) => a + w.strengthSessions, 0),
      quality: ws.flatMap(w => w.sessions.filter(l => l.sport !== "strength" && (heavyMin(l, 10) || severe(l))).map(l => ({ week: l.week, name: l.name }))),
      notes: t.notes.filter(x => x.week >= c.week && x.week <= c.endWeek).map(x => ({ week: x.week, text: x.text })),
    };
  });

  const out: LimiterOverview[] = limiters.map((l, i) => {
    const r = ruleFor(l.metric);
    const worked = loads.filter(r.works);
    return {
      rank: i + 1, metric: l.metric, status: l.status, rule: r.rule,
      perWeek: weeks.map(w => worked.filter(s => s.week === w.week).length),
      sessions: worked.map(s => ({ week: s.week, name: s.name })),
      namedIn: cycles.filter(c => r.name.test(`${c.name} ${c.description}`)).map(c => c.name),
    };
  });

  const endurance = loads.filter(l => l.sport !== "strength");
  const total = endurance.reduce((a, l) => a + l.minutes, 0);
  const structured = endurance.filter(l => l.source === "structure").reduce((a, l) => a + l.minutes, 0);
  return { weeks, blocks, limiters: out, structuredShare: total ? structured / total : 0 };
}

/** « S5–S8, S13 » à partir des semaines où un limiteur est travaillé. */
export function weekRanges(perWeek: number[]): string {
  const ranges: string[] = [];
  let a = -1;
  perWeek.forEach((n, i) => {
    if (n > 0 && a < 0) a = i;
    if ((n === 0 || i === perWeek.length - 1) && a >= 0) {
      const b = n > 0 ? i : i - 1;
      ranges.push(a === b ? `S${a + 1}` : `S${a + 1}–S${b + 1}`);
      a = -1;
    }
  });
  return ranges.join(", ");
}

/**
 * Repères de l'athlète pour placer les cibles Nolio (mêmes valeurs effectives et même grille
 * que la carte des zones Garmin), avec une phrase qui dit d'où viennent les domaines.
 */
export function overviewRefsFor(athlete: DbAthlete | null, snapshots: DbSnapshot[], ambition: string | null): { refs: OverviewRefs; note: string } {
  const snap = getEffectiveSnapshot(athlete, snapshots);
  const eff = getEffectiveRefs(athlete, snapshots);
  const fcMax = eff.fcMax ?? null, vma = eff.vma ?? snap?.vma ?? null, ftp = eff.ftp ?? snap?.ftp ?? null;
  const runCs = snap && readRunningCriticalSpeed(snap.critical_metrics, vma, fieldTestDates(snap).vma ?? snap.date, undefined,
    (snap.field_sources as { vma?: { source?: string } } | null)?.vma?.source);
  const cs = runCs?.usable ? runCs.csKmh : null;
  if (!snap) return { refs: { run: null, bike: null, vma, ftp, fcMax, cs }, note: "Pas de bilan de référence : domaines d'après le texte des séances." };
  const input = { ...snap, ftp, vma, fc_max: fcMax, weight_kg: eff.weightKg ?? snap.weight_kg };
  const opts = { ambition, fcMax };
  const run = anchoredRunGrid(input, opts), bike = anchoredBikeGrid(input, opts);
  const parts: string[] = [];
  if (run) parts.push(`course : 1er seuil ${run.firstThreshold.toFixed(1)} km/h, seuil critique ${run.critical.toFixed(1)} km/h (${ANCHOR_SOURCE_LABELS[run.source].toLowerCase()})${vma ? `, VMA ${vma} km/h` : ""}${cs ? `, VC ${cs.toFixed(1)} km/h` : ""}`);
  if (bike) parts.push(`vélo : 1er seuil ${Math.round(bike.firstThreshold)} W, seuil critique ${Math.round(bike.critical)} W`);
  return {
    refs: { run, bike, vma, ftp, fcMax, cs },
    note: parts.length ? `Grille TFCL de l'athlète — ${parts.join(" ; ")}.` : "Grille TFCL incomplète : domaines d'après le texte des séances.",
  };
}
