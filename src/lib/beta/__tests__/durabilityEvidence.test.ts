import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML,type BetaProjection} from "../betaProjection";
import {sessionDurability,summarizeDurability} from "@/lib/durability/longSessionDurability";
import type {DossierContext,DossierSnapshot} from "../fromDossier";
import type {DurabilityTestRecord} from "../durabilityEvidence";
import {durabilityProtocol} from "@/lib/diagnostic/durabilityDay";
const today="2026-12-30", date="2026-12-20";
const ctx={goal:"IM",ambition:"competitor",today,athleteId:"synthetic",stableHierarchy:["FTP/kg","Durabilité"]};
const time=Array.from({length:121},(_,i)=>i*60);
const sessions=["2026-12-06","2026-12-10"].map((day,i)=>sessionDurability("bike",{id:"s"+i,date:day,name:"PRIVATE SESSION"},time,time.map(t=>t<4800?200:180))!);
const long=summarizeDurability("bike",sessions,"2026-12-01","2026-12-12","2026-12-13T10:00:00Z")!;
const pair=(sport="bike",day="2026-12-12",athlete_id="synthetic")=>({athlete_id,type:durabilityProtocol,sport,raw:{sport,day,between:80,target:sport==="bike"?"200":"5:00",early:sport==="bike"?"200":"5:00",late:sport==="bike"?"200":"5:30",hr1:140,hr2:sport==="bike"?150:140,rpe1:3,rpe2:5,context:"PRIVATE CONTEXT"}});
const snapshot={date,critical_metrics:{durability:{bike:long}}};
const read=(s:DossierSnapshot|null=snapshot, tests:DurabilityTestRecord[]=[pair(),pair("run")],c:Partial<DossierContext>={})=>
  buildBetaProjection(s,{...ctx,durabilityTests:tests,...c});
const sport=(p:BetaProjection,s="bike")=>p.durabilityEvidence.find(d=>d.sport===s)!;
describe("Durabilité : deux observations natives distinctes",()=>{
 it("relit le best20 enregistré et le découplage natif sans verdict ni transfert entre sports",()=>{
  const p=read(),b=sport(p),r=sport(p,"run");
  expect(b.long).toMatchObject({status:"descriptif",value:-10});
  expect(b.long.best20Points).toEqual([{date:"2026-12-06",durationMin:120,changePct:-10,afterBilan:false},{date:"2026-12-10",durationMin:120,changePct:-10,afterBilan:false}]);
  expect(b.pair.value).toBeCloseTo(6.66667);
  expect(r.long.status).toBe("absent");expect(r.pair.value).toBeCloseTo(9.0909);
  expect(p.goalFit.rows.filter(r=>r.id.startsWith("durability")).every(r=>r.relation==="repere_descriptif"&&r.gap===null&&r.plot==null&&r.reference===null)).toBe(true);
  expect(p.hierarchy.filter(h=>h.rank!=null).map(h=>h.label)).toEqual(ctx.stableHierarchy);
 });
 it("refuse un agrégat incohérent, historique ou mal daté mais conserve le chiffre enregistré",()=>{
  for(const l of [{...long,windowVersion:undefined},{...long,unit:"vitesse"},{...long,meanChangePct:-99},{...long,sessions:[...sessions,sessions[0]]},{...long,sessions:sessions.map(s=>({...s,early:0}))},{...long,from:"2026-12-11"},{...long,savedAt:"2026-12-31T00:00:00Z"}]){
   const d=sport(read({date,critical_metrics:{durability:{bike:l}}})).long;
   expect(d.status).toBe("enregistre");expect(d.value).toBeNull();expect(d.recorded).toBe(l.meanChangePct);expect(d.best20Points).toBeUndefined();
  }
 });
 it("isole strictement le sport, le dossier et la date du bilan",()=>{
  const p=read(snapshot,[pair("bike","2026-12-10"),pair("bike","2026-12-13","other"),pair("bike","2026-12-23"),pair("run","2026-12-29")]);
  expect(sport(p).pair.date).toBe("2026-12-10");expect(sport(p,"run").pair.status).toBe("absent");
  expect(sport(read(snapshot,[pair()],{athleteId:undefined})).pair.status).toBe("absent");
  expect(sport(read({critical_metrics:snapshot.critical_metrics})).pair.status).not.toBe("descriptif");
 });
 it("ne choisit pas silencieusement entre doublons ni ne saute un dernier test incomplet",()=>{
  for(const tests of [[pair(),pair()],[pair(),{...pair("bike","2026-12-14"),raw:{...pair("bike","2026-12-14").raw,hr2:null}}],[{...pair(),sport:"run"}]]){
   expect(sport(read(snapshot,tests)).pair.value).toBeNull();
  }
 });
 it("affiche les observations postérieures associées et sépare arrêt, mécanique, enchaînement",()=>{
  const d=sport(read({...snapshot,date:"2026-12-07"}));
  expect(d.long.status).toBe("descriptif");expect(d.long.detail).toContain("postérieures");
  expect(d.long.best20Points?.map(r=>r.afterBilan)).toEqual([false,true]);
  expect(d.pair.value).toBeNull();
 });
 it("ne qualifie pas le bilan de référence par des observations plus anciennes, postérieures ou hors objectif",()=>{
  const row=(p:BetaProjection)=>p.goalFit.rows.find(r=>r.id==="durability-bike");
  expect(row(read())?.display).toContain("Best20");
  expect(row(read({...snapshot,date:"2026-12-07"},[pair()]))?.relation).toBe("non_evalue");
  expect(row(read(snapshot,[pair()],{today:"2027-04-15"}))?.relation).toBe("non_evalue");
  expect(row(read(snapshot,[pair()],{goal:null}))?.relation).toBe("non_evalue");
 });
 it("les deux méthodes et leur prudence suivent la même projection sans noms de séances ni notes brutes",()=>{
  const tests=[pair(),pair("run")],before=JSON.stringify([snapshot,tests]),p=read(snapshot,tests);
  const md=betaBriefMarkdown("STABLE EXACT",p,"Fictif"),coach=betaReportChapterHTML(p,"coach"),athlete=betaReportChapterHTML(p,"athlete");
  for(const t of [md.split("# Partie B")[1],coach,athlete]){
   expect(t).toContain("−10 %");expect(t).toContain("+6,7 %");expect(t).toContain("enchaînement");
   expect(t).not.toContain("PRIVATE");
  }
  expect(md.split("# Partie B")[0]).toContain("STABLE EXACT");
  expect(md.split("# Partie B")[0]).not.toContain("−10 %");
  expect(JSON.stringify([snapshot,tests])).toBe(before);
 });
});
it("accepte les arrondis indépendants du producteur vitesse, sans supposer km/h ou m/s",()=>{
 const small=["2026-12-01","2026-12-02"].map((day,i)=>sessionDurability("run",{id:"r"+i,date:day,name:"Fictif"},time,time.map(t=>t<4800?3.44:3.24))!);
 const saved=summarizeDurability("run",small,"2026-12-01","2026-12-12","2026-12-13T10:00:00Z");
 const p=read({date,critical_metrics:JSON.stringify({durability:{run:saved}})},[]);
 const r=sport(p,"run").long;
 expect(r.status).toBe("descriptif");expect(r.value).toBe(-5.8);
 expect(r.detail).toContain("Unité précise du flux de vitesse non stockée");
});
it("un zéro ou une amélioration arithmétique restent des descriptifs, jamais une classe",()=>{
 const bike=pair();
 const p=read(snapshot,[{...bike,raw:{...bike.raw,hr2:140}}, {...pair("run"),raw:{...pair("run").raw,late:"4:45"}}]);
 expect(sport(p).pair.value).toBe(0);
 expect(sport(p,"run").pair.value).toBeLessThan(0);
 expect(p.goalFit.rows.filter(r=>r.id.startsWith("durability")).every(r=>r.relation==="repere_descriptif"&&r.gap===null&&r.plot==null)).toBe(true);
});

it("rend le test postérieur séparément, sans le substituer ni changer Goal Fit, et bloque un doublon",()=>{
  const early=pair(), later=pair("bike","2026-12-23");
  later.raw.hr2=160;
  const before=read(snapshot,[early]), after=read(snapshot,[early,later,pair("run","2026-12-29"),pair("bike","2026-12-25","other")]);
  expect(sport(after).pair.value).toBe(sport(before).pair.value);
  expect(sport(after).laterPair).toMatchObject({status:"descriptif",date:"2026-12-23"});
  expect(sport(after).laterPair.value).toBeCloseTo(12.5);
  expect(sport(after,"run").pair.value).toBeNull();
  expect(sport(after,"run").laterPair.date).toBe("2026-12-29");
  expect(after.goalFit.rows.map(r=>[r.id,r.relation,r.gap,r.display])).toEqual(before.goalFit.rows.map(r=>[r.id,r.relation,r.gap,r.display]));
  for(const t of [betaBriefMarkdown("STABLE EXACT",after,"Fictif").split("# Partie B")[1],betaReportChapterHTML(after,"coach"),betaReportChapterHTML(after,"athlete")]){
    expect(t).toContain("Observation pairée postérieure — hors bilan");
    expect(t).toContain("+12,5 %");
  }
  expect(sport(read(snapshot,[early,later,later])).laterPair.value).toBeNull();
  expect(sport(read(snapshot,[early])).laterPair).toBeNull();
});
