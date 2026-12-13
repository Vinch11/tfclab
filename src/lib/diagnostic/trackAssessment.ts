import { reviewCriticalSpeed } from './criticalSpeedResults';
import { trackDayEfforts } from './trackDayCriticalSpeed';
import { trackDistances, type TrackProfile, TRACK_VERSION } from './trackProtocol';
import { THRESHOLD_TO_CRITICAL } from '../zones/anchoredZoneGrid';

export type TrackAssessmentInput = {
  profile: TrackProfile;
  express: boolean;
  seconds: number[];
  date: string;
  today: string;
  surface: string;
  approved: boolean;
};

/** Un test incomplet ne doit jamais être ajusté en retirant silencieusement le point gênant. */
export function assessTrack(input: TrackAssessmentInput) {
  const { profile, express, seconds, date, today, surface } = input;
  const metres = trackDistances(profile, express);
  if (seconds.length !== metres.length || !seconds.every(t => Number.isFinite(t) && t > 0)) return null;
  const approved = !express && input.approved;
  const runs = metres.map((m, i) => ({ metres: m, sec: seconds[i] }));
  const efforts = trackDayEfforts(runs, date, surface, approved);
  const { fit, stored } = reviewCriticalSpeed(efforts, approved, today);
  const csKmh = fit.critical * 3.6;
  const reference = stored?.status === 'confirmed';
  const estimatedThreshold = reference ? csKmh / THRESHOLD_TO_CRITICAL.run : null;
  const trackDay = { protocol: TRACK_VERSION, profile, express, runs, date, surface,
    csMs: fit.critical || null, dPrimeM: fit.reserve || null, estimatedThreshold };
  return { fit, stored, trackDay, csKmh, estimatedThreshold, reference };
}
