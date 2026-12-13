import { describe, expect, it } from 'vitest';
import { buildDiagnosticProtocolHTML } from '../buildDiagnosticProtocolHTML';
import { j2ForTime, parseTrackTime, suggestTrackProfile, TRACK_J2_GUIDE } from '../trackProtocol';

describe('Choix du J2 dans TESTING TFCL', () => {
  it('reprend les noms et les quatre plages du guide Nolio', () => {
    expect(TRACK_J2_GUIDE.map(row => [row.range, row.name])).toEqual([
      ['Moins de 10’38', 'J2 CS 3600 · Long'],
      ['10’38 à 12’29', 'J2 CS 3000 · Standard'],
      ['12’30 à 15’25', 'J2 CS 2600 · Inter.'],
      ['15’26 à 22’30', 'J2 CS 2000 · Court'],
    ]);
    const html = buildDiagnosticProtocolHTML('track-day');
    for (const { name, range } of TRACK_J2_GUIDE) {
      expect(html).toContain(name);
      expect(html).toContain(range);
    }
    expect(buildDiagnosticProtocolHTML('track-day', undefined, undefined, {profile:'standard',express:true})).not.toContain('J2 CS 3000');
    expect(buildDiagnosticProtocolHTML('bike-day')).not.toContain('J2 CS 3000');
  });
  it('accepte les chronos et les anciennes valeurs enregistrées en secondes', () => {
    for (const t of ['12:30', '12’30', "12'30", '12′30″', '750', '750 s']) expect(parseTrackTime(t)).toBe(750);
    for (const t of ['', '0', '-10', '0:00', '10:60', '9:3', 'abc']) expect(parseTrackTime(t)).toBeNull();
    expect(j2ForTime(parseTrackTime('22:31'))).toBeNull();
    expect(j2ForTime(null)).toBeNull();
  });
  it('conserve les choix du moteur TFCL à chaque seconde, bornes comprises', () => {
    for (let t = 300; t <= 1350; ++t) expect(j2ForTime(t)?.profile).toBe(suggestTrackProfile(10800 / t));
    expect(['10:37','10:38','12:29','12:30','15:25','15:26','22:30'].map(t => j2ForTime(parseTrackTime(t))?.profile))
      .toEqual(['long','standard','standard','medium','medium','short','short']);
  });
});
