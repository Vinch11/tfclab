import {describe,expect,it} from 'vitest';
import {buildBetaProjection} from '../../beta/betaProjection';
import {athleteOverviewHTML,athleteOverviewInput} from '../athleteOverview';
import {athleteRoadmapHighlights} from '../editions';
import {buildAthleteProfileReportHTML} from '../../athleteProfileReport/buildAthleteProfileReportHTML';
import type {AthleteProfileReportInput,ReportRoadmap} from '../../athleteProfileReport/types';

const roadmap = {source:'nolio',totalWeeks:14,phases:[
  {name:'Reprise SECRET-NOM',startWeek:1,endWeek:2,focus:'SECRET-FOCUS',targets:['SECRET-CIBLE']},
  {name:'Base',startWeek:3,endWeek:5},{name:'Développement',startWeek:6,endWeek:9},
  {name:'Spécifique',startWeek:10,endWeek:12},{name:'Affûtage',startWeek:13,endWeek:14},
]} as ReportRoadmap;
const input = {athleteName:'Athlète fictif',objectifLabel:'IRONMAN 70.3',ambitionLabel:'Compétiteur',mainRace:'Course A · 6 juin',nextRace:'Course B · 1 mai',
  snapshotDate:'2026-12-19',generatedAt:'01/01/2027',sports:['bike','run'],swimming:{css:95},
  metrics:[{key:'vma',label:'VMA',value:16.5,unit:'km/h',source:'observed',decimals:1}],
  zoneSets:[{sportLabel:'Vélo',landmarks:[{label:'FTP',value:'250 W',source:'Bilan'}],zones:[]},{sportLabel:'Course à pied',zones:[]}],
  targetProgress:[],roadmap,calendar:[],sportReferences:[],sportTte:[],sportComparisons:{},
} as unknown as AthleteProfileReportInput;

describe('Synthèse visuelle athlète au début du rapport',()=>{
  it('reprend les repères exacts des disciplines, la course et les vraies phases sans divulguer les prescriptions',()=>{
    const overview=athleteOverviewHTML(athleteOverviewInput(input));
    for(const text of ['Où tu en es','Vers quoi tu te diriges','Comment ça va se passer','250 W','16,5 km/h','1:35 /100 m','Course A · 6 juin','Course B · 1 mai','14 semaines','Semaines 1 à 2','Semaines 13 à 14','+2','modèle Nolio lié']) expect(overview).toContain(text);
    expect(overview).not.toContain('SECRET-');
    expect(athleteRoadmapHighlights(roadmap).filter(s=>s.omitted)).toHaveLength(1);
    expect(overview).not.toContain('score de préparation');
    const stable=buildAthleteProfileReportHTML(input);
    expect(stable).not.toContain('data-athlete-quick-overview');
    const projection=buildBetaProjection({date:'2026-12-19',ftp:250},{goal:'70.3',ambition:'competitor',today:'2027-01-01'});
    const html=buildAthleteProfileReportHTML({...input,betaProjection:projection});
    expect(buildAthleteProfileReportHTML(input)).toBe(stable);
    expect(html.indexOf('data-athlete-quick-overview')).toBeLessThan(html.indexOf('id="preparation"'));
    expect(html.indexOf('id="preparation"')).toBeLessThan(html.indexOf('id="portrait"'));
    expect(html).not.toContain('SECRET-');
  });
  it('trace une comparaison sur la même échelle sans inventer un pourcentage de préparation',()=>{
    const r={key:'vma',label:'VMA',unit:'km/h',value:15,zone:{low:16,high:20},state:'below'};
    const brief={supports:[],ranked:[{sport:'run',r,gap:6.25}]} as unknown as AthleteProfileReportInput['brief'];
    const html=athleteOverviewHTML(athleteOverviewInput({...input,brief}));
    expect(html).toContain('class="athlete-quick-rail"');
    expect(html).toContain('left:80%;width:20%');
    expect(html).toContain('left:75%');
    expect(html).toContain('15,0 km/h');
    expect(html).toContain('16–20 km/h');
    expect(html).toContain('Écart à discuter avec ton coach');
  });
  it('ne fabrique ni résultat, ni chrono, ni trajectoire si les données manquent',()=>{
    const missing=athleteOverviewHTML(athleteOverviewInput({...input,objectifLabel:'ton prochain objectif',mainRace:undefined,nextRace:undefined,swimming:{css:null},zoneSets:[],metrics:[],roadmap:null}));
    expect(missing).toContain('Objectif à définir avec ton coach');
    expect(missing).toContain('À mesurer');
    expect(missing).toContain('Ton coach précisera les grandes étapes');
    expect(missing).not.toMatch(/250 W|16,5 km\/h|1:35|14 semaines|athlete-quick-stage"/);
  });
});
it('en Bêta ne présente pas la VLamax historique comme point d’appui ou écart sur la première page',()=>{
 const projection=buildBetaProjection({date:'2026-12-19',ftp:250},{goal:'70.3',ambition:'competitor',today:'2027-01-01'});
 const legacy={sport:'bike',r:{key:'vlamax',label:'VLamax',unit:'mmol/L/s',value:.3,zone:{low:.2,high:.4},state:'inside'}};
 const actual={sport:'run',r:{key:'vma',label:'VMA',unit:'km/h',value:15,zone:{low:16,high:20},state:'below'},gap:6.25};
 const brief={supports:[legacy],ranked:[legacy,actual]} as unknown as AthleteProfileReportInput['brief'];
 expect(athleteOverviewHTML(athleteOverviewInput({...input,brief}))).toContain('VLamax');
 const beta=athleteOverviewHTML(athleteOverviewInput({...input,brief,betaProjection:projection}));
 expect(beta).not.toContain('VLamax');
 expect(beta).toContain('Écart de comparaison historique');
 expect(beta).toContain('15,0 km/h');
});
