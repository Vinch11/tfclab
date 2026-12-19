import { test } from 'vitest';
import assert from 'node:assert/strict';
import { historicalDecoupling, summarizeHistoricalDecoupling, estimateHistoricalCritical, type PairedSession, type HistoricalCriticalEffort } from '../../../research/historical-physiology/historicalPhysiology.ts';

const today='2026-12-17';
function ride(id='r1',hrLate=150):PairedSession {
  const time=Array.from({length:7201},(_,i)=>i);
  return {athleteId:'a1',id,date:'2026-12-12',sport:'cycling',contextKey:'same trainer/conditions',
    contextReviewed:true,subthresholdReviewed:true,resolution:'original',timeUnit:'s',outputUnit:'W',hrUnit:'bpm',
    time,output:time.map(()=>200),hr:time.map(t=>t<3600?140:hrLate)};
}
test('drift from matched original streams is descriptive, not a threshold or TTE',()=>{
  const r=historicalDecoupling(ride(),today);
  assert.equal(r.status,'proxy'); assert.equal(r.prescriptionEligible,false); assert.equal(r.interval,null);
  assert.ok(Math.abs(r.value!.decouplingPct-(1-140/150)*100)<1e-8);
});
test('stable and improved efficiency preserve their sign',()=>{
  assert.equal(historicalDecoupling(ride('a',140),today).value!.decouplingPct,0);
  assert.ok(historicalDecoupling(ride('b',130),today).value!.decouplingPct<0);
});
test('missing HR, wrong units, minute averages, context, old/future data cannot produce values',()=>{
  const s=ride();
  for(const candidate of [{...s,hr:[]},{...s,outputUnit:'m/s' as const},{...s,resolution:'minute' as const},
    {...s,contextReviewed:false},{...s,subthresholdReviewed:false},{...s,date:'2026-01-01'},{...s,date:'2026-12-18'}]){
    assert.equal(historicalDecoupling(candidate,today).value,null);
  }
});
test('missing simultaneous samples, zero/coasting, duplicate time, and unlike intensity are rejected',()=>{
  for(const mutate of [(s:PairedSession)=>s.hr.fill(null,900,1500),
    (s:PairedSession)=>s.output.fill(0,900,1500),
    (s:PairedSession)=>s.time[10]=s.time[9],
    (s:PairedSession)=>s.output.fill(240,5600)]){
    const s=ride(); mutate(s); assert.equal(historicalDecoupling(s,today).status,'unavailable');
  }
});
test('irregular timing uses elapsed time, not sample counts',()=>{
  const s=ride(); const time=s.time.filter((_,i)=>i<3600||i%4===0);
  s.time=time; s.output=time.map(()=>200); s.hr=time.map(t=>t!<3600?140:150);
  assert.ok(Math.abs(historicalDecoupling(s,today).value!.decouplingPct-(1-140/150)*100)<1e-8);
});
test('running uses speed, not pace or bike power',()=>{
  const s=ride();s.sport='running';s.outputUnit='m/s';s.output=s.output.map(()=>3.5);
  assert.equal(historicalDecoupling(s,today).status,'proxy');
  s.outputUnit='W';assert.equal(historicalDecoupling(s,today).status,'unavailable');
});
test('three comparable athlete-specific sessions give empirical range, not CI',()=>{
  const a=historicalDecoupling(ride('a',140),today), b=historicalDecoupling(ride('b',150),today), c=historicalDecoupling(ride('c',160),today);
  const x=summarizeHistoricalDecoupling('cycling','a1',[a,b,c,a],today);
  assert.equal(x.status,'proxy'); assert.equal(x.value!.count,3); assert.equal(x.interval!.kind,'observed_range');
  assert.equal(x.interval!.low,0); assert.ok(Math.abs(x.value!.medianPct-b.value!.decouplingPct)<1e-8);
  assert.equal(summarizeHistoricalDecoupling('cycling','other',[a,b,c],today).value,null);
  assert.equal(summarizeHistoricalDecoupling('running','a1',[a,b,c],today).value,null);
  assert.equal(summarizeHistoricalDecoupling('cycling','a1',[a,a,b],today).value,null);
});
function efforts(sport:'cycling'|'running'):HistoricalCriticalEffort[]{
  return [180,420,720].map((t,i)=>({athleteId:'a1',continuousReviewed:true,distinctEffortReviewed:true,sport,id:'e'+i,durationSec:t,value:sport==='cycling'?250+18000/t:4*t+180,
    date:'2026-12-12',session:'session'+i,conditions:'same',source:'nolio',confirmed:true,
    measurement:sport==='cycling'?'power':'distance'}));
}
test('synthetic CP/Wprime and CS/Dprime are recoverable but never eligible for prescription',()=>{
  for(const sport of ['cycling','running'] as const){
    const r=estimateHistoricalCritical(sport,'a1',efforts(sport),today);
    assert.equal(r.status,'estimate');assert.equal(r.prescriptionEligible,false);
    assert.ok(Math.abs(r.value!.critical-(sport==='cycling'?250:4))<1e-8);
    assert.ok(Math.abs(r.value!.reserve-(sport==='cycling'?18000:180))<1e-8);
    assert.equal(r.interval!.kind,'model_sensitivity');
    assert.equal(r.value!.reserveUnit,sport==='cycling'?'J':'m');
  }
});
test('two points, bad fit, wrong sport/measurement, stale or mixed context cannot establish CP/CS',()=>{
  const e=efforts('running');
  for(const candidate of [e.slice(0,2),[...e.slice(0,2),{...e[2],value:200}],
    [{...e[0],measurement:'power' as const},...e.slice(1)],
    [{...e[0],sport:'cycling' as const},...e.slice(1)],
    [{...e[0],date:'2026-01-01'},...e.slice(1)],
    [{...e[0],conditions:'different'},...e.slice(1)],
    [{...e[0],athleteId:'other'},...e.slice(1)],
    [{...e[0],distinctEffortReviewed:false},...e.slice(1)]]){
    assert.equal(estimateHistoricalCritical('running','a1',candidate,today).value,null);
  }
});
