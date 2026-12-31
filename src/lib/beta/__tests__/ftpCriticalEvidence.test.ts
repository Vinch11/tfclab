import {sharedInputs} from "../visualSummary";
import { describe, expect, it } from "vitest";
import { readNativeGIndex, type NativeSnapshot } from "../nativeGIndex";
import { dossierInput } from "../fromDossier";
import { buildCrossReading } from "../crossReading";
import { betaBriefMarkdown, betaReportChapterHTML, buildBetaProjection } from "../betaProjection";
import { fitCriticalEfforts, type CriticalEffort } from "@/lib/criticalEfforts";
import { toStoredCritical } from "@/lib/criticalMetrics";
import { syntheticBikePowerEvidence } from "../scenarios";

const date = "2026-12-20";
const ctx = {goal: "IM", ambition: "competitor", today: "2026-12-30"};
// Strictly fictitious linear work-time fit, no empirical or biological claim.
const efforts: CriticalEffort[] = [720,300,180].map((durationSec,i) => ({
  id: "fictif-"+i, sport:"cycling", durationSec, value: 280+9000/durationSec,
  date, session:"Protocole fictif",conditions:"home-trainer",source:"manual",confirmed:true,measurement:"power",
}));
const fit = fitCriticalEfforts(efforts,"cycling", date);
const cycling = toStoredCritical(fit,efforts,true,date)!;
const s: NativeSnapshot = {source:"bike_track_day",date,ftp:270,pmax_5s:1050,p30s_w:760,p60s_w:500,map5min_w:310,
  field_sources:{...syntheticBikePowerEvidence(date),ftp:{source:"cp_test"}},
};
const read = (snap: NativeSnapshot) => readNativeGIndex(snap,"bike",ctx);
const row = (snap: NativeSnapshot) => buildCrossReading(dossierInput(snap,"bike",ctx)).rows;
const cp = (overrides = {}) => ({...s,critical_metrics:{cycling:{...cycling,...overrides}}});
const p20 = (overrides = {}) => ({...s,field_sources:{...syntheticBikePowerEvidence(date),ftp:{source:"test_20min",testDate:date,durationSec:1200,measurement:"power",maximal:true,estimate:false,testPowerW:284,...overrides}}});
describe("preuve du seuil vélo, sans transformer une étiquette en résultat validé",()=>{
  it("CP déclarée sans ajustement : sortie technique et ratio sans interprétation",()=>{
    expect(read(s).status).toBe("technique");
    expect(read(s).entries.find(e=>e.field==="ftp")?.date).toBeNull();
    expect(row(s).find(r=>r.key==="utilisation")?.gauge).toBeNull();
    const p=buildBetaProjection(s,ctx);
    for(const text of [betaBriefMarkdown("",p,"Fictif"),betaReportChapterHTML(p,"coach"),p.hierarchy.find(h=>h.kind==="gindex")!.detail]) expect(text).toContain("ajustement");
    expect(betaReportChapterHTML(p,"athlete")).toContain("le test qui a déterminé ton seuil vélo");
  });
  it("rejeu CP documenté confirmé : même arithmétique, seuil calculé et dépendance au P5",()=>{
    expect(fit.status).toBe("eligible");
    const g=read(cp());
    expect(g.status).toBe("rejeu_strict");
    expect(g.value).toBe(read(s).value);
    expect(g.entries.find(e=>e.field==="ftp")).toMatchObject({date,calculated:true});
    const rows=row(cp());
    expect(rows.find(r=>r.key==="utilisation")?.gauge).not.toBeNull();
    expect(rows.find(r=>r.key==="capacity")?.independent).toBe(false);
  });
  it("confirmation sans fit reproductible, CP modifiée, refus ou mauvais domaine ne suffisent pas",()=>{
    for(const bad of [{efforts:[]},{critical:290},{status:"estimate"},{coachReview:{verdict:"reserve"}},{coachReview:{verdict:"reject"}},{efforts:[{...efforts[0],measurement:"distance"},...efforts.slice(1)]}]) {
      expect(read(cp(bad)).status).toBe("technique");
      expect(row(cp(bad)).find(r=>r.key==="utilisation")?.gauge).toBeNull();
    }
  });
  it("CP valide mais FTP incohérente : conserve les watts enregistrés, pas de comparaison",()=>{
    const g=read({...cp(),ftp:265});
    expect(g.status).toBe("technique");
    expect(g.entries.find(e=>e.field==="ftp")?.reason).toContain("FTP");
  });
  it("test 20 min déclaré sans puissance brute ou date : aucune preuve de seuil",()=>{
    for(const bad of [{testPowerW:undefined},{testDate:undefined},{durationSec:600},{maximal:false},{testPowerW:300}]) {
      expect(read(p20(bad)).comparison.relation).toBe("non_evalue");
      expect(row(p20(bad)).find(r=>r.key==="utilisation")?.gauge).toBeNull();
    }
  });
  it("test 20 min documenté avec calcul natif cohérent : même valeur et pas mesure directe de FTP",()=>{
    const g=read(p20());
    expect(g.status).toBe("rejeu_strict");
    expect(g.value).toBe(read(cp()).value);
    expect(g.entries.find(e=>e.field==="ftp")).toMatchObject({calculated:true,date});
  });
  it("CP périmée ou date de FTP incompatible : aucune comparaison",()=>{
    const oldEfforts=efforts.map(e=>({...e,date:"2026-09-20"}));
    const old=toStoredCritical(fitCriticalEfforts(oldEfforts,"cycling","2026-09-20"),oldEfforts,true,"2026-09-20")!;
    expect(read({...s,critical_metrics:{cycling:old}}).status).toBe("technique");
    expect(read({...cp(),field_sources:{...syntheticBikePowerEvidence(date),ftp:{source:"cp_test",testDate:"2026-12-19"}}}).status).toBe("technique");
  });
  it("laboratoire : l’étiquette seule n’est pas une preuve de seuil",()=>{
    const lab=(meta:object)=>({...s,field_sources:{...syntheticBikePowerEvidence(date),ftp:{source:"lab",...meta}}});
    expect(read(lab({})).status).toBe("technique");
    expect(read(lab({testDate:date,protocol:"test fictif de seuil déclaré",measurement:"power",estimate:false})).status).toBe("rejeu_strict");
  });
});

it("rend visible la source CP commune même avec un P5 distinct du fit, sans ajouter un rang",()=>{
  // Different recorded 5-min effort: FTP and W′ remain derived from the same confirmed fit.
  const snapshot={...cp(),map5min_w:320,weight_kg:75,field_sources:{...s.field_sources as object,weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date}}};
  const p=buildBetaProjection(snapshot,{...ctx,stableHierarchy:["FTP/kg","W′"]});
  const g=p.readings[0].reading.gIndex.native;
  expect(g.entries.find(e=>e.field==="ftp")?.calculationSource).toMatchObject({kind:"cp_fit",date});
  expect(p.readings[0].reading.rows.find(r=>r.key==="utilisation")?.inputs).toContain("efforts de puissance critique");
  const groups=sharedInputs(p,"bike");
  const common=groups.find(g=>g.originKind==="cp_fit")!;
  expect(common.outputs.map(v=>v.label)).toEqual(expect.arrayContaining(["FTP","W′","FTP / masse","FTP / puissance 5 min"]));
  for(const t of [betaBriefMarkdown("STABLE EXACT",p,"Fictif"),betaReportChapterHTML(p,"coach")])expect(t).toContain("Ajustement CP commun");
  expect(p.hierarchy.filter(r=>r.kind==="stable").map(r=>[r.rank,r.label])).toEqual([[1,"FTP/kg"],[2,"W′"]]);
  expect(p.hierarchy.slice(0,2).every(r=>r.review?.check.includes("même ajustement CP"))).toBe(true);
  expect(sharedInputs(buildBetaProjection(s,ctx),"bike").some(g=>g.originKind==="cp_fit")).toBe(false);
  expect(sharedInputs(buildBetaProjection(p20(),ctx),"bike").some(g=>g.originKind==="cp_fit")).toBe(false);
});
it("une date alias seule est contrôlée et une déclaration contradictoire ne prouve aucune dérivation CP",()=>{
  const base={...s.field_sources as object};
  const compatible={...cp(),field_sources:{...base,ftp:{source:"cp_test",date}}};
  expect(read(compatible).entries.find(e=>e.field==="ftp")?.calculationSource?.kind).toBe("cp_fit");
  for(const meta of [{date:"2026-12-19"},{testDate:date,date:null},{testDate:null,date},{date:null}]){
    const bad={...cp(),field_sources:{...base,ftp:{source:"cp_test",...meta}}};
    expect(read(bad).entries.find(e=>e.field==="ftp")?.calculationSource).toBeUndefined();
  }
});
