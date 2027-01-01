import {sharedInputs} from "../visualSummary";
import {describe,it,expect} from "vitest";
import {readNativeGIndex,type NativeSnapshot} from "../nativeGIndex";
import {dossierInput} from "../fromDossier";
import {buildCrossReading} from "../crossReading";
import {fitCriticalEfforts,type CriticalEffort} from "@/lib/criticalEfforts";
import {toStoredCritical} from "@/lib/criticalMetrics";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
const date="2026-12-20", today="2026-12-30";
const ctx={goal:"Marathon",ambition:"competitor",today};
const effort:CriticalEffort[]=[720,300,180].map((durationSec,i)=>({id:"fictif-"+i,sport:"running",durationSec,value:4*durationSec+200,date,session:"Protocole fictif",conditions:"piste",source:"manual",confirmed:true,measurement:"distance"}));
const running=toStoredCritical(fitCriticalEfforts(effort,"running",date),effort,true,date)!;
const s:NativeSnapshot={date:"2026-12-26",source:"bike_track_day",vma:17,pace_threshold_sec_per_km:250,sprint_15s_distance:110,field_sources:{vma:{source:"vma_test"},pace_threshold_sec_per_km:{source:"test_20min"},sprint_15s_distance:{source:"track_day",protocol:"Sprint 15 s maximal déclaré",durationSec:15,testDate:date,measurement:"distance",estimate:false,maximal:true}},critical_metrics:{trackSprints:{date,flying15Metres:110,surface:"piste"},trackVma:{date,protocol:"6min_20min",metres6:1700,metres20:4800},running}};
const read=(snap:NativeSnapshot)=>readNativeGIndex(snap,"run",ctx);
const entry=(snap:NativeSnapshot,field:string)=>read(snap).entries.find(e=>e.field===field)!;
const rows=(snap:NativeSnapshot)=>buildCrossReading(dossierInput(snap,"run",ctx)).rows;
const cs=(overrides={})=>({...s,pace_threshold_sec_per_km:Math.round(1010/running.critical),field_sources:{vma:{source:"vma_test"},pace_threshold_sec_per_km:{source:"track_day_cs"}},critical_metrics:{...s.critical_metrics as object,running:{...running,...overrides}}});
describe("CAP : relecture des mesures sources Track Day sans écrire le bilan",()=>{
  it("réutilise les dates réelles des archives Track Day, même dans un Bike Day",()=>{
    expect(running.status).toBe("confirmed");
    expect(entry(s,"vma")).toMatchObject({date,calculated:true});
    expect(entry(s,"pace_threshold_sec_per_km")).toMatchObject({date,calculated:true});
    expect(entry(s,"sprint_15s_distance")).toMatchObject({date,verdict:"utilisee"});
    expect(entry(s,"sprint_15s_distance").provenance).toContain("15 s");
    expect(rows(s).find(r=>r.key==="utilisation")?.gauge).not.toBeNull();
    expect(read(s).status).toBe("garde_fou");
  });
  it("l'étiquette Track Day ne suffit pas à documenter VMA, sprint ou allure de 20 min",()=>{
    const old={...s,source:"track_day",critical_metrics:{running},field_sources:{vma:{source:"vma_test"},pace_threshold_sec_per_km:{source:"test_20min"}}};
    for(const f of ["vma","pace_threshold_sec_per_km","sprint_15s_distance"]) {
      expect(entry(old,f).date).toBeNull();
      expect(entry(old,f).provenance).toContain("non vérifiée");
    }
    expect(rows(old).find(r=>r.key==="utilisation")?.gauge).toBeNull();
  });
  it("archive divergente ou date de champ contradictoire ne constitue pas un test courant",()=>{
    const bad={...s,vma:18,pace_threshold_sec_per_km:245,sprint_15s_distance:115,field_sources:{vma:{source:"vma_test"},pace_threshold_sec_per_km:{source:"test_20min"}}};
    for(const f of ["vma","pace_threshold_sec_per_km","sprint_15s_distance"]) expect(entry(bad,f).provenance).toContain("non vérifiée");
    expect(rows(bad).find(r=>r.key==="utilisation")?.gauge).toBeNull();
    const conflict={...s,field_sources:{...s.field_sources as object,vma:{source:"vma_test",testDate:"2026-12-25"}}};
    expect(entry(conflict,"vma").provenance).toContain("non vérifiée");
  });
  it("un seuil issu de CS exige les efforts et paramètres confirmés reproductibles",()=>{
    expect(read(cs()).status).toBe("garde_fou");
    expect(entry(cs(),"pace_threshold_sec_per_km").date).toBe(date);
    for(const bad of [{efforts:[]},{reserve:190},{status:"estimate"},{coachReview:{verdict:"reserve"}}]) {
      expect(read(cs(bad)).status).toBe("indetermine");
      expect(entry(cs(bad),"pace_threshold_sec_per_km").verdict).toBe("ecartee");
    }
    const p=buildBetaProjection(cs({efforts:[]}),ctx);
    for(const t of [p.hierarchy.find(h=>h.kind==="gindex")!.detail,betaBriefMarkdown("STABLE",p,"Fictif"),betaReportChapterHTML(p,"coach")]) expect(t).toContain("Efforts critiques non documentés");
  });
  it("une archive 15 s concordante ne prouve pas l'origine du sprint : import Nolio possible sur une autre date",()=>{
    const legacy={...s,field_sources:{vma:{source:"vma_test"},pace_threshold_sec_per_km:{source:"test_20min"}}};
    expect(entry(legacy,"sprint_15s_distance").date).toBeNull();
    expect(entry(legacy,"sprint_15s_distance").provenance).toContain("non vérifiée");
    expect(entry(legacy,"sprint_15s_distance").reason).toContain("Nolio");
    expect(rows(legacy).find(r=>r.key==="sprint")?.limitations.join(" ")).toContain("import Nolio possible");
    expect(buildCrossReading(dossierInput(legacy,"run",ctx)).independentCount).toBe(buildCrossReading(dossierInput(s,"run",ctx)).independentCount-1);
    expect(entry({...legacy,field_sources:{...legacy.field_sources,sprint_15s_distance:{testDate:date}}},"sprint_15s_distance").date).toBeNull();
  });
  it("un sprint explicitement non maximal est écarté même si les mètres correspondent",()=>{
    const bad={...s,field_sources:{...s.field_sources as object,sprint_15s_distance:{maximal:false}}};
    expect(entry(bad,"sprint_15s_distance").verdict).toBe("ecartee");
  });
});

describe("rapport descriptif vitesse moyenne 15 s / VMA",()=>{
  it("transmet le rapport documenté sans lever le garde-fou ni assimiler la moyenne à l'ASR",()=>{
    const r=read(s);
    expect(r.sprintMeanRatio).toMatchObject({distanceM:110,meanKmh:26.4,vmaKmh:17,pct:155.3,sprintDate:date,vmaDate:date});
    expect(r.status).toBe("garde_fou");
    expect(r.comparison.ranges).toEqual([]);
    const p=buildBetaProjection(s,{...ctx,stableHierarchy:["VMA"]});
    for(const text of [betaBriefMarkdown("STABLE EXACT",p,"Fictif").split("# Partie B")[1],betaReportChapterHTML(p,"coach")]){
      expect(text).toContain("155,3 %");
      expect(text).toContain("ni ASR, ni G-Index");
    }
    expect(betaReportChapterHTML(p,"athlete")).toContain("155,3 % de ta VMA");
    expect(p.hierarchy.filter(h=>h.kind==="stable").map(h=>h.label)).toEqual(["VMA"]);
    expect(p.hierarchy.find(h=>h.kind==="gindex")?.rank).toBeNull();
    expect(p.readings[0].reading.rows.find(r=>r.key==="reserve")?.state).toBe("indetermine");
  });
  it("compare les capacités mécaniques à VMA égale sans conclure sur la glycolyse",()=>{
    const other={...s,sprint_15s_distance:100,critical_metrics:{...s.critical_metrics as object,trackSprints:{date,flying15Metres:100,surface:"piste"}}};
    expect(read(other).sprintMeanRatio?.pct).toBe(141.2);
    expect(read(s).sprintMeanRatio?.pct).toBeGreaterThan(read(other).sprintMeanRatio!.pct);
    expect(read(other).status).toBe("garde_fou");
    expect(read(other).comparison.ranges).toEqual([]);
  });
  it("conserve l'observation si l'allure soutenue est absente, sans calculer le G-Index",()=>{
    const r=read({...s,pace_threshold_sec_per_km:null});
    expect(r.sprintMeanRatio?.pct).toBe(155.3);
    expect(r.status).toBe("indetermine");
    expect(r.value).toBeNull();
  });
  it("bloque les dates non comparables, VMA dérivée du 1500 ou sprint non documenté",()=>{
    const fields=s.field_sources as Record<string,unknown>;
    for(const bad of [
      {...s,field_sources:{...fields,sprint_15s_distance:{source:"track_day"}}},
      {...s,field_sources:{...fields,vma:{source:"estimated_1500",testDate:date}}},
      {...s,field_sources:{...fields,sprint_15s_distance:{...(fields.sprint_15s_distance as object),testDate:"2026-11-18"}},critical_metrics:{...s.critical_metrics as object,trackSprints:{date:"2026-11-18",flying15Metres:110}}},
      {...s,sprint_15s_distance:60,critical_metrics:{...s.critical_metrics as object,trackSprints:{date,flying15Metres:60}}},
    ])expect(read(bad).sprintMeanRatio).toBeUndefined();
  });
});

it("montre le lien exact VC / seuil / D′ et ne le suppose pas pour un seuil issu de 20 min",()=>{
  const p=buildBetaProjection(cs(),{...ctx,stableHierarchy:["Vitesse critique","D′"]});
  const common=sharedInputs(p,"run").find(g=>g.originKind==="cs_fit")!;
  expect(common.outputs.map(r=>r.label)).toEqual(expect.arrayContaining(["Allure soutenue (seuil)","D′","Vitesse critique / VMA"]));
  expect(p.hierarchy.slice(0,2).every(r=>r.review?.check.includes("même ajustement"))).toBe(true);
  for(const t of [betaBriefMarkdown("",p,"Fictif"),betaReportChapterHTML(p,"coach")])expect(t).toContain("Ajustement VC commun");
  expect(sharedInputs(buildBetaProjection(s,ctx),"run").some(g=>g.originKind==="cs_fit")).toBe(false);
});

it("une date alias contredisant l'archive Track Day n'établit pas l'origine même si la VMA concorde",()=>{
  const meta=s.field_sources as Record<string,unknown>;
  for(const vma of [{source:"vma_test",date:"2026-12-19"},{source:"vma_test",testDate:date,date:null}]){
    expect(entry({...s,field_sources:{...meta,vma}},"vma").calculationSource).toBeUndefined();
  }
  expect(entry({...s,field_sources:{...meta,vma:{source:"vma_test",date}}},"vma").calculationSource?.kind).toBe("track_6min");
});


it("une capture versionnée ne qualifie ni une distance falsifiée ni un record importé ; aucun lien VO₂max par date seule",()=>{
  const base={...s,vo2max:59.5,field_sources:{...s.field_sources as object,
    vma:{captureProtocol:"tfcl-track-distance-v1",durationSec:360,source:"vma_test",distanceM:1700,conditions:"piste",testDate:date,measurement:"distance",maximal:true,estimate:false},
    vo2max:{captureProtocol:"tfcl-track-distance-v1",durationSec:360,source:"estimated",protocol:"Estimation TFCL (3,5 × VMA, Track Day)",distanceM:1700,conditions:"piste",testDate:date,estimate:true}}};
  expect(sharedInputs(buildBetaProjection(base,ctx),"run").find(g=>g.originKind==="track_6min")?.outputs.some(o=>o.label.includes("VO₂max"))).toBe(true);
  const mismatch={...base,vo2max:63,field_sources:{...base.field_sources,vo2max:{...base.field_sources.vo2max,distanceM:1800}}};
  expect(sharedInputs(buildBetaProjection(mismatch,ctx),"run").find(g=>g.originKind==="track_6min")?.outputs.some(o=>o.label.includes("VO₂max"))).toBe(false);
  for(const meta of [{...base.field_sources.vma,distanceM:1800},{...base.field_sources.vma,captureProtocol:"tfcl-track-distance-v99"},{...base.field_sources.vma,maximal:undefined}]){
    const bad={...base,field_sources:{...base.field_sources,vma:meta}};
    expect(entry(bad,"vma").calculationSource).toBeUndefined();
    expect(read(bad).sprintMeanRatio).toBeUndefined();
  }
});
