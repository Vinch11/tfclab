import {describe,it,expect} from "vitest";
import {MANUAL_TTE_CAPTURE,reviewManualTte,reviewedTte} from "@/lib/testMeasurementReview";
import {manualTteSnapshotPatch} from "../manualTteCapture";
import type {DbSnapshot} from "@/hooks/useCloudData";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "@/lib/beta/betaProjection";
import {syntheticFtpEvidence} from "@/lib/beta/scenarios";

const today="2026-12-31",refDate="2026-12-10",testDate="2026-12-20";
const oldMeta={refW:270,testDate:"2026-12-13",thresholdDate:refDate,source:"manual"};
const snap={id:"fake-snapshot",athlete_id:"fake-athlete",updated_at:"2026-12-20T14:00:00Z",date:"2026-12-22",
  ftp:270,pace_threshold_sec_per_km:250,tte_observed_min:34,tte_observed_min_run:31,tte_mode:"LOAD",
  field_sources:{ftp:syntheticFtpEvidence(refDate,270),pace_threshold_sec_per_km:{source:"lab",testDate:refDate,protocol:"test fictif",measurement:"speed"},
    tte_observed_min:oldMeta,tte_observed_min_run:{refPaceSec:250,testDate:"2026-12-15"},tte_observed_min_record:{value:22,refW:230,date:"2026-11-12"}}} as unknown as DbSnapshot;
const raw={captureProtocol:MANUAL_TTE_CAPTURE,thresholdReference:"Test fictif validé",thresholdDate:refDate,testDate,tte_minutes:42,
  ftp_target:270,power_avg:274,thresholdConfirmed:true,continuousConfirmed:true,exhaustionConfirmed:true,conditionsConfirmed:true,protocolCapped:false};
const run={...raw,pace_target:250,pace_avg:252,tte_minutes:41};
const link=(data:Record<string,unknown>=raw,snapshot:DbSnapshot|null=snap,sport="bike",id="fake-athlete",testId="fake-test")=>manualTteSnapshotPatch(data,sport,snapshot,id,testId,today);

describe("capture manuelle versionnée : pas de provenance héritée",()=>{
  it("joint uniquement le résultat vélo, date, moyenne, seuil et identifiant persisté ; conserve CAP et archive",()=>{
    const result=link();
    expect(result.ok).toBe(true);
    if(result.ok!==true)throw Error(result.reason);
    expect(result.expectedUpdatedAt).toBe(snap.updated_at);
    expect(result.patch).toMatchObject({tte_observed_min:42,tte_mode:"OBSERVED",field_sources:{
      ftp:syntheticFtpEvidence(refDate,270),tte_observed_min:{source:"manual_tte",captureProtocol:MANUAL_TTE_CAPTURE,testId:"fake-test",value:42,testDate,thresholdDate:refDate,refW:270,actualW:274,exhaustionConfirmed:true},
      tte_observed_min_run:{refPaceSec:250,testDate:"2026-12-15"},tte_observed_min_record:{value:22,refW:230,date:"2026-11-12"}}});
    expect(result.patch).not.toHaveProperty("tte_observed_min_run");
    expect(snap.tte_observed_min).toBe(34);
    expect((snap.field_sources as Record<string,unknown>).tte_observed_min).toBe(oldMeta);
  });
  it("CAP : aucune écriture du mode ni de la durée vélo",()=>{
    const result=link(run,snap,"run");
    expect(result.ok).toBe(true);
    if(result.ok!==true)throw Error(result.reason);
    expect(result.patch).not.toHaveProperty("tte_mode");
    expect(result.patch).not.toHaveProperty("tte_observed_min");
    expect(result.patch).toMatchObject({tte_observed_min_run:41,field_sources:{tte_observed_min_run:{refPaceSec:250,actualPaceSec:252,testDate}}});
  });
  it("refuse absence de sauvegarde source, athlète différent, bilan sans révision, seuil de même valeur mais date différente",()=>{
    for(const result of [link(raw,snap,"bike","other"),link(raw,snap,"bike","fake-athlete",""),link(raw,{...snap,updated_at:undefined}),link(raw,null),
      link(raw,{...snap,ftp:269}),link(raw,{...snap,field_sources:{ftp:{...syntheticFtpEvidence("2026-12-09",270)}}}),
      link(raw,{...snap,field_sources:{ftp:{...syntheticFtpEvidence(refDate,270),date:"2026-12-09"}}}),
      link(raw,{...snap,field_sources:{ftp:{source:"estimated",testDate:refDate}}}),
      link(raw,{...snap,field_sources:{ftp:{source:"test_20min",testDate:null}}})])expect(result.ok).toBe(false);
  });
  it("ne remplace pas une durée active sans date, de même jour ou plus récente ; pas de mélange entre valeurs",()=>{
    for(const testDate of [null,"2026-12-20","2026-12-23"])
      expect(link(raw,{...snap,field_sources:{...(snap.field_sources as object),tte_observed_min:{testDate}}}).ok).toBe(false);
    expect(link(raw,{...snap,tte_observed_min:null,field_sources:{ftp:syntheticFtpEvidence(refDate,270)}}).ok).toBe(true);
  });
  it("garde les critères existants du protocole : cible et moyenne réelle, dates, durée, type d'arrêt",()=>{
    for(const patch of [{power_avg:279},{ftp_target:0},{power_avg:NaN},{testDate:"2027-01-01"},{thresholdDate:"2026-11-20"},
      {exhaustionConfirmed:false},{protocolCapped:true},{protocolCapped:undefined},{tte_minutes:42.5},{tte_minutes:9}])
      expect(reviewManualTte({...raw,...patch},"bike",today).ok).toBe(false);
    expect(reviewManualTte({...raw,power_avg:278.1},"bike",today).ok).toBe(true);
    expect(reviewManualTte({...run,pace_avg:258},"run",today).ok).toBe(false);
    const {captureProtocol:_,ftp_target:__,power_avg:___,...legacy}=raw;
    expect(reviewedTte(legacy,"bike")).toBe(true); // no legacy migration or reclassification
  });
  it("Bêta : épuisement déclaré, moyenne réelle, repère descriptif sans comparaison calibrée ni jauge ; même lecture aux rapports",()=>{
    const result=link();if(result.ok!==true)throw Error(result.reason);
    const s={...snap,...result.patch},ctx={goal:"IM",ambition:"competitor",today,stableHierarchy:["TTE"]};
    const p=buildBetaProjection(s,ctx);
    const tte=p.readings[0].reading.rows.find(r=>r.key==="tte")!;
    expect(tte).toMatchObject({state:"duree_declaree",display:"42 min",gauge:null,gap:null,limitations:[]});
    expect(tte.provenance).toContain("moyenne réelle déclarée 274 W");
    expect(p.goalFit.rows.find(r=>r.id==="tte-bike")).toMatchObject({relation:"repere_descriptif",gap:null});
    expect(p.goalFit.rows.find(r=>r.id==="tte-bike")?.detail).toContain("sans écart calibré ni durée cible imposée");
    expect(p.hierarchy[0].rank).toBe(1);
    for(const t of [betaBriefMarkdown("Base stable",p,"Fictif"),betaReportChapterHTML(p,"coach"),betaReportChapterHTML(p,"athlete")])expect(t).toContain("épuisement déclaré");
    const q=buildBetaProjection({...s,field_sources:{...(s.field_sources as object),ftp:syntheticFtpEvidence("2026-12-11",270)}},ctx);
    expect(q.readings[0].reading.rows.find(r=>r.key==="tte")?.limitations.join(" ")).toContain("Seuil daté de la fiche TTE différent");
    expect(q.goalFit.rows.find(r=>r.id==="tte-bike")).toMatchObject({relation:"non_evalue",gap:null});
    const changed=buildBetaProjection({...s,tte_observed_min:43},ctx).readings[0].reading.rows.find(r=>r.key==="tte");
    expect(changed?.limitations.join(" ")).toContain("non concordantes");
    expect(changed?.state).not.toBe("duree_declaree");
  });
});
