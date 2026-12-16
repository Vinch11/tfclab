/**
 * Données de la carte de course, lues comme les rapports : bilan de référence (pickReferenceSnapshot),
 * valeurs effectives (poids reporté du dernier bilan, ancien profil en secours), TTE effective
 * (même entrée que la génération du plan), et liste des courses à simuler.
 */
import type { DbAthlete, DbSnapshot } from "@/hooks/useCloudData";
import { getEffectiveRefs, getEffectiveSnapshot } from "@/lib/effectiveRefs";
import { computeTTEEffectif } from "@/lib/tteEffectif";
import { computeVLamaxEffectif, type VLamaxEffectif } from "@/lib/vlamaxEffectif";
import { readCarbTolerance } from "./carbTolerance";
import { readRaceProducts, readSweatTest } from "./raceNutritionProfile";
import { getAthleteAmbition, normalizeAmbitionLevel } from "@/types/ambitionLevel";
import { comparisonGoals, performanceGoalKey, readPerformanceGoal, type PerformanceGoal } from "@/lib/coachingCompass/performanceComparison";
import { buildRaceCard, raceKindFromObjective, RACE_LABEL, type RaceCardAthlete, type RaceKind } from "./raceCard";
import { raceIntensityCarbs, type IntensityCarbSummary } from "./raceIntensityCarbs";

const ageFrom = (birth: string | null | undefined, today: string) => {
  if (!birth) return null;
  const years = (Date.parse(today) - Date.parse(birth)) / (365.25 * 86400000);
  return Number.isFinite(years) && years > 0 ? Math.floor(years) : null;
};

/** VLamax mesurée = verrouillée (labo ou mode Staff), sinon estimation TFCL. */
const vlamaxOf = (v: VLamaxEffectif | null): { value: number; measured: boolean } | null =>
  v && typeof v.value === "number" && v.value > 0 ? { value: v.value, measured: !!v.isLocked } : null;

export function raceCardAthlete(athlete: DbAthlete | null, snapshots: DbSnapshot[], today = new Date().toISOString().slice(0, 10), tests: Parameters<typeof computeVLamaxEffectif>[0]["tests"] = []): RaceCardAthlete {
  const refs = getEffectiveRefs(athlete, snapshots);
  const snap = getEffectiveSnapshot(athlete, snapshots);
  const rawAmbition = (athlete?.refs as Record<string, unknown> | null)?.ambition ?? (athlete as unknown as Record<string, unknown> | null)?.ambition ?? null;
  const tte = snap?.ftp || refs.ftp ? computeTTEEffectif({
    ftp: refs.ftp, tss_7d: snap?.tss_7d, tte_mode: snap?.tte_mode, tte_observed_min: snap?.tte_observed_min,
    sport: "bike", objectif: athlete?.goal || "IM", age: ageFrom(athlete?.birth_date, today),
  }) : null;
  const vla = (sportOverride: "velo" | "cap") => athlete ? computeVLamaxEffectif({ athleteId: athlete.id, objectif: athlete.goal || "IM", activeSnapshotId: athlete.active_snapshot_id ?? null, tests, snapshots, sportOverride }) : null;
  return {
    vlamaxBike: vlamaxOf(vla("velo")),
    vlamaxRun: vlamaxOf(vla("cap")),
    carbToleranceGH: readCarbTolerance(athlete?.refs)?.gh ?? null,
    sweatRateMlH: readSweatTest(athlete?.refs)?.mlH ?? null, saltySweater: readSweatTest(athlete?.refs)?.salty ?? null, products: readRaceProducts(athlete?.refs),
    ambition: typeof rawAmbition === "string" && rawAmbition.trim() ? normalizeAmbitionLevel(rawAmbition) : null,
    weightKg: refs.weightKg,
    ftpW: refs.ftp,
    cssSecPer100: refs.css,
    vo2max: refs.vo2max,
    tteBikeMin: tte && tte.source !== "unknown" && tte.tte_min > 0 ? tte.tte_min : null,
    fcMax: refs.fcMax,
    snapshot: snap ? { ...snap, ftp: refs.ftp ?? snap.ftp, vma: refs.vma ?? snap.vma, weight_kg: refs.weightKg ?? snap.weight_kg, fc_max: refs.fcMax ?? snap.fc_max } : null,
  };
}

export interface RaceOption {
  key: string;
  kind: RaceKind;
  label: string;
  date: string | null;
  /** Objectif de course enregistré (race goal), pour le format et le résultat. */
  goalId: string | null;
  lcw: boolean;
}
interface GoalLike { id: string; race_type: string; race_name: string | null; race_date: string; race_format: string | null }

/** Courses à venir de l'athlète (objectifs datés), puis l'objectif principal s'il n'y figure pas. Sans 5 km ni StartToRun. */
export function raceOptions(athlete: { goal?: string | null } | null, goals: GoalLike[] | null | undefined, today = new Date().toISOString().slice(0, 10)): RaceOption[] {
  const out: RaceOption[] = [];
  for (const g of [...(goals ?? [])].filter(g => g.race_date >= today).sort((a, b) => a.race_date.localeCompare(b.race_date))) {
    const r = raceKindFromObjective(g.race_type);
    if (!r.kind) continue;
    out.push({ key: `goal:${g.id}`, kind: r.kind, label: `${g.race_name?.trim() || RACE_LABEL[r.kind]} · ${g.race_date.split("-").reverse().join("/")}`, date: g.race_date, goalId: g.id, lcw: g.race_format === "lcw_3day" });
  }
  const main = raceKindFromObjective(athlete?.goal);
  if (main.kind && !out.some(o => o.kind === main.kind)) out.push({ key: `main:${main.kind}`, kind: main.kind, label: `${RACE_LABEL[main.kind]} (objectif principal)`, date: null, goalId: null, lcw: false });
  return out;
}

/** Pourquoi la page n'a rien à simuler pour cet athlète. */
export function simulationUnavailable(athlete: { goal?: string | null } | null, options: RaceOption[]): "not_needed" | "trail" | "no_goal" | null {
  if (options.length) return null;
  const main = raceKindFromObjective(athlete?.goal);
  const reason = "reason" in main ? main.reason : null;
  if (reason === "not_needed") return "not_needed";
  if (reason === "trail") return "trail";
  return "no_goal";
}

/** Menu : la simulation n'apparaît pas pour un objectif StartToRun ou 5 km. */
export function simulationHiddenFor(goal: string | null | undefined): boolean {
  const r = raceKindFromObjective(goal);
  return "reason" in r && r.reason === "not_needed";
}

/**
 * Objectif personnel enregistré dans le Compass (`refs.compassPerformance`, clé objectif:ambition),
 * seulement si l'épreuve simulée est celle de l'objectif de la fiche : jamais transposé à une autre
 * distance ni à une autre ambition. Lecture seule.
 */
export function coachGoalForRace(athlete: { goal?: string | null; refs?: unknown } | null, kind: RaceKind): PerformanceGoal | null {
  if (!athlete || raceKindFromObjective(athlete.goal).kind !== kind) return null;
  return readPerformanceGoal(comparisonGoals(athlete.refs)[performanceGoalKey(athlete.goal, getAthleteAmbition(athlete))]);
}

export interface ReportRaceIntensity {
  /** Récapitulatif de la carte de course, ou null si l'objectif n'est pas simulé. */
  summary: IntensityCarbSummary | null;
  /** Ce qui limite le récapitulatif (objectif non simulé, données de course absentes), sinon null. */
  limit: string | null;
}

/**
 * Récapitulatif « Intensité et glucides en course » des rapports athlète : la carte de course de
 * l'objectif principal, avec les mêmes choix enregistrés que la page Simulation (course datée de
 * cette distance et son format Long Course Weekend, sinon le réglage local de l'objectif principal).
 * La chaleur annoncée est un réglage du jour, non enregistré : elle n'est pas reprise.
 */
export function reportRaceIntensity(athlete: DbAthlete | null, snapshots: DbSnapshot[], tests: Parameters<typeof raceCardAthlete>[3] = [], goals: GoalLike[] | null | undefined = [],
  o: { today?: string; lcwManual?: boolean } = {}): ReportRaceIntensity {
  const main = raceKindFromObjective(athlete?.goal);
  if (!main.kind) {
    const reason = "reason" in main ? main.reason : "unknown";
    return { summary: null, limit: reason === "not_needed" ? "Pas de simulation de course pour un objectif StartToRun ou 5 km : l'allure se règle avec les zones de course, et un effort de moins d'une heure ne demande pas de manger."
      : reason === "trail" ? "Objectif trail : l'intensité et les glucides dépendent du dénivelé et se lisent dans la simulation trail, pas dans ce récapitulatif."
      : "Aucune course simulable (10 km, semi, marathon ou triathlon) n'est enregistrée comme objectif : le récapitulatif de course ne peut pas être établi." };
  }
  try {
    const option = raceOptions(athlete, goals, o.today).find(x => x.kind === main.kind);
    const lcw = (main.kind === "IM" || main.kind === "703") && (option?.goalId ? option.lcw : !!o.lcwManual);
    const card = buildRaceCard({ kind: main.kind, lcw, athlete: raceCardAthlete(athlete, snapshots, o.today, tests), today: o.today });
    const summary = raceIntensityCarbs(card, option?.label, coachGoalForRace(athlete, main.kind));
    const missing = [...new Set(card.missing.map(m => m.label))];
    return { summary, limit: summary.hasRaceData ? null
      : `Le bilan ne contient pas encore de repère de course${missing.length ? ` (à compléter : ${missing.join(", ")})` : ""} : l'intensité visée et les glucides ne peuvent pas être chiffrés pour le moment.` };
  } catch {
    return { summary: null, limit: "La simulation de course n'a pas pu être calculée avec ce bilan." };
  }
}
