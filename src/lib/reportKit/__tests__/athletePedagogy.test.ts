import { describe, expect, it } from 'vitest';
import { bikeProfileReading, objectiveFamily, priorityTeaching, runLandmarkReading } from '../athletePedagogy';
import { gapFigure } from '../editions';

describe('textes pédagogiques du rapport athlète (04/12/2026)', () => {
  it('famille d’épreuve depuis la clé ou le libellé', () => {
    expect(objectiveFamily('IM')).toBe('long-tri');
    expect(objectiveFamily('Ironman')).toBe('long-tri');
    expect(objectiveFamily('703')).toBe('long-tri');
    expect(objectiveFamily('Marathon')).toBe('long-run');
    expect(objectiveFamily('Semi-marathon')).toBe('short-run');
    expect(objectiveFamily('Olympique')).toBe('short-tri');
  });

  it('profil vélo d’Emanuela : 222 W sur 5 min, seuil 188 W → profil d’endurance, atout sur Ironman', () => {
    const t = bikeProfileReading(222, 188, 'long-tri', true)!;
    expect(t).toMatch(/^Ta puissance sur 5 min \(222 W\) est 18 % au-dessus de ton seuil \(188 W\)\. Tu as un profil d’endurance plutôt qu’explosif\./);
    expect(t).toMatch(/atout sur un triathlon longue distance/);
    expect(bikeProfileReading(300, 200, 'long-tri', true)).toMatch(/profil explosif/);
    expect(bikeProfileReading(205, 200, 'long-tri', true)).toMatch(/test de 5 min n’est pas allé au bout/);
    expect(bikeProfileReading(null, 200, 'long-tri', true)).toBeNull();
  });

  it('VMA / seuil : 91 % → endurance remarquable ou VMA sous-estimée, avec l’usage de chaque allure', () => {
    const t = runLandmarkReading(13, 305, true)!;
    expect(t).toMatch(/^Ton allure au seuil \(5:05\/km\) représente 91 % de ta VMA \(4:37\/km\)\./);
    expect(t).toMatch(/VMA est sous-estimée\. Le prochain Track Day le dira\./);
    expect(t).toMatch(/l’allure VMA \(4:37\/km\) sert aux fractions courtes/);
    expect(runLandmarkReading(16, 270, false)).toMatch(/^L’allure au seuil .* dans la plage habituelle/);
  });

  it('chaque priorité dit pourquoi elle compte, ce qu’on va faire et comment l’athlète le sentira', () => {
    const tte = priorityTeaching('tte', 'below', 'long-tri', 'bike')!;
    expect(tte.why).toMatch(/garder ta puissance à vélo sans le payer ensuite à pied/);
    // TTE course : texte propre à la course, jamais celui du vélo (rapport du 04/12/2026).
    const run = priorityTeaching('tte', 'below', 'long-tri', 'run')!;
    expect(run.why).toMatch(/tenir ton allure à pied jusqu’à la ligne, même après des heures de vélo/);
    expect(run.why).not.toMatch(/puissance à vélo/);
    expect(run.action).toMatch(/^En course à pied/);
    expect(priorityTeaching('tte', 'below', 'long-run', 'run')!.why).toMatch(/Sur une course longue/);
    expect(priorityTeaching('vo2max', 'above', 'long-tri')).toBeNull();
    expect(priorityTeaching('vlamax', 'above', 'long-tri')!.why).toMatch(/brûle vite tes sucres/);
    const row = { key: 'tte', label: 'TTE', unit: 'min', value: 43, observation: null, zone: { low: 52, high: 52, point: 52 }, tier: 'coaching', state: 'below', basis: null, evidence: [], engineNote: null };
    const athlete = gapFigure([{ r: row, sport: 'bike', gap: 17.3 }] as never, false, undefined, 'long-tri');
    expect(athlete).toContain('<b>Pour ta course :</b>');
    expect(athlete).toContain('<b>Ce qu’on va faire :</b>');
    expect(athlete).toContain('<b>Comment tu le sentiras :</b>');
    expect(athlete).toContain('plus il y a de marge de progrès');
    expect(gapFigure([{ r: row, sport: 'bike', gap: 17.3 }] as never, true)).not.toContain('Pour ta course');
    const both = gapFigure([{ r: row, sport: 'bike', gap: 17.3 }, { r: { ...row, value: 48 }, sport: 'run', gap: 7.7 }] as never, false, undefined, 'long-tri');
    expect(both.match(/sans le payer ensuite à pied/g)).toHaveLength(1);
    expect(both).toContain('tenir ton allure à pied jusqu’à la ligne');
  });
});

import { bikeProfileExample, carbsExample, IMAGE, priorityExample, runSessionExamples, vmaSession } from '../athletePedagogy';
import { thresholdRepsForTte } from '@/lib/v2/lorangStrategyEngine';

describe('exemples « Concrètement pour toi » avec les chiffres de l’athlète', () => {
  const zones = (sport: string, id: string) => ({ 'bike:Z5': '181–195 W', 'bike:Z6': '195–222 W', 'bike:Z2': '127–146 W', 'run:Z5': '5:02–5:25/km' } as Record<string, string>)[`${sport}:${id}`] ?? null;

  it('TTE : séance au seuil avec ses watts et la progression vers son repère', () => {
    expect(priorityExample('tte', 'below', 'bike', 43, 52, zones)).toBe('Aujourd’hui, tu tiens 43 min à ton seuil (181–195 W). En séance : 2 × 22 min à 181–195 W, avec 5 min faciles entre les blocs. Chaque semaine, ajoute 5 min par bloc, jusqu’à 2 × 30 min : c’est ce qui te rapproche de ton repère de 52 min.');
    expect(priorityExample('tte', 'below', 'bike', 25, 52, zones)).toMatch(/3 × 12 min .* 3 min faciles .* ajoute 2 à 3 min par bloc, jusqu’à 2 × 20 à 30 min/);
    expect(priorityExample('tte', 'below', 'run', 48, 52, zones)).toMatch(/5:02–5:25\/km/);
    expect(priorityExample('vma', 'below', 'run', 13, 15, zones)).toMatch(/30 s à 4:37\/km/);
    expect(priorityExample('tte', 'inside', 'bike', 55, 52, zones)).toBeNull();
  });

  it('profil, séances course, glucides et images sans vocabulaire technique', () => {
    expect(bikeProfileExample(222, 188, 'long-tri', true)).toMatch(/bosse de 2 km, reste autour de 188 W/);
    expect(runSessionExamples(13, 305)).toMatch(/10 × 30 s à 4:37\/km .* blocs de 8 à 30 min à 5:05\/km/);
    expect(carbsExample('Vélo', [45, 45], 360)).toMatch(/^Vélo : sur environ 6 h, cela fait 270 g de glucides au total, l’équivalent d’environ 11 gels de 25 g/);
    expect(carbsExample('Vélo', [45, 45], 40)).toBeNull();
    expect(Object.values(IMAGE).join(' ')).not.toMatch(/moteur|compass/i);
  });
});

describe('une seule consigne pour l’athlète (rapport du 05/12/2026)', () => {
  const zones = (sport: string, id: string) => (id === 'Z5' ? (sport === 'run' ? '5:02–5:25/km' : '181–195 W') : null);
  it.each([12, 19, 25, 43, 48, 60])('TTE %i min : l’exemple du rapport reprend les blocs et la cible du plan', (tte) => {
    const plan = thresholdRepsForTte(tte);
    const [, reps, rep] = plan.match(/^(\d)×(\d+)min/)!;
    const text = priorityExample('tte', 'below', 'bike', tte, 90, zones)!;
    expect(text).toContain(`${reps} × ${rep} min`);
    expect(text).toContain(plan.includes('jusqu\'à 2×30min') ? 'jusqu’à 2 × 30 min' : 'jusqu’à 2 × 20 à 30 min');
  });
  it('la séance VMA est la même dans la priorité et sur la page VMA / seuil', () => {
    const session = vmaSession(13).replace(/^Séance/, 'séance');
    expect(priorityExample('vma', 'below', 'run', 13, 15, zones)).toContain(vmaSession(13));
    expect(runSessionExamples(13, 305)).toContain(session);
    expect(`${priorityExample('vma', 'below', 'run', 13, 15, zones)} ${runSessionExamples(13, 305)}`).not.toMatch(/8 × 30 s/);
  });
});
