import { describe, it, expect } from "vitest";
import { buildMechanicalProfile } from "../mechanicalProfile";
import { readNativeGIndex, type NativeEntry, type NativeSnapshot } from "../nativeGIndex";

const today="2026-12-30";
const policy={maxAgeDays:90,maxDateSpanDays:42};
const entry=(field:string,overrides:Partial<NativeEntry>={}):NativeEntry=>({field,label:field,display:"value",verdict:"utilisee",provenance:"Provenance déclarée : test",date:"2026-12-15",reason:null,...overrides});
const bikeEntries=[entry("ftp"),entry("p30s_w"),entry("p60s_w"),entry("map5min_w"),entry("pmax_5s")];
const build=(s:NativeSnapshot,entries=bikeEntries,conflicts:Parameters<typeof buildMechanicalProfile>[3]=[],goal:string|null="703")=>buildMechanicalProfile(s,"bike",entries,conflicts,goal,today,policy);
const s={date:"2026-12-15",ftp:250,p30s_w:550,p60s_w:400,map5min_w:300,pmax_5s:900};

describe("Mechanical signature, separate from native G-Index",()=>{
  it("distinguishes concordant high, low and contrasted short power with a fixed objective-independent direction",()=>{
    expect(build(s).direction).toBe("explosive");
    expect(build({...s,p30s_w:380,p60s_w:325}).direction).toBe("endurance");
    expect(build({...s,p30s_w:410,p60s_w:375}).direction).toBe("mixed");
    expect(build(s,bikeEntries,[],"Sprint").direction).toBe("explosive");
    expect(build(s).ratios.find(r=>r.firstLabel==="30 s")?.pct).toBe(220);
    expect(build(s).goalLine).toContain("Longue distance");
    expect(build(s).relevance).toBe("potential");
    expect(build(s,bikeEntries,[],"Sprint").relevance).toBe("no_signal");
    expect(build(s,bikeEntries,[],null).relevance).toBe("unknown");
  });
  it("does not turn a single short effort into a definitive profile",()=>{
    const r=build({...s,p60s_w:null,pmax_5s:null});
    expect(r.direction).toBe("partial");expect(r.ratios.length).toBe(2);
    const fallback=build({...s,p60s_w:null,pmax_5s:1100});
    expect(fallback.direction).toBe("explosive");expect(fallback.quality).toBe("Indicatif");
    expect(fallback.coachLine).toContain("ne remplace pas un effort 60 s");
  });
  it("keeps an old legacy recorded profile as indicative or historical, never a current measurement",()=>{
    const entries=bikeEntries.map(e=>({...e,date:null,provenance:"Provenance non vérifiée"}));
    expect(build(s,entries).quality).toBe("Indicatif");
    expect(build({...s,date:"2026-03-01"},entries).quality).toBe("Ancien bilan");
    expect(build({...s,date:"2026-03-01"},entries).goalLine).toContain("historique");
    expect(build({...s,date:"2026-03-01"},entries).relevance).toBe("unknown");
  });
  it("does not classify a conflicting power curve or separated known effort dates",()=>{
    expect(build(s,bikeEntries,[{kind:"power_order",fields:["p30s_w","p60s_w"],detail:"conflict"}]).direction).toBe("unknown");
    const e=bikeEntries.map(e=>e.field==="p60s_w"?{...e,date:"2026-08-01"}:e);
    expect(build(s,e).direction).not.toBe("explosive");
  });
  it("does not suppress the current 30/60 s orientation because an optional 5 min observation is older",()=>{
    const entries=bikeEntries.map(e=>({...e,date:e.field==="ftp"?"2026-10-15":e.field==="map5min_w"?"2026-09-20":"2026-11-15"}));
    const r=build(s,entries);
    expect(r.direction).toBe("explosive");
    expect(r.quality).toBe("Documenté");
    expect(r.relevance).toBe("potential");
    expect(r.ratios.find(x=>x.firstLabel==="5 min")?.detail).toContain("Observation ancienne");
  });
  it("rejects known excluded or incoherent records and no-data snapshots",()=>{
    const e=bikeEntries.map(e=>e.field==="p30s_w"?{...e,verdict:"ecartee" as const}:e);
    expect(build(s,e).ratios.some(r=>r.firstLabel==="30 s")).toBe(false);
    expect(build({},[]).quality).toBe("Insuffisant");
    const rejectedFtp=build(s,bikeEntries.map(e=>e.field==="ftp"?{...e,reason:"FTP enregistrée différente de la convention."}:e));
    expect(rejectedFtp.ratios.every(r=>r.secondLabel!=="FTP")).toBe(true);
    expect(rejectedFtp.direction).toBe("partial");
  });
  it("preserves recorded short effort relations when the FTP is unavailable, without a profile class or a target",()=>{
    const entries=bikeEntries.map(e=>e.field==="ftp"?{...e,verdict:"ecartee" as const,reason:"Estimation déclarée."}:e);
    const r=build(s,entries);
    expect(r.direction).toBe("partial");
    expect(r.label).toBe("Efforts courts disponibles · FTP à confirmer");
    expect(r.relevance).toBe("unknown");
    expect(r.ratios.map(x=>[x.label,x.pct,x.referencePct])).toEqual([
      ["Puissance 30 s / 60 s",137.5,undefined],
      ["Puissance 5 s / 30 s",100*900/550,undefined],
    ]);
    expect(r.goalLine).toContain("aucune obligation de refaire");
    const distinct=build(s,entries,[{kind:"power_order",fields:["p30s_w","p60s_w"],detail:"conflict"}]);
    expect(distinct.direction).toBe("unknown");
    expect(distinct.ratios.some(x=>x.label==="Puissance 30 s / 60 s")).toBe(false);
    const excluded=build(s,entries.map(e=>e.field==="p30s_w"?{...e,verdict:"ecartee" as const}:e));
    expect(excluded.ratios).toHaveLength(0);
    const stale=build(s,entries.map(e=>({...e,date:"2026-03-01"})));
    expect(stale.quality).toBe("Ancien bilan");
    expect(stale.goalLine).toContain("historique");
  });
  it("preserves native safeguards but exposes legacy mechanics on the exact same reference",()=>{
    const n=readNativeGIndex(s,"bike",{today,goal:"703"});
    expect(n.mechanicalProfile?.direction).toBe("explosive");
    expect(n.mechanicalProfile?.quality).toBe("Indicatif");
    expect(n.mechanicalProfile?.ratios[0].pct).toBe(220);
  });
  it("exposes legacy CAP short-to-sustained ratios as indicative without archive backfill",()=>{
    const n=readNativeGIndex({date:"2026-12-15",sprint_15s_distance:100,vma:16,pace_threshold_sec_per_km:250},"run",{today,goal:"Semi"});
    expect(n.mechanicalProfile?.direction).toBe("partial");
    expect(n.mechanicalProfile?.quality).toBe("Indicatif");
    expect(n.mechanicalProfile?.ratios[0].pct).toBe(150);
  });
  it("never applies V15/V12 categories directly to V15/VMA",()=>{
    const snap={date:"2026-12-15",sprint_15s_distance:100,vma:16,pace_threshold_sec_per_km:250};
    const es=[entry("sprint_15s_distance"),entry("vma"),entry("pace_threshold_sec_per_km")];
    const r=buildMechanicalProfile(snap,"run",es,[],"Semi",today,policy);
    expect(r.direction).toBe("partial");
    expect(r.ratios[0].pct).toBe(150);
    expect(r.ratios[1].pct).toBe(90);
    expect(r.coachLine).toContain("ne peut pas être transférée");
    const confirmed=es.map(e=>e.field==="vma"?{...e,calculationSource:{kind:"track_6min" as const,date:today,display:"1600m"}}
      :e.field==="pace_threshold_sec_per_km"?{...e,calculationSource:{kind:"track_20min" as const,date:today,display:"4800m"}}:e);
    const bounded=buildMechanicalProfile({...snap,sprint_15s_distance:125},"run",confirmed,[],"Semi",today,policy);
    expect(bounded.direction).toBe("explosive");
    expect(bounded.coachLine).toContain("Encadrement hypothétique");
  });
});

it("clarifies contradictory 30/60 with the existing 5/30 landmark without changing primary direction or relevance",()=>{
  const mixed={...s,p30s_w:410,p60s_w:375,pmax_5s:720};
  const r=build(mixed);
  expect(r.direction).toBe("mixed");expect(r.relevance).toBe("unknown");
  expect(r.label).toContain("tendance endurante sur 5/30 s");
  expect(r.coachLine).toContain("60 s reste discordant");
  expect(r.ratios.find(x=>x.firstLabel==="5 s")?.referencePct).toBe(400);
  const oldPeak=bikeEntries.map(e=>e.field==="pmax_5s"?{...e,date:"2026-03-01"}:e);
  expect(build(mixed,oldPeak).label).toBe("Profil intermédiaire / contrasté");
  const opposite=build({...mixed,p30s_w:460,p60s_w:340,pmax_5s:1100});
  expect(opposite.direction).toBe("mixed");
  expect(opposite.label).toContain("tendance explosive sur 5/30 s");
  expect(build({...mixed,pmax_5s:null}).label).toBe("Profil intermédiaire / contrasté");
});
it("makes the recorded CAP reserve legible without borrowing the V15/V12 class",()=>{
  const r=readNativeGIndex({date:"2026-12-15",sprint_15s_distance:100,vma:16,pace_threshold_sec_per_km:250},"run",{today,goal:"Semi"}).mechanicalProfile;
  expect(r?.label).toContain("+50 % / VMA");
  expect(r?.direction).toBe("partial");expect(r?.relevance).toBe("unknown");
});
