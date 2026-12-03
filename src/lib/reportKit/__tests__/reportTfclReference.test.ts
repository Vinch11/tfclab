import { describe, expect, it } from 'vitest';
import { buildFactorStates, type FactorRow } from '../../coachingCompass/factorStates';
import type { CoachingCompassInput, RadarAxis, TFCLCoachingCompassResult } from '../../coachingCompass/types';
import { gapFigure } from '../editions';
import { rangeGauge } from '../visualFigures';

const axis = (key: string, value: number | null, target: number | null, unit: string): RadarAxis =>
  ({ key, label: key, shortLabel: key, value, target, score: 0, unit, source: 'snapshot', icon: '', color: '' });
const compass = { presentation: { sport: 'triathlon', disciplineAxes: { bike: [axis('vo2max', 48, 49.3, 'ml/kg/min')], run: [] } } } as unknown as TFCLCoachingCompassResult;
const input = { objectif: 'IM', ambition: 'competitor', athleteAge: 51, athleteSex: 'F' } as CoachingCompassInput;

describe('rapports : même repère TFCL que le tableau de bord (03/12/2026)', () => {
  const vo2 = buildFactorStates(input, compass).sections.find(s => s.sport === 'bike')!.rows.find(r => r.key === 'vo2max') as FactorRow;

  it('le cadran compare au repère TFCL ; seule l’édition coach rappelle l’idéal des études', () => {
    expect(vo2).toMatchObject({ tier: 'coaching', state: 'below', zone: { low: 49.3, high: 49.3 } });
    const coach = rangeGauge(vo2, undefined, false, { note: vo2.engineNote ?? undefined });
    expect(coach).toContain('Repère interne TFCL');
    expect(coach).toContain('Pour comparaison, idéal des études');
    const athlete = rangeGauge(vo2, undefined, true, {});
    expect(athlete).toContain('Repère de ton objectif');
    expect(athlete).not.toContain('idéal des études');
  });

  it('le tableau des écarts de l’édition coach cite aussi l’idéal des études, pas celui de l’athlète', () => {
    const gaps = [{ r: vo2, sport: 'bike' as const, gap: 2.6 }];
    expect(gapFigure(gaps as never, true)).toContain('Pour comparaison, idéal des études');
    expect(gapFigure(gaps as never, false)).not.toContain('idéal des études');
  });
});
