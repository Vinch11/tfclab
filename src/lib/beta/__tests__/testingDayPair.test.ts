import {describe,it,expect} from "vitest";
import {readTestingDayPair,type PairSnapshot,type TestingDaySelection} from "../testingDayPair";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import {syntheticBikePowerEvidence,syntheticFtpEvidence} from "../scenarios";
const today="2026-12-30";
const build=(id:string,date:string,high=false):PairSnapshot=>{
  const sources={...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,270)};
  return {id,athlete_id:"fiction",date,source:"bike_track_day",ftp:270,map5min_w:310,
    p60s_w:high?500:420,p30s_w:high?760:550,pmax_5s:high?1050:850,
    field_sources:Object.fromEntries(Object.entries(sources).map(([field,m])=>[field,{...m,protocol:"test fictif "+field,conditions:"Ergomètre fictif A, conditions déclarées"}]))};
};
const a=build("A","2026-08-20"), b=build("B","2026-12-20",true);
const selection:TestingDaySelection={athleteId:"fiction",firstId:"A",secondId:"B",sport:"bike"};
const read=(before=a,after=b,sel=selection)=>readTestingDayPair(sel,[before,after],"fiction",today);
describe("relecture de deux Testing Days explicitement choisis",()=>{
  it("rejoue deux anciens/nouveaux bilans séparément, sans sexe objectif ambition ni inférence de profil",()=>{
    const r=read()!;
    expect(r.delta).toBeGreaterThan(0);
    expect(r.reasons).toEqual([]);
    expect(r.first.date).toContain("20/08/2026");
    expect(r.second.date).toContain("20/12/2026");
    expect(r.coachLines.join(" ")).toContain("Signature du bilan avant (20/08/2026)");
    expect(r.coachLines.join(" ")).toContain("Signature du bilan après (20/12/2026)");
    expect(r.coachLines.join(" ")).toContain("Pas le profil actuel, ni une estimation de VLamax.");
    expect(r.coachLines.join(" ")).toContain("ne démontre ni une adaptation physiologique ni une amélioration");
    expect(r.athleteLines.join(" ")).toContain("ne prouve pas une progression physiologique");
  });
  it("couverture égale sans 60 s : écart arithmétique seulement ; couverture différente suspendue",()=>{
    const partial=read({...a,p60s_w:null,p30s_w:650},{...b,p60s_w:null,p30s_w:690})!; expect(partial.delta,JSON.stringify(partial.reasons)).not.toBeNull();
    expect(partial.coachLines.join(" ")).toContain("seulement deux points de régression CP");
    expect(read({...a,p60s_w:null,p30s_w:400},{...b,p60s_w:null})!.delta).toBeNull(); // CP natif incohérente
    expect(read({...a,p60s_w:null},b)!.delta).toBeNull();
    expect(read({...a,p60s_w:null},b)!.reasons.join(" ")).toContain("Couverture différente");
    const unequal=read({...a,p60s_w:null},b)!;
    expect(unequal.coachLines.join(" ")).toContain("Signature du bilan avant");
    expect(unequal.coachLines.join(" ")).toContain("Signature du bilan après");
    expect(unequal.delta).toBeNull();
  });
  it("source, conditions ou protocole absents ou discordants : ne pas inventer une équivalence",()=>{
    const meta=b.field_sources as Record<string,object>;
    for(const bad of [{conditions:"Route fictive B"},{protocol:"autre protocole"},{conditions:undefined},{source:"manual"}]){
      const r=read(a,{...b,field_sources:{...meta,p30s_w:{...meta.p30s_w,...bad}}})!;
      expect(r.delta).toBeNull();
      expect(r.reasons.join(" ")).toMatch(/conditions|protocole|source/i);
    }
  });
  it("un effort réutilisé d'un bilan antérieur ou dates inversées bloque tout écart",()=>{
    const meta=b.field_sources as Record<string,object>;
    expect(read(a,{...b,field_sources:{...meta,p30s_w:{...meta.p30s_w,testDate:a.date}}})!.delta).toBeNull();
    expect(read(a,b,{...selection,firstId:"B",secondId:"A"})!.reasons.join(" ")).toContain("non successives");
  });
  it("ne compare jamais un futur, un garde-fou CAP ou une sortie technique",()=>{
    expect(read(a,build("B","2027-01-03",true))!.delta).toBeNull();
    expect(read(a,{...b,pmax_5s:1150})!.delta).toBeNull();
    expect(read(a,b,{...selection,sport:"run"})!.reasons.join(" ")).toContain("Garde-fou CAP");
  });
  it("aucune comparaison automatique ni croisée autre athlète ou IDs ambigus",()=>{
    expect(readTestingDayPair(null,[a,b],"fiction",today)).toBeNull();
    expect(read(a,{...b,athlete_id:"autre"})).toBeNull();
    expect(read(a,b,{...selection,athleteId:"autre"})).toBeNull();
    expect(readTestingDayPair(selection,[a,b,{...b}],"fiction",today)).toBeNull();
    expect(read(a,b,{...selection,secondId:"A"})).toBeNull();
  });
});

it("expose le même résultat à la projection, Brief B et aux deux rapports, sans changer l'ordre stable",()=>{
  const ctx={goal:"IM",ambition:"competitor",today,stableHierarchy:["FTP/kg","VO₂max"]};
  const pair=read()!;
  const base=buildBetaProjection(b,ctx);
  const expanded=buildBetaProjection(b,ctx,pair);
  expect(expanded.testingDayPair).toBe(pair);
  expect(expanded.hierarchy).toEqual(base.hierarchy);
  expect(expanded.readings).toEqual(base.readings);
  expect(expanded.bilanLabel).toBe(base.bilanLabel);
  const stable="Brief stable intact";
  const md=betaBriefMarkdown(stable,expanded,"Fictif");
  expect(md.split("# Partie B")[0]).toBe(betaBriefMarkdown(stable,base,"Fictif").split("# Partie B")[0]);
  expect(md.split("# Partie B")[1]).toContain("Écart arithmétique sur la même échelle native");
  expect(betaReportChapterHTML(expanded,"coach")).toContain("Écart arithmétique sur la même échelle native");
  expect(betaReportChapterHTML(expanded,"athlete")).toContain("ne prouve pas une progression physiologique");
});
