import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import {HOLD_PROTOCOL,type FieldHold} from "@/lib/diagnostic/fieldHold";
import {syntheticFtpEvidence} from "../scenarios";
import type {DossierContext,DossierSnapshot} from "../fromDossier";

const referenceDate="2026-12-10",today="2026-12-31",date="2026-12-22";
const snapshot={date,ftp:270,field_sources:{ftp:syntheticFtpEvidence(referenceDate,270)}};
const ctx={goal:"IM",ambition:"competitor",today,athleteId:"fiction",stableHierarchy:["TTE","VLamax"]};
const row=(id:string,intensity:number,minutes:number,exhausted:boolean,patch:Partial<FieldHold>={},registered="2026-12-20")=>({
  id,athlete_id:"fiction",type:HOLD_PROTOCOL,sport:"bike",date:registered,raw:{protocol:HOLD_PROTOCOL,sport:"bike" as const,day:"2026-12-19",reference:270,referenceDate,
    intensity,minutes,exhausted,comparable:true,conditions:"home-trainer",...patch}});
const low=row("a",285,40,false,{day:"2026-12-15"}),high=row("b",260,55,true);
const read=(rows:DossierContext["holdTests"],s:DossierSnapshot=snapshot)=>buildBetaProjection(s,{...ctx,holdTests:rows});

describe("tenue continue déclarée, bornes conditionnelles indépendantes de la prescription",()=>{
  it("affiche les deux bornes (même seuil daté), sans changer de rang, de Goal Fit, de G-Index ni le Brief A",()=>{
    const p=read([low,high]),base=read([]);
    expect(p.holdEvidence[0].windows[0]).toMatchObject({status:"bornes",low:40,high:55,excluded:0,scope:"through"});
    expect(p.goalFit).toEqual(base.goalFit);
    expect(p.readings).toEqual(base.readings);
    expect(p.hierarchy.map(r=>[r.rank,r.label])).toEqual(base.hierarchy.map(r=>[r.rank,r.label]));
    expect(p.hierarchy[0].review).toMatchObject({state:"descriptif",observations:expect.arrayContaining([{label:"Vélo · fiches de tenue",value:"≥ 40 min ; ≤ 55 min",status:"Bornes conditionnelles"}])});
    const md=betaBriefMarkdown("Base stable",p,"Fictif");
    expect(md.split("# Partie B")[0]).not.toContain("≥ 40 min");
    for(const text of [md.split("# Partie B")[1],betaReportChapterHTML(p,"coach"),betaReportChapterHTML(p,"athlete")]){
      expect(text).toContain("≥ 40 min");
      expect(text).toContain("≤ 55 min");
      expect(text).toContain("Ni TTE mesurée");
    }
  });
  it("borne inférieure seule, supérieure seule, aucun zéro fictif ; arrêt volontaire sous la référence sans borne",()=>{
    expect(read([low]).holdEvidence[0].windows[0]).toMatchObject({low:40,high:null});
    expect(read([high]).holdEvidence[0].windows[0]).toMatchObject({low:null,high:55});
    expect(read([row("c",260,40,false)]).holdEvidence[0].windows[0]).toMatchObject({status:"non_evalue",low:null,high:null});
    expect(read([row("x",270,45,true)]).holdEvidence[0].windows[0]).toMatchObject({low:45,high:45});
  });
  it("contradiction : signaler les valeurs déclarées, pas de durée admissible",()=>{
    const p=read([row("a",285,60,false),high]);
    expect(p.holdEvidence[0].windows[0]).toMatchObject({status:"contradiction",low:60,high:55});
    expect(p.hierarchy[0].review?.state).toBe("suspendu");
  });
  it("un seuil numériquement égal mais d'une autre date, provenance insuffisante ou conflit direct ne qualifie pas les fiches",()=>{
    expect(read([row("a",285,40,false,{referenceDate:"2026-12-09"})]).holdEvidence[0].windows[0]).toMatchObject({status:"non_evalue",excluded:1});
    for(const s of [{...snapshot,field_sources:{}},{...snapshot,field_sources:{ftp:{source:"test_20min"}}},{...snapshot,map5min_w:250}])
      expect(read([low],s).holdEvidence[0].windows[0].status).toBe("non_evalue");
  });
  it("sépare enregistrements postérieurs, dates invalides, autres athlètes, IDs dupliqués, et jours réels postérieurs à l'enregistrement",()=>{
    const p=read([low,{...high,date:"2026-12-23T01:00:00Z"},{...high,id:"c",date:"date invalide"},{...low,athlete_id:"other",id:"d"},
      {...low,id:"duplicate"},{...high,id:"duplicate"},row("late",285,45,false,{day:"2026-12-21"}),row("wrongSport",285,45,false,{sport:"run"})]);
    expect(p.holdEvidence[0].windows).toMatchObject([{low:40,high:null,excluded:4},{label:"Hors bilan de référence",low:null,high:55}]);
    expect(p.holdEvidence[0].unattached).toBe(1);
    expect(p.hierarchy[0].review?.observations.map(r=>r.value)).not.toContain("≤ 55 min");
  });
  it("pas de sélection arbitraire sur un dernier jour aux conditions divergentes",()=>{
    expect(read([{...low,raw:{...low.raw,day:high.raw.day,conditions:"extérieur"}},high]).holdEvidence[0].windows[0]).toMatchObject({status:"non_evalue",low:null,high:null});
    const oldCondition={...low,raw:{...low.raw,conditions:"extérieur"}};
    expect(read([oldCondition,high]).holdEvidence[0].windows[0]).toMatchObject({low:null,high:55});
  });
  it("allures CAP inverses : plus petit nombre de secondes/km = intensité supérieure",()=>{
    const run=(r:ReturnType<typeof row>,intensity:number)=>({...r,sport:"run",raw:{...r.raw,sport:"run" as const,intensity,reference:250}});
    const p=read([run(low,240),run(high,260)],{date,vma:17,pace_threshold_sec_per_km:250,
      field_sources:{vma:{source:"vma_test"},pace_threshold_sec_per_km:{source:"test_20min"}},critical_metrics:{trackVma:{date:referenceDate,protocol:"6min_20min",metres6:1700,metres20:4800}}});
    expect(p.holdEvidence[0]).toMatchObject({sport:"run",windows:[{low:40,high:55}]});
  });
});
