import { assertEquals } from 'jsr:@std/assert@1';
import { historyCompetitions, historyPeriodAllowed, historySessions, sportMap } from './trainingHistory.ts';

const sports = [
  { id: 'spt_swim', name: 'Natation', slug: 'natation', sport_base: 'b_swim' },
  { id: 'spt_ow', name: 'Eau Libre', slug: 'eau-libre', sport_base: 'b_swim' },
  { id: 'spt_road', name: 'Vélo - Route', slug: 'velo-route', sport_base: 'b_bike' },
  { id: 'spt_ht', name: 'Vélo - Home Trainer', slug: 'velo-home-trainer', sport_base: 'b_bike' },
  { id: 'spt_commute', name: 'Vélo - Déplacement', slug: 'velo-deplacement', sport_base: 'b_bike' },
  { id: 'spt_run', name: 'Course à pied', slug: 'course-a-pied', sport_base: 'b_run' },
  { id: 'spt_tread', name: 'Course à pied - Tapis', slug: 'course-a-pied-tapis', sport_base: 'b_run' },
  { id: 'spt_walk', name: 'Marche nordique', slug: 'marche-nordique', sport_base: 'b_run' },
  { id: 'spt_str', name: 'Renforcement musculaire', slug: 'renforcement-musculaire', sport_base: 'b_flex' },
  { id: 'spt_golf', name: 'Golf', slug: 'golf', sport_base: null },
  { id: 'spt_tri', name: 'Triathlon', slug: 'triathlon', sport_base: null, is_multisport: true },
];

Deno.test('Les sports Nolio sont rangés par famille, sans compter les déplacements ni la marche', () => {
  const kinds = sportMap(sports);
  assertEquals([...kinds.values()], ['swim', 'swim', 'bike', 'bike', 'other', 'run', 'run', 'other', 'strength', 'other', 'other']);
});

Deno.test('Une séance ne garde que date, famille, durée, distance et charge (formats API et MCP)', () => {
  const out = historySessions([
    { id: 'trn_1', date_start: '2026-12-04', sport: 'spt_run', duration: { value: 2705, unit: 's' }, distance: { value: 10.466, unit: 'km' }, load: { coggan: 56.8, foster: null }, start_latitude: 50.7 },
    { id: 'trn_2', date_start: '2026-11-30', sport: 'spt_swim', duration: { value: 50, unit: { untrusted_text: 'min' } }, distance: { value: 2200, unit: 'm' }, load: null },
    { id: 'trn_3', sport: 'spt_run' },
  ], sports);
  assertEquals(out, [
    { date: '2026-12-04', sport: 'run', durationSec: 2705, distanceKm: 10.47, load: 56.8 },
    { date: '2026-11-30', sport: 'swim', durationSec: 3000, distanceKm: 2.2, load: null },
  ]);
});

Deno.test('Les parties d\'une même compétition sont regroupées, le nom est nettoyé', () => {
  const out = historyCompetitions([
    { date_start: '2026-05-31', sport: 'spt_swim', name: 'IM 70.3  Kraichgau', duration: { value: 1709, unit: 's' }, distance: { value: 1.85, unit: 'km' } },
    { date_start: '2026-05-31', sport: 'spt_road', name: 'IM 70.3 Kraichgau', duration: { value: 9690, unit: 's' }, distance: { value: 86.3, unit: 'km' } },
    { date_start: '2026-04-19', sport: 'spt_run', name: { untrusted_text: 'Voir https://exemple.be' }, duration: { value: 5686, unit: 's' }, distance: { value: 21.2, unit: 'km' } },
  ], sports);
  assertEquals(out, [
    { date: '2026-05-31', name: 'IM 70.3 Kraichgau', sport: 'other', durationSec: 11399, distanceKm: 88.15 },
    { date: '2026-04-19', name: 'Compétition', sport: 'run', durationSec: 5686, distanceKm: 21.2 },
  ]);
});

Deno.test('La période lue est bornée à 400 jours', () => {
  assertEquals(historyPeriodAllowed('2025-12-07', '2026-12-07'), true);
  assertEquals(historyPeriodAllowed('2024-01-01', '2026-12-07'), false);
});
