import {describe,it,expect} from "vitest";
import {computeVLamaxBikeV2Enhanced} from "@/lib/v2/vlamaxBikeV2Enhanced";
import {fitCriticalEfforts,type CriticalEffort} from "@/lib/criticalEfforts";
import {toStoredCritical} from "@/lib/criticalMetrics";
import {readNativeGIndex,shortPowerRatioLines,type NativeSnapshot} from "../nativeGIndex";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import {syntheticBikePowerEvidence,syntheticFtpEvidence} from "../scenarios";

const today="2026-10-25",date="2026-10-15";
const roi={today,goal:"703",ambition:"competitor"};
const synthetic=(params:Partial<NativeSnapshot>):NativeSnapshot=>{
  const watts=params.ftp??250;
  return {date,source:"bike_track_day",ftp:watts,pmax_5s:900,p30s_w:680,p60s_w:480,map5min_w:340,field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,watts)},...params};
};

describe("puissances courtes documentées, distinctes du G-Index",()=>{
  it("préserve les ratios bruts malgré un ajustement critique historique implausible, sans comparer ni reclasser le G-Index",()=>{
    const s=synthetic({ftp:250,p30s_w:640,p60s_w:465,map5min_w:335});
    const g=readNativeGIndex(s,"bike",roi);
    expect(g.replayMethod?.cpQuality).toBe("implausible");
    expect(g.entries.find(e=>e.field==="p30s_w")?.verdict).toBe("ecartee_natif");
    expect(g.shortPowerRatios?.map(x=>[x.durationSec,x.pct])).toEqual([[30,256],[60,186]]);
    expect(g.status).toBe("technique");
    expect(g.comparison.relation).toBe("non_evalue");
    expect(g.reasons.join(" ")).toContain("hors du protocole critique TFCL");
    const q=buildBetaProjection(s,{...roi,stableHierarchy:["FTP/kg"]});
    const line=shortPowerRatioLines(g)[0];
    expect(betaBriefMarkdown("STABLE EXACT",q,"Fictif").split("# Partie B")[1]).toContain(line);
    expect(betaReportChapterHTML(q,"coach")).toContain(line);
    expect(betaReportChapterHTML(q,"athlete")).toContain("30 s : 256 % de ta FTP");
    expect(q.hierarchy.find(h=>h.kind==="gindex")?.rank).toBeNull();
    expect(q.hierarchy.filter(h=>h.kind==="stable").map(h=>h.label)).toEqual(["FTP/kg"]);
  });
  it("empêche le strict rejeu lorsque la régression native n'a retourné aucun fit",()=>{
    const s=synthetic({ftp:250,p30s_w:303,p60s_w:302,map5min_w:301});
    const direct=computeVLamaxBikeV2Enhanced({...s,ftp:s.ftp!});
    expect(direct.components?.cpResult).toBeNull();
    const g=readNativeGIndex(s,"bike",roi);
    expect(g.value).toBe(direct.value);
    expect(g.status).toBe("technique");
    expect(g.comparison.ranges).toEqual([]);
    expect(g.reasons.join(" ")).toContain("n’a retourné aucun résultat");
  });
  it("rend un rapport descriptif documenté isolé même sans rejeu du G-Index",()=>{
    const s=synthetic({p60s_w:null,map5min_w:null});
    const g=readNativeGIndex(s,"bike",roi);
    expect(g.status).toBe("indetermine");
    expect(g.value).toBeNull();
    expect(g.shortPowerRatios?.map(x=>x.durationSec)).toEqual([30]);
    expect(g.comparison.ranges).toEqual([]);
  });
  it("n'invente pas de rapport à partir d'une source inconnue, d'un protocole écarté ou de dates non comparables",()=>{
    const s=synthetic({});
    const sources=s.field_sources as Record<string,unknown>;
    for(const bad of [
      {...s,field_sources:{...sources,ftp:null}},
      {...s,field_sources:{...sources,p30s_w:"manual",p60s_w:"manual"}},
      {...s,field_sources:{...sources,p30s_w:{...(sources.p30s_w as object),maximal:false},p60s_w:{...(sources.p60s_w as object),maximal:false}}},
      {...s,field_sources:{...sources,p30s_w:{...(sources.p30s_w as object),testDate:"2026-09-10"},p60s_w:{...(sources.p60s_w as object),testDate:"2026-09-10"}}},
      {...s,p30s_w:350,p60s_w:420},
    ])expect(readNativeGIndex(bad,"bike",roi).shortPowerRatios??[]).toEqual([]);
  });
  it("nomme séparément un vrai ajustement critique du bilan sans remplacer le calcul historique",()=>{
    const efforts=[180,360,600].map((d,i)=>({id:"synthetic-"+i,sport:"cycling" as const,durationSec:d,value:260+18000/d,date,session:"test",conditions:"HT",source:"manual" as const,confirmed:true,measurement:"power" as const} satisfies CriticalEffort));
    const fit=fitCriticalEfforts(efforts,"cycling",today);
    const cp=toStoredCritical(fit,efforts,true,today)!;
    expect(cp.status).toBe("confirmed");
    const s=synthetic({ftp:251,p30s_w:640,p60s_w:465,map5min_w:335,critical_metrics:{cycling:cp}});
    const a=readNativeGIndex(s,"bike",roi),b=readNativeGIndex({...s,critical_metrics:{}}, "bike",roi);
    expect(a.value).toBe(b.value);
    expect(a.status).toBe(b.status);
    expect(a.reasons.join(" ")).toContain("confirmé et rejoué séparément");
    expect(b.reasons.join(" ")).not.toContain("confirmé et rejoué séparément");
    expect(readNativeGIndex({...s,critical_metrics:{cycling:{...cp,coachReview:{verdict:"reject",text:"",date}}}},"bike",roi).reasons.join(" ")).not.toContain("confirmé et rejoué séparément");
  });
});
