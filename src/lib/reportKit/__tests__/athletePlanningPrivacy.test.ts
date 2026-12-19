import { describe, expect, it } from 'vitest';
import { preparationTimeline, calendarPreview, gapFigure } from '../editions';
import { buildAthleteProfileReportHTML } from '../../athleteProfileReport/buildAthleteProfileReportHTML';
import type { AthleteProfileReportInput } from '../../athleteProfileReport/types';

describe('Rapports : séparation confidentielle de la planification', () => {
  const roadmap = { totalWeeks: 4, startDate: '2027-01-04', phases: [{ name: 'SECRET-BLOC', startWeek: 1, endWeek: 4, focus: 'SECRET-FOCUS', targets: ['SECRET-CIBLE'] }] } as never;
  const calendar = [{ date: '2027-01-04', title: 'SECRET-SEANCE', phase: 'SECRET-PHASE' }];
  it('ne sérialise aucun intitulé privé ni cible dans la frise ou le calendrier athlète', () => {
    const athlete = preparationTimeline(roadmap, 'Ironman', true) + calendarPreview(calendar, true);
    expect(athlete).not.toContain('SECRET-');
    expect(athlete).toContain('04/01/2027');
    const coach = preparationTimeline(roadmap, 'Ironman', false) + calendarPreview(calendar);
    for (const part of ['BLOC','FOCUS','CIBLE','SEANCE','PHASE']) expect(coach).toContain('SECRET-' + part);
  });
  it('ne publie ni les messages de prescription ni les exemples de séance', () => {
    const input = {
      athleteName:'Athlète fictif', objectifLabel:'Ironman', ambitionLabel:'Finisher', generatedAt:'19/12/2026',
      sports:[], metrics:[], targetProgress:[], zoneSets:[], roadmap, calendar,
      profileNarrative:'SECRET-NARRATIF', decision:{block:'SECRET-BLOC', athleteMessage:'SECRET-MESSAGE', workouts:['SECRET-WORKOUT'],durationWeeks:4}, nextSteps:['SECRET-SUIVI']
    } as unknown as AthleteProfileReportInput;
    expect(buildAthleteProfileReportHTML(input)).not.toContain('SECRET-');
    const r = {key:'vma', label:'VMA', state:'below', value:15,unit:'km/h',zone:{low:16,high:17}, evidence:[],tier:'coaching'};
    const gap = gapFigure([{r,sport:'run',gap:6.25}] as never,false,undefined,'long-tri',()=> 'SECRET-ZONE');
    expect(gap).not.toContain('SECRET-ZONE');
    expect(gap).not.toContain('30/30');
    expect(gap).not.toContain('400 m');
  });
});
