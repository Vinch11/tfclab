import { describe,it,expect } from 'vitest';
import { declaredRunningCs, existingTerrainSupplement, applyTerrainSelection, buildTerrainProfile, withTerrainSources, readSavedTerrainDraft, terrainUnconfirmed, type TerrainEvidence } from '../nolioTerrainProfile';
import { snapshotConfidence, writeVo2max } from '../snapshotTestDays';
import { criticalForSessions } from '../criticalMetrics';
import { isMeasuredOrigin, readThresholdOrigin } from '../zones/thresholdOrigin';
const date='2026-08-18';
const record=(sportBase:string,cat:string,inner_val:number,value:number,unit:string)=>({sportBase,cat,inner_val,value,unit,date,record_type:'time',sport_id:sportBase,training_id:'trn_observed',sport_name:sportBase});
const evidence:TerrainEvidence={complete:true,athlete:'usr_test',from:'2026-05-01',to:date,metrics:[
  {key:'POIDS',unit:'kg',restricted:false,values:[{value:63,date,source:'nolio'}]},
  {key:'VO2MAX',unit:'ml/min/kg',restricted:false,values:[{value:56,date,source:'garmin'}]},
  {key:'RMSSD',unit:'ms',restricted:false,values:[{value:59,date,source:'garmin'},{value:45,date:'2026-08-17',source:'garmin'}]},
],records:[
  record('cycling','ppr',5,520,'W'),record('cycling','ppr',30,315,'W'),record('cycling','ppr',60,280,'W'),
  record('cycling','ppr',120,245,'W'),record('cycling','ppr',300,210,'W'),record('cycling','ppr',900,185,'W'),
  record('cycling','ppr',1200,180,'W'),record('cycling','ppr',3600,165,'W'),
  record('running','par',360,246,'s/km'),record('running','par',1800,265,'s/km'),record('running','par',3600,276,'s/km'),
  record('swimming','par',600,123,'s/100m'),record('running','phrr',5,191,'bpm'),
]};
describe('optional Nolio terrain profile',()=>{
 it('generates documented estimates and Garmin baseline without treating records as tests',()=>{
   const r=buildTerrainProfile(evidence);
   expect(r.proposals.find(p=>p.field==='ftp')).toMatchObject({kind:'estimate',origin:'calculator',value:'171'});
   expect(r.proposals.find(p=>p.field==='vma')).toMatchObject({kind:'estimate',value:'16'});
   expect(r.proposals.find(p=>p.field==='css')).toMatchObject({kind:'estimate',value:'123'});
   expect(r.recovery.find(m=>m.key==='RMSSD')?.median).toBe(52);
   expect(r.critical.cycling?.status).toBe('estimate');
   expect(criticalForSessions(r.critical,'cycling',date).value).toBeNull();
   expect(r.proposals.some(p=>/tte|vlamax/.test(p.field))).toBe(false);
 });
 it('never overwrites filled fields or imports an unselected value',()=>{
   const r=buildTerrainProfile(evidence);
   const {form}=applyTerrainSelection({ftp:'240',ftp_origin:'cp_test',vma:'',css:'',terrain_import:'',protocol_quality:'4'},evidence,r,new Set(['ftp','vma']),false);
   expect(form.ftp).toBe('240');expect(form.ftp_origin).toBe('cp_test');expect(form.vma).toBe('16');expect(form.css).toBe('');
   expect(terrainUnconfirmed(form,'vma')).toBe(true);
   expect(snapshotConfidence(form)).toBe(.4);
 });
 it('stores the watch estimate outside metabolic VO2 and retains source metadata only until edit',()=>{
   const r=buildTerrainProfile(evidence);
   const {form}=applyTerrainSelection({vo2max:'',vo2max_origin:'',ftp:'',ftp_origin:'',vma:'',vma_origin:'',css:'',map5min_w:'',terrain_import:''},evidence,r,new Set(['ftp','vo2max','vma','css','map5min_w']),true);
   const v=writeVo2max({},Number(form.vo2max),'watch',date);
   expect(v.vo2max).toBeNull();
   const sources=withTerrainSources(v.field_sources,form);
   expect(readThresholdOrigin(sources,'ftp')).toBe('calculator');
   expect(isMeasuredOrigin(readThresholdOrigin(sources,'ftp'))).toBe(false);
   expect(sources.vo2max_watch).toMatchObject({value:56,source:'watch'});
   expect(readSavedTerrainDraft(sources)?.recovery.length).toBe(2);
   expect(snapshotConfidence(form)).toBeNull();
   const updated={...form,vma:'17',vma_origin:'vma_test'};
   expect(terrainUnconfirmed(updated,'vma')).toBe(false);
   expect(readSavedTerrainDraft({...sources,vma:{source:'vma_test'}})?.proposals.some(p=>p.field==='vma')).toBe(false);
 });
 it('leaves incomplete, empty or incompatible inputs empty',()=>{
   expect(buildTerrainProfile({...evidence,complete:false}).proposals).toEqual([]);
   expect(buildTerrainProfile({...evidence,records:[],metrics:[]}).proposals).toEqual([]);
   expect(buildTerrainProfile({...evidence,records:[record('other','par',600,100,'s/100m')],metrics:[]}).proposals).toEqual([]);
 });
});

describe('complément d’un bilan existant',()=>{
 it('préserve les champs, les réserves et les provenances même avec une sélection obsolète',()=>{
   const result=buildTerrainProfile(evidence);
   const existingRecovery={...result.recovery[0],median:42};
   const cs={key:'VITESSECRITIQUERUNNING' as const,value:14,date:evidence.from,unit:'km/h'};
   const previous={ftp:{source:'lab'},personal:{coach:'note'},nolioTerrain:{
     version:1,athlete:evidence.athlete,from:evidence.from,to:evidence.from,proposals:[],recovery:[existingRecovery],runningReferences:[cs]
   }};
   const snapshot={date:evidence.from,vma:16,ftp:195,vo2max:51,fatigue_state:null,confidence:.9,field_sources:previous,
     critical_metrics:{cycling:{critical:230,status:'confirmed'},notes:['coach']}};
   result.runningReferences=[{...cs,value:16,date}, {key:'RESERVED',value:150,date,unit:'m'}];
   const select=new Set(['ftp','vma','vo2max','weight_kg','cycling','css','VITESSECRITIQUERUNNING','RESERVED']);
   const patch=existingTerrainSupplement(snapshot,{css:'101'},evidence,result,select,true);
   expect(Object.keys(patch).sort()).toEqual(['field_sources','weight_kg']);
   expect(patch.weight_kg).toBe(63);
   expect(patch.field_sources).toMatchObject({ftp:previous.ftp,personal:previous.personal,nolioTerrain:{runningReferences:[cs,result.runningReferences[1]]}});
   const saved=readSavedTerrainDraft(patch.field_sources)!;
   expect(saved.recovery[0]).toEqual(existingRecovery);
   expect(saved.recovery[1].periodTo).toBe(evidence.to);
   expect(saved.recoveryTo).toBe(evidence.from);
   expect(declaredRunningCs(patch.field_sources)).toEqual(cs);
   expect(existingTerrainSupplement({...snapshot,...patch},{css:'101'},evidence,result,select,true)).toEqual({});
   expect(existingTerrainSupplement(snapshot,{}, {...evidence, athlete:'other'},result,select,true)).toEqual({});
   expect(existingTerrainSupplement(snapshot,{}, {...evidence, complete:false},result,select,true)).toEqual({});
 });
 it('ajoute les estimations sélectionnées avec les unités de stockage et isole la montre',()=>{
   const result=buildTerrainProfile(evidence);
   const snapshot={critical_metrics:{runningPower:{note:'keep'},other:8},field_sources:{notes:['coach']}};
   const patch=existingTerrainSupplement(snapshot,{},evidence,result,new Set(['cycling','pace_threshold','vo2max']),false);
   expect(Object.keys(patch).sort()).toEqual(['critical_metrics','field_sources','pace_threshold_sec_per_km']);
   expect(patch.critical_metrics).toEqual({...snapshot.critical_metrics,cycling:result.critical.cycling});
   expect(patch.pace_threshold_sec_per_km).toBe(276);
   expect(patch.field_sources).toMatchObject({notes:['coach'],vo2max_watch:{value:56,source:'watch'},pace_threshold_sec_per_km:{source:'calculator'}});
 });
});
