import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CompassProfileRadar } from '../CompassProfileRadar';
import { buildProfileComparisons, compareProfileAxis } from '@/lib/coachingCompass/profileComparison';
import type { CoachingCompassInput, RadarAxis, TFCLCoachingCompassResult } from '@/lib/coachingCompass/types';

const athlete = { objectif: 'IM', ambition: 'competitor' } as CoachingCompassInput;
const axis = (key: string, value: number | null, target: number) => compareProfileAxis({
  key, value, target, label: key, shortLabel: key, score: 0, icon: '', color: '', unit: '', source: 'observed',
} as RadarAxis, 'run', athlete);
it.each([[.18, 'Sous la plage'], [.32, 'Dans la plage'], [.7, 'Au-dessus de la plage'], [null, 'À mesurer']] as const)(
  'plots the VLamax band with its independent athlete value %s', (value, label) => {
    render(<CompassProfileRadar metrics={[axis('tte', 47, 50), axis('vma', 14, 16), axis('vlamax', value, .32)]} />);
    const plot = screen.getByRole('img');
    const vla = within(plot).getByText('VLamax').parentElement!;
    expect(vla.querySelector('line.compass-radar-band')).toBeTruthy();
    expect(vla).toHaveTextContent(label);
    expect(Boolean(vla.querySelector('circle.compass-radar-dot'))).toBe(value != null);
  });

it.each([
  ['confirmed', '86,9 %', true],
  ['estimate', '≈ 86,9 %', false],
  [null, 'À mesurer', false],
] as const)('rend l’axe CS / VMA dans le radar course avec sa provenance (%s)', (status, display, point) => {
  const input = { ...athlete, vma: 16, snapshotDate: '2026-12-01',
    criticalMetrics: status && { running: { status, critical: 13.9 / 3.6, reserve: 200, latestEffortDate: '2026-12-01' } } };
  const makeAxis = (key: string) => ({ key, label: key, shortLabel: key, unit: 'km/h', score: 0, icon: '', color: '', target: null, value: 16 });
  const result = { presentation: { sport: 'triathlon', disciplineAxes: { run: [makeAxis('vma'), makeAxis('vo2max')], bike: [makeAxis('ftpkg')] } } } as TFCLCoachingCompassResult;
  const [bike, run] = buildProfileComparisons(input, result, '2026-12-11');
  expect(bike.metrics.some(m => m.key === 'csvma')).toBe(false);
  render(<CompassProfileRadar metrics={run.metrics} />);
  const axis = within(screen.getByRole('img')).getByText('CS / VMA').parentElement!;
  expect(axis).toHaveTextContent(display);
  expect(Boolean(axis.querySelector('.compass-radar-dot'))).toBe(point);
  expect(Boolean(axis.querySelector('[data-testid=cs-vma-provisional-point]'))).toBe(status === 'estimate');
  const gauge = within(screen.getByTestId('compass-csvma-position'));
  expect(gauge.getByText('85,4–91 %')).toBeVisible();
  expect(Boolean(gauge.queryByTestId('cs-vma-gauge-marker'))).toBe(status != null);
  fireEvent.click(gauge.getByRole('button', { name: 'Voir le détail' }));
  expect(screen.getByText(status ? /VC 13,9 km\/h/ : /vitesse critique à renseigner/)).toBeVisible();
  expect(screen.getByText('Grille de référence CS / VMA')).toBeVisible();
  if (status === 'estimate') expect(screen.getByText('Lecture indicative · Dans le repère TFCL · à confirmer')).toBeVisible();
});
