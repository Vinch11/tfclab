import { assertEquals } from 'jsr:@std/assert@1';
import { cleanText, structuredTrainingIds, templateContent, templateSummaries, workoutParts, workoutSteps } from './planTemplate.ts';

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
    { week: 1, day: 2, kind: 'training', name: 'Nage', sport: 'swim', sportName: 'Natation', description: 'A B', durationSec: 2100, distanceKm: 1.65, rpe: 3, goalType: null, steps: '', parts: [] },
    { week: 2, day: 7, kind: 'competition', name: 'IRONMAN 70.3', sport: 'other', sportName: 'Triathlon', description: 'Course A', durationSec: null, distanceKm: 113, rpe: null, goalType: 'a', steps: '', parts: [] },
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

Deno.test('Les séances structurées sont repérées et leur déroulé est rattaché à la bonne séance', () => {
  const content = { plan: { id: 'pfr_1', name: 'Plan', nb_weeks: 1 }, weeks: [{ week: 1, days: [{ day: 2, items: [
    { type: 'training', id: 'ptrn_a', name: 'Piste', sport: 'spt_run', description: 'x', has_structured_workout: true },
    { type: 'training', id: 'ptrn_b', name: 'Libre', sport: 'spt_run', description: 'y', has_structured_workout: false },
    { type: 'competition', id: 'pcmp_1', name: 'Course', sport: 'spt_run', has_structured_workout: true },
    { type: 'training', id: '../x', name: 'Invalide', sport: 'spt_run', has_structured_workout: true },
  ] }] }] };
  assertEquals(structuredTrainingIds(content), ['ptrn_a']);
  const part = { sec: 0, m: 4000, metric: 'VMA', lo: 76, hi: 79, rest: false };
  const t = templateContent(content, sports, {}, new Map([['ptrn_a', { steps: '5 × :\n– 800 m', parts: [part] }]]));
  assertEquals(t.sessions.map(s => s.steps), ['5 × :\n– 800 m', '', '', '']);
  assertEquals(t.sessions.map(s => s.parts.length), [1, 0, 0, 0]);
});

Deno.test('Le déroulé Nolio est lisible : sans la description recopiée, répétitions et cibles en clair', () => {
  const detail = {
    description: { untrusted_text: 'Piste : 5 × 800 m sous le seuil.\nCette semaine · Volume. Reste relâché.' },
    summary: { untrusted_text: 'Piste : 5 × 800 m sous le seuil.  \nCette semaine · Volume. Reste relâché.\n\n15\' @62% - 72% VMA Échauffement Z2\n\n-- 5x\n\n800 m @76% - 79% VMA | @84% - 87% FC Max Corps de séance Sous-seuil\n\n200 m @55% - 62% VMA Repos Trot\n\n--\n\n10\' @55% - 62% VMA Récupération Z1\n\n' },
  };
  assertEquals(workoutSteps(detail), [
    "Échauffement : 15' à 62–72 % VMA — Z2",
    '5 × :',
    '– 800 m à 76–79 % VMA · 84–87 % FC Max Sous-seuil',
    '– Repos : 200 m à 55–62 % VMA — Trot',
    "Récupération : 10' à 55–62 % VMA — Z1",
  ].join('\n'));
});

Deno.test('Le déroulé d\'une séance de force nomme les exercices, séries et répétitions', () => {
  const detail = {
    description: 'Phase d\'adaptation.',
    summary: 'Phase d\'adaptation.\n\n5\' Facile 3/10 Échauffement Rameur\n\nCircuit A - Superset  \n  Goblet squat 12 rep Difficile 6/10 12 rep Difficile 6/10  \n  Gainage 30" 30"  \n  récup 1\'30\n\n3\' Récupération Étirements\n\n',
  };
  assertEquals(workoutSteps(detail), [
    "Échauffement : 5' RPE 3 — Rameur",
    'Circuit A :',
    '– Goblet squat : 2 × 12 rép. · RPE 6',
    '– Gainage : 2 × 30"',
    "– récupération 1'30 entre les tours",
    "Récupération : 3' — Étirements",
  ].join('\n'));
});

Deno.test('Sans résumé Nolio, aucun déroulé n\'est inventé', () => {
  assertEquals(workoutSteps({ description: 'Footing', summary: null }), '');
  assertEquals(workoutSteps({ description: 'Footing', summary: 'Footing' }), '');
});

Deno.test('Les parts du déroulé déplient les répétitions et regroupent les cibles', () => {
  const u = (v: string) => ({ untrusted_text: v });
  const workout = [
    { kind: u('step'), duration: { value: 600, unit: u('s') }, targets: [{ type: 'metric', metric: u('VMA'), percent: 62, percent_max: 72 }], intensity: u('warmup') },
    { kind: u('repeat'), times: 7, steps: [
      { kind: u('step'), distance: { value: 1, unit: u('km') }, targets: [{ type: 'metric', metric: u('VMA'), percent: 76, percent_max: 79 }, { type: 'metric', metric: u('FCMAX'), percent: 84, percent_max: 87 }], intensity: u('work') },
      { kind: u('step'), duration: { value: 45, unit: u('s') }, targets: [{ type: 'metric', metric: u('VMA'), percent: 55, percent_max: 62 }], intensity: u('rest') },
    ] },
    { kind: u('step'), duration: { value: 120, unit: u('s') }, targets: [{ type: 'metric', metric: u('VMA'), percent: 55, percent_max: 62 }], intensity: u('cooldown') },
    { kind: u('superset'), rounds: 2, exercises: [] },
  ];
  assertEquals(workoutParts(workout), [
    { sec: 600, m: 0, metric: 'VMA', lo: 62, hi: 72, rest: false },
    { sec: 0, m: 7000, metric: 'VMA', lo: 76, hi: 79, rest: false },
    { sec: 435, m: 0, metric: 'VMA', lo: 55, hi: 62, rest: true },
  ]);
  assertEquals(workoutParts(null), []);
});
