import { declaredObjective, NO_OBJECTIVE_LABEL, NO_OBJECTIVE_EXPLANATION } from "@/lib/declaredObjective";
import { unassignedObjectiveFacts } from "@/lib/unassignedObjectiveProfile";
/**
 * BRIEF IA — dossier de prescription à confier à une IA connectée à Nolio (07/12/2026).
 *
 * Une question : qu'est-ce qu'une IA doit savoir pour écrire un plan digne du coach ?
 * Le brief rassemble les données TFCL (bilan de référence, grille de zones ancrée,
 * repères de course de la carte de course, limiteurs du diagnostic) en huit sections,
 * puis le coach complète ce qui manque. Règles :
 * - Les valeurs TFCL font foi ; une saisie du coach remplace toujours la valeur calculée.
 * - Aucune valeur inventée : une donnée absente reste « À compléter ».
 * - Lecture seule : rien ici ne modifie le bilan, les limiteurs ni le moteur de plans.
 */
import type { Json } from "@/integrations/supabase/types";
import type { EffectiveRefs } from "@/lib/effectiveRefs";
import type { DbSnapshot } from "@/hooks/useCloudData";
import { anchoredBikeGrid, anchoredRunGrid, ANCHOR_SOURCE_LABELS, type AnchoredGrid } from "@/lib/zones/anchoredZoneGrid";
import { readThresholdOrigin, THRESHOLD_ORIGIN_OPTIONS, isMeasuredOrigin, type ThresholdField } from "@/lib/zones/thresholdOrigin";
import { fieldTestDates } from "@/lib/diagnostic/daySnapshot";
import { buildRaceCard, isTriathlon, raceKindFromObjective, RACE_LABEL, type RaceCardAthlete, type RaceKind } from "@/lib/raceSimulation/raceCard";
import { AMBITION_DEFINITIONS, normalizeAmbitionLevel } from "@/types/ambitionLevel";
import { getVlamaxTarget } from "@/lib/v2/vlamaxTargets";
import { racePriority, type RacePriority } from "@/lib/races/racePriority";
import { referencePace } from "@/lib/criticalMetrics";
import { csEquivalences, NOLIO_RUN_CS_METRIC, readRunningCriticalSpeed } from "@/lib/criticalSpeedVma";

// ─── Types ──────────────────────────────────────────────────────────────────

/** tfcl = calculé par TFCL · nolio = lu dans Nolio · estimate = estimation (montre, modèle) · coach = saisi par le coach · default = valeur par défaut du brief · missing = à compléter. */
export type BriefSource = "tfcl" | "nolio" | "estimate" | "coach" | "default" | "missing";

export interface BriefField {
  key: string;
  label: string;
  value: string | null;
  source: BriefSource;
  /** Provenance, date ou consigne affichée sous la valeur. */
  detail: string | null;
  /** Valeur calculée par TFCL (pour revenir en arrière après une saisie). */
  auto: string | null;
  required: boolean;
  multiline?: boolean;
  placeholder?: string;
}

export interface BriefText {
  key: BriefTextKey;
  value: string | null;
  auto: string | null;
  source: BriefSource;
  required: boolean;
}
export type BriefTextKey = "situation" | "limiters" | "rules";

export interface BriefLimiter {
  metric: string;
  status: "limiting" | "acceptable" | "optimal" | "unknown";
  value: number | null;
  target: number | null;
  note?: string | null;
}

export interface BriefZoneTable {
  sport: "bike" | "run";
  title: string;
  source: string;
  measured: boolean;
  rows: { zone: string; range: string; hr: string | null }[];
  alerts: string[];
}

/**
 * Vitesse critique course de l'athlète (test ou records Nolio, non écartée par le coach). Utilisable :
 * les séances course du tempo à la VMA s'écrivent en % de « VITESSECRITIQUERUNNING ».
 */
export interface BriefCriticalSpeed {
  kmh: number;
  pace: string;
  ratioPct: number;
  status: "confirmed" | "estimate";
  date: string | null;
  usable: boolean;
  blocking: string[];
  equivalences: { vma: number; cs: number }[];
}

export interface BriefRaceTarget { segment: string; target: string; time: string | null; carbs: string | null; carbsWhy: string | null }

/** Bilan des glucides de la carte de course (même calcul que la simulation, `raceFuel`). */
export interface BriefFuel {
  /** individual = dépense calculée à la cible ; guideline = repère général (VO₂max ou VLamax manquante). */
  method: "individual" | "guideline";
  glycogenG: number | null;
  needG: number | null;
  supplyG: number | null;
  warning: string | null;
  notes: string[];
}

/** Choix du coach : garder du vélo et/ou de la natation pendant un cycle 100 % course à pied. */
export interface AiBriefCrossTraining { velo: boolean; natation: boolean }

/**
 * Maintien croisé pendant un cycle course (mêmes cases et mêmes défauts que la page
 * de configuration des plans IA) : vélo coché par défaut, natation cochée par défaut
 * seulement quand le cycle course précède un triathlon (ex. Marathon puis Ironman).
 */
export interface BriefCrossTraining extends AiBriefCrossTraining {
  /** Courses 100 % course à pied concernées, dans l'ordre des dates. */
  runRaces: string[];
  /** Cycle course avant un triathlon : maintien réel plutôt que simple récupération. */
  beforeTriathlon: boolean;
  source: "coach" | "default";
}

export interface AiBrief {
  athleteName: string;
  objectiveMissing?: boolean;
  generatedAt: string;
  raceKind: RaceKind | null;
  frame: BriefField[];
  references: BriefField[];
  zones: BriefZoneTable[];
  raceTargets: BriefRaceTarget[];
  raceTargetsMissing: string[];
  /** Null sans carte de course (objectif ou données manquants). */
  fuel: BriefFuel | null;
  situation: BriefText;
  limiters: BriefText;
  rules: BriefText;
  /** Null quand le plan ne contient aucun cycle 100 % course à pied. */
  crossTraining: BriefCrossTraining | null;
  /** Null sans vitesse critique course (ou sans VMA). */
  criticalSpeed: BriefCriticalSpeed | null;
  coachNotes: string | null;
  completeness: { filled: number; total: number; missing: string[] };
}

export interface AiBriefNolioReading {
  /** Athlète Nolio lu (usr_…), choisi par le coach. */
  athlete: string;
  text: string;
  from: string;
  to: string;
  readAt: string;
}

export interface AiBriefOverrides {
  fields?: Record<string, string>;
  texts?: Partial<Record<BriefTextKey, string>>;
  notes?: string;
  /** Dernière lecture Nolio : texte de la situation actuelle (remplacé par la saisie du coach s'il y en a une). */
  nolio?: AiBriefNolioReading;
  /** Maintien vélo / natation pendant le cycle course, coché par le coach. */
  crossTraining?: AiBriefCrossTraining;
  updatedAt?: string;
}

export interface AiBriefRaceGoal { id?: string | null; race_type: string; race_name: string | null; race_date: string; race_format?: string | null }

export interface AiBriefInput {
  athleteName: string;
  athlete: { goal?: string | null; sex?: string | null; birth_date?: string | null; refs?: unknown };
  refs: EffectiveRefs;
  snapshot: DbSnapshot | null;
  raceGoals: AiBriefRaceGoal[];
  /** Limiteurs classés (ordre du diagnostic, ou ordre validé par le coach). */
  limiters: BriefLimiter[];
  /**
   * Politique de sprint calculée par le moteur de plans (`resolveSprintPolicy`) :
   * la même règle donne les interdictions du plan IA et la conséquence du limiteur VLamax ici.
   */
  sprintPolicy?: "ban" | "allowed" | "none";
  /** Données de la carte de course (même lecture que la simulation). */
  raceAthlete: RaceCardAthlete | null;
  today: string;
}

// ─── Formatage ──────────────────────────────────────────────────────────────

const positive = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;
const frDate = (iso: string | null | undefined) => iso ? iso.slice(0, 10).split("-").reverse().join("/") : null;
const frNum = (n: number, digits = 0) => n.toLocaleString("fr-FR", { minimumFractionDigits: digits, maximumFractionDigits: digits });
const frShort = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });
export function formatMinSec(totalSec: number): string {
  const s = Math.round(totalSec);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
export function formatClock(totalSec: number): string {
  const s = Math.round(totalSec);
  const h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
}
const fmtMinutes = (min: number) => { const t = Math.round(min); const h = Math.floor(t / 60); return h ? `${h} h ${String(t % 60).padStart(2, "0")}` : `${t} min`; };

// ─── Stockage des saisies du coach (athletes.refs.aiBrief) ───────────────────

const obj = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const TEXT_KEYS: BriefTextKey[] = ["situation", "limiters", "rules"];

export function readAiBriefOverrides(refs: unknown): AiBriefOverrides {
  const raw = obj(obj(refs).aiBrief);
  const fields: Record<string, string> = {};
  for (const [k, v] of Object.entries(obj(raw.fields))) if (typeof v === "string" && v.trim()) fields[k] = v;
  const texts: Partial<Record<BriefTextKey, string>> = {};
  for (const k of TEXT_KEYS) { const v = obj(raw.texts)[k]; if (typeof v === "string" && v.trim()) texts[k] = v; }
  const n = obj(raw.nolio);
  const nolio = typeof n.athlete === "string" && /^usr_[A-Za-z0-9_-]+$/.test(n.athlete) && typeof n.text === "string" && n.text.trim()
    && typeof n.from === "string" && typeof n.to === "string" && typeof n.readAt === "string"
    ? { athlete: n.athlete, text: n.text, from: n.from, to: n.to, readAt: n.readAt } : undefined;
  const ct = obj(raw.crossTraining);
  const crossTraining = typeof ct.velo === "boolean" && typeof ct.natation === "boolean" ? { velo: ct.velo, natation: ct.natation } : undefined;
  return {
    fields, texts,
    notes: typeof raw.notes === "string" && raw.notes.trim() ? raw.notes : undefined,
    ...(nolio ? { nolio } : {}),
    ...(crossTraining ? { crossTraining } : {}),
    updatedAt: typeof raw.updatedAt === "string" ? raw.updatedAt : undefined,
  };
}

/** Nouvelles refs de l'athlète avec les saisies du brief ; toutes les autres clés sont conservées. */
export function withAiBriefOverrides(refs: unknown, overrides: AiBriefOverrides, now = new Date().toISOString()): Json {
  const clean = (r: Record<string, string> | undefined) => Object.fromEntries(Object.entries(r ?? {}).filter(([, v]) => typeof v === "string" && v.trim()));
  return {
    ...obj(refs),
    aiBrief: {
      fields: clean(overrides.fields),
      texts: clean(overrides.texts as Record<string, string>),
      ...(overrides.notes?.trim() ? { notes: overrides.notes } : {}),
      ...(overrides.nolio ? { nolio: { ...overrides.nolio } } : {}),
      ...(overrides.crossTraining ? { crossTraining: { velo: !!overrides.crossTraining.velo, natation: !!overrides.crossTraining.natation } } : {}),
      updatedAt: now,
    },
  } as unknown as Json;
}

// ─── Construction ───────────────────────────────────────────────────────────

/** Catégorie d'âge triathlon : âge au 31 décembre de l'année de course, par tranches de 5 ans. */
export function ageGroup(birthDate: string | null | undefined, sex: string | null | undefined, raceDate: string | null): string | null {
  if (!birthDate) return null;
  const year = Number((raceDate ?? new Date().toISOString()).slice(0, 4));
  const age = year - Number(birthDate.slice(0, 4));
  if (!Number.isFinite(age) || age < 10 || age > 100) return null;
  const low = age < 18 ? null : age < 25 ? 18 : Math.floor(age / 5) * 5;
  const letter = sex === "F" ? "F" : sex === "M" ? "M" : null;
  if (low == null || !letter) return null;
  return low === 18 ? `${letter}18–24` : `${letter}${low}–${low + 4}`;
}

const ORIGIN_LABEL = (field: ThresholdField, snapshot: DbSnapshot | null) => {
  const origin = readThresholdOrigin(snapshot?.field_sources, field);
  const label = origin ? THRESHOLD_ORIGIN_OPTIONS[field].find(o => o.value === origin)?.label ?? null : null;
  return { origin, label };
};

function field(key: string, label: string, auto: string | null, opts: { detail?: string | null; source?: BriefSource; required?: boolean; multiline?: boolean; placeholder?: string } = {}): BriefField {
  return { key, label, value: auto, auto, source: auto == null ? "missing" : opts.source ?? "tfcl", detail: opts.detail ?? null, required: opts.required ?? false, multiline: opts.multiline, placeholder: opts.placeholder };
}

function applyFieldOverride(f: BriefField, overrides: AiBriefOverrides): BriefField {
  const v = overrides.fields?.[f.key];
  return v?.trim() ? { ...f, value: v.trim(), source: "coach", detail: f.auto ? `Saisie du coach (TFCL : ${f.auto})` : "Saisie du coach" } : f;
}

/**
 * Course visée par le plan : la prochaine course A choisie par le coach (`refs.racePriorities`) ;
 * sans choix, la prochaine course du type de l'objectif principal, sinon la prochaine course datée.
 */
export function pickMainRace(goal: string | null | undefined, goals: AiBriefRaceGoal[], today: string, refs?: unknown): AiBriefRaceGoal | null {
  const upcoming = goals.filter(g => g.race_date >= today).sort((a, b) => a.race_date.localeCompare(b.race_date));
  if (refs !== undefined) {
    const firstA = upcoming.find(g => racePriority(g, refs, goal).priority === "A");
    if (firstA) return firstA;
  }
  const mainKind = raceKindFromObjective(goal).kind;
  return upcoming.find(g => mainKind && raceKindFromObjective(g.race_type).kind === mainKind) ?? upcoming[0] ?? null;
}

const DISTANCES: Partial<Record<RaceKind, string>> = {
  IM: "3,8 km / 180 km / 42,2 km", "703": "1,9 km / 90 km / 21,1 km", Olympic: "1,5 km / 40 km / 10 km",
  Sprint: "0,75 km / 20 km / 5 km", Marathon: "42,2 km", Semi: "21,1 km", "10K": "10 km",
};

/** Courses à venir rangées par priorité (choix du coach, sinon A par la distance de l'objectif principal, sinon à classer). */
export function seasonRaces(input: Pick<AiBriefInput, "raceGoals" | "today" | "athlete">): Record<RacePriority, AiBriefRaceGoal[]> & { unclassified: AiBriefRaceGoal[]; defaultA: AiBriefRaceGoal[] } {
  const out = { A: [] as AiBriefRaceGoal[], B: [] as AiBriefRaceGoal[], C: [] as AiBriefRaceGoal[], unclassified: [] as AiBriefRaceGoal[], defaultA: [] as AiBriefRaceGoal[] };
  const upcoming = input.raceGoals.filter(g => g.race_date >= input.today).sort((a, b) => a.race_date.localeCompare(b.race_date));
  for (const g of upcoming) {
    const p = racePriority(g, input.athlete.refs, input.athlete.goal);
    if (!p.priority) out.unclassified.push(g);
    else { out[p.priority].push(g); if (p.priority === "A" && !p.explicit) out.defaultA.push(g); }
  }
  return out;
}

function buildFrame(input: AiBriefInput, mainRace: AiBriefRaceGoal | null, kind: RaceKind | null): BriefField[] {
  const { athlete } = input;
  const raceLabel = mainRace
    ? `${mainRace.race_name?.trim() || RACE_LABEL[raceKindFromObjective(mainRace.race_type).kind ?? "IM"] || mainRace.race_type} — ${frDate(mainRace.race_date)}${kind && DISTANCES[kind] ? ` (${DISTANCES[kind]})` : ""}${mainRace.race_format === "lcw_3day" ? ", format Long Course Weekend (3 jours)" : ""}`
    : null;
  const byPriority = seasonRaces(input);
  const named = (list: AiBriefRaceGoal[]) => list.map(g => `${g.race_name?.trim() || g.race_type} (${frDate(g.race_date)})`);
  const otherA = byPriority.A.filter(g => g !== mainRace);
  const defaultA = byPriority.defaultA.length > 0;
  const rawAmbition = obj(athlete.refs).ambition;
  const ambition = typeof rawAmbition === "string" && rawAmbition.trim() ? AMBITION_DEFINITIONS[normalizeAmbitionLevel(rawAmbition)]?.label ?? null : null;
  const group = ageGroup(athlete.birth_date, athlete.sex, mainRace?.race_date ?? null);
  return [
    field("race_a", "Course A visée", raceLabel, { required: true, detail: mainRace ? `Courses et objectifs de la fiche athlète${defaultA ? " · A par défaut (distance de l'objectif principal)" : ""}` : "Aucune course datée : ajoutez-la dans « Courses et objectifs »", placeholder: "Nom, date, distances" }),
    ...(otherA.length ? [field("races_a_next", "Autres objectifs A de la saison", named(otherA).join(" ; "), { detail: "Après la course A visée : récupération, puis nouveau cycle vers chacune" })] : []),
    field("goal_type", "Type d'objectif", "Performance maximale : allures et watts de course fixés par les tests et répétitions, jamais par un chrono visé", { source: "default", detail: "À changer si l'objectif est un temps cible ou de finir" }),
    field("ambition", "Niveau d'ambition", ambition, { detail: ambition ? "Profil de l'athlète" : null }),
    field("category", "Catégorie", group, { detail: group ? "Âge au 31 décembre de l'année de course" : "Date de naissance ou sexe manquant" }),
    field("races_b", "Courses B (préparation)", byPriority.B.length ? named(byPriority.B).join(" ; ") : null, { detail: byPriority.B.length ? "Quelques jours allégés avant ; test ou répétition" : null, placeholder: "Aucune, ou nom et date" }),
    field("races_c", "Courses C (entraînement)", byPriority.C.length ? named(byPriority.C).join(" ; ") : null, { detail: byPriority.C.length ? "Courues comme des séances : ni affûtage ni activation" : null, placeholder: "Aucune, ou nom et date" }),
    ...(byPriority.unclassified.length ? [field("races_todo", "Courses à classer (A, B ou C)", null, { required: true, detail: `${named(byPriority.unclassified).join(" ; ")} : choisir la priorité dans « Courses et objectifs »`, placeholder: "Priorité à choisir pour chaque course" })] : []),
    field("hours", "Heures disponibles par semaine", null, { required: true, placeholder: "Ex. 8 à 12 h, jours longs possibles le week-end" }),
    field("max_volume", "Volume maximal accepté", null, { required: true, placeholder: "Ex. 15 h en semaine de pic" }),
    field("sessions", "Séances par semaine", null, { required: true, placeholder: "Ex. course 4, vélo 2 (cool), natation 0, force 2" }),
    field("fixed_slots", "Créneaux fixes", null, { multiline: true, placeholder: "Ex. mardi 18:30 piste (séances en mètres), mercredi soir indoor cycling, samedi sortie club" }),
    field("rest_days", "Jours de repos", null, { required: true, placeholder: "Ex. lundi" }),
    field("equipment", "Matériel", null, { required: true, placeholder: "Capteur de puissance, home trainer, piscine 25/50 m, montre…" }),
    field("strength", "Force", null, { placeholder: "Studio, salle, maison ; expérience en musculation" }),
    field("constraints", "Contraintes", null, { multiline: true, placeholder: "Travail, voyages, famille, blessures passées…" }),
  ];
}

export function briefCriticalSpeed(input: Pick<AiBriefInput, "snapshot" | "refs"> & Partial<Pick<AiBriefInput, "today">>): BriefCriticalSpeed | null {
  const snap = input.snapshot;
  if (!snap) return null;
  const r = readRunningCriticalSpeed(snap.critical_metrics, input.refs.vma, fieldTestDates(snap).vma ?? snap.date ?? null, input.today, String(obj(obj(snap.field_sources).vma).source ?? ""));
  if (!r) return null;
  return { kmh: r.csKmh, pace: formatMinSec(3600 / r.csKmh), ratioPct: r.ratioPct, status: r.status, date: frDate(r.latestEffortDate),
    usable: r.usable, blocking: r.blocking, equivalences: csEquivalences(r.ratioPct) };
}

/** Consigne de séance course quand l'athlète a une VC (section 2 du brief). */
export function criticalSpeedRuleLines(cs: BriefCriticalSpeed): string[] {
  if (!cs.usable) return [`Vitesse critique connue mais non utilisée pour les séances : ${cs.blocking.join(" ")} Garder les cibles course en % VMA, % FC max ou zone Nolio.`];
  return [
    `Cet athlète a une vitesse critique (VC) de ${frNum(cs.kmh, 1)} km/h (${cs.pace}/km), soit ${frNum(cs.ratioPct, 1)} % de sa VMA${cs.status === "estimate" ? " (estimation, à confirmer au Track Day)" : ""}. Les séances course du tempo à la VMA s'écrivent en % de la métrique Nolio « ${NOLIO_RUN_CS_METRIC} » (100 % = allure VC) ; footings et sorties longues en % FC max ou en zone Nolio.`,
    `Avant d'appliquer le modèle, inscrire la VC dans Nolio (« ${NOLIO_RUN_CS_METRIC} » = ${cs.pace}/km, datée du jour). À la première séance enregistrée, vérifier dans le résumé Nolio que 95 % VC donne une allure plus lente que ${cs.pace}/km.`,
    `Une séance pensée en % VMA se convertit avec la table : ${cs.equivalences.map(e => `${e.vma} % VMA = ${frNum(e.cs, 0)} % VC`).join(" ; ")}. Au-dessus de 100 % VC, l'effort est dans le domaine sévère.`,
  ];
}

function buildReferences(input: AiBriefInput): BriefField[] {
  const { refs, snapshot, raceAthlete } = input;
  const snapDate = frDate(snapshot?.date);
  const testDates = fieldTestDates(snapshot);
  const dated = (key: string) => frDate(testDates[key]) ?? snapDate;
  const ftp = ORIGIN_LABEL("ftp", snapshot);
  const pace = ORIGIN_LABEL("pace_threshold_sec_per_km", snapshot);
  const vma = ORIGIN_LABEL("vma", snapshot);
  const originDetail = (o: { origin: string | null; label: string | null }, date: string | null) =>
    [o.label ?? "Provenance non renseignée", date ? `bilan du ${date}` : null].filter(Boolean).join(" · ");
  const sourceOf = (origin: ReturnType<typeof readThresholdOrigin>) => origin === "watch" || origin === "calculator" ? "estimate" : "tfcl";
  const out: BriefField[] = [];
  out.push(field("ftp", "FTP vélo", positive(refs.ftp) ? `${Math.round(refs.ftp)} W` : null, { required: true, source: sourceOf(ftp.origin), detail: positive(refs.ftp) ? originDetail(ftp, dated("ftp")) + (isMeasuredOrigin(ftp.origin) ? "" : " · à confirmer par un test") : null }));
  if (positive(refs.ftp) && positive(refs.weightKg)) out.push(field("ftp_kg", "FTP / kg", `${frNum(refs.ftp / refs.weightKg, 2)} W/kg`, { detail: "Calculé (FTP / poids)" }));
  out.push(field("css", "CSS natation", positive(refs.css) ? `${formatMinSec(refs.css)}/100 m` : null, { required: true, detail: positive(refs.css) ? `Bilan du ${dated("css") ?? "?"}` : null }));
  out.push(field("vma", "VMA", positive(refs.vma) ? `${frNum(refs.vma, 1)} km/h` : null, { required: true, source: sourceOf(vma.origin), detail: positive(refs.vma) ? originDetail(vma, dated("vma")) : null }));
  const paceSec = referencePace(snapshot, input.today);
  out.push(field("threshold_pace", "Allure seuil course", positive(paceSec) ? `${formatMinSec(paceSec)}/km` : null, { source: sourceOf(pace.origin), detail: positive(paceSec) ? originDetail(pace, dated("pace_threshold_sec_per_km")) : null }));
  const cs = briefCriticalSpeed(input);
  if (cs) out.push(field("cs_run", "Vitesse critique course", `${frNum(cs.kmh, 1)} km/h (${cs.pace}/km) · ${frNum(cs.ratioPct, 1)} % de la VMA`, {
    source: cs.status === "confirmed" ? "tfcl" : "estimate",
    detail: [cs.status === "confirmed" ? "Efforts validés par le coach" : "Estimation (records ou efforts non validés)", cs.date ? `efforts jusqu'au ${cs.date}` : null,
      cs.usable ? `séances en % ${NOLIO_RUN_CS_METRIC}` : `non utilisée : ${cs.blocking.join(" ")}`].filter(Boolean).join(" · "),
  }));
  out.push(field("fc_max", "FC max", positive(refs.fcMax) ? `${Math.round(refs.fcMax)} bpm` : null, { detail: positive(refs.fcMax) ? (refs.carriedFrom?.fcMax ? `Bilan du ${frDate(refs.carriedFrom.fcMax)}` : snapDate ? `Bilan du ${snapDate}` : null) : null }));
  out.push(field("weight", "Poids", positive(refs.weightKg) ? `${frNum(refs.weightKg, 1)} kg` : null, { required: true, detail: positive(refs.weightKg) ? (refs.carriedFrom?.weightKg ? `Bilan du ${frDate(refs.carriedFrom.weightKg)}` : snapDate ? `Bilan du ${snapDate}` : null) : null }));
  const vlaRun = raceAthlete?.vlamaxRun, vlaBike = raceAthlete?.vlamaxBike;
  if (vlaRun) out.push(field("vlamax_run", "VLamax course", `${frNum(vlaRun.value, 2)} mmol/L/s`, { source: vlaRun.measured ? "tfcl" : "estimate", detail: vlaRun.measured ? "Mesurée (labo ou mode Staff)" : "Estimation TFCL sans test lactate : oriente le type de travail, jamais une zone" }));
  if (vlaBike) out.push(field("vlamax_bike", "VLamax vélo", `${frNum(vlaBike.value, 2)} mmol/L/s`, { source: vlaBike.measured ? "tfcl" : "estimate", detail: vlaBike.measured ? "Mesurée (labo ou mode Staff)" : "Estimation TFCL sans test lactate : oriente le type de travail, jamais une zone" }));
  const chrono = (key: string, label: string, sec: number | null | undefined, date: string | null | undefined) => {
    if (positive(sec)) out.push(field(key, label, formatClock(sec), { detail: date ? `Réalisé le ${frDate(date)}` : "Date non renseignée" }));
  };
  chrono("time_10k", "Chrono 10 km", snapshot?.time_10k_sec, snapshot?.time_10k_date);
  chrono("time_half", "Chrono semi-marathon", snapshot?.time_half_sec, snapshot?.time_half_date);
  chrono("time_marathon", "Chrono marathon", snapshot?.time_marathon_sec, snapshot?.time_marathon_date);
  const carb = raceAthlete?.carbToleranceGH;
  out.push(field("carb_tolerance", "Glucides tolérés à l'entraînement", positive(carb) ? `${Math.round(carb)} g/h` : null, { detail: positive(carb) ? "Fiche athlète" : null, placeholder: "Ex. 60 g/h sans troubles" }));
  const sweat = raceAthlete?.sweatRateMlH;
  if (positive(sweat)) out.push(field("sweat", "Taux de sueur", `${Math.round(sweat)} ml/h${raceAthlete?.saltySweater ? ", sueur salée" : ""}`, { detail: "Test de sueur de la fiche athlète" }));
  return out;
}

function zoneTable(grid: AnchoredGrid | null, sport: "bike" | "run"): BriefZoneTable | null {
  if (!grid) return null;
  const rows = grid.zones.map(z => {
    let range: string;
    if (sport === "bike") range = z.max == null ? `> ${Math.round(z.min)} W` : z.min <= 0 ? `< ${Math.round(z.max)} W` : `${Math.round(z.min)}–${Math.round(z.max)} W`;
    else {
      const pace = (kmh: number) => formatMinSec(3600 / kmh);
      range = z.max == null ? `plus vite que ${pace(z.min)}/km` : z.min <= 0 ? `plus lent que ${pace(z.max)}/km` : `${pace(z.max)}–${pace(z.min)}/km`;
    }
    return { zone: z.id, range, hr: z.hr ? `${z.hr[0]}–${z.hr[1]} bpm` : null };
  });
  const critical = sport === "bike" ? `${Math.round(grid.critical)} W` : `${formatMinSec(3600 / grid.critical)}/km`;
  return {
    sport, title: sport === "bike" ? `Vélo — seuil critique ${critical}` : `Course — vitesse critique ${critical}`,
    source: ANCHOR_SOURCE_LABELS[grid.source], measured: grid.measured, rows, alerts: grid.alerts,
  };
}

function raceTargetsFor(kind: RaceKind | null, athlete: RaceCardAthlete | null, lcw: boolean, today: string): { targets: BriefRaceTarget[]; missing: string[]; fuel: BriefFuel | null } {
  if (!kind || !athlete) return { targets: [], missing: [], fuel: null };
  const card = buildRaceCard({ kind, lcw, athlete, today });
  const targets = card.segments
    .filter(s => s.sport === "swim" || s.sport === "bike" || s.sport === "run")
    .map(s => ({
      segment: s.label,
      target: s.target?.text ?? "Non calculé",
      time: s.timeMin != null ? fmtMinutes(s.timeMin) : null,
      carbs: s.carbs?.text ?? null,
      carbsWhy: s.carbs?.why ?? null,
    }));
  const fuel = targets.some(t => t.carbs) ? { ...card.fuel, notes: [...card.fuel.notes] } : null;
  return { targets, missing: card.missing.map(m => `${m.label} (${m.why})`), fuel };
}

/** Course 100 % course à pied (route, trail, 5 km), jamais un triathlon. */
function isRunOnly(raceType: string | null | undefined): boolean {
  const r = raceKindFromObjective(raceType);
  if ("reason" in r) return r.reason === "trail" || r.reason === "not_needed";
  return !!r.kind && !isTriathlon(r.kind);
}

function isTrailGoal(raceType: string | null | undefined): boolean {
  const r = raceKindFromObjective(raceType);
  return "reason" in r && r.reason === "trail";
}

/** Cycle course du plan et choix de maintien vélo / natation (null sans cycle 100 % course). */
export function crossTrainingFor(input: AiBriefInput, mainRace: AiBriefRaceGoal | null, kind: RaceKind | null, overrides: AiBriefOverrides = {}): BriefCrossTraining | null {
  // Triathlon visé : la course A visée si c'en est un, sinon le premier triathlon A plus loin dans la saison.
  const season = seasonRaces(input);
  const triRace = kind && isTriathlon(kind) ? mainRace : season.A.find(g => { const k = raceKindFromObjective(g.race_type).kind; return !!k && isTriathlon(k); }) ?? null;
  const triMain = !!(kind && isTriathlon(kind)) || !!triRace;
  const runRaces = input.raceGoals
    .filter(g => g.race_date >= input.today && isRunOnly(g.race_type) && !season.C.includes(g) && (!triMain || !triRace || g.race_date < triRace.race_date))
    .sort((a, b) => a.race_date.localeCompare(b.race_date))
    .map(g => `${g.race_name?.trim() || g.race_type} (${frDate(g.race_date)})`);
  const mainRunOnly = !triMain && isRunOnly(mainRace?.race_type ?? input.athlete.goal);
  if (!runRaces.length && !mainRunOnly) return null;
  const beforeTriathlon = triMain && runRaces.length > 0;
  const stored = overrides.crossTraining;
  return {
    runRaces, beforeTriathlon,
    velo: stored ? stored.velo : true,
    natation: stored ? stored.natation : beforeTriathlon,
    source: stored ? "coach" : "default",
  };
}

/** Consigne donnée à l'IA pour le vélo et la natation pendant le cycle course. */
export function crossTrainingRule(c: BriefCrossTraining): string {
  const races = c.runRaces.length ? ` (${c.runRaces.join(", ")})` : "";
  const lines: string[] = [];
  if (c.beforeTriathlon) {
    lines.push(`Cycle 100 % course à pied avant le triathlon${races} : la course reste prioritaire, sortie longue et séances clés de course intactes.`);
    lines.push(c.velo
      ? "Vélo en maintien réel : 2 séances par semaine, une sortie d'endurance sous LT1 (60 à 90 min) et une séance courte sous le seuil (ex. 2 à 3 × 8 à 12 min). Jamais au-dessus du seuil, jamais la veille de la sortie longue ou d'une séance clé de course, pas d'enchaînement."
      : "Pas de vélo pendant ce cycle.");
    lines.push(c.natation
      ? "Natation en maintien réel : 2 séances par semaine (30 à 50 min), une technique et endurance, une série à allure CSS. Jamais plus vite que la CSS."
      : "Pas de natation pendant ce cycle.");
    lines.push(c.velo && c.natation
      ? "Répartition indicative du volume pendant ce cycle : course 60 à 70 %, vélo 15 à 25 %, natation 8 à 12 %, force 5 à 10 %."
      : "La course garde la majorité du volume pendant ce cycle.");
  } else {
    lines.push(`Cycle 100 % course à pied${races} : le vélo et la natation ne sont qu'un complément, jamais un pilier du plan.`);
    lines.push(c.velo
      ? "Vélo autorisé en récupération active uniquement (Z1–Z2, 45 à 75 min, 1 à 2 fois par semaine), jamais en qualité, pas d'enchaînement."
      : "Pas de vélo.");
    lines.push(c.natation
      ? "Natation en maintien léger (technique et endurance, 20 à 30 min, au plus une fois toutes les 2 semaines), jamais en qualité."
      : "Pas de natation.");
  }
  return lines.map(l => `- ${l}`).join("\n");
}

type LimiterPhase = "general" | "specific" | "continuous";

/** Phase où un limiteur se travaille le mieux : qualités générales tôt, spécifiques à l'approche de la course. */
export function limiterPhase(metric: string): LimiterPhase {
  const m = metric.toLowerCase();
  if (/tte|durabilit|fatmax|constance/.test(m)) return "specific";
  if (/fatigue|disponibilit/.test(m)) return "continuous";
  return "general";
}

const SPRINT_BAN = "pas de sprints à fond, de micro-intervalles explosifs (moins de 20 s) ni de pliométrie explosive ; VO₂max seulement en formats courts et contrôlés (3 à 4 × 3 min, longues récupérations) ; lignes droites relâchées autorisées";

/**
 * Conséquence d'un limiteur sur la prescription, en une phrase, ou null.
 * Les interdictions viennent de la même règle que le moteur de plans (`resolveSprintPolicy`).
 */
export function limiterConsequence(l: Pick<BriefLimiter, "metric" | "status">, sprintPolicy: AiBriefInput["sprintPolicy"]): string | null {
  const m = l.metric.toLowerCase();
  const isVlamax = m.startsWith("vlamax");
  if (isVlamax && sprintPolicy === "ban") return `Conséquence : ${SPRINT_BAN}.`;
  if (isVlamax && l.status === "limiting" && sprintPolicy === "allowed") return "Conséquence : sprints et pliométrie autorisés et utiles pour cet objectif court.";
  if (isVlamax && l.status === "limiting" && sprintPolicy === "none") return "Conséquence : valeur encore acceptable pour l'objectif ou ambition Finisher, donc pas d'interdiction de sprint ; priorité au volume en endurance.";
  if (/vo2max|vma/.test(m) && sprintPolicy === "ban") return "Conséquence : formats courts et contrôlés uniquement (lié à la VLamax trop haute).";
  return null;
}

/**
 * Profil métabolique : VLamax (estimée ou mesurée) comparée au repère TFCL de l'objectif
 * (`getVlamaxTarget`, même table que le diagnostic). Sert à orienter le type de travail même
 * quand la VLamax n'est pas classée limitante : au-dessus de l'idéal, on évite de la faire
 * monter et on donne les leviers pour la baisser ; sous le minimum, le travail glycolytique
 * court devient utile. Rien dans la zone idéale.
 */
export function vlamaxProfileLines(raceAthlete: RaceCardAthlete | null, objective: string | null | undefined, sports: ("run" | "bike")[]): string[] {
  if (!raceAthlete) return [];
  const out: string[] = [];
  for (const sport of sports) {
    const v = sport === "run" ? raceAthlete.vlamaxRun : raceAthlete.vlamaxBike;
    if (!v || !positive(v.value)) continue;
    const t = getVlamaxTarget(objective, sport);
    const label = `VLamax ${sport === "run" ? "course" : "vélo"} ${frNum(v.value, 2)} mmol/L/s (${v.measured ? "mesurée" : "estimation sans test lactate"})`;
    if (v.value > t.ideal + 0.02) {
      out.push(`Profil métabolique — ${label} : au-dessus du repère TFCL de l'objectif (idéal ${frNum(t.ideal, 2)}, maximum ${frNum(t.max, 2)}). Ne pas la faire monter : VO₂max en formats à faible coût glycolytique (efforts courts et récupérations courtes, ou répétitions longues contrôlées), pas de sprints répétés ni de séances lactiques. Pour la faire baisser : plus de volume sous LT1${sport === "run" ? " (le vélo d'endurance compte s'il est gardé)" : ""}, tempo et sous-seuil longs ; séances à faible apport glucidique seulement si le coach le valide. Conséquence pour la course : plus de glucides brûlés à allure égale (voir les repères de course).`);
    } else if (v.value < t.min) {
      out.push(`Profil métabolique — ${label} : sous le minimum TFCL de l'objectif (${frNum(t.min, 2)}). Sprints courts (Z6) et répétitions glycolytiques courtes utiles, en plus de l'endurance.`);
    }
  }
  return out;
}

function formatLimiter(l: BriefLimiter, rank: number, sprintPolicy: AiBriefInput["sprintPolicy"]): string {
  const status = l.status === "limiting" ? "limitant" : l.status === "acceptable" ? "sous-optimal" : l.status === "optimal" ? "dans la cible" : "à confirmer";
  const values = l.note ? l.note : positive(l.value) && positive(l.target) ? `valeur ${frShort(l.value)}, cible TFCL ${frShort(l.target)}` : null;
  const phase = limiterPhase(l.metric);
  const when = phase === "general" ? "Plutôt en période générale." : phase === "specific" ? "Plutôt en période spécifique." : "À gérer tout au long du plan (charge et récupération).";
  const consequence = limiterConsequence(l, sprintPolicy);
  return `${rank}. ${l.metric} — ${status}${values ? ` (${values})` : ""}. ${when}${consequence ? ` ${consequence}` : ""}`;
}

/** Règles de prescription TFCL par défaut, adaptées à la discipline et à l'âge. Le coach peut les réécrire. */
const STRENGTH_PHASES = "périodisée par phases : 2 à 3 semaines d'adaptation (charges modérées, 8 à 12 répétitions), puis force maximale (3 à 6 répétitions lourdes, exercices de base), puis puissance (pliométrie, mouvements rapides) ; la charge, les séries ou les exercices évoluent d'une séance à l'autre";

/**
 * Séances de référence inspirées des méthodes des meilleurs athlètes, exprimées en
 * domaines et zones de la grille TFCL (jamais en % VMA), par sport du plan.
 */
export function referenceSessions(opts: { triathlon: boolean; trail?: boolean }): string {
  const run = [
    "sous-seuil norvégien (Z4, juste sous LT2/MLSS) en blocs courts à récupérations courtes, par exemple 5 × 6 min récupération 1 min, 10 × 1 000 m récupération 60 s, 8 × 3 min récupération 45 s ; en double séance le même jour seulement pour un athlète confirmé",
    "fartlek à la kényane (20 × 1 min vite / 1 min souple, 10 × 2 min / 1 min)",
    "sortie longue progressive (dernier tiers accéléré jusqu'à l'allure de course)",
    "tempo continu de 30 à 50 min (Z3)",
    "côtes courtes de 30 à 60 s (Z5-Z6) ou longues de 2 à 3 min (Z5)",
    "blocs à l'allure de course dans la sortie longue, de plus en plus longs",
  ];
  if (opts.trail) run.push("montées longues en marche active et en course, descentes techniques, sorties en dénivelé proches du profil de course");
  const parts = [`course : ${run.join(" ; ")}`];
  if (opts.triathlon) {
    parts.push("vélo : force-endurance à basse cadence à la Lorang (50 à 60 tr/min, Z3, par exemple 4 × 8 min puis 6 × 10 min) ; sweet spot de plus en plus long (3 × 12 min, puis 2 × 20 min, puis 1 × 45 min) ; alternances juste au-dessus et juste en dessous du seuil ; sous-seuil norvégien en blocs courts ; longues sorties avec blocs à la puissance de course de plus en plus longs ; VLamax orientée selon le profil de la section 4 : sprints courts (Z6) si elle doit monter, longs blocs tempo et sous-seuil si elle doit baisser (sorties à faible apport glucidique seulement si le coach le valide)");
    parts.push("natation : pull-buoy et plaquettes, allure CSS en formats variés (15 × 100 m récupération 10 s, 5 × 300 m, 400 m fractionnés), vitesse courte (8 × 25 m), séries en eau libre avec départs, virages de bouée et visée");
  }
  return `Séances de référence, inspirées des méthodes ${opts.triathlon ? "norvégienne, kényane et de Dan Lorang" : "norvégienne et kényane"}, à choisir selon les limiteurs (section 4) et la phase, en nommant dans la description de chaque séance de qualité la méthode dont elle s'inspire, le limiteur visé et son but. ${parts.map(p => p.charAt(0).toUpperCase() + p.slice(1)).join(". ")}.`;
}

const CARB_LOADING = "si l'épreuve dépasse 90 min, charge glucidique les 36 à 48 h avant (10 à 12 g/kg par 24 h, ACSM 2016), déjà répétée avant une répétition en conditions de course";

export const BRIEF_VARIETY = "Variété : deux séances de qualité successives du même type ne sont jamais identiques (format, durée des répétitions, récupération, terrain ou cadence changent). Une même séance de qualité revient au plus 2 fois par bloc, jamais deux semaines de suite. Les séances faciles varient aussi : parcours et terrain, lignes droites, éducatifs, cadence, matériel.";
export const BRIEF_KEY_PROGRESSION = "Progression des séances clés : pour chaque type de séance clé, la dose augmente d'un bloc à l'autre (temps total dans le domaine visé, répétitions plus longues, récupérations plus courtes ou intensité plus proche de la course, un seul levier à la fois) et redescend en semaine allégée.";

export function defaultRules(opts: { triathlon: boolean; masters: boolean; longCourse: boolean; trail?: boolean; mediumCourse?: boolean }): string {
  const r: string[] = [];
  r.push("Allures de course : les watts et allures du jour J sont fixés par des tests et des répétitions en conditions de course (deux répétitions dans les 8 dernières semaines), jamais par un chrono visé.");
  r.push("Zones et tests : utiliser uniquement la grille TFCL (section 2). Prévoir un test de seuil en fin de reprise puis toutes les 6 à 8 semaines" + (opts.triathlon ? ", et un test CSS toutes les 8 semaines" : "") + ". Après chaque test, écrire la nouvelle valeur et les zones mises à jour.");
  r.push("Progression : partir du niveau actuel (section 3), pas d'un niveau passé ; hausse de volume d'environ 10 % par semaine en moyenne, jamais plus de 15 % d'une semaine à l'autre.");
  r.push(opts.masters
    ? "Charge et récupération : deux semaines de charge puis une semaine allégée de 30 à 40 % (athlète de 50 ans et plus)."
    : "Charge et récupération : deux à trois semaines de charge puis une semaine allégée de 30 à 40 %.");
  r.push("Séances exigeantes : trois par semaine en général ; quatre possibles pour un athlète confirmé si les semaines précédentes ont été bien tolérées. Répartition de l'intensité pyramidale à polarisée selon la phase.");
  r.push(BRIEF_VARIETY);
  r.push(BRIEF_KEY_PROGRESSION + " La vue d'ensemble indique cette progression pour chaque séance clé, par exemple seuil course : 5 × 6 min, puis 4 × 10 min, puis 3 × 15 min, puis 2 × 20 min.");
  r.push("Rappels de vitesse : garder un contact court avec les hautes intensités sans fatigue : lignes droites ou accélérations de 15 à 20 s (Z6) en fin de footing une à deux fois par semaine, et hors phase spécifique un court rappel VO₂max (Z5) toutes les 2 à 3 semaines.");
  r.push(referenceSessions(opts) + " Les conséquences des limiteurs (section 4) priment sur ces séances de référence.");
  r.push("Organisation des chantiers : blocs à dominante de 3 à 4 semaines. Dans un bloc, environ deux tiers des séances de qualité visent le limiteur dominant ; chacun des autres limiteurs garde une séance d'entretien par semaine. Aucun limiteur déjà travaillé ne reste plus de 4 semaines sans rappel (2 à 3 semaines pour les qualités glycolytiques). L'ordre des blocs suit le classement de la section 4, ajusté par la phase : limiteurs généraux tôt, spécifiques à l'approche de la course ; deux limiteurs qui se renforcent peuvent partager un bloc. Chaque bloc se termine par un test du limiteur dominant, qui décide du bloc suivant ; un limiteur encore limitant revient en dominante.");
  r.push("Phase spécifique (8 à 12 dernières semaines) : l'essentiel du travail intense à l'allure de course de chaque discipline ; travail au-dessus du seuil seulement en rappels courts, jamais en semaine de pic.");
  r.push(opts.masters
    ? `Force : deux séances par semaine en période foncière, ${STRENGTH_PHASES}, une séance d'entretien en phase spécifique, arrêt 10 jours avant la course. Pas de force lourde la veille d'une séance clé ou d'une sortie longue.`
    : `Force : une à deux séances par semaine en période foncière, ${STRENGTH_PHASES}, une séance d'entretien en phase spécifique, arrêt 10 jours avant la course. Pas de force lourde la veille d'une séance clé ou d'une sortie longue.`);
  if (opts.longCourse) r.push(`Ravitaillement : entraîner l'intestin sur les sorties longues, de 40 g/h environ jusqu'à la cible de course ; noter après chaque sortie longue les glucides pris (g/h) et les troubles digestifs ; ${CARB_LOADING}.`);
  else if (opts.mediumCourse) r.push(`Ravitaillement : l'apport de course (section 2) se teste sur les sorties longues à allure de course et sur chaque répétition en conditions de course ; noter les glucides pris (g/h) et les troubles digestifs ; ${CARB_LOADING}.`);
  if (opts.triathlon) r.push("Enchaînements : une course enchaînée après le vélo chaque semaine dès la phase de construction ; au moins 4 séances en eau libre avant la course si elle se nage en eau libre.");
  r.push("Chaleur : si la course risque d'être chaude, 2 à 3 séances d'acclimatation dans les 3 dernières semaines.");
  r.push("Priorités des courses (section 1) : le plan est construit à rebours de chaque course A, avec bloc spécifique, répétitions et affûtage complet ; avec plusieurs A dans la saison, prévoir après chacune une récupération puis un nouveau cycle vers la suivante. Une course B garde la structure du bloc : 3 à 5 jours allégés avant, elle sert de test ou de répétition, puis quelques jours de récupération selon la distance. Une course C est une séance d'entraînement : ni affûtage ni activation la veille, écrite comme une séance avec une intensité imposée (tempo, allure de course, sortie longue spécifique), jamais à fond, et la semaine garde son volume.");
  r.push("Affûtage avant une course A : 1 à 2 semaines selon la distance, volume réduit de 40 à 60 %, intensité de course maintenue en rappels courts.");
  r.push("Voyages et imprévus : pour chaque semaine clé, prévoir une variante réduite ou sans matériel.");
  return r.map((x, i) => `${i + 1}. ${x}`).join("\n");
}

export function buildAiBrief(input: AiBriefInput, overrides: AiBriefOverrides = {}): AiBrief {
  if (!declaredObjective(input.athlete.goal)) {
    const missing = (key: BriefTextKey): BriefText => ({ key, value: null, auto: null, source: "missing", required: true });
    return {
      athleteName: input.athleteName, generatedAt: input.today, objectiveMissing: true, raceKind: null,
      frame: [
        field("objective_missing", "Objectif principal", null, { required: true, detail: NO_OBJECTIVE_LABEL }),
        ...input.raceGoals.map((r, i) => field("recorded_race_" + i, "Course enregistrée", `${r.race_name || r.race_type} — ${frDate(r.race_date)}`, { detail: "Calendrier existant, non utilisé comme objectif du profil" })),
      ],
      references: unassignedObjectiveFacts(input.snapshot).map(f => field(f.key, f.label, f.display, { detail: "Valeur enregistrée dans le bilan" })),
      zones: [], raceTargets: [], raceTargetsMissing: [], fuel: null,
      situation: missing("situation"), limiters: missing("limiters"), rules: missing("rules"),
      crossTraining: null, criticalSpeed: null, coachNotes: null,
      completeness: { filled: 0, total: 1, missing: ["Objectif principal"] },
    };
  }
  const mainRace = pickMainRace(input.athlete.goal, input.raceGoals, input.today, input.athlete.refs ?? {});
  const kind = raceKindFromObjective(mainRace?.race_type ?? input.athlete.goal).kind;
  // Saison : toutes les courses A comptent pour les règles (un marathon A puis un Ironman A = saison de triathlète).
  const seasonKinds = [kind, ...seasonRaces(input).A.map(g => raceKindFromObjective(g.race_type).kind)].filter((k): k is RaceKind => !!k);
  const seasonTri = seasonKinds.some(k => isTriathlon(k));
  const frame = buildFrame(input, mainRace, kind).map(f => applyFieldOverride(f, overrides));
  const references = buildReferences(input).map(f => applyFieldOverride(f, overrides));
  const zones = [
    zoneTable(input.snapshot ? anchoredBikeGrid(input.snapshot, { fcMax: input.refs.fcMax, today: input.today }) : null, "bike"),
    zoneTable(input.snapshot ? anchoredRunGrid(input.snapshot, { fcMax: input.refs.fcMax, today: input.today, ambition: (obj(input.athlete.refs).ambition as string) ?? null }) : null, "run"),
  ].filter((z): z is BriefZoneTable => !!z && (z.sport === "run" || !kind || isTriathlon(kind)));
  const { targets: raceTargets, missing: raceTargetsMissing, fuel } = raceTargetsFor(kind, input.raceAthlete, mainRace?.race_format === "lcw_3day", input.today);

  const text = (key: BriefTextKey, auto: string | null, required: boolean, autoSource: BriefSource = "tfcl"): BriefText => {
    const v = overrides.texts?.[key];
    return v?.trim() ? { key, value: v.trim(), auto, source: "coach", required } : { key, value: auto, auto, source: auto ? autoSource : "missing", required };
  };
  const limiterLines = input.limiters.map((l, i) => formatLimiter(l, i + 1, input.sprintPolicy));
  const vlamaxRanked = input.limiters.some(l => l.metric.toLowerCase().startsWith("vlamax"));
  if (input.sprintPolicy === "ban" && !vlamaxRanked) {
    limiterLines.push(`Contrainte du profil (VLamax trop haute) : ${SPRINT_BAN}.`);
  } else if (!vlamaxRanked) {
    const objective = mainRace?.race_type ?? input.athlete.goal;
    limiterLines.push(...vlamaxProfileLines(input.raceAthlete, objective, kind && isTriathlon(kind) ? ["run", "bike"] : ["run"]));
  }
  const limitersAuto = limiterLines.length ? limiterLines.join("\n") : null;
  const age = input.athlete.birth_date ? Number(input.today.slice(0, 4)) - Number(input.athlete.birth_date.slice(0, 4)) : null;
  const rulesAuto = defaultRules({ triathlon: seasonTri, masters: age != null && age >= 50, longCourse: seasonKinds.some(k => k === "IM" || k === "703" || k === "Marathon"),
    mediumCourse: kind === "Semi" || kind === "Olympic", trail: isTrailGoal(mainRace?.race_type ?? input.athlete.goal) });

  const situation = text("situation", overrides.nolio?.text ?? null, true, "nolio");
  const limiters = text("limiters", limitersAuto, true);
  const rules = text("rules", rulesAuto, true, "default");
  const crossTraining = crossTrainingFor(input, mainRace, kind, overrides);
  const criticalSpeed = briefCriticalSpeed(input);

  const requiredItems: { label: string; ok: boolean }[] = [
    ...frame.filter(f => f.required).map(f => ({ label: f.label, ok: !!f.value })),
    ...references.filter(f => f.required).map(f => ({ label: f.label, ok: !!f.value })),
    { label: "Situation actuelle", ok: !!situation.value },
    { label: "Limiteurs et chantiers", ok: !!limiters.value },
  ];
  return {
    athleteName: input.athleteName,
    generatedAt: input.today,
    raceKind: kind,
    frame, references, zones, raceTargets, raceTargetsMissing, fuel,
    situation, limiters, rules, crossTraining, criticalSpeed,
    coachNotes: overrides.notes?.trim() || null,
    completeness: { filled: requiredItems.filter(i => i.ok).length, total: requiredItems.length, missing: requiredItems.filter(i => !i.ok).map(i => i.label) },
  };
}

// ─── Texte à confier à l'IA ─────────────────────────────────────────────────

const TODO = "[À compléter]";
const SOURCE_TAG: Record<BriefSource, string> = { tfcl: "TFCL", nolio: "Nolio", estimate: "estimation", coach: "coach", default: "par défaut", missing: "manquant" };
const cell = (s: string | null | undefined) => (s ?? "").replace(/\|/g, "/").replace(/\n+/g, " ");

export const AI_INSTRUCTION = "Tu es l'assistant de préparation du coach. Tu prescris, le coach valide. N'invente aucune donnée : si une valeur manque ou te paraît incohérente, signale-la et pose la question avant de continuer. Si Nolio est connecté, relis d'abord les 12 dernières semaines de l'athlète dans Nolio et signale tout écart avec la section 3.";

export const DATA_PRIORITY_RULE = "Priorité des données : les valeurs TFCL de ce brief font foi (seuils, CSS, VMA, allures, zones). Les données Nolio servent à vérifier : si une valeur Nolio (test plus récent ou estimation tirée des séances) s'écarte de plus de 5 % de la valeur TFCL, construire quand même le plan sur la valeur TFCL et signaler l'écart en tête du plan avec ses causes possibles. Ne jamais remplacer une valeur TFCL de sa propre initiative.";

export const OUTPUT_FORMAT = [
  "Vue d'ensemble d'abord, à faire valider : un tableau de toutes les semaines (numéro, dates, phase, objectif, volume total, volume par sport, séances clés avec leur dose, tests), puis la progression prévue de chaque séance clé d'un bloc à l'autre.",
  "Dans la vue d'ensemble, un tableau des blocs : dates, limiteur dominant, leviers choisis et pourquoi (mécanisme physiologique), entretien des autres limiteurs, test de fin de bloc. Les leviers sont choisis librement parmi les séances de référence ou d'autres méthodes reconnues, dans le respect des conséquences de la section 4.",
  "Séances ensuite, quelques semaines à la fois : jour, sport, titre, durée totale, échauffement, corps de séance, retour au calme ; chaque étape a une durée ou une distance et une cible.",
  "Organisation de la semaine : respecter le nombre de séances par sport et les créneaux fixes de la section 1 (jour, lieu, activité imposée). Une séance prévue sur piste s'écrit en mètres (par exemple 8 × 200 m, 5 × 1 000 m, 3 × 2 000 m) avec sa cible de la grille TFCL ; les récupérations en temps ou en mètres.",
  "Cibles lisibles par la montre (obligatoire pour toute séance envoyée vers Nolio, modèle ou calendrier) : vélo en % de la métrique Nolio « FTP » ; course en % de la métrique « VMA », en % de « FCMAX » ou en zone Nolio de l'athlète, jamais en allure /km écrite en texte ; natation en % de la métrique « VITESSECRITIQUENATATION » (CSS), ou en RPE seulement quand c'est justifié (éducatifs, eau libre, test à fond). La force se prescrit en durée + RPE. Une zone Nolio n'est utilisée que si elle correspond à la grille TFCL.",
  "Dans Nolio : enregistrer le plan comme MODÈLE DE PLAN dans la bibliothèque du coach (jamais directement dans le calendrier de l'athlète). Nom du modèle : objectif, athlète et nombre de semaines. Semaine 1 = semaine de reprise, jour 1 = lundi. Y placer chaque course A et B en compétition, au bon jour, avec son niveau d'objectif (A ou B) ; une course C n'est jamais une compétition : une note au bon jour avec la consigne de la séance. Puis un cycle par phase (l'affûtage dans un cycle à part, nommé « Affûtage », et les semaines allégées dont le thème contient « allégée »), des notes aux semaines de test, puis les séances structurées.",
  "Dans la description de la première séance de chaque semaine, terminer par « Cette semaine · <thème de la semaine>. <consigne de la semaine> » : TFCL s'en sert pour afficher et imprimer le plan.",
  "Natation dans Nolio : dans un modèle, Nolio ne convertit pas les étapes en distance en temps ; sans durée saisie, la séance ne compte que ses récupérations (quelques minutes). Pour chaque séance de natation, renseigner la durée totale de la séance (champ durée), estimée à partir de la CSS du brief, des % de CSS de chaque étape et des récupérations. Le titre annonce la distance réelle, égale à la somme des étapes.",
  "Plusieurs séances le même jour : donner une heure de départ à chacune pour fixer leur ordre. Enchaînement : le vélo à 08:00, la course enchaînée à l'heure de fin du vélo (08:00 + durée du vélo).",
  "Valeurs affichées dans Nolio : Nolio calcule les watts, allures et fréquences cardiaques à partir des métriques enregistrées dans Nolio (FTP, VMA, FC max, CSS) au moment où le coach applique le modèle. Rappeler au coach d'inscrire d'abord dans Nolio les valeurs de travail de ce brief, datées du jour, et de les mettre à jour après chaque test.",
];

export const SELF_CHECK = [
  "Les volumes partent du niveau actuel (section 3) et respectent la progression.",
  "Le rythme charge / semaine allégée est tenu sur tout le plan.",
  "Aucune semaine ne dépasse le volume maximal accepté ni les heures disponibles.",
  "Le nombre de séances exigeantes par semaine respecte les règles.",
  "Chaque semaine respecte le nombre de séances par sport et les créneaux fixes de la section 1 ; les séances sur piste sont écrites en mètres.",
  "Toutes les cibles viennent de la grille TFCL et des seuils en vigueur, jamais des zones de la montre.",
  "Chaque étape a une cible lisible par la montre : % FTP (vélo), % VMA, % FC max ou zone (course), % CSS ou RPE justifié (natation) ; aucune allure écrite seulement en texte.",
  "Chaque test est suivi de la nouvelle valeur et des zones mises à jour.",
  "La phase spécifique est surtout à l'allure de course, sans travail au-dessus du seuil en semaine de pic.",
  "Aucune séance de qualité n'est répétée à l'identique plus de 2 fois par bloc ni deux semaines de suite ; chaque séance clé progresse d'un bloc à l'autre et chaque séance de qualité nomme la méthode dont elle s'inspire et le limiteur qu'elle vise.",
  "Chaque limiteur classé de la section 4 a un bloc à dominante ou une séance d'entretien hebdomadaire, et aucun ne reste plus de 4 semaines sans rappel une fois travaillé.",
  "Aucune séance ne contredit une conséquence de la section 4 (sprints, pliométrie, VO₂max longue).",
  "Un test du limiteur dominant est prévu à la fin de chaque bloc.",
  "Des lignes droites ou accélérations sont prévues chaque semaine, et un rappel VO₂max court toutes les 2 à 3 semaines hors phase spécifique.",
  "La force est périodisée par phases, progresse d'une séance à l'autre et n'est jamais lourde la veille d'une séance clé.",
  "Le ravitaillement progresse vers la cible de course (si épreuve longue).",
  "Chaque course suit sa priorité : affûtage complet avant une A, quelques jours allégés avant une B, ni affûtage ni activation avant une C, courue comme une séance avec une intensité imposée.",
  "L'affûtage respecte la durée prévue.",
  "La somme des séances correspond au volume annoncé pour chaque semaine.",
  "Après enregistrement, relire le modèle dans Nolio : aucune séance n'a une durée nulle ou de quelques minutes (natation surtout), la distance de chaque titre égale la somme de ses étapes, et le volume de la semaine la plus chargée ne dépasse pas le pic validé dans la vue d'ensemble.",
  "Les jours à plusieurs séances ont une heure par séance ; chaque course enchaînée est placée après son vélo.",
  "Les données manquantes, douteuses ou contradictoires avec Nolio sont listées en tête du plan.",
];

/** Glucides de course en phrases : méthode, bilan de glycogène, alerte et notes de la carte de course. */
export function fuelLines(f: BriefFuel): string[] {
  const out: string[] = [];
  out.push(f.method === "individual"
    ? "Glucides : apport calculé à partir de la dépense de l'athlète à l'allure cible (VO₂max, VLamax, poids), plafonné par la durée de l'épreuve et la tolérance testée."
    : "Glucides : repère général selon la durée de l'épreuve (la dépense de l'athlète n'est pas calculable sans VO₂max et VLamax) ; avec une VLamax élevée, la dépense réelle est plus haute à allure égale.");
  if (positive(f.glycogenG) && positive(f.needG) && positive(f.supplyG)) {
    out.push(`Bilan sur la course : dépense estimée ${Math.round(f.needG)} g, réserve de glycogène mobilisable ${Math.round(f.glycogenG)} g (si les réserves sont pleines au départ), apport conseillé ${Math.round(f.supplyG - f.glycogenG)} g.`);
  }
  if (f.warning) out.push(`Alerte : ${f.warning}`);
  out.push(...f.notes);
  return out;
}

export function renderAiBriefMarkdown(b: AiBrief): string {
  const L: string[] = [];
  const fieldsTable = (fields: BriefField[]) => {
    L.push("| Élément | Valeur | Source et fiabilité |", "| --- | --- | --- |");
    for (const f of fields) L.push(`| ${cell(f.label)} | ${cell(f.value ?? TODO)} | ${cell([SOURCE_TAG[f.source], f.detail].filter(Boolean).join(" · "))} |`);
  };
  if (b.objectiveMissing) {
    L.push(`# Brief descriptif TFCL — ${b.athleteName}`, "", NO_OBJECTIVE_LABEL, "", NO_OBJECTIVE_EXPLANATION,
      "", "**Consigne :** ne pas générer de plan ni écrire dans Nolio. Attendre la définition de l’objectif par le coach.", "", "## Calendrier enregistré", "");
    fieldsTable(b.frame.filter(f => f.key !== "objective_missing"));
    L.push("", "## Repères du bilan", "");
    fieldsTable(b.references);
    return L.join("\n");
  }
  L.push(`# Brief de prescription IA — ${b.athleteName}`, "", `Généré par TFCLab le ${frDate(b.generatedAt)}.`, "");
  L.push("## 0. Mode d'emploi", "", "Ce brief se colle dans une IA (ChatGPT ou Claude) connectée à Nolio. Commencer par la vue d'ensemble, la faire valider, puis demander les séances quelques semaines à la fois.", "", `**Consigne pour l'IA :** ${AI_INSTRUCTION}`, "");
  L.push("## 1. Objectif et cadre", "");
  fieldsTable(b.frame);
  L.push("", "## 2. Repères chiffrés", "", DATA_PRIORITY_RULE, "");
  fieldsTable(b.references);
  for (const z of b.zones) {
    L.push("", `### Zones TFCL — ${z.title}`, "", `Ancrage : ${z.source}${z.measured ? " (mesuré)" : " (estimation)"}.`, "", "| Zone | Plage | FC |", "| --- | --- | --- |");
    for (const r of z.rows) L.push(`| ${r.zone} | ${cell(r.range)} | ${cell(r.hr ?? "—")} |`);
    if (z.alerts.length) L.push("", ...z.alerts.map(a => `- Alerte : ${a}`));
  }
  if (b.criticalSpeed) {
    L.push("", "### Vitesse critique course — cibles des séances", "", ...criticalSpeedRuleLines(b.criticalSpeed).map(x => `- ${x}`));
    if (b.criticalSpeed.usable) {
      L.push("", "| % VMA | " + b.criticalSpeed.equivalences.map(e => `${e.vma} %`).join(" | ") + " |", "| --- | " + b.criticalSpeed.equivalences.map(() => "---").join(" | ") + " |",
        "| % VC | " + b.criticalSpeed.equivalences.map(e => `${frNum(e.cs, 0)} %`).join(" | ") + " |");
    }
  }
  if (b.raceTargets.length) {
    L.push("", "### Repères de course TFCL (point de départ, à confirmer en répétition)", "", "| Segment | Cible | Temps estimé | Glucides |", "| --- | --- | --- | --- |");
    for (const t of b.raceTargets) L.push(`| ${cell(t.segment)} | ${cell(t.target)} | ${cell(t.time ?? "—")} | ${cell(t.carbs ? (t.carbsWhy ? `${t.carbs} (${t.carbsWhy})` : t.carbs) : "—")} |`);
    if (b.fuel) L.push("", ...fuelLines(b.fuel).map(x => `- ${x}`));
    if (b.raceTargetsMissing.length) L.push("", `Données manquantes pour ces repères : ${b.raceTargetsMissing.join(" ; ")}.`);
  }
  L.push("", "## 3. Situation actuelle", "", b.situation.value ?? `${TODO} 12 dernières semaines d'après Nolio : volume par sport, dernière séance par sport, coupures, courses récentes, blessures.`);
  L.push("", "## 4. Limiteurs et chantiers prioritaires", "", b.limiters.value ?? `${TODO} Chantiers du rapport TFCL, par ordre de priorité.`);
  L.push("", "## 5. Règles de prescription TFCL", "", "Ces règles priment sur toute autre méthode.", "", b.rules.value ?? TODO);
  if (b.crossTraining) L.push("", `### Vélo et natation pendant le cycle course (${b.crossTraining.source === "coach" ? "choix du coach" : "par défaut"})`, "", crossTrainingRule(b.crossTraining));
  if (b.coachNotes) L.push("", "### Notes du coach", "", b.coachNotes);
  const csFormat = b.criticalSpeed?.usable ? [`Course de cet athlète (VC en section 2) : toute cible du tempo à la VMA en % de « ${NOLIO_RUN_CS_METRIC} » plutôt qu'en % VMA ; footings et sorties longues en % FC max ou zone.`] : [];
  L.push("", "## 6. Format de sortie attendu", "", ...[...OUTPUT_FORMAT, ...csFormat].map((x, i) => `${i + 1}. ${x}`));
  L.push("", "## 7. Auto-vérification avant de rendre le plan", "", "Vérifier chaque point, puis lister à la fin du plan ceux qui n'ont pas pu être respectés, avec la raison.", "", ...SELF_CHECK.map(x => `- [ ] ${x}`), ...(b.crossTraining ? ["- [ ] Le vélo et la natation du cycle course respectent la consigne de la section 5."] : []),
    ...(b.criticalSpeed?.usable ? [`- [ ] Les cibles course du tempo à la VMA sont en % de « ${NOLIO_RUN_CS_METRIC} », et la VC est inscrite dans Nolio.`] : []), "");
  return L.join("\n");
}
