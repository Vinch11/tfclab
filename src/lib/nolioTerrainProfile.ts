import { canImportReference, runningKeys, runningReferences, type RunningReference } from './runningReserves';
import type { TargetStatus } from './nolioPlan/athleteTargets';
import { criticalEffortsFromRecords, fitCriticalEfforts } from './criticalEfforts';
import { criticalEnvelope, toStoredCritical, type CriticalMetricKey, type StoredCriticalSport } from './criticalMetrics';
import { speedMetresPerSecond, type ReviewedRecord } from './nolioV2Records';

export interface TerrainValue { value: number; date: string; source: string }
export interface TerrainMetric { key: string; unit: string; values: TerrainValue[]; restricted: boolean }
export interface TerrainEvidence { runningTargets?: TargetStatus[]; complete: boolean; athlete: string; from: string; to: string; metrics: TerrainMetric[]; records: ReviewedRecord[] }
export type TerrainField = 'weight_kg'|'fc_repos'|'fc_max'|'vo2max'|'ftp'|'vma'|'pace_threshold'|'css'|'pmax_5s'|'p30s_w'|'p60s_w'|'map5min_w'|'run_power_max'|'run_power_1s'|'run_power_5s'|'run_power_30s'|'run_power_60s'|'run_power_5min'|'run_power_threshold';
export interface TerrainProposal { field: TerrainField; label: string; value: string; unit: string; kind: 'observed'|'watch'|'estimate'; detail: string; date: string; origin?: 'calculator'|'watch'|'entered'; range?: string }
export interface RecoveryMetric { periodTo?:string; key:string; label:string; unit:string; latest:number; median:number; min:number; max:number; count:number; date:string }
export interface TerrainDraft { recoveryTo?:string; runningReferences?: RunningReference[]; version:1; athlete:string; from:string; to:string; proposals:TerrainProposal[]; recovery:RecoveryMetric[] }
export interface TerrainResult { runningReferences?: RunningReference[]; proposals:TerrainProposal[]; critical:Partial<Record<CriticalMetricKey,StoredCriticalSport>>; recovery:RecoveryMetric[]; restricted:string[] }
const finite = (n: unknown): n is number => typeof n === 'number' && Number.isFinite(n) && n > 0;
const rounded = (n:number,d=0) => Math.round(n*10**d)/10**d;
const pace = (n:number) => {const t=Math.round(n);return `${Math.floor(t/60)}:${String(t%60).padStart(2,'0')}`;};
const empty = (v:unknown) => v == null || String(v).trim()==='';
const latest = (m:TerrainMetric|undefined) => m?.values.filter(v=>finite(v.value)).sort((a,b)=>b.date.localeCompare(a.date))[0];
const ranges:Record<string,[number,number]> = {weight_kg:[30,150],fc_repos:[25,110],fc_max:[100,230],vo2max:[20,95],ftp:[50,600],vma:[8,30],pace_threshold:[120,600],css:[50,300],pmax_5s:[200,2500],p30s_w:[100,1500],p60s_w:[80,1200],map5min_w:[80,700]};

export function buildTerrainProfile(data:TerrainEvidence):TerrainResult {
  const result:TerrainResult={proposals:[],critical:{},recovery:[],restricted:[]};
  if (!data.complete) return result;
  result.runningReferences = runningReferences(data.runningTargets ?? [],data.from,data.to);
  const metric = (key:string, units:string[]) => data.metrics.find(m=>m.key===key&&units.includes(m.unit));
  const add = (field:TerrainField,label:string,value:number,unit:string,kind:TerrainProposal['kind'],detail:string,date:string,origin?:TerrainProposal['origin'],range?:string) => {
    const bounds=ranges[field]; if (!finite(value)||(bounds&&(value<bounds[0]||value>bounds[1])))return;
    if (result.proposals.some(p=>p.field===field))return;
    result.proposals.push({field,label,value:field==='pace_threshold'?pace(value):String(rounded(value,['vma','weight_kg','vo2max'].includes(field)?1:0)),unit,kind,detail,date,origin,range});
  };
  const declared = (key:string,units:string[],field:TerrainField,label:string,unit:string,convert=(v:number)=>v,kind?:TerrainProposal['kind']) => {
    const m=metric(key,units), v=latest(m);if(!v)return;
    const watch=v.source.toLowerCase()==='garmin'||v.source.toLowerCase()==='watch';
    add(field,label,convert(v.value),unit,kind??(watch?'watch':'observed'),`Nolio · ${key} · ${v.source} ; provenance du protocole non vérifiée.`,v.date,watch?'watch':kind==='estimate'?'calculator':undefined);
  };
  declared('POIDS',['kg'],'weight_kg','Poids','kg');
  declared('FCREPOS',['bpm'],'fc_repos','FC repos','bpm');
  declared('VO2MAX',['ml/min/kg','ml/kg/min'],'vo2max','VO₂max','ml/kg/min',v=>v,'watch');
  // Watch VO2 is retained for information, never copied into the numeric metabolic VO2 column.
  const vo2 = result.proposals.find(p=>p.field==='vo2max'); if(vo2)vo2.origin='watch';
  declared('FCMAX',['bpm'],'fc_max','FC max déclarée','bpm',v=>v,'estimate');
  declared('FTP',['W'],'ftp','FTP déclarée','W',v=>v,'estimate');
  declared('VMA',['km/h'],'vma','VMA déclarée','km/h',v=>v,'estimate');
  declared('FTPRUNNING',['km/h'],'pace_threshold','Allure seuil déclarée','min/km',v=>3600/v,'estimate');
  declared('VITESSECRITIQUENATATION',['min/100m'],'css','Vitesse critique natation déclarée','s/100 m',v=>60*v,'estimate');
  const records = data.records.filter(r=>finite(r.value)&&finite(r.inner_val)&&r.date&&r.date>=data.from&&r.date<=data.to&&r.record_type==='time');
  const best = (sport:string,cat:string,duration:number,unit?:string) => records.filter(r=>r.sportBase===sport&&r.cat===cat&&r.inner_val===duration&&(!unit||r.unit===unit)).sort((a,b)=>cat==='par'?(speedMetresPerSecond(b)??0)-(speedMetresPerSecond(a)??0):(b.value??0)-(a.value??0))[0];
  const power = (sport:string,d:number,field:TerrainField,label:string) => {const r=best(sport,'ppr',d,'W');if(r) add(field,label,r.value!,'W','observed',`Record glissant ${d} s · ${r.sport_name??sport} ; maximalité non confirmée.`,r.date!);};
  for (const [d,field,label] of [[5,'pmax_5s','Vélo 5 s'],[30,'p30s_w','Vélo 30 s'],[60,'p60s_w','Vélo 60 s'],[300,'map5min_w','Vélo 5 min (observé)']] as const) power('cycling',d,field,label);
  for (const [d,field] of [[1,'run_power_1s'],[5,'run_power_5s'],[30,'run_power_30s'],[60,'run_power_60s'],[300,'run_power_5min']] as const) power('running',d,field,`CAP puissance ${d} s`);
  power('running',1,'run_power_max','CAP · pic sur 1 s (hors calcul VLamax)');
  const p20=best('cycling','ppr',1200,'W'),p60=best('cycling','ppr',3600,'W'),p5=best('cycling','ppr',300,'W');
  if(p20?.value&&p60?.value&&p20.value>=p60.value&&(!p5?.value||p5.value>=p20.value)){
    const v=Math.max(p60.value,.95*p20.value);
    add('ftp','FTP de travail',v,'W','estimate',`Heuristique prudente max(P60 min, 95 % P20 min), ${p20.value} W / ${p60.value} W observés ; pas un test FTP, capacité possiblement supérieure.`,p20.date!,'calculator',`${Math.round(p60.value)}–${Math.round(Math.min(p5?.value??Infinity,p20.value*1.10))} W (plage de travail)`);
  }
  const run6=best('running','par',360),run60=best('running','par',3600),run30=best('running','par',1800);
  const six=run6?speedMetresPerSecond(run6):null, watch=vo2?Number(vo2.value):null;
  if(six && watch && watch/3.5>=six*3.6*.95 && watch/3.5<=six*3.6*1.25) add('vma','VMA de travail',Math.max(six*3.6,watch/3.5),'km/h','estimate',`6 min observées ${rounded(six*3.6,1)} km/h ; VO₂max montre ÷ 3,5 comme repère indirect, non indépendant.`,run6!.date!,'calculator');
  else if(six) add('vma','VMA de travail (borne observée)',six*3.6,'km/h','estimate','Vitesse du meilleur segment 6 min ; effort non maximal possible, à tester.',run6!.date!,'calculator');
  const long=run60?speedMetresPerSecond(run60):null, middle=run30?speedMetresPerSecond(run30):null;
  if(long && middle && middle>=long){
    const sec=1000/long; const vma=Number(result.proposals.find(p=>p.field==='vma')?.value);
    if(!vma||sec>=3600/vma) add('pace_threshold','Allure seuil de travail',sec,'min/km','estimate',`Allure observée sur 60 min, comparée au record 30 min (${pace(1000/middle)}/km) ; seuil non mesuré.`,run60!.date!,'calculator');
  }
  const swim=best('swimming','par',600)??best('swimming','par',900);
  const swimSpeed=swim?speedMetresPerSecond(swim):null;
  if(swimSpeed) add('css','CSS de travail',100/swimSpeed,'s/100 m','estimate','Allure de bassin sur 10–15 min ; pas de test CSS 400/200.',swim!.date!);
  const hr=best('running','phrr',5,'bpm')??best('running','phrr',1,'bpm');
  if(hr) add('fc_max','FC haute observée (CAP)',hr.value!,'bpm','observed','Pic enregistré ; pas de FC maximale certifiée. Contrôler le capteur.',hr.date!);
  const runP20=best('running','ppr',1200,'W'),runP60=best('running','ppr',3600,'W');
  if(runP20?.value&&runP60?.value&&runP20.value>=runP60.value) add('run_power_threshold','Seuil puissance CAP de travail',Math.max(runP60.value,.95*runP20.value),'W','estimate','Heuristique fondée sur 20 et 60 min ; propre au capteur, non testée.',runP20.date!);
  // Best same-variant fits only; no confirmed flags or automated prescriptions.
  for(const [key,sport,powerMode] of [['cycling','cycling',false],['running','running',false],['runningPower','running',true]] as const) {
    const variants=[...new Set(records.filter(r=>r.sportBase===sport).map(r=>r.sport_id))];
    for(const variant of variants){
      const efforts=criticalEffortsFromRecords(records.filter(r=>r.sportBase===sport&&r.sport_id===variant&&[120,180,300,480,600,720,900].includes(r.inner_val??0)),powerMode);
      const unique=[...new Map(efforts.map(e=>[e.durationSec,e])).values()]; if(unique.length<3)continue;
      const fit=fitCriticalEfforts(unique,sport,data.to);const stored=toStoredCritical(fit,unique,false,data.to);
      if(!stored)continue;
      stored.warnings.push('Records glissants non maximaux, possiblement imbriqués ; repère de terrain uniquement.');
      if (unique[0].session && unique.every(e => e.session === unique[0].session && e.date === unique[0].date)) {
        stored.warnings.push('Tous les segments viennent de la même séance. Vérifie que chaque effort était continu et maximal et que les récupérations sont exclues.');
      }
      if(!result.critical[key] || stored.residualPct<result.critical[key]!.residualPct)result.critical[key]=stored;
    }
  }
  for(const [key,label,unit] of [['FCREPOS','FC repos','bpm'],['RMSSD','VFC RMSSD','ms'],['SOMMEIL','Sommeil','hh:mm:ss'],['SCORESOMMEIL','Score sommeil',''],['GARMINBODYBATTERY','Body Battery',''],['VO2MAX','VO₂max montre','ml/min/kg']] as const){
    const m=data.metrics.find(m=>m.key===key&&(key!=='SOMMEIL'||m.unit===unit)); if(!m)continue;
    const v=m.values.filter(v=>finite(v.value)&&v.source.toLowerCase()==='garmin'&&Date.parse(data.to)-Date.parse(v.date)<=29*864e5).sort((a,b)=>b.date.localeCompare(a.date));if(!v.length)continue;
    const all=v.map(x=>x.value).sort((a,b)=>a-b);const median=(all[Math.floor((all.length-1)/2)]+all[Math.ceil((all.length-1)/2)])/2;
    result.recovery.push({key,label,unit,latest:v[0].value,median,min:all[0],max:all.at(-1)!,count:all.length,date:v[0].date});
  }
  result.restricted=data.metrics.filter(m=>m.restricted).map(m=>m.key);
  return result;
}
const DB_FIELDS:Partial<Record<TerrainField,string>>={pace_threshold:'pace_threshold_sec_per_km',run_power_max:'running_power_max',run_power_threshold:'running_power_threshold',run_power_1s:'running_power_1s',run_power_5s:'running_power_5s',run_power_30s:'running_power_30s',run_power_60s:'running_power_60s',run_power_5min:'running_power_5min'};
const ORIGIN:Partial<Record<TerrainField,string>>={ftp:'ftp_origin',vma:'vma_origin',pace_threshold:'pace_threshold_origin',vo2max:'vo2max_origin'};
export function readTerrainDraft(raw:unknown):TerrainDraft|null{
  let v=raw; if(typeof v==='string'){try{v=JSON.parse(v);}catch{return null;}}
  if(!v||typeof v!=='object')return null;
  const d=v as TerrainDraft;
  if (d.version!==1 || !Array.isArray(d.proposals) || !Array.isArray(d.recovery)) return null;
  const refs = Array.isArray(d.runningReferences) ? d.runningReferences.filter(r =>
    r && runningKeys.includes(r.key) && finite(r.value) && typeof r.date==='string' &&
    r.unit===({VITESSECRITIQUERUNNING:'km/h',RESERVED:'m',PUISSANCECRITIQUERUNNING:'W',RESERVEWRUNNING:'kJ'} as const)[r.key]) : [];
  return {...d,runningReferences:refs};
}
export function readSavedTerrainDraft(fieldSources:unknown):TerrainDraft|null{
  const sources=fieldSources && typeof fieldSources==='object' ? fieldSources as Record<string,unknown> : {};
  const draft=readTerrainDraft(sources.nolioTerrain);if(!draft)return null;
  return {...draft,proposals:draft.proposals.filter(p=>{
    const key=p.field==='vo2max'?'vo2max_watch':DB_FIELDS[p.field]??p.field;
    return (sources[key] as Record<string,unknown>|null)?.assistant==='nolio_terrain';
  })};
}
export function declaredRunningCs(fieldSources:unknown):RunningReference|undefined {
  return readSavedTerrainDraft(fieldSources)?.runningReferences?.find(r=>r.key==='VITESSECRITIQUERUNNING' && r.unit==='km/h' && /^\d{4}-\d{2}-\d{2}$/.test(r.date));
}
export function terrainFieldLabel(fieldSources:unknown,field:string):string|undefined{
  const sources=fieldSources && typeof fieldSources==='object' ? fieldSources as Record<string,unknown> : {};
  const source=sources[field] as Record<string,unknown>|null;
  if(source?.assistant!=='nolio_terrain')return undefined;
  return source.estimate===true?'Nolio · estimation à vérifier':'Nolio · observation non testée';
}
export function terrainFormValueMatches(form:Record<string,unknown>,p:TerrainProposal){
  return String(form[p.field]??'')===p.value && (!ORIGIN[p.field]||String(form[ORIGIN[p.field]!]??'')===(p.field==='vo2max'?'watch':p.origin??'entered'));
}
export function terrainUnconfirmed(form:Record<string,unknown>,field:string){
  return !!readTerrainDraft(form.terrain_import)?.proposals.some(p=>p.field===field&&terrainFormValueMatches(form,p));
}
export function applyTerrainSelection<T extends Record<string,unknown>>(current:T,data:TerrainEvidence,result:TerrainResult,selected:Set<string>,includeRecovery:boolean):{form:T;filled:string[]}{
  if(!data.complete)return {form:current,filled:[]};
  const form:Record<string,unknown>={...current},filled:string[]=[];
  const old=readTerrainDraft(form.terrain_import);
  if (old && old.athlete !== data.athlete) return { form: current, filled: [] };
  const existing = old?.runningReferences ?? [];
  const retained = (result.runningReferences ?? []).filter(r => selected.has(r.key) && canImportReference(r, existing));
  filled.push(...retained.map(r => r.key));
  const applied:TerrainProposal[]=[];
  for(const p of result.proposals) {
    if(!selected.has(p.field)||!empty(form[p.field]))continue;
    form[p.field]=p.value; if(ORIGIN[p.field])form[ORIGIN[p.field]!]=p.field==='vo2max'?'watch':p.origin??'entered';
    filled.push(p.field);applied.push(p);
  }
  const critical=criticalEnvelope(form.critical_metrics);
  for(const [key,value] of Object.entries(result.critical))if(selected.has(key)&&!(key in critical)&&value){critical[key]=value;filled.push(key);}
  if(filled.some(k=>['cycling','running','runningPower'].includes(k)))form.critical_metrics=JSON.stringify(critical);
  if(applied.length||includeRecovery||retained.length){
    const draft:TerrainDraft={version:1,recoveryTo:includeRecovery?data.to:old?.recoveryTo??old?.to,runningReferences:[...existing.filter(r=>!retained.some(n=>n.key===r.key)),...retained],athlete:data.athlete,from:data.from,to:data.to,proposals:[...(old?.proposals??[]).filter(p=>!applied.some(a=>a.field===p.field)),...applied],recovery:includeRecovery?result.recovery:old?.recovery??[]};
    form.terrain_import=JSON.stringify(draft);
    if(applied.length && empty(current.ftp_origin)&&empty(current.pace_threshold_origin)&&Number(current.protocol_quality??3)<=3)form.protocol_quality='2';
  }
  return {form:form as T,filled};
}
function terrainSource(prior:Record<string,unknown>,p:TerrainProposal) {
  return {...prior,source:p.field==='vo2max'?'watch':ORIGIN[p.field]?p.origin??'entered':p.kind==='estimate'?'estimated':'nolio',
    assistant:'nolio_terrain',protocol:p.detail,testDate:p.date,estimate:p.kind!=='observed',nonMaximal:p.kind==='observed',workingRange:p.range??null};
}
/** Runs after normal snapshot serialization; retains metadata only while the imported value/origin is unchanged. */
export function withTerrainSources(sources:Record<string,unknown>,form:Record<string,unknown>):Record<string,unknown>{
  const draft=readTerrainDraft(form.terrain_import);if(!draft)return sources;
  const next={...sources};const accepted=draft.proposals.filter(p=>terrainFormValueMatches(form,p));
  for(const p of draft.proposals){
    const key=p.field==='vo2max'?'vo2max_watch':DB_FIELDS[p.field]??p.field;
    const prior=(next[key]??{}) as Record<string,unknown>;
    if(accepted.includes(p))next[key]=terrainSource(prior,p);
    else if(prior.assistant==='nolio_terrain')delete next[key];
  }
  next.nolioTerrain={...draft,proposals:accepted};
  return next;
}
export function terrainRecoveryDisplay(metric:RecoveryMetric,value:number){
  return metric.key==='SOMMEIL'? `${Math.floor(value/3600)} h ${String(Math.floor(value%3600/60)).padStart(2,'0')}`: `${rounded(value,1)}${metric.unit?' '+metric.unit:''}`;
}

/** A supplement adds selected evidence to an existing DB row. Never serialize the entire editor. */
export function existingTerrainSupplement(snapshot: Record<string,unknown>, current: Record<string,unknown>,
    data:TerrainEvidence, result:TerrainResult, selected:Set<string>, includeRecovery:boolean):Record<string,unknown> {
  const sources = snapshot.field_sources && typeof snapshot.field_sources==='object' ? snapshot.field_sources as Record<string,unknown> : {};
  const old = readSavedTerrainDraft(sources);
  if (!data.complete || (old && old.athlete!==data.athlete)) return {};
  const critical = criticalEnvelope(snapshot.critical_metrics);
  let addedCritical=false;
  const patch:Record<string,unknown> = {};
  const nextSources = {...sources};
  const proposals:TerrainProposal[]=[];
  for(const p of result.proposals) {
    const col = DB_FIELDS[p.field] ?? p.field;
    if(!selected.has(p.field) || !empty(snapshot[col]) || !empty(current[p.field]) || old?.proposals.some(v=>v.field===p.field)) continue;
    const field = p.field==='vo2max'?'vo2max_watch':col;
    if(p.field==='vo2max' && sources[field]) continue;
    const value = p.field==='pace_threshold' ? (() => {
      const match = /^(\d+):([0-5]\d)$/.exec(p.value);
      return match ? 60*Number(match[1])+Number(match[2]) : NaN;
    })() : Number(p.value);
    if(!finite(value)) continue;
    const prior=(sources[field]??{}) as Record<string,unknown>;
    nextSources[field]=terrainSource(prior,p);
    if(p.field==='vo2max') Object.assign(nextSources[field] as object,{value,date:p.date});
    else patch[col]=value;
    proposals.push(p);
  }
  const inForm=criticalEnvelope(current.critical_metrics);
  for(const [key,value] of Object.entries(result.critical)) {
    if(selected.has(key) && value && !(key in critical) && !(key in inForm)) {critical[key]=value;addedCritical=true;}
  }
  if(addedCritical) patch.critical_metrics=critical;
  const priorRefs=old?.runningReferences??[];
  const refs=(result.runningReferences??[]).filter(r=>selected.has(r.key)&&!priorRefs.some(oldRef=>oldRef.key===r.key));
  const savedRecovery=old?.recovery ?? [];
  const recovery=includeRecovery ? result.recovery.filter(m=>!savedRecovery.some(previous=>previous.key===m.key)).map(m=>({...m,periodTo:data.to})) : [];
  if(proposals.length||refs.length||recovery.length) {
    const priorDraft=sources.nolioTerrain && typeof sources.nolioTerrain==='object'?sources.nolioTerrain as Record<string,unknown>:{};
    nextSources.nolioTerrain={...priorDraft,version:1,athlete:data.athlete,from:data.from,to:data.to,
      proposals:[...(readTerrainDraft(priorDraft)?.proposals??[]),...proposals],runningReferences:[...priorRefs,...refs],
      recovery:[...savedRecovery,...recovery],recoveryTo:old?.recoveryTo??old?.to??data.to};
    patch.field_sources=nextSources;
  }
  return patch;
}
