import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import type {DossierSnapshot} from "../fromDossier";

const date="2026-12-20", today="2026-12-31";
const snapshot={date,vma:18,time_half_sec:5640,time_half_date:"2026-10-12",
  field_sources:{vma:{source:"vma_test"}},critical_metrics:{trackVma:{date,protocol:"6min_20min",metres6:1800,metres20:4800}}} as DossierSnapshot;
const ctx={goal:"Semi",ambition:"competitor",today,stableHierarchy:["VMA"]};

describe("chrono déclaré : calculs descriptifs, indépendants du classement",()=>{
  it("compare les chronos sur la même distance, donne l'allure et le rapport à la VMA documentée",()=>{
    const p=buildBetaProjection(snapshot,{...ctx,performanceGoal:{minutes:88}});
    expect(p.raceDemand).toMatchObject({status:"declared",target:"1 h 28 min 00 s",pace:"4′10″/km",recordGap:"6 min 00 s plus rapide que le chrono enregistré",recordSeconds:5640});
    expect(p.raceDemand?.speed).toBeCloseTo(21.0975*60/88);
    expect(p.raceDemand?.vmaFraction).toBeCloseTo(100*21.0975*60/88/18);
    const q=buildBetaProjection(snapshot,ctx);
    expect(p.goalFit).toEqual(q.goalFit);
    expect(p.hierarchy).toEqual(q.hierarchy);
    expect(p.readings).toEqual(q.readings);
    const md=betaBriefMarkdown("PRESCRIPTION STABLE",p,"Fictif");
    expect(md.split("# Partie B")[0]).not.toContain("4′10″/km");
    for(const t of [md.split("# Partie B")[1],betaReportChapterHTML(p,"coach"),betaReportChapterHTML(p,"athlete")]){
      expect(t).toContain("4′10″/km");
      expect(t).toContain("6 min 00 s plus rapide");
      expect(t).toContain("pas une fraction de VO₂max");
    }
  });
  it("aucune date supposée, pas de rapport à la VMA non documentée ni de chrono d'une autre distance",()=>{
    const p=buildBetaProjection({...snapshot,time_half_date:null,critical_metrics:{}},{...ctx,performanceGoal:{minutes:88}});
    expect(p.raceDemand).toMatchObject({vmaFraction:null,recordGap:null,recordSeconds:null,recorded:"1 h 34 min 00 s · date absente ou invalide"});
    const q=buildBetaProjection(snapshot,{...ctx,goal:"Marathon",performanceGoal:{minutes:210}});
    expect(q.raceDemand?.recorded).toBeNull();
    expect(buildBetaProjection({...snapshot,time_half_date:"2027-01-01"},{...ctx,performanceGoal:{minutes:88}}).raceDemand?.recordGap).toBeNull();
  });
  it("triathlon : split déclaré et solde non attribué, aucune allocation automatique",()=>{
    const c={...ctx,goal:"703"};
    const p=buildBetaProjection(snapshot,{...c,performanceGoal:{minutes:270,swimMinutes:30,bikeMinutes:140,runMinutes:92,bikeWatts:210}});
    expect(p.raceDemand).toMatchObject({target:"4 h 30 min 00 s",pace:"4′22″/km",recorded:null,recordGap:null,bikeWatts:210});
    expect(p.raceDemand?.parts.map(a=>[a.kind,a.minutes])).toEqual([["swim",30],["bike",140],["run",92],["remainder",8]]);
    expect(p.raceDemand?.lines.join(" ")).toContain("Le solde n’est pas assimilé à des transitions");
    const q=buildBetaProjection(snapshot,{...c,performanceGoal:{minutes:270}});
    expect(q.raceDemand).toMatchObject({parts:[],pace:null,vmaFraction:null,recorded:null});
    expect(q.raceDemand?.lines.join(" ")).toContain("Aucun split déclaré");
    const partial=buildBetaProjection(snapshot,{...c,performanceGoal:{minutes:270,runMinutes:92}});
    expect(partial.raceDemand?.parts.map(a=>[a.kind,a.minutes])).toEqual([["run",92],["remainder",178]]);
  });
  it("pas de distance, ambition ou cible implicite, ni d'allure infinie",()=>{
    for(const goal of [null,"Course","Trail","StartToRun"])expect(buildBetaProjection(snapshot,{...ctx,goal,performanceGoal:{minutes:88}}).raceDemand).toBeNull();
    expect(buildBetaProjection(snapshot,{...ctx,ambition:"",performanceGoal:{minutes:88}}).raceDemand?.status).toBe("missing");
    for(const performanceGoal of [{minutes:-1},{minutes:88,distanceKm:10},{minutes:88,runMinutes:90}])
      expect(buildBetaProjection(snapshot,{...ctx,performanceGoal}).raceDemand).toMatchObject({status:"invalid",pace:null});
    expect(buildBetaProjection(snapshot,{...ctx,performanceGoal:{minutes:Number.MIN_VALUE}}).raceDemand?.speed).toBeNull();
  });
});
