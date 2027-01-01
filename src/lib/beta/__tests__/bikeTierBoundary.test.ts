import {describe,it,expect} from "vitest";
import {computeVLamaxBikeV2Enhanced} from "@/lib/v2/vlamaxBikeV2Enhanced";
import {readNativeGIndex,compareToHistoricalReferences,gIndexReviewNote, type NativeSnapshot} from "../nativeGIndex";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import {syntheticBikePowerEvidence,syntheticFtpEvidence} from "../scenarios";
const date="2026-12-20",today="2026-12-31",ctx={today,goal:"703",ambition:"elite"};
const make=(p5:number,ftp=250):NativeSnapshot=>({date,source:"bike_track_day",ftp,pmax_5s:775,p30s_w:563,p60s_w:425,map5min_w:p5,
 field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,ftp)}});
describe("G-Index vélo : garde-fou de recherche de la frontière de pondération historique",()=>{
 it("reproduit le saut unitaire dans le code historique mais n'émet aucune piste directionnelle",()=>{
  for(const [p5,expected,other] of [[294,.46,.51],[295,.51,.46]]){
   const s=make(p5),g=readNativeGIndex(s,"bike",ctx);
   const historical=computeVLamaxBikeV2Enhanced({...s,ftp:s.ftp!});
   expect(historical.value).toBe(expected);
   expect(g.value).toBe(historical.value);
   expect(g.status).toBe("garde_fou");
   expect(g.comparison).toMatchObject({relation:"non_evalue",ranges:[]});
   expect(g.tierBoundaryProbe).toContainEqual({field:"map5min_w",recordedW:p5,adjacentW:p5===294?295:294,recordedOutput:expected,adjacentOutput:other});
   expect(g.entries.every(e=>e.verdict==="utilisee")).toBe(true);
   expect(g.shortPowerRatios?.map(r=>r.pct)).toEqual([225.2,170]);
   expect(gIndexReviewNote(g,today)).toContain("bascule discontinue");
   const old=compareToHistoricalReferences("bike",g.value!,g.envelope!,ctx);
   expect(old.relation).toBe(p5===294?"indetermine":"au_dessus");
  }
 });
 it("la même raison est présente dans le Compass, le Brief Bêta, le rapport coach, le Goal Fit et n'accuse pas les données",()=>{
  const s=make(295),p=buildBetaProjection(s,{...ctx,stableHierarchy:["FTP/kg"]});
  const bike=p.readings.find(r=>r.sport==="bike")!.reading;
  expect(bike.gIndex.status).toBe("garde_fou");
  expect(bike.gIndex.profileLine).toContain("Test numérique (non mesuré)");
  expect(bike.gIndex.native.comparison).toMatchObject({relation:"non_evalue",ranges:[]});
  const fit=p.goalFit.rows.find(r=>r.id==="gindex-bike")!;
  expect(fit).toMatchObject({relation:"repere_descriptif",reference:null,gap:null,display:expect.stringContaining("Tendance explosive"),obstacles:[{kind:"method",detail:expect.stringContaining("bascule discontinue")}]});
  expect(fit.plot).toBeUndefined();
  expect(p.hierarchy.filter(r=>r.kind==="gindex").every(r=>r.rank==null)).toBe(true);
  for(const doc of [betaBriefMarkdown("STABLE EXACT",p,"Fictif"),betaReportChapterHTML(p,"coach")])expect(doc).toContain("Test numérique (non mesuré)");
  expect(betaReportChapterHTML(p,"athlete")).toContain("pas assez fiable pour être interprété");
 });
 it("ne modifie ni une couverture partielle ni un rejeu hors frontière",()=>{
  const s={...make(290),ftp:250};
  const g=readNativeGIndex(s,"bike",ctx);expect(g.tierBoundaryProbe).toBeUndefined();
  expect(g.value).toBe(computeVLamaxBikeV2Enhanced({...s,ftp:s.ftp!}).value);
  const partial=readNativeGIndex({...make(295),p60s_w:null},"bike",ctx);
  expect(partial.tierBoundaryProbe).toBeUndefined();
  expect(partial.comparison.relation).toBe("non_evalue");
 });
});

it("rejoue la grille synthétique de frontière sans faire basculer le moindre repère directionnel",()=>{
 let pairs=0,previousStrict=0,oldChanges=0;
 for(const ftp of [250,270,300])for(const pmax of [3.1,3.8,4.6,5.4])for(const p60 of [1.22,1.30,1.38,1.46,1.54,1.62,1.70,1.78,1.86])for(const p30 of [1.35,1.45,1.55,1.65,1.75,1.85,1.95,2.05,2.15,2.25,2.35]){
  const lo=Math.floor(ftp/.85);
  const s={...make(lo,ftp),pmax_5s:Math.round(ftp*pmax),p60s_w:Math.round(ftp*p60),p30s_w:Math.round(ftp*p30)};
  if(s.p30s_w<s.p60s_w||s.p60s_w<lo+1)continue;
  const a=readNativeGIndex(s,"bike",ctx),b=readNativeGIndex({...s,map5min_w:lo+1},"bike",ctx);
  pairs++;
  // One watt can change the historical G-Index branch, but not the independent
  // 30/60 s mechanical direction for these otherwise identical dossiers.
  expect(a.mechanicalProfile?.direction).toBe(b.mechanicalProfile?.direction);
  expect(a.mechanicalProfile?.relevance).toBe(b.mechanicalProfile?.relevance);
  if(![a,b].every(g=>g.replayMethod?.cpQuality==="good"&&g.entries.every(e=>e.verdict==="utilisee")&&g.value!=null&&g.envelope!=null&&["rejeu_strict","garde_fou"].includes(g.status)))continue;
  previousStrict++;
  for(const goal of ["Sprint","Olympic","703","IM"])for(const ambition of ["finisher","age_group","competitor","elite"]){
   const c={today,goal,ambition};
   const x=compareToHistoricalReferences("bike",a.value!,a.envelope!,c),y=compareToHistoricalReferences("bike",b.value!,b.envelope!,c);
   if(x.relation!==y.relation)oldChanges++;
  }
  expect(a.status).toBe("garde_fou");expect(b.status).toBe("garde_fou");
  expect(a.comparison.relation).toBe("non_evalue");expect(b.comparison.relation).toBe("non_evalue");
 }
 expect([pairs,previousStrict,oldChanges]).toEqual([912,48,65]);
},15000);
