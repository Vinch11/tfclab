import { describe, it, expect } from 'vitest';
import { reserveCurve, streamSteps, runningReferences } from '../runningReserves';
import { applyTerrainSelection, buildTerrainProfile, withTerrainSources, readSavedTerrainDraft, type TerrainEvidence } from '../nolioTerrainProfile';
import { parseStoredCriticalMetrics } from '../criticalMetrics';
const data:TerrainEvidence={complete:true,athlete:'usr_v',from:'2026-10-01',to:'2026-12-18',metrics:[],records:[],
  runningTargets:[
    {key:'RESERVEWRUNNING',value:18200,date:'2026-12-01',status:'set',unit:'J'},
    {key:'PUISSANCECRITIQUERUNNING',value:285,date:'2026-12-01',status:'set',unit:'W'},
    {key:'VITESSECRITIQUERUNNING',value:240,date:'2026-12-01',status:'set',unit:'min/km'},
    {key:'RESERVED',value:200,date:'2026-12-01',status:'set',unit:'m'},
  ]};

describe('réserves Nolio course',()=>{
  it('importe les valeurs cochées, conserve les dates et les tests TFCL, puis relit le bilan',()=>{
    const result=buildTerrainProfile(data);
    expect(result.runningReferences?.map(r=>[r.value,r.unit])).toEqual([[18.2,'kJ'],[285,'W'],[15,'km/h'],[200,'m']]);
    const oldMetrics=JSON.stringify({running:{critical:4.1,reserve:220,status:'confirmed'}});
    const {form}=applyTerrainSelection({critical_metrics:oldMetrics,terrain_import:''},data,result,new Set(['RESERVEWRUNNING','RESERVED']),false);
    expect(form.critical_metrics).toBe(oldMetrics);
    const saved=readSavedTerrainDraft(withTerrainSources({},form))!;
    expect(saved.runningReferences?.map(r=>r.key)).toEqual(['RESERVEWRUNNING','RESERVED']);
    expect(saved.runningReferences?.[0].date).toBe('2026-12-01');
    expect(parseStoredCriticalMetrics(form.critical_metrics).running?.reserve).toBe(220);
    expect(applyTerrainSelection(form,data,result,new Set(['RESERVED']),false).filled).toHaveLength(0);
    expect(applyTerrainSelection(form,{...data,athlete:'usr_b'},result,new Set(['PUISSANCECRITIQUERUNNING']),false).filled).toHaveLength(0);
  });
  it('écarte unité incohérente, autre sport, date hors fenêtre et allure ambiguë',()=>{
    expect(runningReferences(['FCRESERVE','RESERVED','VITESSECRITIQUERUNNING','PUISSANCECRITIQUECYCLISME'].map(key=>({key,status:'set',date:'2026-12-01',unit:'min/km',value:4})),data.from,data.to)).toEqual([]);
    expect(runningReferences(data.runningTargets!, '2026-12-02',data.to)).toEqual([]);
  });
  it('distingue dépense, repos sous le seuil et demi-vie hypothétique',()=>{
    const steps=[{seconds:60,intensity:5},{seconds:60,intensity:2},{seconds:60,intensity:5}];
    expect(reserveCurve(4,200,steps,null)?.points.map(p=>p.balance)).toEqual([200,140,140,80]);
    expect(reserveCurve(4,200,steps,60)?.points.map(p=>p.balance)).toEqual([200,140,170,110]);
    const hit=reserveCurve(285,18200,[{seconds:300,intensity:385}],null)!;
    expect(hit.firstEmpty).toBe(182);expect(hit.points.at(-1)).toEqual({time:182,balance:0});
  });
  it('utilise le temps et les unités du signal, refuse toute lacune',()=>{
    expect(streamSteps([100,102],[14.4,14.4],1/3.6)?.[0].intensity).toBeCloseTo(4);
    expect(streamSteps([0,8],[300,300],1)).toBeNull();
    expect(streamSteps([0,1],[300,null],1)).toBeNull();
    expect(streamSteps([0,0],[1,1],1)).toBeNull();
  });
});
