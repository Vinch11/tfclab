/**
 * Priorité des courses d'une saison (A, B, C), choisie par le coach dans « Courses et objectifs »
 * et lue par le Brief IA et la page du plan Nolio.
 *
 * - A : objectif de la saison (plusieurs possibles) ; le plan est construit à rebours, affûtage complet.
 * - B : course de préparation ; quelques jours allégés avant, sert de test ou de répétition.
 * - C : séance d'entraînement ; ni affûtage ni activation, intensité imposée, jamais à fond.
 *
 * Stockée dans `athletes.refs.racePriorities` ({ [id de la course]: "A" | "B" | "C" }).
 * Sans choix du coach, une course de la distance de l'objectif principal est A ; les autres
 * restent « à classer », jamais devinées.
 */
import { raceKindFromObjective } from "@/lib/raceSimulation/raceCard";

export type RacePriority = "A" | "B" | "C";
export const RACE_PRIORITIES: RacePriority[] = ["A", "B", "C"];
export const RACE_PRIORITY_LABEL: Record<RacePriority, string> = {
  A: "Objectif A",
  B: "Course B (préparation)",
  C: "Course C (entraînement)",
};

const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isPriority = (v: unknown): v is RacePriority => v === "A" || v === "B" || v === "C";

export function readRacePriorities(refs: unknown): Record<string, RacePriority> {
  const raw = isObj(refs) ? refs.racePriorities : null;
  if (!isObj(raw)) return {};
  const out: Record<string, RacePriority> = {};
  for (const [id, p] of Object.entries(raw)) if (isPriority(p)) out[id] = p;
  return out;
}

/** Refs de l'athlète avec la priorité de cette course posée (ou retirée avec null), le reste intact. */
export function withRacePriority(refs: unknown, raceId: string, priority: RacePriority | null): Record<string, unknown> {
  const base = isObj(refs) ? { ...refs } : {};
  const next = { ...readRacePriorities(refs) };
  if (priority) next[raceId] = priority;
  else delete next[raceId];
  base.racePriorities = next;
  return base;
}

export interface RacePriorityResult { priority: RacePriority | null; explicit: boolean }

/** Priorité d'une course : choix du coach, sinon A si elle a la distance de l'objectif principal, sinon à classer. */
export function racePriority(race: { id?: string | null; race_type: string }, refs: unknown, mainGoal: string | null | undefined): RacePriorityResult {
  const chosen = race.id ? readRacePriorities(refs)[race.id] : undefined;
  if (chosen) return { priority: chosen, explicit: true };
  const mainKind = raceKindFromObjective(mainGoal).kind;
  if (mainKind && raceKindFromObjective(race.race_type).kind === mainKind) return { priority: "A", explicit: false };
  return { priority: null, explicit: false };
}
