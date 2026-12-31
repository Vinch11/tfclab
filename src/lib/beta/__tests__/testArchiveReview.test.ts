import {describe,expect,it} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import type {ArchiveTestRecord} from "../testArchiveReview";
import type {PairSnapshot} from "../testingDayPair";
const snapshot:PairSnapshot={id:"ref",athlete_id:"fiction",date:"2026-10-10",ftp:250,vma:15};
const ctx={athleteId:"fiction",goal:"703",ambition:"competitor",today:"2026-10-20",stableHierarchy:["FTP/kg"]};
const sprint:ArchiveTestRecord={id:"run1",athlete_id:"fiction",date:"2026-06-05 15:10:00.123456+00",type:"VLAMAX",sport:"run",raw:{category:"CAP_TEST",source:"CAP_TESTING_WEEK",dayKey:"D1",sprint_attempts:[111,116],bestDistance:116}};
const run:ArchiveTestRecord={id:"run2",athlete_id:"fiction",date:"2026-07-07T21:59:00Z",type:"TTE",sport:"run",raw:{category:"CAP_TEST",source:"CAP_TESTING_WEEK",dayKey:"D5",tteObserved:37,paceThreshold:263}};
const bike:ArchiveTestRecord={id:"bike1",athlete_id:"fiction",date:"2026-09-10",type:"TTE",sport:"bike",raw:{category:"TFCL_REFERENCE_WEEK",source:"TFCL_TESTING_WEEK",dayKey:"D5",tteObserved:43,tte_minutes:43}};
const get=(archiveTests:ArchiveTestRecord[])=>buildBetaProjection(snapshot,{...ctx,archiveTests});
const lines=(p:ReturnType<typeof get>)=>p.reviewLines.filter(l=>l.startsWith("Archives de tests TFCL"));
describe("inventaire des fiches de tests historiques",()=>{
 it("signale uniquement existence et jours d'enregistrement, jamais date réelle, valeurs ou preuve d'une capacité actuelle",()=>{
  const base=get([]),p=get([sprint,run,bike,{...run,id:"run3",date:"2026-07-07T23:59:00Z"}]);
  expect(lines(p)).toHaveLength(3);
  expect(lines(p)[0]).toContain("Sprint 15 s CAP : 1 fiche historique, date d’enregistrement UTC 05/06/2026");
  expect(lines(p)[1]).toContain("Durée au seuil vélo : 1 fiche historique");
  expect(lines(p)[2]).toContain("Durée au seuil CAP : 2 fiches historiques, date d’enregistrement UTC 07/07/2026");
  expect(lines(p).join(" ")).not.toMatch(/111|116|263|37|43/);
  expect(lines(p)[0]).toContain("Date réelle de l’effort, protocole et lien au bilan non établis");
  expect({...p,reviewLines:base.reviewLines}).toEqual(base);
  const md=betaBriefMarkdown("STABLE EXACT",p,"Fictif");
  expect(md.split("# Partie B")[0]).not.toContain("Archives de tests TFCL");
  expect(md.split("# Partie B")[1]).toContain("05/06/2026");
  expect(betaReportChapterHTML(p,"coach")).toContain("05/06/2026");
  expect(betaReportChapterHTML(p,"athlete")).not.toContain("Archives de tests TFCL");
 });
 it("refuse dates ambiguës, hors dossier, même journée, futures, doublons et raw incompatibles",()=>{
  const p=get([
    {...sprint,id:"foreign",athlete_id:"autre"},
    {...sprint,id:"dup"},{...run,id:"dup"},
    {...sprint,id:"same",date:"2026-10-10T00:00:00Z"},
    {...sprint,id:"future",date:"2026-11-07"},
    {...sprint,id:"invalid",date:"2026-02-31T12:00:00Z"},
    {...sprint,id:"no-tz",date:"2026-07-03T11:00:00"},
    {...sprint,id:"utc-ranges",date:"2026-10-09T23:30:00-02:00"},
    {...sprint,id:"incoherent",raw:{...sprint.raw as object,bestDistance:117}},
    {...run,id:"zero",raw:{...run.raw as object,tteObserved:0}},
    {...bike,id:"unrelated",raw:{...bike.raw as object,source:"unrelated"}},
    {...sprint,id:"wrong-sport",sport:"bike"},
  ]);
  expect(lines(p)).toEqual([]);
  expect(lines(buildBetaProjection(snapshot,{...ctx,athleteId:undefined,archiveTests:[sprint]}))).toEqual([]);
 });
});

it("signale les nouvelles fiches manuelles non rattachées, sans importer leur durée ni modifier le rang",()=>{
 const manual={id:"manual",athlete_id:"fiction",date:"2026-10-19",type:"TTE",sport:"bike",raw:{
   captureProtocol:"tfcl-manual-tte-v1",thresholdReference:"Test fictif",testDate:"2026-10-18",thresholdDate:"2026-10-01",tte_minutes:47,
   ftp_target:250,power_avg:252,thresholdConfirmed:true,continuousConfirmed:true,exhaustionConfirmed:true,conditionsConfirmed:true,protocolCapped:false}};
 const p=get([manual,{...manual,id:"other",athlete_id:"other"}]),base=get([]);
 const line=p.reviewLines.find(l=>l.startsWith("Fiches TTE manuelles"))!;
 expect(line).toContain("1 fiche(s), 1 structurée(s) déclarée(s), 0 liée(s)");
 expect(line).not.toContain("47");
 expect({...p,reviewLines:base.reviewLines}).toEqual(base);
 expect(betaReportChapterHTML(p,"coach")).toContain("Fiches TTE manuelles");
 expect(betaReportChapterHTML(p,"athlete")).not.toContain("Fiches TTE manuelles");
});
