import {describe,it,expect} from "vitest";
import {readTestInventory,type InventoryRecord} from "../testInventory";
import {MANUAL_TTE_CAPTURE,testRegistrationDay} from "@/lib/testMeasurementReview";
import {manualTteSnapshotPatch} from "../manualTteCapture";
import type {DbSnapshot} from "@/hooks/useCloudData";

const ctx={athleteId:"a",today:"2026-12-31",sportFilter:"all" as const};
const record=(id:string,type:string,sport:string,raw:unknown,date="2026-12-22T14:00:00Z"):InventoryRecord=>({id,athlete_id:"a",type,sport,name:"Fiche "+id,raw,date,reliability:0.99});
const manual={captureProtocol:MANUAL_TTE_CAPTURE,thresholdReference:"Test fictif",thresholdDate:"2026-12-01",testDate:"2026-12-12",tte_minutes:42,
  ftp_target:270,power_avg:274,thresholdConfirmed:true,continuousConfirmed:true,exhaustionConfirmed:true,conditionsConfirmed:true,protocolCapped:false};
const hold={protocol:"tfcl-continuous-hold-v1",sport:"bike",day:"2026-12-14",reference:270,referenceDate:"2026-12-01",intensity:280,minutes:40,conditions:"fictif",exhausted:false,comparable:true};

describe("inventaire des fiches, sans score de confiance ni chronologie supposée",()=>{
  it("archives TTE legacy : valeur affichée, date d’effort absente, pas de courbe ni de qualification par fiabilité",()=>{
    const r=record("legacy","TTE","run",{tteObserved:38,category:"CAP_TEST",protocolQuality:5,estimatedVlamax:0.3,tfclImpact:[{confidenceBoost:1}],tteCategory:"Excellent"});
    const p=readTestInventory([r],ctx),row=p.rows[0];
    expect(row).toMatchObject({registration:"2026-12-22",effortDay:null,state:"archive",linked:false,values:[{value:38,unit:"min"}]});
    expect(p.counts).toEqual({dated:0,structured:0,linked:0,undated:1,omitted:0});
    expect(p.series).toEqual([]);
    expect(JSON.stringify(p)).not.toContain("confidenceBoost");
  });
  it("ne confond pas la date de déclaration explicite et la date d'inscription, trie les observations par date d'effort croissante",()=>{
    const p=readTestInventory([
      record("new","TTE","bike",{tte_minutes:40,testDate:"2026-12-18"},"2026-12-19"),
      record("old","TTE","bike",{tte_minutes:35,testDate:"2026-12-10"},"2026-12-30"),
      record("run","TTE","run",{tte_minutes:60,testDate:"2026-12-17"}),
    ],ctx);
    expect(p.rows.map(r=>r.id)).toEqual(["old","run","new"]); // inscriptions, not effort order
    expect(p.series).toHaveLength(2);
    expect(p.series.find(g=>g.sport==="bike")?.points.map(r=>[r.day,r.value])).toEqual([["2026-12-10",35],["2026-12-18",40]]);
    expect(p.series.find(g=>g.sport==="run")?.points.map(r=>r.value)).toEqual([60]);
  });
  it("sépare tests manuels et fiches continues, et n'appelle lien que la correspondance source exacte",()=>{
    const s={id:"bilan",athlete_id:"a",coach_id:"coach",source:"manual",date:"2026-12-01",updated_at:"2026-12-20T14:00:00Z",ftp:270,field_sources:{ftp:{source:"lab",testDate:"2026-12-01"}}} as DbSnapshot;
    const link=manualTteSnapshotPatch(manual,"bike",s,"a","manual",ctx.today);
    expect(link.ok).toBe(true);
    if(link.ok!==true)throw Error(link.reason);
    const rows=[record("manual","TTE","bike",manual),record("separate","TTE","bike",manual),record("hold","tfcl-continuous-hold-v1","bike",hold)];
    const p=readTestInventory(rows,{...ctx,snapshot:{...s,...link.patch}});
    expect(p.counts).toMatchObject({structured:3,dated:3,linked:1});
    expect(p.rows.filter(r=>r.linked).map(r=>r.id)).toEqual(["manual"]);
    expect(p.series.map(s=>s.label)).toEqual(["Durées · fiches continues","Durées · tests manuels"]);
    const later=readTestInventory(rows,{...ctx,snapshot:{...s,...link.patch,ftp:280}});
    expect(later.counts.linked).toBe(0);
    const wrong=readTestInventory(rows,{...ctx,snapshot:{...s,...link.patch,athlete_id:"other"}});
    expect(wrong.counts.linked).toBe(0);
  });
  it("ne place aucune fiche aux dates invalides, futures, postérieures à l'inscription ou contradictoires",()=>{
    const rows=[
      record("a","TTE","bike",{tte_minutes:40,testDate:"2026-02-31"}),
      record("b","TTE","bike",{tte_minutes:40,testDate:"2027-01-01"}),
      record("c","TTE","bike",{tte_minutes:40,testDate:"2026-12-24"}),
      record("d","TTE","bike",{tte_minutes:40,testDate:null}),
      record("e","tfcl-continuous-hold-v1","bike",{...hold,testDate:"2026-12-15"}),
      record("f","TTE","bike",{tte_minutes:40,testDate:"2026-12-15"},"2027-01-01"),
    ];
    const p=readTestInventory(rows,ctx);
    expect(p.counts).toMatchObject({dated:0,undated:6});
    expect(p.rows.every(r=>r.state==="check")).toBe(true);
    expect(p.series).toEqual([]);
  });
  it("ne choisit pas entre durées discordantes, chiffres VLamax distincts ou sport contradictoire",()=>{
    const p=readTestInventory([
      record("a","TTE","bike",{tte_minutes:40,tteObserved:45,testDate:"2026-12-12"}),
      {...record("b","VLAMAX","run",{estimatedVlamax:0.55,testDate:"2026-12-12"}),vlamax:0.35},
      record("c","TTE","bike",{...manual,sport:"run"}),
      record("d","TTE","bike",{...manual,power_avg:295}),
    ],ctx);
    expect(p.series).toEqual([]);
    expect(p.rows.every(r=>r.state==="check")).toBe(true);
    expect(p.rows.find(r=>r.id==="a")?.values.map(v=>v.value)).toEqual([40,45]);
  });
  it("scope strict : aucun autre athlète ni identifiant dupliqué, même en filtrant par sport",()=>{
    const a=record("dup","TTE","bike",manual),b={...a,sport:"run"};
    const p=readTestInventory([a,b,{...record("other","TTE","bike",manual),athlete_id:"other"},record("legacy-bike","sprint-5-10s-velo","vélo",{puissanceMax:800})],{...ctx,sportFilter:"bike"});
    expect(p.counts.omitted).toBe(1);
    expect(p.rows.map(r=>r.id)).toEqual(["legacy-bike"]);
    expect(readTestInventory([a],{...ctx,athleteId:null}).rows).toEqual([]);
  });
  it("découplage calculé à part : pas d'équivalence avec durée tenue",()=>{
    const row=record("pair","tfcl-durability-paired-v1","bike",{day:"2026-12-18",sport:"bike",between:90,target:"200",early:"200",late:"200",hr1:140,hr2:150,rpe1:3,rpe2:5,context:"fictif"});
    const p=readTestInventory([row,record("hold","tfcl-continuous-hold-v1","bike",hold)],ctx);
    expect(p.series.find(s=>s.unit==="%")?.points[0].value).toBeCloseTo(100*(1-140/150));
    expect(p.series.find(s=>s.unit==="min")?.points[0].value).toBe(40);
    expect(testRegistrationDay("2026-12-10T00:15:00+02:00")).toBe("2026-12-09");
    expect(testRegistrationDay("2026-12-10T00:15:00")).toBeNull();
  });
});
