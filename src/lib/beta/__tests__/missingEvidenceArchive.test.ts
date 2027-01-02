import {describe,expect,it} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import type {PairSnapshot} from "../testingDayPair";

const base:PairSnapshot={id:"ref",athlete_id:"fiction",date:"2026-10-10",ftp:240,vma:15};
const ctx={athleteId:"fiction",goal:"703",ambition:"competitor",today:"2026-10-20",stableHierarchy:["FTP/kg"]};
const oldA:PairSnapshot={id:"a",athlete_id:"fiction",date:"2026-09-10",p30s_w:511};
const oldB:PairSnapshot={id:"b",athlete_id:"fiction",date:"2026-08-10",map5min_w:312,sprint_15s_distance:99};
const oldC:PairSnapshot={id:"c",athlete_id:"fiction",date:"2026-07-10",pace_threshold_sec_per_km:255};
const archives=[oldA,oldB,oldC];

describe("inventaire des champs manquants — jamais un autre profil",()=>{
 it("signale les archives séparées sans transférer de chiffre, comparer ni reclasser",()=>{
   const p=buildBetaProjection(base,ctx);
   const q=buildBetaProjection(base,{...ctx,comparisonSnapshots:archives});
   const lines=q.reviewLines.filter(l=>l.includes("enregistrés ailleurs"));
   expect(lines).toHaveLength(2);
   expect(lines[0]).toContain("10/09/2026 (Puissance 30 s)");
   expect(lines[0]).toContain("10/08/2026 (Puissance 5 min)");
   expect(lines[1]).toContain("10/08/2026 (Sprint 15 s)");
   expect(lines[1]).toContain("10/07/2026 (Allure soutenue (seuil))");
   expect(lines.join(" ")).not.toMatch(/511|312|99|255/);
   expect(lines[0]).toContain("Aucune valeur ancienne n’est transférée");
   expect(q.archiveCandidates).toEqual([
     {sport:"bike",date:"2026-09-10",labels:["Puissance 30 s"]},
     {sport:"bike",date:"2026-08-10",labels:["Puissance 5 min"]},
     {sport:"run",date:"2026-08-10",labels:["Sprint 15 s"]},
     {sport:"run",date:"2026-07-10",labels:["Allure soutenue (seuil)"]},
   ]);
   expect({...q,reviewLines:p.reviewLines,archiveCandidates:p.archiveCandidates}).toEqual(p);
   expect(q.reviewLines.some(l=>l.includes("aucun de ses indicateurs"))).toBe(true);
   const brief=betaBriefMarkdown("STABLE EXACT",q,"Fictif");
   expect(brief.split("# Partie B")[0]).not.toContain("enregistrés ailleurs");
   for(const doc of [brief.split("# Partie B")[1],betaReportChapterHTML(q,"coach")])
     expect(doc).toContain("10/09/2026 (Puissance 30 s)");
   const athlete=betaReportChapterHTML(q,"athlete");
   expect(athlete).toContain(q.bilanLabel);
   expect(athlete).not.toContain("enregistrés ailleurs");
 });
 it("refuse les autres athlètes, références, dates égales/futures, ids dupliqués et valeurs invalides",()=>{
   const q=buildBetaProjection(base,{...ctx,comparisonSnapshots:[
      {...oldA,athlete_id:"autre"},{...oldA,id:"ref"},{...oldA,date:"2026-10-10"},
      {...oldA,date:"2026-10-11"},{...oldA,date:"2027-01-01"},
      {...oldA,id:"duplicate"},{...oldB,id:"duplicate"},{...oldC,date:"invalide"},
      {...oldA,id:"invalid",p30s_w:-1},{...oldB,id:"zero",map5min_w:0,sprint_15s_distance:0},
   ]});
   expect(q.reviewLines.filter(l=>l.includes("enregistrés ailleurs"))).toHaveLength(0);
   expect(buildBetaProjection(base,{...ctx,athleteId:undefined,comparisonSnapshots:archives}).reviewLines.filter(l=>l.includes("enregistrés ailleurs"))).toHaveLength(0);
 });
 it("ne suggère pas un nouveau bilan pour une donnée actuelle existante mais non documentée",()=>{
   const q=buildBetaProjection({...base,p30s_w:250,map5min_w:280}, {...ctx,comparisonSnapshots:[oldA,oldB]});
   expect(q.reviewLines.filter(l=>l.includes("enregistrés ailleurs")&&l.startsWith("Vélo"))).toHaveLength(0);
 });
});
