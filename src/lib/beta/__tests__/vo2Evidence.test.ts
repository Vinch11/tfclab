import {sharedInputs} from "../visualSummary";
import {describe,it,expect} from "vitest";
import {readVo2Evidence} from "../vo2Evidence";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import type {DossierSnapshot} from "../fromDossier";

const today="2026-12-30",date="2026-12-20";
const ctx={goal:"IM",ambition:"competitor",today,stableHierarchy:["VO₂max"]};
const s:DossierSnapshot={date:"2026-12-26",source:"bike_track_day",vo2max:59.5,field_sources:{vo2max:{source:"estimated",protocol:"Estimation TFCL (3,5 × VMA, Track Day)"}},critical_metrics:{trackVma:{date,protocol:"6min_20min",metres6:1700}}};
describe("VO₂max : provenance commune, sans transfert de discipline",()=>{
  it("retrouve le calcul CAP du Track Day malgré un bilan complété par un autre sport",()=>{
    const [v]=readVo2Evidence(s,today);
    expect(v.detail).toContain("59,5 ml/kg/min · Estimation · Course à pied (calcul Track Day)");
    expect(v.detail).toContain("20/12/2026");
    expect(v.detail).toContain("ne pas compter comme preuve indépendante");
    expect(v.athleteLine).toContain("pas d'un deuxième test indépendant");
  });
  it("source inconnue, même Bike Day : valeur enregistrée non attribuée",()=>{
    const [v]=readVo2Evidence({...s,field_sources:{}},today);
    expect(v.detail).toContain("Valeur enregistrée · discipline non documentée");
    expect(v.detail).not.toContain("Vélo");
  });
  it("une étiquette de laboratoire ne suffit pas ; gaz, date et sport explicitement déclarés restent nécessaires",()=>{
    const lab=(meta:object)=>readVo2Evidence({...s,field_sources:{vo2max:{source:"lab",...meta}}},today)[0];
    expect(lab({}).detail).toContain("Valeur enregistrée");
    expect(lab({sport:"bike",testDate:date,protocol:"rampe",sensor:"analyseur de gaz"}).detail).toContain("Mesure des gaz déclarée · Vélo");
    expect(lab({sport:"bike",testDate:date,protocol:"rampe",sensor:"Garmin"}).detail).toContain("Valeur enregistrée");
    expect(lab({sport:"bike",testDate:"2026-08-20",protocol:"rampe",sensor:"analyseur de gaz"}).detail).toContain("garde technique de fraîcheur");
  });
  it("une source discordante ou une montre ne constitue pas un deuxième moteur aérobie",()=>{
    const inconsistent={...s,vo2max:63,field_sources:{...s.field_sources as object,vo2max_watch:{value:54,date,sport:"bike"}}};
    const [entry,watch]=readVo2Evidence(inconsistent,today);
    expect(entry.detail).toContain("distance source ou date non concordante");
    expect(entry.detail).toContain("discipline non documentée");
    expect(watch.label).toContain("information séparée");
    expect(watch.detail).toContain("pas une mesure ni une entrée du G-Index");
    const conflict={...s,field_sources:{vo2max:{...((s.field_sources as {vo2max:Record<string,unknown>}).vo2max),sport:"bike"}}};
    expect(readVo2Evidence(conflict,today)[0].detail).toContain("discipline conflictuelle");
    const watchOnly=readVo2Evidence({vo2max:null,field_sources:{vo2max_watch:{value:54,date}}},today);
    expect(watchOnly).toHaveLength(1);
    expect(watchOnly[0].label).toContain("montre");
  });
  it("le contexte unique est visible dans la hiérarchie, le Brief et les deux rapports ; aucune preuve ajoutée aux deux sports",()=>{
    const p=buildBetaProjection(s,ctx);
    expect(p.vo2Evidence).toHaveLength(1);
    expect(p.readings).toHaveLength(2);
    expect(p.readings.every(r=>!r.reading.rows.some(row=>row.label==="VO₂max du bilan"))).toBe(true);
    for(const text of [p.hierarchy[0].detail,betaBriefMarkdown("STABLE",p,"Fictif"),betaReportChapterHTML(p,"coach")])
      expect(text).toContain("59,5 ml/kg/min · Estimation · Course à pied (calcul Track Day)");
    expect(betaReportChapterHTML(p,"athlete")).toContain("pas d'un deuxième test indépendant");
    expect(p.hierarchy[0].rank).toBe(1);
  });
});

it("une date explicitement inconnue ou contradictoire ne valide pas la mesure des gaz ni un lien Track Day",()=>{
  for(const testDate of [null,"2026-12-19"]){
    const meta={source:"lab",sport:"bike",testDate,date,protocol:"rampe",sensor:"analyseur de gaz"};
    const r=readVo2Evidence({...s,field_sources:{vo2max:meta}},today)[0];
    expect(r.detail).not.toContain("Mesure des gaz déclarée");
    expect(r.detail).toContain("Dates de VO₂max contradictoires");
  }
  const p=readVo2Evidence({...s,field_sources:{vo2max:{source:"estimated",protocol:"Estimation TFCL (3,5 × VMA, Track Day)",testDate:null}}},today)[0];
  expect(p.detail).not.toContain("Course à pied (calcul Track Day)");
  expect(p.detail).toContain("Date du test de VO₂max absente");
});

it("relie VMA de terrain et VO₂max seulement si le même 6 min est documenté des deux côtés",()=>{
  const profile={...s,vma:17,field_sources:{...s.field_sources as object,vma:{source:"vma_test"}}};
  const p=buildBetaProjection(profile,{...ctx,goal:"Marathon",stableHierarchy:["VMA","VO₂max"]});
  const g=sharedInputs(p,"run").find(g=>g.originKind==="track_6min")!;
  expect(g.source.value).toBe("1700 m / 6 min");
  expect(g.outputs.map(v=>v.label)).toEqual(expect.arrayContaining(["VMA","VO₂max du bilan"]));
  expect(p.hierarchy.slice(0,2).every(r=>r.review?.check.includes("même effort de 6 min"))).toBe(true);
  for(const t of [betaBriefMarkdown("",p,"Fictif"),betaReportChapterHTML(p,"coach")])expect(t).toContain("Effort CAP 6 min commun");
  const bad={...profile,field_sources:{...profile.field_sources,vma:{source:"lab",testDate:date,protocol:"test fictif",measurement:"speed",estimate:false}}};
  expect(sharedInputs(buildBetaProjection(bad,ctx),"run").some(g=>g.originKind==="track_6min")).toBe(false);
  const unknown=buildBetaProjection({...profile,vo2max:60},ctx);
  expect(sharedInputs(unknown,"run").some(g=>g.originKind==="track_6min"&&g.outputs.some(o=>o.label==="VO₂max du bilan"))).toBe(false);
});
