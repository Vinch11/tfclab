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
  it("distingue clairement une donnée enregistrée mais écartée, sans jauge ni protocole validé",()=>{
    const date="2026-12-20",p=buildBetaProjection({date,ftp:161,weight_kg:62,map5min_w:201,vma:13.5,run_hr_drift_pct:2.5,
      field_sources:{ftp:{source:"entered",estimate:true},map5min_w:{source:"nolio",nonMaximal:true},vma:{source:"calculator",estimate:true}}},ctx);
    const v=visualSports(p),bike=v.find(x=>x.sport==="bike")!,run=v.find(x=>x.sport==="run")!;
    expect(bike.metrics.find(m=>m.label==="FTP")).toMatchObject({value:"161 W",evidence:"excluded",state:"Écartée du calcul"});
    expect(bike.metrics.find(m=>m.label.includes("5 min"))).toMatchObject({value:"201 W",evidence:"excluded"});
    expect(run.metrics.find(m=>m.label==="VMA")).toMatchObject({value:"13,5 km/h",evidence:"excluded"});
    expect(run.metrics.find(m=>m.label==="Dérive cardiaque du bilan")?.value).toBe("2,5 %");
    expect(bike.links.some(m=>m.evidence==="absent")).toBe(true);
    expect(bike.pairs).toEqual([]);expect(run.pairs).toEqual([]);
    const coach=betaReportSectionsHTML(p,"coach").decision;
    expect(coach).toContain("Carte des entrées du G-Index");expect(coach).toContain("161 W");expect(coach).toContain("Écartée du calcul");
    expect(betaReportSectionsHTML(p,"athlete").decision).not.toContain("Carte des entrées du G-Index");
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
