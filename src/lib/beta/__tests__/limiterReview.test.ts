import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import {limiterReviewLine,REVIEW_STATES} from "../limiterReview";
import {syntheticBikePowerEvidence,syntheticFtpEvidence} from "../scenarios";

const date="2026-12-20";
const bike={date,source:"bike_track_day",ftp:270,weight_kg:80,pmax_5s:850,p30s_w:550,p60s_w:420,map5min_w:310,
  tte_observed_min:38,vo2max:55,field_sources:{...syntheticBikePowerEvidence(date),
  ftp:syntheticFtpEvidence(date,270),weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date},
  tte_observed_min:{refW:270,testDate:date},vo2max:{source:"estimated"}}};
const ctx={goal:"IM",ambition:"competitor",today:"2026-12-30",stableHierarchy:["FTP/kg","VLamax","TTE","VO2max","FatMax","Durabilité (découplage)","Vitesse critique","Économie","W' (kJ)","Moteur aérobie"]};
const stable=(p:ReturnType<typeof buildBetaProjection>)=>p.hierarchy.filter(r=>r.kind==="stable");
const row=(p:ReturnType<typeof buildBetaProjection>,label:string)=>stable(p).find(r=>r.label===label)!;

describe("revue Bêta des rangs existants",()=>{
  it("affiche l'écart déjà admis sans changer les rangs ni créer un indicateur",()=>{
    const p=buildBetaProjection(bike,ctx);
    expect(stable(p).map(r=>[r.label,r.rank])).toEqual(ctx.stableHierarchy.map((x,i)=>[x,i+1]));
    expect(row(p,"FTP/kg").review).toMatchObject({state:"comparaison",observations:[{label:"FTP / masse",value:"3,38 W/kg (calcul sur valeurs enregistrées)",status:"Repère interne"}]});
    expect(row(p,"VLamax").review?.state).toBe("distinct");
    expect(row(p,"VLamax").review?.observations[0]).toMatchObject({label:"Signature mécanique TFCL · Vélo"});
    expect(row(p,"VLamax").review?.check).toContain("piste de coaching");
    expect(row(p,"TTE").review).toMatchObject({state:"descriptif",observations:[{label:"Vélo · durée au seuil",value:"38 min"},{label:"CAP · durée au seuil"}]});
    expect(row(p,"VO2max").review?.observations).toEqual([{label:"VO₂max du bilan",value:"55 ml/kg/min",status:"Estimation · discipline non documentée · date à vérifier"}]);
    expect(row(p,"FatMax").review?.state).toBe("non_couvert");
    expect(row(p,"Moteur aérobie").review?.state).toBe("non_couvert");
    expect(row(p,"Durabilité (découplage)").review?.state).toBe("suspendu");
    expect(p.hierarchy.filter(r=>r.kind!=="stable").every(r=>r.rank===null&&r.review===undefined)).toBe(true);
  });
  it("le contexte peut suspendre la comparaison sans effacer le calcul enregistré",()=>{
    const p=buildBetaProjection(bike,{...ctx,ambition:""});
    expect(row(p,"FTP/kg").review).toMatchObject({state:"suspendu",observations:[{value:"3,38 W/kg (calcul sur valeurs enregistrées)"}]});
    const conflict=buildBetaProjection({...bike,map5min_w:240},ctx);
    expect(row(conflict,"FTP/kg").review?.state).toBe("suspendu");
    const noDirectConflict=buildBetaProjection({...bike,p60s_w:600},ctx);
    expect(row(noDirectConflict,"FTP/kg").review?.state).toBe("comparaison");
    expect(row(noDirectConflict,"VLamax").review?.state).toBe("distinct");
  });
  it("une observation VO₂max montre indépendante n'est pas renommée mesure du bilan",()=>{
    const p=buildBetaProjection({...bike,vo2max:null,field_sources:{...bike.field_sources,vo2max_watch:{value:52,date}}},ctx);
    expect(row(p,"VO2max").review?.observations).toEqual([{label:"VO₂max montre (information séparée)",value:"52 ml/kg/min",status:"Estimation de montre · information séparée"}]);
  });
  it("le ratio VC/VMA désigne uniquement son propre repère ; une source manquante n'est pas un déficit",()=>{
    const p=buildBetaProjection(null,{...ctx,goal:"Marathon",stableHierarchy:["Vitesse critique","VMA"]});
    expect(stable(p).every(r=>r.review?.state==="suspendu")).toBe(true);
    expect(row(p,"Vitesse critique").review?.check).toContain("même VMA");
  });
  it("le rapport coach et le Brief B exposent la même nature de lecture, ni l'athlète ni A ne reçoivent le rang",()=>{
    const p=buildBetaProjection(bike,ctx),md=betaBriefMarkdown("BASE STABLE",p,"Fictif"),coach=betaReportChapterHTML(p,"coach"),athlete=betaReportChapterHTML(p,"athlete");
    const item=row(p,"FTP/kg").review!,line=limiterReviewLine(item);
    expect(md.split("# Partie B")[1]).toContain(line);
    expect(coach).toContain(REVIEW_STATES[item.state]);
    expect(coach).toContain('data-beta-rank-review="comparaison"');
    expect(md.split("# Partie B")[0]).not.toContain(REVIEW_STATES[item.state]);
    expect(athlete).not.toContain("data-beta-rank-review");
    expect(athlete).not.toContain(REVIEW_STATES.distinct);
  });
});
