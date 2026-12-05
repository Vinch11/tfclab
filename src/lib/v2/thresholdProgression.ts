/**
 * Progression des blocs au seuil selon la durée tenue aujourd'hui (TTE).
 * Source unique : le texte du plan (thresholdRepsForTte) et l'exemple du rapport athlète
 * (priorityExample) en dérivent, pour que l'athlète lise la même consigne partout.
 * Répétitions ≈ 40–50 % de la TTE, temps total ≈ 1 à 1,5 TTE, puis +2 à 5 min par semaine
 * (pratique des coachs ; Coggan, Seiler).
 */
export interface ThresholdProgression {
  /** Nombre de blocs (3 si TTE < 30 min, sinon 2). */
  reps: number;
  /** Durée d'un bloc au départ, en minutes. */
  rep: number;
  /** Blocs déjà longs (≥ 20 min) : +5 min par semaine jusqu'à 2×30 min ; sinon +2 à 3 min vers 2×20-30 min. */
  long: boolean;
}

export function thresholdProgression(tteMin: number | null | undefined): ThresholdProgression | null {
  if (typeof tteMin !== "number" || !Number.isFinite(tteMin) || tteMin <= 0) return null;
  const rep = Math.max(6, Math.min(30, Math.round((tteMin * 0.5) / 2) * 2));
  return { reps: tteMin < 30 ? 3 : 2, rep, long: rep >= 20 };
}
