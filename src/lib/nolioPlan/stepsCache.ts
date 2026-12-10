/**
 * Cache navigateur des déroulés d'un modèle de plan Nolio (10/12/2026).
 *
 * Nolio ne donne pas le déroulé des séances avec le contenu du modèle : TFCL relit chaque
 * séance structurée, une requête par séance (235 pour un plan Ironman de 26 semaines). Le
 * quota de l'application TFCL chez Nolio est partagé et compté à l'heure : rouvrir un gros
 * plan plusieurs fois suffisait à l'épuiser, et le PDF sortait alors sans aucun déroulé.
 * Les déroulés déjà lus sont gardés ici, liés à la date de modification du modèle : tant
 * que le modèle n'a pas changé, seules les séances manquantes sont relues.
 */
import type { TemplateContent, WorkoutPart } from "./templateToPlan";

export interface StepsCache { updatedAt: string; details: Record<string, { steps: string; parts: WorkoutPart[] }> }

const KEY = (id: string) => `tfcl.nolioPlanSteps.v1.${id}`;
const SAFE = /^pfr_[A-Za-z0-9_-]+$/;

export function readStepsCache(store: Pick<Storage, "getItem"> | null, templateId: string): StepsCache | null {
  if (!store || !SAFE.test(templateId)) return null;
  try {
    const v = JSON.parse(store.getItem(KEY(templateId)) ?? "null");
    if (!v || typeof v.updatedAt !== "string" || !v.details || typeof v.details !== "object") return null;
    return v as StepsCache;
  } catch { return null; }
}

export function writeStepsCache(store: Pick<Storage, "setItem"> | null, templateId: string, cache: StepsCache): void {
  if (!store || !SAFE.test(templateId)) return;
  try { store.setItem(KEY(templateId), JSON.stringify(cache)); } catch { /* stockage plein ou refusé : on relira */ }
}

/** Ids à annoncer à Nolio comme déjà connus (jamais plus de 400). */
export function knownIds(cache: StepsCache | null): string[] {
  return cache ? Object.keys(cache.details).filter(id => /^ptrn_[A-Za-z0-9_-]+$/.test(id)).slice(0, 400) : [];
}

/**
 * Complète le contenu relu avec les déroulés du cache (seulement si Nolio a confirmé que le
 * modèle n'a pas changé : `reused`), puis rend le cache à jour avec tout ce qui est connu.
 */
export function mergeSteps(content: TemplateContent, updatedAt: string | null, cache: StepsCache | null, reused: boolean): { content: TemplateContent; cache: StepsCache | null } {
  const usable = reused && cache && updatedAt && cache.updatedAt === updatedAt ? cache.details : {};
  const sessions = content.sessions.map(s => {
    const known = s.id ? usable[s.id] : undefined;
    return known && !(s.steps ?? "").trim() && !(s.parts ?? []).length ? { ...s, steps: known.steps, parts: known.parts } : s;
  });
  if (!updatedAt) return { content: { ...content, sessions }, cache: null };
  const details: StepsCache["details"] = {};
  for (const s of sessions) if (s.id && ((s.steps ?? "").trim() || (s.parts ?? []).length)) details[s.id] = { steps: s.steps ?? "", parts: s.parts ?? [] };
  return { content: { ...content, sessions }, cache: { updatedAt, details } };
}
