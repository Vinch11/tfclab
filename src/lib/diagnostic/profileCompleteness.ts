import { declaredObjective } from "@/lib/declaredObjective";
import type { DbAthlete, DbSnapshot, DbTest } from "@/hooks/useCloudData";
import type { CoachingCompassInput } from "@/lib/coachingCompass/types";
import { getEffectiveRefs, getEffectiveSnapshot } from "@/lib/effectiveRefs";
import { resolveCompassSportFocus } from "@/lib/sportMainDeduction";
import { objectiveDemands } from "@/lib/coachingCompass/objectiveDemands";
import { computeVLamaxEffectif } from "@/lib/vlamaxEffectif";
import { calculateAge } from "@/lib/ageAdjustment";
import { latestPairs } from "./durabilityDay";
import { fieldTestDates } from "./daySnapshot";
import { buildTestChecklist, type DayKey, type TestChecklist, type TestItem } from "./athleteTestChecklist";

/**
 * Ce qui manque au profil d'un athlète, en mots simples : champs de la fiche puis tests,
 * groupés par Day. Même checklist que la section détaillée ; affichage seul.
 */
export interface ProfileCompleteness {
  /** Champs de la fiche dont dépendent les repères et les zones (âge, sexe, poids, objectif). */
  fiche: string[];
  /** Aucun bilan : rien à lire tant qu'un premier bilan n'existe pas. */
  noBilan: boolean;
  /** Tests jamais faits, groupés par Day puis par bloc de la page de saisie, dans l'ordre de la checklist. */
  toDo: { day: DayKey; label: string; tests: string[]; blocks: { n: number | null; what: string; tests: string[] }[] }[];
  /** Tests faits mais à refaire (validité dépassée ou date inconnue). */
  toRedo: { label: string; since: string }[];
  /** Valeurs récentes mais peu plausibles entre elles : test à refaire pour confirmer. */
  toCheck: { label: string; reason: string }[];
  /** Nombre d'éléments manquants affichés (champs + tests à faire + tests à refaire). */
  count: number;
  checklist: TestChecklist;
  input: CoachingCompassInput | null;
}

export const DAY_LABEL: Record<DayKey, string> = {
  "bike-day": "Bike Day · Sprints",
  "cp-day": "Bike Day · Puissance critique",
  "cs-day": "Track Day",
  "track-day": "Track Day",
  "durability-bike": "Durability Day · vélo",
  "durability-run": "Durability Day · course",
  lab: "Laboratoire",
};

/** Nom court de ce que donne un test, pour la ligne résumée. */
const SHORT: Record<TestItem["key"], string> = {
  vo2max: "VO₂max", "sprint-bike": "sprints", "map5-bike": "PMA 5 min", "ftp-bike": "seuil", "cp-bike": "CP",
  "sprint-run": "sprint", "vma-run": "VMA", "threshold-run": "allure seuil", "cs-run": "CS",
  "durability-bike": "durabilité", "durability-run": "durabilité",
};

const positive = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v) && v > 0;

/** Entrée allégée de la checklist, calculée depuis la fiche, le bilan de référence et les tests. */
export function completenessInput(athlete: DbAthlete, snapshots: DbSnapshot[], tests: DbTest[]): CoachingCompassInput | null {
  const snapshot = getEffectiveSnapshot(athlete, snapshots);
  if (!snapshot) return null;
  const refs = getEffectiveRefs(athlete, snapshots);
  const objectif = declaredObjective(athlete.goal);
  const kind = objectiveDemands(objectif)?.kind;
  const sportFocus = kind === "road" || kind === "trail" ? "run" : resolveCompassSportFocus(snapshot, { goal: athlete.goal }, "triathlon");
  const runReference = !objectif || sportFocus === "bike" ? null : computeVLamaxEffectif({
    athleteId: athlete.id, objectif, sportOverride: "cap", activeSnapshotId: snapshot.id, snapshots: [snapshot], tests, raceRecords: null,
  });
  return {
    objectif, sportFocus, snapshotDate: snapshot.date ?? null, fieldTestDates: fieldTestDates(snapshot),
    criticalMetrics: (snapshot as { critical_metrics?: unknown }).critical_metrics,
    durabilityPairs: latestPairs(tests, athlete.id),
    vo2max: snapshot.vo2max ?? athlete.vo2max ?? null, vma: refs.vma, ftp: refs.ftp, poids: refs.weightKg,
    pmax5s: snapshot.pmax_5s ?? null, p30sW: snapshot.p30s_w ?? null, p60sW: snapshot.p60s_w ?? null, map5minW: snapshot.map5min_w ?? null,
    paceThresholdSecPerKm: snapshot.pace_threshold_sec_per_km ?? null,
    vlamaxRunReference: runReference,
  } as unknown as CoachingCompassInput;
}

export function buildProfileCompleteness(athlete: DbAthlete, snapshots: DbSnapshot[], tests: DbTest[], today?: string): ProfileCompleteness {
  const input = completenessInput(athlete, snapshots, tests);
  const fiche: string[] = [];
  if (!declaredObjective(athlete.goal)) fiche.push("objectif");
  if (calculateAge(athlete.birth_date) == null) fiche.push("date de naissance");
  if (!athlete.sex) fiche.push("sexe");
  if (!positive(getEffectiveRefs(athlete, snapshots).weightKg)) fiche.push("poids");
  return summarise(fiche, input, input ? buildTestChecklist(input, today) : { items: [], summary: { total: 0, ok: 0, stale: 0, missing: 0 } });
}

/** Regroupe une checklist en lignes lisibles (exporté pour le tableau de bord, qui a déjà son entrée complète). */
export function summarise(fiche: string[], input: CoachingCompassInput | null, checklist: TestChecklist): ProfileCompleteness {
  const toDo: ProfileCompleteness["toDo"] = [];
  for (const item of checklist.items.filter(i => i.status === "missing")) {
    // FTP déduite de la CP : inutile de la demander à part quand la CP est aussi à faire.
    if (item.key === "ftp-bike" && checklist.items.some(i => i.key === "cp-bike" && i.status === "missing")) continue;
    const day = item.day === "cs-day" ? "track-day" : item.day;
    const group = toDo.find(g => g.day === day) ?? (toDo.push({ day, label: DAY_LABEL[day], tests: [], blocks: [] }), toDo[toDo.length - 1]);
    const short = SHORT[item.key];
    if (!group.tests.includes(short)) group.tests.push(short);
    const block = group.blocks.find(b => b.n === item.block.n) ?? (group.blocks.push({ ...item.block, tests: [] }), group.blocks[group.blocks.length - 1]);
    if (!block.what.includes(item.block.what)) block.what += " · " + item.block.what;
    if (!block.tests.includes(short)) block.tests.push(short);
  }
  const toRedo = checklist.items.filter(i => i.status === "stale").map(i => ({
    label: i.label,
    since: i.ageDays != null ? (i.ageDays >= 60 ? `${Math.round(i.ageDays / 30)} mois` : `${i.ageDays} jours`) : "date inconnue",
  }));
  const noBilan = input == null;
  const redone = new Set(toRedo.map(r => r.label));
  const toCheck = input ? consistencyChecks(input).filter(c => ![...redone].some(l => l.startsWith(c.label))) : [];
  const count = fiche.length + (noBilan ? 1 : 0) + toDo.reduce((n, g) => n + g.tests.length, 0) + toRedo.length + toCheck.length;
  return { fiche, noBilan, toDo, toRedo, toCheck, count, checklist, input };
}

/**
 * Valeurs récentes mais incohérentes entre elles, signe qu'un test a été sous-estimé :
 * - allure seuil au-delà de 90 % de la VMA (repère 82–90 %) → VMA probablement sous-estimée ;
 * - seuil vélo au-delà de 90 % de la puissance attendue à cette VO₂max ((VO₂max − 7) / 10,8 W/kg,
 *   habituellement 75–88 %) → VO₂max probablement sous-estimée.
 * Cas réel : Emanuela (04/12/2026), seuil course à 91 % de la VMA, seuil vélo à 95 % de la puissance à VO₂max.
 */
export function consistencyChecks(input: CoachingCompassInput): { label: string; reason: string }[] {
  const out: { label: string; reason: string }[] = [];
  const vma = (input as { vma?: number | null }).vma, pace = (input as { paceThresholdSecPerKm?: number | null }).paceThresholdSecPerKm;
  if (positive(vma) && positive(pace)) {
    const ratio = 3600 / pace / vma;
    if (ratio > 0.9 && ratio < 1.2) out.push({ label: "VMA course", reason: `allure seuil à ${Math.round(ratio * 100)} % de la VMA (habituel 82–90 %) : VMA probablement sous-estimée` });
  }
  const vo2 = (input as { vo2max?: number | null }).vo2max, ftp = (input as { ftp?: number | null }).ftp, kg = (input as { poids?: number | null }).poids;
  if (positive(vo2) && vo2 > 7 && positive(ftp) && positive(kg)) {
    const share = ftp / kg / ((vo2 - 7) / 10.8);
    if (share > 0.9 && share < 1.3) out.push({ label: "VO₂max", reason: `seuil vélo à ${Math.round(share * 100)} % de la puissance attendue à cette VO₂max (habituel 75–88 %) : VO₂max probablement sous-estimée` });
  }
  return out;
}

/** Ligne résumée, lisible d'un coup d'œil : « poids · Track Day : bloc 1 (sprint), bloc 3 (VMA, CS) · à refaire : VO₂max ». */
export function completenessLine(p: ProfileCompleteness): string {
  const parts = [
    ...p.fiche,
    ...(p.noBilan ? ["premier bilan"] : []),
    ...p.toDo.map(g => g.label + " : " + g.blocks.map(b => (b.n ? `bloc ${b.n}` : b.what) + ` (${b.tests.join(", ")})`).join(", ")),
    ...(p.toRedo.length ? ["à refaire : " + p.toRedo.map(r => r.label.replace(/\s*\(.*\)$/, "")).join(", ")] : []),
    ...(p.toCheck.length ? ["à vérifier : " + p.toCheck.map(c => c.label).join(", ")] : []),
  ];
  return parts.join(" · ");
}
