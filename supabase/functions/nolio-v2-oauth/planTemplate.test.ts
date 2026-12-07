import { assertEquals } from 'jsr:@std/assert@1';
import { cleanText, templateContent, templateSummaries } from './planTemplate.ts';

const sports = [
  { id: 'spt_swim', name: 'Natation', slug: 'natation', sport_base: 'b_swim' },
  { id: 'spt_road', name: 'Vélo - Route', slug: 'velo-route', sport_base: 'b_bike' },
  { id: 'spt_run', name: 'Course à pied', slug: 'course-a-pied', sport_base: 'b_run' },
  { id: 'spt_tri', name: 'Triathlon', slug: 'triathlon', sport_base: null, is_multisport: true },
];

Deno.test('Le contenu d\'un modèle Nolio donne séances, compétitions, phases et notes, sans doublon de cycle', () => {
  const content = {
    plan: { id: 'pfr_1', name: 'Plan 70.3', nb_weeks: 2 },
    weeks: [
      { week: 1, days: [
        { day: 1, items: [{ type: 'cycle', id: 'pcyc_1', name: 'Reprise', description: '', week: 1, day: 1, end_week: 2, end_day: 7 }] },
        { day: 2, items: [
          { type: 'cycle', id: 'pcyc_1', name: 'Reprise', week: 1, day: 1, end_week: 2, end_day: 7 },
          { type: 'training', id: 'ptrn_1', name: { untrusted_text: 'Nage' }, sport: 'spt_swim', description: 'A\u0007 B', duration: { value: 2100, unit: 's' }, distance: { value: 1.65, unit: { untrusted_text: 'km' } }, rpe: 3, week: 1, day: 2 },
          { type: 'note', id: 'pnot_1', name: 'Repos', description: 'Jour férié', week: 1, day: 2 },
        ] },
      ] },
      { week: 2, days: [{ day: 7, items: [{ type: 'competition', id: 'pcmp_1', name: 'IRONMAN 70.3', goal_type: 'a', sport: 'spt_tri', description: 'Course A', duration: null, distance: { value: 113, unit: 'km' }, week: 2, day: 7 }] }] },
    ],
  };
  const t = templateContent(content, sports, { id: 'pfr_1', description: 'Description du plan' });
  assertEquals(t.name, 'Plan 70.3');
  assertEquals(t.description, 'Description du plan');
  assertEquals(t.cycles, [{ name: 'Reprise', description: '', week: 1, day: 1, endWeek: 2, endDay: 7 }]);
  assertEquals(t.notes, [{ week: 1, day: 2, text: 'Repos — Jour férié' }]);
  assertEquals(t.sessions, [
    { week: 1, day: 2, kind: 'training', name: 'Nage', sport: 'swim', sportName: 'Natation', description: 'A B', durationSec: 2100, distanceKm: 1.65, rpe: 3, goalType: null },
    { week: 2, day: 7, kind: 'competition', name: 'IRONMAN 70.3', sport: 'other', sportName: 'Triathlon', description: 'Course A', durationSec: null, distanceKm: 113, rpe: null, goalType: 'a' },
  ]);
});

Deno.test('La liste des modèles est triée du plus récent au plus ancien et ignore les identifiants invalides', () => {
  const list = templateSummaries([
    { id: 'pfr_old', name: 'Ancien', nb_weeks: 4, hour_per_week: 2.5, updated_at: '2026-09-01T10:00:00Z' },
    { id: 'pfr_new', name: { untrusted_text: 'Récent' }, nb_weeks: 24, hour_per_week: 10, updated_at: '2026-12-07T22:05:15Z', description: null },
    { id: 'bad', name: 'X' },
  ]);
  assertEquals(list.map(p => p.id), ['pfr_new', 'pfr_old']);
  assertEquals(list[0], { id: 'pfr_new', name: 'Récent', description: '', nbWeeks: 24, hourPerWeek: 10, updatedAt: '2026-12-07T22:05:15Z' });
});

Deno.test('Le texte est nettoyé et borné', () => {
  assertEquals(cleanText('a\r\nb\u0000', 10), 'a\nb');
  assertEquals(cleanText('x'.repeat(20), 5), 'xxxxx');
});
