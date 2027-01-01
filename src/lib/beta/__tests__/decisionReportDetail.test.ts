import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportSectionsHTML} from "../betaProjection";
import {syntheticBikePowerEvidence,syntheticFtpEvidence} from "../scenarios";

const day="2026-12-20";
const context={goal:"703",ambition:"competitor",today:"2026-12-31",stableHierarchy:["FTP/kg","VLamax"],stableLimiterDetails:[{metric:"FTP/kg",value:3.2,target:3.8,note:"Repère natif complet"},{metric:"VLamax",value:0.36,target:0.3,note:"Estimation historique"}]};
describe("Édition décisionnelle du rapport coach Bêta",()=>{
 it("affiche les rangs avant les graphiques, garde le G-Index non classé et conserve les preuves dans l'édition complète",()=>{
  const p=buildBetaProjection({date:day,ftp:270,weight_kg:75,p30s_w:760,p60s_w:500,pmax_5s:1050,map5min_w:310,
    field_sources:{...syntheticBikePowerEvidence(day),ftp:syntheticFtpEvidence(day,270),weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:day}}},context);
  const before=JSON.stringify(p), brief=betaBriefMarkdown("BASE STABLE EXACTE",p,"Fictif");
  const short=betaReportSectionsHTML(p,"coach","decision"), full=betaReportSectionsHTML(p,"coach","complete");
  expect(short.decision.indexOf("Priorités structurées du Brief Stable")).toBeLessThan(short.decision.indexOf('data-beta-visual-summary'));
  expect(short.decision).toContain("Rang 1");expect(short.decision).toContain("FTP/kg");
  expect(short.decision).toContain("3,2 / 3,8");
  expect(short.decision).toContain("Hypothèses non classées");
  expect(short.decision).toContain('data-beta-unranked="true"');
  expect(short.decision).toContain('data-beta-priority-card="true"');
  expect(short.decision).not.toContain('data-beta-fit-obstacle-matrix="true"');
  expect(short.evidence).toContain('data-beta-fit-obstacle-matrix="true"');
  expect(short.evidence).toContain('<details data-beta-decision-appendix="true"');
  expect(full.decision).toContain('data-beta-fit-obstacle-matrix="true"');
  expect(Object.values(short).join("")).toContain("760 W");expect(short.decision).toContain("270 W");
  const native=p.readings[0].reading.gIndex;
  expect(short.decision).toContain(native.display);
  expect(short.decision).toContain(native.envelope);
  expect(short.decision).toContain(native.statusLabel);
  expect(full.decision).toContain("Repère natif complet");
  expect(full.evidence).toContain("Puissance 30 s : 760 W · utilisée");
  expect(short.decision).toContain("Édition décisionnelle");
  expect(JSON.stringify(p)).toEqual(before);
  expect(betaBriefMarkdown("BASE STABLE EXACTE",p,"Fictif")).toBe(brief);
  expect(short.decision.length).toBeLessThan(full.decision.length);
  expect(betaReportSectionsHTML(p,"athlete","decision")).toEqual(betaReportSectionsHTML(p,"athlete","complete"));
 });
 it("ne classe aucun facteur absent ni n'invente de comparaisons; expose les entrées écartées",()=>{
  const p=buildBetaProjection({date:day,ftp:200,pmax_5s:850,field_sources:{pmax_5s:{source:"estimated",estimate:true}}},{goal:null,ambition:"",today:"2026-12-31"});
  const short=betaReportSectionsHTML(p,"coach","decision");
  expect(short.decision).toContain("Aucune priorité structurée");
  expect(short.decision).not.toContain("Rang 1");
  expect(short.decision).toContain("Indéterminé");
  expect(short.evidence).toContain("valeur enregistrée : 850 W");
  expect(short.evidence).toContain("Observations sans donnée suffisante");
 });
});
