import {describe, expect,it} from 'vitest';
import {coachDecision,gapFigure} from '../editions';
import {buildBetaProjection} from '../../beta/betaProjection';
import {buildAthleteProfileReportHTML} from '../../athleteProfileReport/buildAthleteProfileReportHTML';
import type {ReportBrief} from '../reportBrief';
// Synthetic discrepancy: the largest comparison gap is not the prescribed factor.
const brief = {flow:{lead:null,others:[],title:'Orientation aérobie',decision:'Confirmer le seuil',instruction:'Comparer les efforts',detail:'Vérifier'},ranked:[{sport:'run',gap:15,r:{key:'vlamax',label:'VLamax',unit:'mmol/L/s',value:0.46,zone:{low:0.30,high:0.40},state:'above',tier:'coaching',evidence:[]}}],unmeasured:[],supports:[],sections:[]} as unknown as ReportBrief;
const projection = buildBetaProjection({date:'2026-12-01',ftp:242},{goal:'703',ambition:'competitor',stableHierarchy:['FTP/kg'],today:'2026-12-31'});
const base = {athleteName:'Athlète fictif',objectifLabel:'70.3',ambitionLabel:'Compétiteur',age:40,generatedAt:'31/12/2026',snapshotDate:'2026-12-01',dataCompleteness:80,readiness:null,profileNarrative:'Profil.',metrics:[],radar:[],economyAxis:null,targetProgress:[],limiters:[],levers:[],decision:null,zoneSets:[],roadmap:null,nextSteps:[],glossary:[],sports:['bike','run'],brief};
describe('Bêta: écarts comparatifs distincts des priorités du Brief',()=>{
 it('conserve la décision Stable historique et marque uniquement sa reproduction en Bêta',()=>{
  const stable=coachDecision(brief), ref=coachDecision(brief,true);
  expect(stable).toContain('Décision de coaching');
  expect(stable).not.toContain('data-beta-stable-reference');
  expect(ref).not.toContain('Décision de coaching');
  expect(ref).toContain('Comparaison TFCL 2.1 (Stable)');
  expect(ref).toContain('ce n’est ni le classement des priorités du Brief');
  expect(ref).toContain('VLamax · Course à pied');
  expect(ref).toContain('Orientation aérobie');
  expect(ref).toContain('Écarts du Compass — hors hiérarchie du Brief');
  expect(ref).not.toContain('1. VLamax');
  expect(stable).toContain('1. VLamax');
  const short=coachDecision(brief,true,true);
  expect(short).toContain('Plus grand écart affiché : VLamax · Course à pied — 15 %');
  expect(short).not.toContain('1. VLamax');
  expect(short).toContain('Repère interne TFCL');
  expect(short).not.toContain('Bloc ciblé par le moteur');
  expect(short).not.toContain('Orientation historique du Compass');

 });
 it('le tableau athlète Bêta garde les écarts chiffrés sans transformer leur ordre en conseil',()=>{
  const html=gapFigure(brief.ranked,false,brief,'other',undefined,true);
  expect(html).toContain('Elle ne dit pas quelle qualité travailler en premier');
  expect(html).toContain('VLamax');
  expect(html).toContain('0,46 mmol/L/s');
  expect(html).not.toContain('Ce qu’on va faire');
  expect(html).not.toContain('1. VLamax');
 });
 it('l’édition athlète Bêta commence par la synthèse et la préparation, puis sépare la lecture expérimentale',()=>{
  const stable=buildAthleteProfileReportHTML(base as never);
  const beta=buildAthleteProfileReportHTML({...base,betaProjection:projection} as never);
  expect(stable).toContain('Orientation de travail à confirmer avec ton coach');
  expect(beta).not.toContain('Orientation de travail à confirmer avec ton coach');
  expect(beta).toContain('data-beta-stable-reference');
  expect(beta.indexOf('id="vue-ensemble"')).toBeLessThan(beta.indexOf('id="preparation"'));
  expect(beta.indexOf('id="preparation"')).toBeLessThan(beta.indexOf('id="beta-profil"'));
  expect(beta.indexOf('id="portrait"')).toBeLessThan(beta.indexOf('id="beta-profil"'));
  expect(beta).toContain('Ton coach conserve la priorité de travail déjà retenue');
 });
});

it('le rapport athlète Bêta ne réintroduit pas une TTE estimée comme écart à travailler',()=>{
 const d={...base,sportTte:[{label:'TTE vélo',value:38,target:52,unit:'min',source:'records'}],sportComparisons:{bike:[{key:'vlamax',label:'VLamax',value:0.38,target:0.35,unit:'mmol/L/s',source:'test_terrain'}]}};
 const stable=buildAthleteProfileReportHTML(d as never);
 const beta=buildAthleteProfileReportHTML({...d,betaProjection:projection} as never);
 expect(stable).toContain('14 min d’écart');
 expect(stable).toContain('Mesure TFCL');
 expect(beta).toContain('data-beta-legacy-observation="tte"');
 expect(beta).toContain('38 min');
 expect(beta).not.toContain('14 min d’écart');
 expect(beta).not.toContain('Mesure TFCL');
});
