import { computeDecouplingPct } from '../../src/lib/durabilityDecoupling.ts';
import { CRITICAL_POLICY, fitCriticalEfforts, type CriticalEffort, type CriticalSport } from '../../src/lib/criticalEfforts.ts';

export const HISTORICAL_PHYSIOLOGY_VERSION = 'tfcl-history-shadow-v1';
export type Sport = 'cycling' | 'running';
export type Unit = 'W' | 'm/s' | 'J' | 'm' | '%' | 'bpm' | 'min';
export type Interval = {
  low: number; high: number;
  kind: 'model_sensitivity' | 'observed_range';
  // Neither interval claims a statistical probability of coverage.
};
export type Evidence<T> = {
  version: typeof HISTORICAL_PHYSIOLOGY_VERSION;
  sport: Sport;
  status: 'estimate' | 'proxy' | 'unavailable';
  value: T | null;
  interval: Interval | null;
  evidenceIds: string[];
  reason: string[];
  individualUncertainty: 'not_calibrated';
  prescriptionEligible: false;
};
const result = <T>(sport: Sport, status: Evidence<T>['status'], value: T | null, interval: Interval | null,
  evidenceIds: string[], reason: string[]): Evidence<T> =>
  ({version:HISTORICAL_PHYSIOLOGY_VERSION,sport,status,value,interval,evidenceIds,reason,individualUncertainty:'not_calibrated',prescriptionEligible:false});
const absent = <T>(sport: Sport, reason: string[]): Evidence<T> => result<T>(sport,'unavailable',null,null,[],reason);
const DAY = 86400000;
function validDate(date: string): boolean {
  const ms = Date.parse(date);
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(ms) && new Date(ms).toISOString().slice(0,10) === date;
}
function recent(date: string, asOf: string, days: number) {
  return validDate(date) && validDate(asOf) && date <= asOf && Date.parse(asOf)-Date.parse(date) <= days*DAY;
}
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n);

export type HistoricalCritical = {
  critical: number; criticalUnit: 'W'|'m/s'; reserve: number; reserveUnit: 'J'|'m';
  reserveInterval: Interval | null; residualPct: number;
};
/** Uses the existing critical-efforts fit, never promotes historical records. */
export type HistoricalCriticalEffort = CriticalEffort & { athleteId:string; continuousReviewed:boolean; distinctEffortReviewed:boolean };
export function estimateHistoricalCritical(sport: CriticalSport, athleteId:string, efforts: HistoricalCriticalEffort[], asOf: string): Evidence<HistoricalCritical> {
  if (efforts.length < 3) return absent(sport,['Au moins trois durées distinctes ; deux points ne quantifient pas la stabilité.']);
  if (efforts.some(e => !athleteId || e.athleteId!==athleteId || !e.continuousReviewed || !e.distinctEffortReviewed || !recent(e.date,asOf,CRITICAL_POLICY.maxAgeDays) || e.sport !== sport ||
    !e.session.trim() || !e.conditions.trim() || (sport === 'running' && e.measurement !== 'distance') ||
    (sport === 'cycling' && e.measurement !== 'power'))) return absent(sport,['Athlète, continuité, indépendance des efforts, dates, sport, unité, séance ou contexte non admissibles.']);
  const dates = efforts.map(e => Date.parse(e.date));
  if (Math.max(...dates)-Math.min(...dates)>CRITICAL_POLICY.maxDateSpanDays*DAY ||
      new Set(efforts.map(e=>e.conditions.trim().toLowerCase())).size!==1) return absent(sport,['Efforts non comparables ou trop éloignés.']);
  // Caller must already select non-overlapping continuous efforts and verify the athlete identity.
  const fit = fitCriticalEfforts(efforts.map(e=>({...e,confirmed:false})),sport,asOf);
  if (fit.errors.length || fit.status==='insufficient' || fit.sensitivityPct == null)
    return absent(sport,[...fit.errors,...fit.warnings,'Ajustement non exploitable.']);
  const band = (v:number,pct:number|null|undefined): Interval|null =>
    pct == null || !finite(pct) || pct>=100 ? null :
      ({low:v*(1-pct/100),high:v*(1+pct/100),kind:'model_sensitivity'});
  const criticalInterval = band(fit.critical,fit.runQuality?.speedPct ?? fit.sensitivityPct);
  const reserveInterval = band(fit.reserve,fit.runQuality?.reservePct ?? fit.sensitivityPct);
  return result<HistoricalCritical>(sport,'estimate',{critical:fit.critical,criticalUnit:sport==='cycling'?'W':'m/s',
    reserve:fit.reserve,reserveUnit:sport==='cycling'?'J':'m',reserveInterval,residualPct:fit.residualPct},
    criticalInterval,efforts.map(e=>e.id),['Maximalité non démontrée par les records ; plage de sensibilité, ni IC ni erreur individuelle calibrée.',
      ...fit.warnings, ...(reserveInterval == null || (fit.runQuality?.reservePct ?? fit.sensitivityPct)>10 ? ['Réserve instable : ne pas utiliser.'] : [])]);
}

export type StreamValues = Array<number|null>;
export type PairedSession = {
  athleteId: string; id: string; date: string; sport: Sport;
  // Unit/clock/sensor verified outside this pure module; no magnitude-based guessing.
  resolution: 'original'|'minute'; timeUnit: 's'; outputUnit: 'W'|'m/s'; hrUnit: 'bpm';
  time: StreamValues; output: StreamValues; hr: StreamValues;
  contextKey: string; contextReviewed: boolean; subthresholdReviewed: boolean;
};
export const PAIRED_POLICY = {warmupSec:900,cooldownSec:300,windowSec:1200,
  maxGapSec:5,minCoverage:0.95,maxOutputCv:0.1,maxOutputDifference:0.05,minSessions:3,maxAgeDays:42} as const;
export type PairedObservation = {athleteId:string; id:string; date:string; contextKey:string;
  durationMin:number; earlyOutput:number; lateOutput:number; earlyHr:number; lateHr:number;
  earlyCoverage:number; lateCoverage:number; decouplingPct:number};
type Window = {output:number; hr:number; coverage:number; cv:number};

/** Simultaneous elapsed-time-weighted sample-and-hold; never independently fill gaps. */
function pairedWindow(s:PairedSession, start:number, end:number):Window|null {
  let covered=0, sum=0, sum2=0, hrSum=0;
  for(let i=0;i<s.time.length-1;i++){
    const t=s.time[i]!, next=s.time[i+1]!;
    const dt=Math.max(0,Math.min(end,next)-Math.max(start,t));
    if(!dt) continue;
    const o=s.output[i], hr=s.hr[i];
    if(next-t>PAIRED_POLICY.maxGapSec || !finite(o) || o<=0 || !finite(hr) || hr<30 || hr>250) continue;
    covered+=dt; sum+=o*dt; sum2+=o*o*dt; hrSum+=hr*dt;
  }
  if(covered/(end-start)<PAIRED_POLICY.minCoverage) return null;
  const output=sum/covered;
  return {output,hr:hrSum/covered,coverage:covered/(end-start),
    cv:Math.sqrt(Math.max(0,sum2/covered-output*output))/output};
}

/** This describes relative output/HR drift, not LT1, cardiac health or TTE. */
export function historicalDecoupling(s:PairedSession, asOf:string):Evidence<PairedObservation>{
  if(!s.athleteId || !s.id || !recent(s.date,asOf,PAIRED_POLICY.maxAgeDays) ||
    !s.contextReviewed || !s.subthresholdReviewed || !s.contextKey.trim()) return absent(s.sport,['Contexte sous-maximal comparable et date récente à confirmer.']);
  if(s.resolution!=='original'||s.timeUnit!=='s'||s.hrUnit!=='bpm'||s.outputUnit!==(s.sport==='cycling'?'W':'m/s'))
    return absent(s.sport,['Flux simultanés originaux et unités explicites requis.']);
  const {time,output,hr}=s;
  if(time.length<2||time.length!==output.length||time.length!==hr.length||
    !time.every(finite)||time.some((v,i)=>i>0&&v!<=time[i-1]!))
    return absent(s.sport,['Horodatage ou alignement invalide.']);
  const first=time[0]!, last=time[time.length-1]!, total=last-first;
  if(total<(s.sport==='cycling'?120:90)*60) return absent(s.sport,['Sortie trop courte.']);
  const early=pairedWindow(s,first+PAIRED_POLICY.warmupSec,first+PAIRED_POLICY.warmupSec+PAIRED_POLICY.windowSec);
  const late=pairedWindow(s,last-PAIRED_POLICY.cooldownSec-PAIRED_POLICY.windowSec,last-PAIRED_POLICY.cooldownSec);
  const complete=pairedWindow(s,first,last);
  if(!early||!late||!complete) return absent(s.sport,['Couverture simultanée insuffisante.']);
  if(early.cv>PAIRED_POLICY.maxOutputCv||late.cv>PAIRED_POLICY.maxOutputCv||
    Math.abs(late.output/early.output-1)>PAIRED_POLICY.maxOutputDifference)
    return absent(s.sport,['Charge externe trop variable ou différente entre les fenêtres.']);
  const decouplingPct=computeDecouplingPct({output1:early.output,hr1:early.hr,output2:late.output,hr2:late.hr});
  if(decouplingPct===null) return absent(s.sport,['Découplage non calculable.']);
  return result<PairedObservation>(s.sport,'proxy',{athleteId:s.athleteId,id:s.id,date:s.date,contextKey:s.contextKey,durationMin:total/60,
    earlyOutput:early.output,lateOutput:late.output,earlyHr:early.hr,lateHr:late.hr,
    earlyCoverage:early.coverage,lateCoverage:late.coverage,decouplingPct},null,[s.id],
    ['Signal descriptif ; seule une répétition comparable renseigne la variabilité.']);
}

export type PairedSummary = {medianPct:number; count:number; durationMin:number; outputUnit:'W'|'m/s'};
export function summarizeHistoricalDecoupling(sport:Sport, athleteId:string, observations:Evidence<PairedObservation>[], asOf:string):Evidence<PairedSummary>{
  const rows=observations.filter(o=>o.version===HISTORICAL_PHYSIOLOGY_VERSION&&o.sport===sport&&o.status==='proxy'&&o.value&&
    o.value.athleteId===athleteId&&recent(o.value.date,asOf,PAIRED_POLICY.maxAgeDays)).map(o=>o.value!);
  const distinct=[...new Map(rows.map(o=>[o.id,o])).values()].sort((a,b)=>a.date.localeCompare(b.date));
  const anchor=distinct[distinct.length-1];
  if(!anchor) return absent(sport,['Aucune sortie comparable.']);
  const same=distinct.filter(o=>o.contextKey===anchor.contextKey&&Math.abs(o.durationMin/anchor.durationMin-1)<=0.15&&
    Math.abs(o.earlyOutput/anchor.earlyOutput-1)<=PAIRED_POLICY.maxOutputDifference&&finite(o.decouplingPct));
  if(same.length<PAIRED_POLICY.minSessions) return absent(sport,['Trois sorties distinctes et comparables requises.']);
  const values=same.map(o=>o.decouplingPct).sort((a,b)=>a-b);
  const median=(v:number[])=>v.length%2?v[(v.length-1)/2]:(v[v.length/2-1]+v[v.length/2])/2;
  return result<PairedSummary>(sport,'proxy',{medianPct:median(values),count:same.length,durationMin:median(same.map(o=>o.durationMin).sort((a,b)=>a-b)),
    outputUnit:sport==='cycling'?'W':'m/s'},{low:values[0],high:values[values.length-1],kind:'observed_range'},
    same.map(o=>o.id),['Étendue empirique, non intervalle de confiance ; pas de verdict causal ni d’ancrage des zones.']);
}
