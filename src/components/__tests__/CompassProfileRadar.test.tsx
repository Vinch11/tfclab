import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it } from 'vitest';
import { CompassProfileRadar } from '../CompassProfileRadar';
import { buildProfileComparisons, compareProfileAxis } from '@/lib/coachingCompass/profileComparison';
import type { CoachingCompassInput, RadarAxis, TFCLCoachingCompassResult } from '@/lib/coachingCompass/types';

const athlete = { objectif: 'IM', ambition: 'competitor' } as CoachingCompassInput;
const axis = (key: string, value: number | null, target: number) => compareProfileAxis({
  key, value, target, label: key, shortLabel: key, score: 0, icon: '', color: '', unit: '', source: 'observed',
} as RadarAxis, 'run', athlete);
it.each([[.18, 'en dessous'], [.32, 'Dans la plage'], [.7, 'au-dessus'], [null, 'À mesurer']] as const)(
  'plots the VLamax band with its independent athlete value %s', (value, label) => {
    render(<CompassProfileRadar metrics={[axis('tte', 47, 50), axis('vma', 14, 16), axis('vlamax', value, .32)]} />);
    const plot = screen.getByRole('img');
    const vla = within(plot).getByText('VLamax').parentElement!;
    expect(vla.querySelector('line.compass-radar-band')).toBeTruthy();
    expect(screen.getByTestId('radar-reading-vlamax')).toHaveTextContent(label);
    expect(vla.textContent).not.toContain('mmol/L/s');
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
  const row = screen.getByTestId('radar-reading-csvma');
  expect(row).toHaveTextContent(display === 'À mesurer' ? display : display.replace(' %', ''));
  expect(axis.querySelectorAll('text')).toHaveLength(1);
  expect(Boolean(axis.querySelector('.compass-radar-dot'))).toBe(point);
  expect(Boolean(axis.querySelector('[data-testid=cs-vma-provisional-point]'))).toBe(status === 'estimate');
  expect(screen.queryByTestId('compass-csvma-position')).not.toBeInTheDocument();
  if (status) {
    const interval = screen.getByTestId('radar-reference-range-csvma');
    expect(interval.querySelectorAll('.compass-radar-range-cap')).toHaveLength(2);
    const line = interval.querySelector('line.compass-radar-band')!;
    const distance = (x:string,y:string) => Math.hypot(Number(x)-210,Number(y)-190);
    expect(distance(line.getAttribute('x1')!,line.getAttribute('y1')!)).toBeCloseTo(108);
    expect(distance(line.getAttribute('x2')!,line.getAttribute('y2')!)).toBeCloseTo(108 * 91 / 85.4);
    expect(row).toHaveTextContent('Dans la plage');
  }
  fireEvent.click(screen.getByRole('button', { name: 'CS / VMA' }));
  const gauge = within(screen.getByTestId('compass-csvma-position'));
  expect(gauge.getByText('85,4–91 %')).toBeVisible();
  expect(Boolean(gauge.queryByTestId('cs-vma-gauge-marker'))).toBe(status != null);
  expect(screen.getByText(status ? /VC 13,9 km\/h/ : /vitesse critique à renseigner/)).toBeVisible();
  expect(screen.getByText('Grille de référence CS / VMA')).toBeVisible();
  if (status === 'estimate') expect(screen.getByText('Lecture indicative · Dans le repère TFCL · à confirmer')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'VMA' }));
  expect(screen.queryByTestId('compass-csvma-position')).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole('button', { name: 'CS / VMA' }));
  expect(screen.getByTestId('compass-csvma-position')).toBeVisible();
  fireEvent.click(screen.getByRole('button', { name: 'CS / VMA' }));
  expect(screen.queryByTestId('compass-csvma-position')).not.toBeInTheDocument();
});

it('separates all numbers from the plot and distinguishes a single-value reference even at exact equality', () => {
  render(<CompassProfileRadar metrics={[axis('vo2max', 52, 52), axis('vlamax', .38, .32), axis('vma', 15.6, 16), axis('tte', null, 50)]} />);
  const svg = screen.getByRole('img');
  expect(Array.from(svg.querySelectorAll('text')).map(n=>n.textContent)).toEqual(['VO₂max', 'VLamax', 'VMA', 'TTE']);
  const vo2 = screen.getByTestId('radar-axis-vo2max');
  expect(vo2.querySelector('.compass-radar-reference-point')).toBeTruthy();
  expect(vo2.querySelector('.compass-radar-dot')).toBeTruthy();
  expect(screen.getByTestId('radar-reading-vo2max')).toHaveTextContent('Au repère');
  expect(screen.getByTestId('radar-reading-vma')).toHaveTextContent('−0,4 en dessous');
  expect(screen.getByTestId('radar-reading-tte')).toHaveTextContent('À mesurer');
  expect(screen.getByTestId('radar-axis-tte').querySelector('.compass-radar-dot')).toBeNull();
});
