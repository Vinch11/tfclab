import { describe, expect, it } from 'vitest';
import { buildAthleteProfileReportHTML, plainBlock } from '../buildAthleteProfileReportHTML';
import { num } from '../../reportKit';
import { niceStep, tracePlot } from '../../reportKit/visualFigures';

const base = {
  athleteName: 'Athlète test', objectifLabel: 'Ironman', ambitionLabel: 'Compétiteur', age: 40, generatedAt: '04/12/2026', snapshotDate: '2026-11-25',
  dataCompleteness: 80, readiness: null, profileNarrative: 'Profil.', metrics: [], radar: [], economyAxis: null, targetProgress: [], limiters: [], levers: [],
  decision: null, zoneSets: [], roadmap: null, nextSteps: [], glossary: [], sports: ['bike', 'run'],
} as never;

describe('rapport athlète du 04/12/2026', () => {
  it('« Ton prochain bilan » liste les tests à faire (bloc de quel Day) et à refaire, comme la carte Profil', () => {
    const html = buildAthleteProfileReportHTML({ ...(base as object), nextBilan: {
      toDo: [{ label: 'Track Day', blocks: [{ n: 3, what: '1 500 m et 3 000 m maximaux', tests: ['CS'] }] }],
      toRedo: [], toCheck: [{ label: 'VMA course', reason: 'allure seuil à 91 % de la VMA' }] } } as never);
    expect(html).toContain('Tests à faire au prochain bilan');
    expect(html).toContain('<b>Track Day</b> · bloc 3 : 1 500 m et 3 000 m maximaux → CS');
    expect(html).toContain('<b>VMA course</b> · allure seuil à 91 % de la VMA');
  });

  it('les glucides à prévoir en course viennent de la simulation, à côté de la dépense du modèle', () => {
    const html = buildAthleteProfileReportHTML({ ...(base as object), raceCarbs: [{ label: 'Vélo', gh: [60, 75] }, { label: 'Course à pied', gh: [45, 60] }] } as never);
    expect(html).toContain('À prévoir en course');
    expect(html).toContain('Vélo : 60–75 g de glucides par heure · Course à pied : 45–60 g de glucides par heure');
  });

  it('pas de nom interne de bloc ni de décimales inutiles', () => {
    expect(plainBlock('Semaine Endurance Longue')).toBe('tenir l’effort plus longtemps');
    expect(num(15.45, 1)).toBe('15,5');
  });

  it('graduations rondes et unité seule dans la légende', () => {
    expect(niceStep(204, 3)).toBe(100);
    expect(niceStep(0.9, 3)).toBe(0.5);
    const svg = tracePlot({ title: 't', xLabel: 'Puissance (W)', yLabel: 'Oxydation (g/h)', source: 's', reading: 'r',
      traces: [{ label: 'Glucides', points: [{ x: 70, y: 20 }, { x: 135, y: 60 }, { x: 200, y: 190 }] }], guides: [{ value: 100, label: 'Repère' }] });
    expect(svg).toContain('>0</text>');
    expect(svg).toContain('>100</text>');
    expect(svg).not.toMatch(/67,9|135,9/);
    expect(svg).toContain('Repère · 100 g/h');
  });
});
