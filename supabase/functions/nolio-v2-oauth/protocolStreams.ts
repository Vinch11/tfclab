import type { NumericStreams } from './streamSummary.ts';

/**
 * Explicit read-only allowlist. Heart rate is opt-in and original-resolution only:
 * the legacy minute summary averages each channel independently and cannot prove
 * simultaneous HR and output coverage. Do not infer units or expose arbitrary streams.
 */
export function selectProtocolStreams(payload: unknown, includeHeartRate: boolean): NumericStreams {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return {};
  return Object.fromEntries(Object.entries(payload).filter(([key, value]) =>
    (/^stream_(time|watts|power|speed|velocity)$/.test(key) ||
      (includeHeartRate && key === 'stream_heartrate')) && Array.isArray(value)
  ).map(([key, value]) => [key, (value as unknown[]).map(v =>
    typeof v === 'number' && Number.isFinite(v) ? v : null
  )]));
}
