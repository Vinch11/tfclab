import { fireEvent, render, screen, within } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { CompassCsVmaPosition } from '../CompassCsVmaPosition';
import type { ProfileComparison } from '@/lib/coachingCompass/profileComparison';
import { CS_VMA_ZONE } from '@/lib/criticalSpeedVmaReference';

const metric = (value: number | null, confirmed = false, eligible = true): ProfileComparison => ({
  key: 'csvma', label: 'CS / VMA', value, unit: '%', source: confirmed ? 'observed' : 'estimated',
  reference: eligible ? { low: CS_VMA_ZONE.low, high: CS_VMA_ZONE.high, kind: 'coaching', evidence: 'extrapolation' } : null,
  status: value == null ? 'missing' : !eligible ? 'unavailable' : value < CS_VMA_ZONE.low ? 'below' : value > CS_VMA_ZONE.high ? 'above' : 'inside',
  position: null, lowPosition: null, highPosition: null, scaleMin: 70, scaleMax: 98, provisionalComparison: eligible && !confirmed,
});
it('shows athlete and reference immediately, places provisional marker on fixed scale, and opens details', () => {
  const onDetails = vi.fn();
  render(<CompassCsVmaPosition metric={metric(87.4)} expanded={false} onDetails={onDetails} />);
  const card = within(screen.getByTestId('compass-csvma-position'));
  expect(card.getByText('≈ 87,4 %')).toBeVisible();
  expect(card.getByText('85,4–91 %')).toBeVisible();
  expect(card.getByText('Dans le repère')).toBeVisible();
  expect(card.getByText('Estimation · à confirmer')).toBeVisible();
  expect(card.getByText(/2 pts au-dessus de la borne basse/)).toBeVisible();
  const marker = card.getByTestId('cs-vma-gauge-marker');
  expect(marker).toHaveAttribute('data-provisional', 'true');
  expect(parseFloat(marker.style.left)).toBeCloseTo((87.4 - 70) / 28 * 100);
  fireEvent.click(card.getByRole('button', { name: 'Voir le détail' }));
  expect(onDetails).toHaveBeenCalledOnce();
});
it.each([[79, 'Retrait marqué'], [83, 'À surveiller / développer'], [85.4, 'Dans le repère'], [91, 'Dans le repère'], [93, 'Fraction élevée']] as const)('shows correct confirmed comparison for %s', (value, label) => {
  render(<CompassCsVmaPosition metric={metric(value, true)} expanded={false} onDetails={() => {}} />);
  expect(screen.getByText(label)).toBeVisible();
  expect(screen.getByTestId('cs-vma-gauge-marker')).toHaveAttribute('data-provisional', 'false');
  expect(screen.queryByText('Estimation · à confirmer')).not.toBeInTheDocument();
});
it.each([null, 88, 102])('no personal marker when data are missing, ineligible or implausible (%s)', value => {
  render(<CompassCsVmaPosition metric={metric(value, false, false)} expanded={false} onDetails={() => {}} />);
  expect(screen.getByText('Comparaison indisponible')).toBeVisible();
  expect(screen.queryByTestId('cs-vma-gauge-marker')).not.toBeInTheDocument();
});

it('identifie la donnée manquante sur la carte fermée', () => {
  const detail = 'VMA du bilan · 16,0 km/h · vitesse critique à renseigner';
  render(<CompassCsVmaPosition metric={{ ...metric(null, false, false), detail }} expanded={false} onDetails={vi.fn()} />);
  expect(screen.getByText(detail)).toBeVisible();
  expect(screen.queryByTestId('cs-vma-gauge-marker')).not.toBeInTheDocument();
});
