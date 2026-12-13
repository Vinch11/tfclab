import { CRITICAL_POLICY, stability, type RunQuality, type CriticalEffort, type CriticalFit, type CriticalSport } from './criticalEfforts';

/**
 * Stored critical metrics on a snapshot (`snapshots.critical_metrics`).
 * - `estimate`: fitted from records/unconfirmed efforts — shown, never adjusts sessions.
 * - `confirmed`: eligible fit (≥3 confirmed efforts, quality checks passed) + explicit coach approval.
 * cycling: critical = CP (W), reserve = W′ (J). running: critical = CS (m/s), reserve = D′ (m).
 */
export interface StoredCriticalSport {
  runQuality?: RunQuality;
  critical: number;
  reserve: number;
  status: 'estimate' | 'confirmed';
  efforts: CriticalEffort[];
  r2: number | null;
  residualPct: number;
  sensitivityPct: number | null;
  warnings: string[];
  savedAt: string;
  latestEffortDate: string;
  /** Coach opinion; 'reject' blocks session proposals even for confirmed values. */
  coachReview?: { verdict: 'valid' | 'reserve' | 'reject'; text: string; date: string };
}
export type CriticalMetricKey = CriticalSport | 'runningPower';
export type StoredCriticalMetrics = Partial<Record<CriticalMetricKey, StoredCriticalSport>>;

export function toStoredCritical(fit: CriticalFit, efforts: CriticalEffort[], coachApproved: boolean, today: string): StoredCriticalSport | null {
  if (fit.status === 'insufficient' || !(fit.critical > 0) || !(fit.reserve > 0)) return null;
  const dates = efforts.map(e => e.date).filter(Boolean).sort();
  return {
    critical: fit.critical, reserve: fit.reserve,
    ...(fit.runQuality ? { runQuality: fit.runQuality } : {}),
    status: fit.status === 'eligible' && coachApproved ? 'confirmed' : 'estimate',
    efforts, r2: fit.r2, residualPct: fit.residualPct, sensitivityPct: fit.sensitivityPct,
    warnings: [...fit.errors, ...fit.warnings], savedAt: today, latestEffortDate: dates[dates.length - 1] ?? '',
  };
}

const finitePositive = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

/** Shared JSON envelope also contains date-stamped protocol inputs, goals and durability. */
export function criticalEnvelope(raw: unknown): Record<string, unknown> {
  let value = raw;
  if (typeof raw === 'string') { try { value = JSON.parse(raw); } catch { return {}; } }
  return value && typeof value === 'object' && !Array.isArray(value) ? { ...value as Record<string, unknown> } : {};
}

export function parseStoredCriticalMetrics(raw: unknown): StoredCriticalMetrics {
  const value = criticalEnvelope(raw);
  const out: StoredCriticalMetrics = {};
  for (const sport of ['running', 'cycling', 'runningPower'] as const) {
    const s = (value as Record<string, unknown>)[sport] as Partial<StoredCriticalSport> | undefined;
    if (!s || !finitePositive(s.critical) || !finitePositive(s.reserve) || (s.status !== 'estimate' && s.status !== 'confirmed')) continue;
    out[sport] = { ...s, efforts: Array.isArray(s.efforts) ? s.efforts : [], warnings: Array.isArray(s.warnings) ? s.warnings : [], latestEffortDate: s.latestEffortDate ?? '', savedAt: s.savedAt ?? '', r2: s.r2 ?? null, residualPct: s.residualPct ?? 0, sensitivityPct: s.sensitivityPct ?? null } as StoredCriticalSport;
  }
  return out;
}

export const recentRunningSpeed = (m: StoredCriticalSport | undefined, today: string): m is StoredCriticalSport & { status: 'confirmed' } => {
  if (!m || m.status !== 'confirmed' || m.coachReview?.verdict === 'reject' ||
      m.efforts.some(e => e.measurement === 'power') ||
      (m.runQuality && stability(m.runQuality.speedPct, 'speed') !== 'stable')) return false;
  const days = (Date.parse(today.slice(0, 10)) - Date.parse(m.latestEffortDate.slice(0, 10))) / 86400000;
  return days >= 0 && days <= CRITICAL_POLICY.maxAgeDays;
};

/** Garder une seule proposition en attente, sans écraser la référence active ni les autres sports. */
export function mergeRunningTest(raw: unknown, next: StoredCriticalSport, today: string) {
  const out = criticalEnvelope(raw);
  const old = parseStoredCriticalMetrics(raw).running;
  if (recentRunningSpeed(old, today) &&
      (!recentRunningSpeed(next, today) || next.latestEffortDate < old.latestEffortDate)) {
    out.runningCandidate = next;
  } else {
    out.running = next;
    delete out.runningCandidate;
  }
  return out;
}

/** Convention TFCL. Un seuil mesuré indépendamment garde la priorité. */
export const RUN_THRESHOLD_TO_CRITICAL = 1.01;

export function referencePace(snapshot: {
  critical_metrics?: unknown; field_sources?: unknown; pace_threshold_sec_per_km?: number | null;
} | null | undefined, today = new Date().toISOString().slice(0, 10)): number | null {
  const pace = snapshot?.pace_threshold_sec_per_km;
  if (!pace || !Number.isFinite(pace) || pace <= 0) return null;
  const meta = (snapshot?.field_sources as Record<string, { source?: string } | string> | undefined)?.pace_threshold_sec_per_km;
  if ((typeof meta === 'string' ? meta : meta?.source) !== 'track_day_cs') return pace;
  const running = parseStoredCriticalMetrics(snapshot?.critical_metrics).running;
  // La CS peut avoir été actualisée séparément, depuis les repères critiques.
  return recentRunningSpeed(running, today) ? Math.round(1000 * RUN_THRESHOLD_TO_CRITICAL / running.critical) : null;
}

export const reserveUsable = (m: StoredCriticalSport) => !m.runQuality || stability(m.runQuality.reservePct, 'reserve') === 'stable';

/** Only coach-confirmed, recent values may produce session proposals. */
export function criticalForSessions(metrics: StoredCriticalMetrics, sport: CriticalSport, today: string): { value: StoredCriticalSport | null; reason: string | null } {
  const m = metrics[sport];
  if (!m) return { value: null, reason: 'Données insuffisantes' };
  if (sport === 'running' && m.efforts.some(e => e.measurement === 'power')) return { value: null, reason: 'Puissance course : aucune prescription automatique' };
  if (m.status !== 'confirmed') return { value: null, reason: 'Estimation non validée par le coach' };
  if (m.coachReview?.verdict === 'reject') return { value: null, reason: 'Écarté par l’avis du coach' };
  if (sport === 'running' && m.runQuality && stability(m.runQuality.speedPct, 'speed') !== 'stable')
    return { value: null, reason: 'CS à vérifier avant de proposer des intervalles.' };
  if (sport === 'running' && !reserveUsable(m)) return { value: null, reason: 'D′ incertain. Les propositions fondées sur la réserve sont suspendues.' };
  const age = (Date.parse(today + 'T00:00:00Z') - Date.parse(m.latestEffortDate + 'T00:00:00Z')) / 86400000;
  if (!Number.isFinite(age) || age < 0 || age > CRITICAL_POLICY.maxAgeDays) return { value: null, reason: `Tests de plus de ${CRITICAL_POLICY.maxAgeDays} jours — à refaire` };
  return { value: m, reason: null };
}
