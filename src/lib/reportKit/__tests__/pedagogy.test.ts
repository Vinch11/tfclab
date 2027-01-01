import { describe, expect, it } from 'vitest';
import { sportDiagramHTML } from '../pedagogy';
import type { StoredDurabilitySport } from '../../durability/longSessionDurability';

const durability: StoredDurabilitySport = {
  status: 'estimate', method: 'best20_early_vs_last_third', unit: 'W', meanChangePct: -5,
  sessions: [
    { id: 'a', date: '2026-10-01', name: 'Longue A', durationMin: 150, early: 200, late: 180, changePct: -10 },
    { id: 'b', date: '2026-10-08', name: 'Longue B', durationMin: 160, early: 210, late: 210, changePct: 0 },
  ], from: '2026-10-01', to: '2026-10-08', savedAt: '2026-11-01',
};

describe('detailed personal sport diagrams', () => {
  it('shows real cycling energy, absolute zones, TTE target and early/late session values', () => {
    const html = sportDiagramHTML({
      sport: 'bike',
      comparisons: [
        { key: 'vo2max', label: 'VO₂max', value: 50, unit: 'ml/kg/min' },
        { key: 'fatmax', label: 'FatMax', value: 70, target: 75, unit: '% FTP' },
      ],
      tte: [{ key: 'tte', label: 'TTE vélo', value: 35, target: 52, unit: 'min' }],
      zones: [{ id: 'Z2', label: 'Endurance', condition: 'Base aérobie', absolute: '150–180 W', heartRate: '125–140 bpm', pctRef: '60–75 %', refLabel: 'FTP' }],
      durability,
    });
    expect(html).toContain('50,0 <small>ml/kg/min</small>');
    expect(html).toContain('Cible du compass : 75,0 % FTP');
    expect(html).toContain('150–180 W');
    expect(html).toContain('125–140 bpm');
    expect(html).toContain('35 min');
    expect(html).toContain('repère TFCL 52 min');
    expect(html).toContain('200,0 W');
    expect(html).toContain('180,0 W');
    expect(html).toContain('2026-10-08');
    expect(html).not.toContain('Données insuffisantes');
  });

  it('keeps running in pace and never imports cycling FatMax or watts', () => {
    const html = sportDiagramHTML({
      sport: 'run',
      comparisons: [{ key: 'vma', label: 'VMA', value: 14.2, unit: 'km/h' }],
      tte: [{ key: 'tte', label: 'TTE course', value: 40, target: 52, unit: 'min' }],
      zones: [{ id: 'Z4', label: 'Seuil', condition: 'Endurance au seuil', absolute: '4:30–4:45 /km', heartRate: '160–170 bpm' }],
      durability: null,
    });
    expect(html).toContain('14,2 <small>km/h</small>');
    expect(html).toContain('4:30–4:45 /km');
    expect(html).toContain('12 min d’écart');
    expect(html).not.toContain('FatMax');
    expect(html).not.toContain('>200<');
  });

  it('keeps a real percentage zone when no absolute pace is available', () => {
    const html = sportDiagramHTML({
      sport: 'run', comparisons: [], tte: [], durability: null,
      zones: [{ id: 'Z6', label: 'Neuromusculaire', condition: 'Vitesse', absolute: null, heartRate: null, pctRef: '111–300 %', refLabel: '% vitesse seuil' }],
    });
    expect(html).toContain('111–300 %');
    expect(html).toContain('% vitesse seuil');
    expect(html).not.toContain('<div class="zone-absolute">—</div>');
  });

  it('omits absent personal values instead of drawing an empty fake measurement', () => {
    const html = sportDiagramHTML({ sport: 'run', comparisons: [], tte: [], zones: [], durability: null });
    expect(html).not.toContain('energy-marker');
    expect(html).not.toContain('zone-row');
    expect(html).not.toContain('durability-block');
  });
});

describe('Bêta : la durée historique ne devient pas un déficit ni une mesure', () => {
  it('garde la valeur et le repère TTE, les zones et la source, sans écart ni piste graphique', () => {
    const input = {
      sport:'bike' as const, athlete:true,
      comparisons:[
        {key:'vlamax',label:'Profil glycolytique vélo',value:0.38,unit:'mmol/L/s',source:'test_terrain',target:0.35},
        {key:'vo2max',label:'VO₂max',value:50,unit:'ml/kg/min',source:'snapshot'},
      ],
      tte:[{key:'tte',label:'TTE vélo',value:38,target:52,unit:'min',source:'records'}],
      zones:[{id:'Z2',label:'Endurance',condition:'Base',absolute:'150–180 W',heartRate:null}],
    };
    const stable = sportDiagramHTML(input);
    const beta = sportDiagramHTML({...input,betaLegacyReading:true});
    expect(stable).toContain('14 min d’écart');
    expect(stable).toContain('Mesure TFCL');
    expect(beta).toContain('38 min');
    expect(beta).toContain('52 min');
    expect(beta).toContain('150–180 W');
    expect(beta).toContain('Estimation par records');
    expect(beta).toContain('distincte du G-Index');
    expect(beta).toContain('ne décrit pas automatiquement les deux sports');
    expect(beta).not.toContain('14 min d’écart');
    expect(beta).not.toContain('class="tte-track"');
    expect(beta).not.toContain('Mesure TFCL');
    expect(beta).not.toContain('commun aux deux sports');
  });
});
