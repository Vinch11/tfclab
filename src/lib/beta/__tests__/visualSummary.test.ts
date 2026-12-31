import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaReportSectionsHTML} from "../betaProjection";
import {BETA_SCENARIOS,SCENARIO_TODAY,syntheticFtpEvidence,syntheticBikePowerEvidence} from "../scenarios";
import {visualSports} from "../visualSummary";
const ctx={goal:"IM",ambition:"competitor",today:SCENARIO_TODAY,stableHierarchy:["FTP/kg"]};
describe("synthèse visuelle, mêmes données sur écran et PDF",()=>{
  it("conserve les valeurs du dossier sans transformer les données non vérifiées en graphiques comparatifs",()=>{
    const p=buildBetaProjection({date:"2026-12-20",ftp:150,weight_kg:54,css:100,vma:14.2},ctx);
    const rows=visualSports(p), bike=rows.find(s=>s.sport==="bike")!,swim=rows.find(s=>s.sport==="swim")!;
    expect(bike.metrics.find(m=>m.label==="FTP")?.value).toContain("150");
    expect(bike.pairs).toEqual([]);
    expect(swim.metrics[0].value).toContain("100");
    const html=betaReportSectionsHTML(p,"coach").decision;
    expect(html).toContain('data-beta-visual-summary="true"');expect(html).toContain("150 W");expect(html).not.toContain("<figure");
  });
  it("dessine uniquement les rapports mécaniques admis, et pas un nouveau score",()=>{
    const scenario=BETA_SCENARIOS.find(s=>s.id==="bike-high-sprint")!;
    const p=buildBetaProjection(scenario.snapshot,ctx);
    const rows=visualSports(p).find(s=>s.sport==="bike")!;
    expect(rows.pairs.find(p=>p.firstLabel==="30 s")).toMatchObject({first:760,second:270,unit:"W"});
    const html=betaReportSectionsHTML(p,"coach").decision;
    expect(html).toContain("760 W");expect(html).toContain("270 W");expect(html).toContain("Rapport mécanique descriptif");
    expect(betaReportSectionsHTML(p,"athlete").decision).toContain('data-beta-visual-summary="true"');
  });
  it("trace le Goal Fit seulement depuis les valeurs d'origine avec protocole et masse admissibles",()=>{
    const date="2026-12-20", s={date,ftp:270,weight_kg:75,field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,270),weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date}}};
    const p=buildBetaProjection(s,ctx), fit=p.goalFit.rows.find(r=>r.id==="ftpkg")!;
    expect(fit.plot).toMatchObject({value:3.6,unit:"W/kg"});
    expect(visualSports(p)[0].pairs.find(r=>r.label.includes("Goal Fit"))).toMatchObject({first:3.6,second:fit.plot!.reference,unit:"W/kg"});
    const unknown=buildBetaProjection({...s,field_sources:{}},ctx);
    expect(unknown.goalFit.rows.find(r=>r.id==="ftpkg")!.plot).toBeUndefined();
  });
});
