import { describe, expect, it } from 'vitest';
import { stability } from '../../criticalEfforts';
import { criticalForSessions, referencePace, mergeRunningTest } from '../../criticalMetrics';
import { readRunningCriticalSpeed } from '../../criticalSpeedVma';
import { anchoredRunGrid } from '../../zones/anchoredZoneGrid';
import { assessTrack } from '../trackAssessment';
import { buildTrackCampaign, buildTrackSeries, buildVmaDay } from '../dayTestNolioSessions';
import { buildDiagnosticProtocolHTML } from '../buildDiagnosticProtocolHTML';
import { PROFILE_IDS, suggestTrackProfile, trackDistances } from '../trackProtocol';
import { completeInPlace } from '../daySnapshot';

const today = '2026-12-13';
const check = (seconds = [680, 322, 200], approved = true, date = today) => assessTrack({
  profile: 'standard', seconds, approved, date, express: seconds.length === 2, today, surface: 'piste',
})!;
const fields = { pace_threshold_sec_per_km: { source: 'track_day_cs' } };
describe('Contrôles du Track Day', () => {
  it('accepte la vitesse stable sur 11:20 / 5:22 / 3:20, tout en suspendant D′', () => {
    const test = check();
    expect(test.stored?.status).toBe('confirmed');
    expect(test.csKmh).toBeCloseTo(15.019, 3);
    expect(test.fit.runQuality?.speedPct).toBeCloseTo(1.76, 2);
    expect(test.fit.runQuality?.reservePct).toBeCloseTo(11.47, 2);
    const metrics = { running: test.stored! };
    expect(criticalForSessions(metrics, 'running', today).value).toBeNull();
    expect(anchoredRunGrid({ critical_metrics: metrics }, { today })?.source).toBe('critical_confirmed');
  });
  it('distingue les six limites sans les appliquer à la puissance', () => {
    expect([2, 2.01, 5, 5.01, null].map(v => stability(v, 'speed'))).toEqual(['stable', 'review', 'review', 'low', 'unknown']);
    expect([10, 10.01, 20, 20.01, null].map(v => stability(v, 'reserve'))).toEqual(['stable', 'review', 'review', 'low', 'unknown']);
  });
  it('ne reconstitue pas la CS par le seuil hérité, y compris si rejetée ou périmée', () => {
    const valid = check([680,320,200]).stored!;
    for (const running of [undefined, check(undefined, false).stored, check([680,325,200]).stored, check([680,200]).stored,
      { ...valid, latestEffortDate: '2026-10-10' }, { ...valid, latestEffortDate: '2027-01-01' },
      { ...valid, coachReview: { verdict: 'reject' } }]) {
      const snap = { critical_metrics: { running }, pace_threshold_sec_per_km: 242, field_sources: fields };
      expect(anchoredRunGrid(snap, { today })).toBeNull();
      expect(referencePace(snap, today)).toBeNull();
      const grid = anchoredRunGrid({ ...snap, vma: 17 }, { today });
      expect(grid?.source).toBe('vma_estimate');
      expect(grid?.measured).toBe(false);
      expect(grid?.alerts.join(' ')).toContain('exclu');
      expect(readRunningCriticalSpeed({ running },17,today,today)?.usable).not.toBe(true);
    }
  });
  it('recalcule le seuil dérivé après une nouvelle validation et respecte un seuil mesuré', () => {
    const snap = { critical_metrics: { running: check([680,320,200]).stored }, pace_threshold_sec_per_km: 255 };
    expect(referencePace({ ...snap, field_sources: fields }, today)).toBe(242);
    expect(referencePace({ ...snap, field_sources: { pace_threshold_sec_per_km: { source: "test_20min" } } }, today)).toBe(255);
  });
  it('ne remplace ni la référence récente ni un seuil indépendant ni la VMA labo', () => {
    const active = check([680,320,200]).stored!;
    const record = { running: active, cycling: { sport: 'cycling' } };
    const merged = mergeRunningTest(record, check([690,200]).stored!, today);
    expect(merged.running).toEqual(active);
    expect(merged.runningCandidate).toMatchObject({ status: 'estimate' });
    expect(merged.cycling).toEqual(record.cycling);
    const patch = completeInPlace({ date: today, vma: 17, pace_threshold_sec_per_km: 242,
      field_sources: { ...fields, vma: { source: 'vma_test' } } } as never, {
      id: 'a', athlete_id:'b', date:'2026-12-11', source:'lab', vma:16, pace_threshold_sec_per_km:253,
      field_sources: { pace_threshold_sec_per_km: { source:'test_20min' }, vma: { source: 'lab' } },
    } as never);
    expect(patch).toMatchObject({ pace_threshold_sec_per_km:253, vma:16, field_sources: {
      vma: { source:'lab', testDate:'2026-12-11' }, pace_threshold_sec_per_km: { source:'test_20min', testDate:'2026-12-11' },
    } });
    expect(readRunningCriticalSpeed(record, 17, today, today, 'estimated_1500')?.usable).toBe(false);
  });
  it('ne valide ni date future, ni test incomplet, ni suivi Express', () => {
    expect(check([680,320,200], true, '2026-12-14').reference).toBe(false);
    expect(check([680,0,200])).toBeNull();
    expect(check([680,200]).estimatedThreshold).toBeNull();
    expect(check([680,200]).csKmh).toBeCloseTo(15);
    expect(check([920,320,200]).stored).toBeNull();
  });
  it('propose les quatre séries et sépare sprints, vitesse critique et VMA', () => {
    expect([10,13,16,19].map(suggestTrackProfile)).toEqual(PROFILE_IDS);
    const [sprints, cs] = buildTrackCampaign();
    expect(cs.dayIndex - sprints.dayIndex).toBe(2);
    expect(sprints.structuredWorkout.some(s => s.type === 'step' && s.step_duration_value === 15)).toBe(true);
    expect(buildVmaDay().structuredWorkout.some(s => s.type === 'step' && s.step_duration_value === 360)).toBe(true);
  });
  for (const profile of PROFILE_IDS) for (const express of [true,false]) {
    it(profile + ' · même saisie, mêmes distances PDF et montre · express ' + express, () => {
      const distances = trackDistances(profile, express);
      const html = buildDiagnosticProtocolHTML('track-day','Test',undefined,{ profile, express });
      const session = buildTrackSeries(profile, express);
      expect(session.structuredWorkout.flatMap(s => s.type === 'step' && s.step_duration_type === 'distance' ? [s.step_duration_value] : [])).toEqual(distances);
      expect(html).toContain(distances.join(' / ') + ' m');
      for (const d of distances) expect(html).toContain('Temps ' + d + ' m');
      if (express) expect(html).not.toContain('Temps ' + trackDistances(profile)[1] + ' m');
      const speed = distances[0] / 780;
      const result = assessTrack({ profile, express, seconds: distances.map(m => (m - 100) / speed), date: today, today, surface:'piste', approved:true })!;
      expect(result.stored?.critical).toBeCloseTo(speed);
      expect(result.reference).toBe(!express);
    });
  }
});
