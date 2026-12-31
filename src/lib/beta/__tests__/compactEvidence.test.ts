import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportSectionsHTML,gIndexLines} from "../betaProjection";
const ctx={goal:"IM",ambition:"competitor",today:"2026-12-30",athleteId:"synthetic"};
describe("compact evidence — presentation, not a new inference",()=>{
  it("groups truly absent rows, keeps labels and the distinct G-Index visible",()=>{
    const p=buildBetaProjection({date:"2026-12-20"},ctx);
    const bike=p.readings.find(r=>r.sport==="bike")!.reading;
    expect(bike.rows.every(r=>r.missingInput)).toBe(true);
    expect(gIndexLines(bike).filter(l=>l.startsWith("Entrées absentes"))).toHaveLength(1);
    const report=betaReportSectionsHTML(p,"coach").evidence;
    expect(report).toContain('data-beta-missing="true"');
    expect(report).toContain("Puissance 5 min");
    expect(report).toContain("G-Index : indéterminé");
    expect(report).not.toContain("<td style=\"padding:6px 8px;border-bottom:1px solid #e2e8f0;vertical-align:top\">Puissance 5 min</td>");
    expect(betaReportSectionsHTML(p,"athlete").decision).toContain("non évalué, données insuffisantes");
    const md=betaBriefMarkdown("BASE EXACTE",p,"Fictif");
    expect(md.split("# Partie B")[0]).toContain("BASE EXACTE");
    expect(md).toContain("Observations sans donnée suffisante");
    expect(md).not.toContain("| Puissance 5 min | Indéterminé");
    expect(p.hierarchy.filter(r=>r.kind==="gindex").every(r=>r.rank===null)).toBe(true);
  });
  it("does not collapse rejected raw inputs, recorded TTE or unknown provenance",()=>{
    const p=buildBetaProjection({date:"2026-12-20",map5min_w:310,pmax_5s:900,tte_observed_min:34,field_sources:{pmax_5s:{source:"estimated",estimate:true}}},ctx);
    const r=p.readings[0].reading;
    expect(r.rows.find(x=>x.key==="sprint")).toMatchObject({missingInput:false,state:"indetermine"});
    expect(r.rows.find(x=>x.key==="aerobic")?.missingInput).toBe(false);
    expect(r.rows.find(x=>x.key==="tte")?.missingInput).toBe(false);
    const text=betaReportSectionsHTML(p,"coach").evidence;
    expect(text).toContain("valeur enregistrée : 900 W");
    expect(text).toContain("310 W");
    expect(text).toContain("34 min");
    expect(betaBriefMarkdown("STABLE",p,"Fictif")).toContain("valeur enregistrée : 900 W");
    expect(r.gIndex.rank).toBeNull();
  });
  it("keeps an invalid/rejected critical archive distinct from a missing result",()=>{
    for(const fit of [{critical:270,reserve:20000,status:"invalid"},{critical:270,reserve:20000,status:"confirmed",coachReview:{verdict:"reject"}}]){
      const p=buildBetaProjection({date:"2026-12-20",critical_metrics:{cycling:fit}},ctx);
      const capacity=p.readings[0].reading.rows.find(r=>r.key==="capacity")!;
      expect(capacity).toMatchObject({missingInput:false,state:"indetermine",gauge:null});
      expect(capacity.provenance).toContain("20 kJ");
      expect(betaReportSectionsHTML(p,"coach").evidence).toContain("20 kJ");
      expect(betaBriefMarkdown("STABLE",p,"Fictif")).toContain("20 kJ");
    }
  });
});
