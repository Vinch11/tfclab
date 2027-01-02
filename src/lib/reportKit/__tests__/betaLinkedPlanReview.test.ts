import { describe, expect, it } from 'vitest';
import { linkedPlanRoadmap, type ReportRaceMilestone } from '../linkedPlanRoadmap';
import { betaLinkedPlanReviewHTML, reviewBetaLinkedPlan } from '../betaLinkedPlanReview';
import { preparationTimeline } from '../editions';
import { buildAthleteProfileReportHTML } from '../../athleteProfileReport/buildAthleteProfileReportHTML';
import { buildBetaProjection } from '../../beta/betaProjection';
import type { AthleteProfileReportInput } from '../../athleteProfileReport/types';

const template = { name: 'Modèle privé <test>', nbWeeks: 8, cycles: [
  {name:'Bloc spécifique privé',description:'CONSIGNES-PRIVEES',week:1,day:1,endWeek:8,endDay:7}
]};
const linked = linkedPlanRoadmap(template, '2027-01-04')!;
const a: ReportRaceMilestone = { date:'2027-06-20',name:'Objectif A',priority:'A' };
const b: ReportRaceMilestone = { date:'2027-02-28',name:'Intermédiaire B',priority:'B' };
const projection = buildBetaProjection({ date:'2026-12-20', ftp:250 },{ goal:'IM',ambition:'competitor',today:'2027-01-02' });
const input = {athleteName:'Athlète fictif',objectifLabel:'Ironman',ambitionLabel:'Compétiteur',mainRace:'Objectif A · 20/06/2027',
  snapshotDate:'2026-12-20',generatedAt:'02/01/2027',sports:[],metrics:[],zoneSets:[],targetProgress:[],calendar:[],roadmap:linked,milestones:[a],
} as unknown as AthleteProfileReportInput;

describe('Bêta : vérifier la période du modèle Nolio lié',()=>{
  it('ne fait pas passer un modèle plus court et non relié à une course pour la préparation A',()=>{
    const review = reviewBetaLinkedPlan(linked,[a]);
    expect(review).toMatchObject({state:'unmatched',roadmap:null,start:'2027-01-04',end:'2027-02-28'});
    const coach=betaLinkedPlanReviewHTML(review,false);
    for(const text of ['Planification non confirmée','04/01/2027','28/02/2027','20/06/2027','Modèle privé &lt;test&gt;','Plan Nolio']) expect(coach).toContain(text);
    expect(coach).not.toContain('CONSIGNES-PRIVEES');
    expect(betaLinkedPlanReviewHTML(review,true)).not.toContain('Modèle privé');
    const stable = buildAthleteProfileReportHTML(input);
    const beta = buildAthleteProfileReportHTML({...input,betaProjection:projection});
    expect(stable).toContain('8 semaines jusqu’à l’objectif');
    expect(beta).toContain('data-beta-linked-plan="unmatched"');
    expect(beta).not.toContain('8 semaines jusqu’à l’objectif');
    expect(beta).not.toContain('grandes étapes du modèle Nolio lié');
    expect(beta).not.toContain('CONSIGNES-PRIVEES');
    expect(beta).toContain('Objectif A');
    expect(buildAthleteProfileReportHTML(input)).toBe(stable);
  });
  it('montre le modèle lié si une course est dans la dernière semaine, même intermédiaire, sans annoncer un plan jusqu’à A',()=>{
    const review=reviewBetaLinkedPlan(linked,[b,a]);
    expect(review.state).toBe('dated-match');expect(review.roadmap).toBe(linked);
    expect(betaLinkedPlanReviewHTML(review,false)).toContain('Intermédiaire B');
    expect(betaLinkedPlanReviewHTML(review,false)).toContain('Course A du dossier');
    const coach=preparationTimeline(review.roadmap,'Objectif A',false,true);
    expect(coach).toContain('8 semaines dans le modèle lié');
    expect(coach).not.toContain('8 semaines jusqu’à l’objectif');
    expect(coach).not.toContain('Objectif A</strong>');
    expect(coach).toContain('CONSIGNES-PRIVEES');
    const athlete=buildAthleteProfileReportHTML({...input,milestones:[b,a],betaProjection:projection});
    expect(athlete).toContain('data-beta-linked-plan="dated-match"');
    expect(athlete).toContain('grandes étapes du modèle Nolio lié');
    expect(athlete).not.toContain('CONSIGNES-PRIVEES');
  });
  it('respecte le jour de course dans la dernière semaine, pas le jour suivant ni la semaine précédente',()=>{
    for(const date of ['2027-02-22','2027-02-28']) expect(reviewBetaLinkedPlan(linked,[{...a,date}]).state).toBe('dated-match');
    for(const date of ['2027-02-21','2027-03-01','2027-02-30']) expect(reviewBetaLinkedPlan(linked,[{...a,date}]).state).toBe('unmatched');
  });
  it('distingue la période non établie, le modèle illisible et l’absence de modèle',()=>{
    expect(reviewBetaLinkedPlan({...linked,startDate:undefined},[a]).state).toBe('undated');
    expect(reviewBetaLinkedPlan({...linked,startDate:'2027-02-30'},[a]).state).toBe('undated');
    expect(reviewBetaLinkedPlan({...linked,totalWeeks:-1},[a]).state).toBe('undated');
    expect(reviewBetaLinkedPlan({...linked,totalWeeks:2},[a]).state).toBe('undated');
    const theoretical={...linked,source:undefined};
    expect(reviewBetaLinkedPlan(theoretical,[a]).roadmap).toBe(theoretical);
    expect(reviewBetaLinkedPlan(theoretical,[a],true)).toMatchObject({state:'unavailable',roadmap:null});
    expect(reviewBetaLinkedPlan(null,[a]).state).toBe('not-linked');
  });
});
