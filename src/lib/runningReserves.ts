import type { TargetStatus } from './nolioPlan/athleteTargets';

export const runningKeys = ['VITESSECRITIQUERUNNING', 'RESERVED', 'PUISSANCECRITIQUERUNNING', 'RESERVEWRUNNING'] as const;
export type RunKey = typeof runningKeys[number];
export type RunningReference = { key: RunKey; value: number; unit: string; date: string };
export const runLabels: Record<RunKey, string> = {
  VITESSECRITIQUERUNNING: 'Vitesse critique course', RESERVED: 'Réserve D′ course',
  PUISSANCECRITIQUERUNNING: 'Puissance critique course', RESERVEWRUNNING: 'Réserve W′ course',
};
export type ReserveMode = 'distance' | 'power';
export const decimal = (n: number) => n.toLocaleString('fr-BE', { maximumFractionDigits: 2 });

/** Nolio's numeric pace ("allure") uses seconds per distance even when the display unit is min/km. */
export function runningReferences(targets: TargetStatus[], from: string, to: string): RunningReference[] {
  return targets.flatMap(t => {
    if (t.status !== 'set' || !runningKeys.includes(t.key as RunKey) || !Number.isFinite(t.value) || t.value <= 0 ||
        !/^\d{4}-\d{2}-\d{2}$/.test(t.date) || t.date < from || t.date > to) return [];
    let value = t.value;
    let unit: string;
    switch (t.key) {
      case 'RESERVED': if (t.unit !== 'm') return []; unit = 'm'; break;
      case 'RESERVEWRUNNING':
        if (t.unit !== 'kJ' && t.unit !== 'J') return [];
        if (t.unit === 'J') value /= 1000;
        unit = 'kJ'; break;
      case 'PUISSANCECRITIQUERUNNING': if (t.unit !== 'W') return []; unit = 'W'; break;
      case 'VITESSECRITIQUERUNNING':
        if (t.unit === 'min/km' || t.unit === 's/km') {
          if (value < 60) return []; // ambiguous pace encoding
          value = 3600 / value;
        } else if (t.unit === 'm/s') value *= 3.6;
        else if (t.unit !== 'km/h') return [];
        if (value > 60) return [];
        unit = 'km/h'; break;
      default: return [];
    }
    return [{ key: t.key as RunKey, date: t.date, unit, value }];
  });
}

export function canImportReference(ref: RunningReference, existing: RunningReference[]) {
  const prior = existing.find(r => r.key === ref.key);
  return !prior || ref.date > prior.date || (ref.date === prior.date && ref.value !== prior.value);
}

export type ReserveStep = { seconds: number; intensity: number; label?: string };
export type BalancePoint = { time: number; balance: number };
/** SI internally (m/s, m or W, J). Recovery half-life is an explicit scenario assumption. */
export function reserveCurve(critical: number, capacity: number, steps: ReserveStep[], halfLife: number | null) {
  if (![critical, capacity].every(n => Number.isFinite(n) && n > 0) || !steps.length ||
      (halfLife !== null && (!Number.isFinite(halfLife) || halfLife <= 0)) ||
      steps.some(s => !Number.isFinite(s.seconds) || s.seconds <= 0 || !Number.isFinite(s.intensity) || s.intensity < 0)) return null;
  let time = 0, balance = capacity, firstEmpty: number | null = null;
  const points: BalancePoint[] = [{ time, balance }];
  for (const step of steps) {
    const excess = step.intensity - critical;
    if (excess > 0) {
      if (excess * step.seconds >= balance) {
        firstEmpty = time + balance / excess;
        points.push({ time: firstEmpty, balance: 0 });
        return { points, firstEmpty, minimum: 0 };
      }
      balance = Math.max(0, balance - excess * step.seconds);
    } else if (excess < 0 && halfLife !== null) {
      balance = capacity - (capacity - balance) * 2 ** (-step.seconds / halfLife);
    }
    time += step.seconds;
    points.push({ time, balance });
  }
  return { points, firstEmpty, minimum: points.reduce((m,p) => Math.min(m,p.balance), capacity) };
}

/** A missing sample or pause breaks continuity. Never reconstruct timestamps from indices. */
export function streamSteps(time: (number|null)[], values: (number|null)[], scale: number): ReserveStep[] | null {
  if (time.length !== values.length || time.length < 2 || !Number.isFinite(scale) || scale <= 0) return null;
  const steps: ReserveStep[] = [];
  for (let i=0; i<time.length; i++) {
    const t=time[i], v=values[i];
    if (t == null || v == null || !Number.isFinite(t) || !Number.isFinite(v) || v < 0) return null;
    if (!i) continue;
    const seconds = t - time[i-1]!;
    if (seconds <= 0 || seconds > 5) return null;
    steps.push({ seconds, intensity: scale * (v + values[i-1]!) / 2 });
  }
  return steps;
}
