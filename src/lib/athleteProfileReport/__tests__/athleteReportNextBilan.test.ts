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

  it('les glucides à prévoir en course viennent de la simulation : un seul récapitulatif par discipline', () => {
    const cell = (text: string) => ({ text, known: true });
    const row = (sport: string, discipline: string, intensity: string, burn: string, gh: [number, number]) => ({ sport, discipline, label: discipline, intensity: cell(intensity), burn: cell(burn), intake: cell(`${gh[0]}–${gh[1]} g/h`), intakeWhy: null, burnGH: null, gh, minutes: 300 });
    const summary = { title: 'Intensité et glucides en course', raceLabel: 'Ironman', hasRaceData: true, runOnly: false, notes: [],
      rows: [row('bike', 'Vélo', '130–135 W', '≈ 50 g/h', [60, 75]), row('run', 'Course à pied', '5:40–5:50 min/km', '≈ 45 g/h', [45, 60])] };
    const html = buildAthleteProfileReportHTML({ ...(base as object), raceIntensity: { summary, limit: null } } as never);
    expect(html).toContain('Intensité et glucides en course');
    expect(html).toContain('60–75 g/h');
    expect(html).toContain('45–60 g/h');
    expect(html).toContain('≈ 50 g/h');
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

it("insère la projection dans la structure native sans modifier le contenu stable", async()=>{
  const {buildBetaProjection}=await import("../../beta/betaProjection");
  const projection=buildBetaProjection({date:"2026-11-25",ftp:250},{goal:"IM",ambition:"competitor",today:"2026-11-26"});
  const stable=buildAthleteProfileReportHTML(base);
  const beta=buildAthleteProfileReportHTML({...base as object,betaProjection:projection} as never);
  const parse=(html:string)=>new DOMParser().parseFromString(html.slice(html.indexOf("<main"),html.lastIndexOf("</main>")+7),"text/html");
  const b=parse(beta),s=parse(stable);
  expect(b.querySelectorAll('[data-beta-native="athlete"]')).toHaveLength(2);
  expect(b.querySelector("#vue-ensemble")!.compareDocumentPosition(b.querySelector("#preparation")!)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(b.querySelector("#beta-profil")!.compareDocumentPosition(b.querySelector("#preparation")!)&Node.DOCUMENT_POSITION_PRECEDING).toBeTruthy();
  expect(b.querySelector("#beta-suivi")!.compareDocumentPosition(b.querySelector("#suivi")!)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(b.querySelector("[data-beta-chapter]")).toBeNull();
  expect(b.querySelector('[data-athlete-quick-overview]')).not.toBeNull();
  expect(s.querySelector('[data-athlete-quick-overview]')).toBeNull();
  expect(s.querySelector('.athlete-first-page')).toBeNull();
  expect(s.querySelector('.folio-cover')?.textContent).toContain('Ambition');
  expect(s.querySelector('#portrait')!.compareDocumentPosition(s.querySelector('#preparation')!)&Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(buildAthleteProfileReportHTML(base)).toBe(stable);
  expect(stable).not.toContain('athlete-quick-overview');
});
