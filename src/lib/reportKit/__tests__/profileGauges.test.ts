import { describe, expect, it } from 'vitest';
import { extraGauges, gaugeSentence, swimGauge } from '../profileGauges';
import { garminBoxHTML } from '../garminBox';
import { rangeGauge } from '../visualFigures';
import { reportMetricSourceLabel } from '../terrainProvenance';
import { metricSourceLabel } from '../../coachingCompass/presentation';
import type { FactorRow } from '../../coachingCompass/factorStates';

const snap = { id: 's', athlete_id: 'a', date: '2026-11-25', source: 'manual', ftp: 188, vma: 13, pace_threshold_sec_per_km: 305, css: 110, fc_max: 192, fc_repos: 48, weight_kg: null, critical_metrics: null };
const d = { athlete: { id: 'a', goal: 'IM' }, ambition: { current: 'competitor' }, effectiveSnapshot: snap, effectiveRefs: { ftp: 188, vma: 13, fcMax: 192, css: 110 }, tests: [] };
const vmaRow = { key: 'vma', label: 'VMA', unit: 'km/h', value: 13, zone: { low: 13.9, high: 15.5, point: null }, tier: 'measured', state: 'below', basis: null, evidence: [], engineNote: null } as FactorRow;

describe('Ton profil en un regard : cadrans complémentaires', () => {
  it('vélo : intensité de course visée en % de la CP ; W/kg et durabilité à mesurer avec le test qui les donne', () => {
    const r = extraGauges(d, 'bike', [], true);
    expect(r.gauges.map(g => g.row.key)).toEqual(['racePct']);
    expect(r.pending.map(p => p.need)).toEqual(['Poids dans la fiche athlète', 'Durability Day vélo, ou 2 sorties longues dans Nolio']);
  });
  it('course : seuil en allure et en % de la VMA', () => {
    const r = extraGauges(d, 'run', [vmaRow], true);
    const thr = r.gauges.find(g => g.row.key === 'thresholdSpeed')!;
    expect(thr.display!(thr.row.value!)).toBe('5:05/km');
    expect(Math.round(r.gauges.find(g => g.row.key === 'thresholdPctVma')!.row.value!)).toBe(91);
  });
  it('course avec une VC : le cadran « VC en % de la VMA » remplace le « seuil en % de la VMA »', () => {
    const csRow = { key: 'csvma', label: 'Vitesse critique en % de la VMA', unit: '%', value: 86.9, zone: { low: 85.4, high: 86.9, point: 86.1 }, tier: 'cohort', state: 'inside', basis: null, evidence: [], engineNote: null } as FactorRow;
    const keys = extraGauges(d, 'run', [vmaRow, csRow], true).gauges.map(g => g.row.key);
    expect(keys).toContain('thresholdSpeed');
    expect(keys).not.toContain('thresholdPctVma');
    // VC non lisible (pas de zone) : l'ancien cadran reste.
    expect(extraGauges(d, 'run', [vmaRow, { ...csRow, zone: null, state: 'none' }], true).gauges.map(g => g.row.key)).toContain('thresholdPctVma');
  });
  it('natation : CSS affichée en allure /100 m', () => {
    const g = swimGauge(d, true)!;
    expect(g.display!(g.row.value!)).toBe('1:50/100 m');
  });
  it('chaque repère a sa phrase pédagogique', () => {
    for (const key of ['vo2max', 'vlamax', 'tte', 'ftpkg', 'vma', 'racePct', 'durability', 'thresholdSpeed', 'thresholdPctVma', 'csvma', 'css'])
      expect(gaugeSentence(key, 'run', true).length).toBeGreaterThan(30);
  });
});

describe('VLamax et zones Garmin', () => {
  it('la VLamax des tests de terrain s’affiche « Mesure TFCL » ; une mesure labo reste « Labo »', () => {
    expect(metricSourceLabel('estimation', 'vlamax')).toContain('Mesure TFCL');
    expect(metricSourceLabel('test_labo', 'vlamax')).toBe('🧪 Labo');
    expect(metricSourceLabel('estimation')).toBe('📐 Estimation');
  });
  it('encadré Garmin : 5 zones avec puissance et FC', () => {
    const zones = [1, 2, 3, 4, 5].map(n => ({ n, color: ['gris', 'bleu', 'vert', 'orange', 'rouge'][n - 1], tfcl: 'Z' + n, hr: [100 + n * 10, 110 + n * 10], min: n === 1 ? 0 : 100 + n * 20, max: n === 5 ? null : 120 + n * 20 })) as never;
    const html = garminBoxHTML(zones, 'bike', true);
    expect(html.match(/<tr><td>/g)?.length).toBe(5);
    expect(html).toContain('Zones Garmin · vélo');
    expect(html).toContain('ta montre');
  });
});

describe('fourchettes vérifiées (25/11/2026)', () => {
  it('Ironman : 63–72 % de la CP ; seuil : 82–90 % de la VMA', () => {
    const bike = extraGauges(d, 'bike', [], false).gauges.find(g => g.row.key === 'racePct')!;
    expect(bike.row.zone).toMatchObject({ low: 63, high: 72 });
    expect(bike.basis).toContain('IF 0,65–0,75');
    const run = extraGauges(d, 'run', [vmaRow], false).gauges.find(g => g.row.key === 'thresholdPctVma')!;
    expect(run.row.zone).toMatchObject({ low: 82, high: 90 });
    expect(run.basis).toContain('vérifier d’abord la VMA');
  });
  it('CSS : repère femmes ≈ 8 % plus lent que le repère hommes', () => {
    const men = swimGauge({ ...d, athlete: { ...d.athlete, sex: 'M' } }, true)!;
    const women = swimGauge({ ...d, athlete: { ...d.athlete, sex: 'F' } }, true)!;
    expect(men.display!(men.row.zone!.high)).toBe('1:28/100 m');
    expect(women.display!(women.row.zone!.high)).toBe('1:35/100 m');
  });
});

describe('Bêta : les anciennes jauges ne simulent pas une comparaison validée', () => {
  it('conserve le chiffre et le repère historique de VLamax sans aiguille ni assimilation au G-Index', () => {
    const row: FactorRow = {...vmaRow, key:'vlamax', label:'VLamax', unit:'mmol/L/s', value:0.36, zone:{low:0.25,high:0.35,point:null}};
    const source = reportMetricSourceLabel('test_terrain','vlamax',true);
    expect(reportMetricSourceLabel('test_terrain','vlamax')).toContain('Mesure TFCL');
    expect(source).not.toContain('Mesure TFCL');
    expect(reportMetricSourceLabel('test_labo','vlamax',true)).toContain('laboratoire déclaré');
    const stable = rangeGauge(row, reportMetricSourceLabel('test_terrain','vlamax'), true);
    const beta = rangeGauge(row, source, true, {betaLegacyReading:true});
    expect(stable).toContain('<svg');
    expect(stable).toContain('Mesure TFCL');
    expect(beta).toContain('data-beta-legacy-observation="vlamax"');
    expect(beta).toContain('0,36');
    expect(beta).toContain('0,25');
    expect(beta).toContain('distincte du G-Index');
    expect(beta).not.toContain('<svg');
    expect(beta).not.toContain('Mesure TFCL');
  });
  it('sépare les durées historiques, la durabilité et les autres jauges', () => {
    for (const key of ['tte','durability']) {
      const row = {...vmaRow, key, value:37, unit:key === 'tte' ? 'min' : '%', zone:{low:50,high:50,point:null}};
      const html = rangeGauge(row,'Estimation',false,{betaLegacyReading:true});
      expect(html).toContain(`data-beta-legacy-observation="${key}"`);
      expect(html).toContain('37');
      expect(html).toContain('comparaison non revalidée');
      expect(html).not.toContain('<svg');
    }
    const beta = rangeGauge(vmaRow,undefined,true,{betaLegacyReading:true});
    expect(beta).toContain('<svg');
    expect(beta).toContain('Repère historique TFCL 2.1');
    expect(rangeGauge(vmaRow,undefined,true)).toContain('Repère de ton objectif');
  });
});
