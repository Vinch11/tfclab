import { expect, it } from 'vitest';
import { publishedRaceStatistics } from '../raceStatistics';
import { buildProfileComparisons } from '../profileComparison';
import { computeCoachingCompass } from '../computeCoachingCompass';
import { idealReference } from '../idealReferences';
import { buildFactorStates } from '../factorStates';
import type { CoachingCompassInput } from '../types';

const runner = { objectif: 'Semi', ambition: 'competitor', athleteAge: 42, athleteSex: 'M',
  sportFocus: 'run', tteEffectif: { tte_min: 35, source: 'observed', confidence: .9 }, vo2max: 49, vma: 14, vlamaxEffectif: { value: .57, source: 'estimated', confidence: .6 } } as CoachingCompassInput;
const comparisons = (input: CoachingCompassInput) => buildProfileComparisons(input, computeCoachingCompass(input));
it('selects published race comparisons by population and ambition without a time', () => {
  expect(publishedRaceStatistics(runner)?.scenario?.minutes).toBe(98.8);
  expect(publishedRaceStatistics({ ...runner, ambition: 'age_group' })?.scenario?.minutes).toBe(107.9);
  expect(publishedRaceStatistics({ ...runner, athleteSex: 'F' })?.scenario?.minutes).toBe(107.6);
  expect(publishedRaceStatistics({ ...runner, objectif: 'Marathon', ambition: 'age_group' })?.scenario?.minutes).toBe(244.5);
  for (const ambition of ['finisher', 'elite', 'world_class']) expect(publishedRaceStatistics({ ...runner, ambition })?.scenario).toBeNull();
  for (const input of [{ athleteSex: null }, { athleteAge: 13 }, { athleteAge: 60 }, { objectif: 'Trail' }, { objectif: '70.3' }]) {
    expect(publishedRaceStatistics({ ...runner, ...input })).toBeNull();
  }
  const tri = publishedRaceStatistics({ ...runner, objectif: 'IM', athleteAge: 18 });
  expect(tri?.category).toBe('Hommes 18–24 ans');
  expect(tri?.rows[0].minutes).toBeCloseTo(756 + 7 / 60);
  expect(tri?.scenario).toBeNull();
});
it('radar and factor states share one reference per factor: the engine (TFCL) target, ideal for comparison', () => {
  const metric = (input: CoachingCompassInput, sport: number, key: string) => comparisons(input)[sport].metrics.find(m => m.key === key);
  const vo2 = metric(runner, 0, 'vo2max')!;
  expect(vo2.reference?.kind).toBe('coaching');
  expect(vo2.reference?.low).toBe(vo2.engineTarget);
  expect(vo2.ideal).toMatchObject(idealReference('vo2max', { objective: 'Semi', ambition: 'competitor', sport: 'run', age: 42, sex: 'M' })!);
  expect(comparisons(runner)[0].metrics.some(m => m.key === 'raceSpeed')).toBe(false);
  const triInput = { ...runner, objectif: 'IM', sportFocus: 'triathlon' } as CoachingCompassInput;
  expect(comparisons(triInput).flatMap(g => g.metrics).some(m => m.reference?.kind === 'cohort')).toBe(false);
  // Même zone et même état sur le radar et dans la liste.
  for (const input of [runner, triInput, { ...runner, vo2max: 70 }]) {
    const states = buildFactorStates(input, computeCoachingCompass(input));
    for (const g of comparisons(input)) for (const m of g.metrics.filter(m => ['vo2max', 'vma', 'ftpkg'].includes(m.key) && m.reference && m.value != null)) {
      const row = states.sections.find(s => s.sport === g.sport)!.rows.find(r => r.key === m.key)!;
      expect(row.zone).toMatchObject({ low: m.reference!.low, high: m.reference!.high });
      expect(row.state).toBe(m.status);
    }
  }
});
