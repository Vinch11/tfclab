import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportChapterHTML} from "../betaProjection";
import {syntheticFtpEvidence,syntheticBikePowerEvidence} from "../scenarios";
import type {DossierSnapshot} from "../fromDossier";

const date="2026-12-20", today="2026-12-30";
const ctx={goal:"IM",ambition:"competitor",today,age:40,stableHierarchy:["FTP/kg","VMA"]};
const mass={source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date};
const bike:DossierSnapshot={date,ftp:270,weight_kg:80,p30s_w:760,map5min_w:310,pmax_5s:1050,
  field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,270),weight_kg:mass}};
const row=(p:ReturnType<typeof buildBetaProjection>,id:string)=>p.goalFit.rows.find(r=>r.id===id)!;
describe("Goal Fit : comparaisons des repères TFCL existants, sans score global",()=>{
  it("compare une FTP documentée à une masse documentée sans exiger de P60",()=>{
    const p=buildBetaProjection(bike,ctx);
    expect(row(p,"ftpkg")).toMatchObject({gap:-0.625,relation:"position_arithmetique"});
    expect(row(p,"ftpkg").reference).toContain("4 W/kg");
    expect(row(p,"ftpkg").display).toContain("3,38 W/kg");
    const q=buildBetaProjection(bike,{...ctx,ambition:"finisher"});
    expect(row(q,"ftpkg").gap).toBeCloseTo(0.575);
    expect(p.readings[0].reading.gIndex.native.value).toBe(q.readings[0].reading.gIndex.native.value);
    expect(p.hierarchy.slice(0,2).map(r=>[r.rank,r.label])).toEqual([[1,"FTP/kg"],[2,"VMA"]]);
  });
  it("utilise la signature mécanique comme un repère de coaching même si le calcul historique est indisponible",()=>{
    const raw={date,ftp:250,p30s_w:550,p60s_w:400};
    const p=buildBetaProjection(raw,ctx),g=row(p,"gindex-bike");
    expect(g).toMatchObject({display:"Tendance explosive · Indicatif",relation:"repere_descriptif",gap:null,reference:null});
    expect(g.plot).toBeUndefined();
    expect(g.detail).toContain("Piste limitante potentielle");
    expect(g.athleteLine).toContain("orientation pour ta distance");
    expect(g.athleteLine).not.toContain("L'adéquation à ton objectif n'est pas évaluée");
    expect(p.hierarchy.filter(r=>r.kind==="gindex").every(r=>r.rank===null)).toBe(true);
    const q=buildBetaProjection(raw,{...ctx,goal:"Sprint"});
    expect(row(q,"gindex-bike").detail).toContain("Pas de signal défavorable");
    expect(row(q,"gindex-bike").relation).toBe("repere_descriptif");
    const mixed=buildBetaProjection({...raw,p30s_w:410,p60s_w:375},ctx);
    expect(row(mixed,"gindex-bike")).toMatchObject({display:"Profil intermédiaire / contrasté · Indicatif",relation:"repere_descriptif"});
    expect(mixed.readings.find(r=>r.sport==="bike")?.reading.gIndex.native.mechanicalProfile?.relevance).toBe("unknown");
    expect(row(buildBetaProjection(raw,{...ctx,goal:null}),"gindex-bike").relation).toBe("non_evalue");
    expect(row(buildBetaProjection({...raw,date:"2026-03-01"},ctx),"gindex-bike").relation).toBe("non_evalue");
  });
  it("exploite une durée au seuil actuel comme repère descriptif, sans l'assimiler à une TTE mesurée",()=>{
    const s={...bike,tte_observed_min:38,field_sources:{...bike.field_sources as object,tte_observed_min:{source:"manual",refW:270,testDate:date}}};
    const p=buildBetaProjection(s,ctx),r=row(p,"tte-bike");
    expect(r).toMatchObject({display:"38 min",relation:"repere_descriptif",gap:null});
    expect(r.plot).toBeUndefined();
    expect(r.detail).toContain("pas une TTE mesurée");
    expect(r.athleteLine).toContain("suivre ta tenue au seuil");
    expect(row(buildBetaProjection({...s,field_sources:{...s.field_sources,tte_observed_min:{source:"manual",refW:240,testDate:date}}},ctx),"tte-bike").relation).toBe("non_evalue");
    expect(row(buildBetaProjection({...s,field_sources:{...s.field_sources,tte_observed_min:{source:"manual",refW:270,testDate:"2026-07-01"}}},ctx),"tte-bike").relation).toBe("non_evalue");
  });
  it("isole un conflit entre efforts courts sans invalider une FTP indépendante, mais bloque les conflits directs",()=>{
    const p=buildBetaProjection({...bike,p30s_w:420,p60s_w:500},ctx);
    const g=p.readings[0].reading.gIndex.native;
    expect(g.status).toBe("indetermine");
    expect(g.powerConflicts?.map(c=>c.fields)).toEqual([["p30s_w","p60s_w"]]);
    expect(row(p,"ftpkg")).toMatchObject({gap:-0.625,relation:"position_arithmetique"});
    expect(row(p,"ftpkg").detail).toContain("ne concerne pas directement la FTP");
    expect(p.hierarchy.filter(r=>r.kind==="gindex").every(r=>r.rank===null)).toBe(true);
    const report=betaReportChapterHTML(p,"coach"), brief=betaBriefMarkdown("PRESCRIPTION STABLE",p,"Fictif");
    for(const v of [report,brief,p.reviewLines.join(" ")])expect(v).toContain("Conflits entre efforts");
    const q=buildBetaProjection({...bike,p30s_w:420,p60s_w:500,map5min_w:240},ctx);
    expect(q.readings[0].reading.gIndex.native.powerConflicts?.some(c=>c.fields.includes("ftp"))).toBe(true);
    expect(row(q,"ftpkg").gap).toBeNull();
    expect(row(q,"ftpkg").detail).toContain("directement lié à la FTP");
  });
  it("distingue la donnée manquante de la limite structurelle CAP dans la revue",()=>{
    const p=buildBetaProjection(bike,ctx);
    const review=p.reviewLines.join(" ");
    expect(review).toContain("Limite du modèle CAP");
    expect(review).toContain("refaire un test ne corrige pas");
    expect(review).toContain("Entrées absentes pour le rejeu");
    expect(betaReportChapterHTML(p,"coach")).toContain("Limite du modèle CAP");
    expect(betaBriefMarkdown("STABLE",p,"Fictif")).toContain("Limite du modèle CAP");
  });
  it("conserve l'arithmétique mais refuse le repère comparatif si la masse n'est pas prouvée ou contemporaine",()=>{
    for(const m of [{},{...mass,estimate:true},{...mass,unit:"lb"},{...mass,testDate:"2026-10-10"},{...mass,date:"2026-12-19"},{...mass,testDate:"2026-11-25"}]){
      const p=buildBetaProjection({...bike,field_sources:{...bike.field_sources as object,weight_kg:m}},{...ctx,today:"2027-01-02"});
      // 25 jours + 1 n'excède pas la garde de 28 jours : cette preuve doit rester admissible.
      if("testDate" in m && m.testDate==="2026-11-25")expect(row(p,"ftpkg").gap).toBeCloseTo(-0.625);
      else expect(row(p,"ftpkg")).toMatchObject({gap:null,relation:"non_evalue"});
    }
    const p=buildBetaProjection({...bike,field_sources:{...bike.field_sources as object,weight_kg:{...mass,testDate:"2026-11-20"}}},ctx);
    expect(row(p,"ftpkg").detail).toContain("jours d'écart");
  });
  it("reconnaît la déclaration POIDS Nolio existante, sans la qualifier de pesée certifiée",()=>{
    const p=buildBetaProjection({...bike,field_sources:{...bike.field_sources as object,
      weight_kg:{source:"nolio",assistant:"nolio_terrain",protocol:"Nolio · POIDS · manual ; provenance du protocole non vérifiée.",testDate:date,estimate:false,nonMaximal:true}}},ctx);
    expect(row(p,"ftpkg").gap).toBeCloseTo(-0.625);
    expect(row(p,"ftpkg").detail).toContain("pas une pesée certifiée");
  });
  it("écarte une FTP seulement enregistrée ou conflictuelle, même avec la masse et le repère connus",()=>{
    for(const s of [{...bike,field_sources:{...bike.field_sources as object,ftp:{source:"cp_test"}}},
      {...bike,map5min_w:240},{...bike,field_sources:{...bike.field_sources as object,ftp:{source:"test_20min",unit:"kW"}}}]){
      expect(row(buildBetaProjection(s,ctx),"ftpkg").gap).toBeNull();
    }
  });
  it("ne substitue jamais un objectif générique, un niveau absent ou l'extrapolation Élite",()=>{
    for(const c of [{goal:null},{goal:"Course"},{goal:"Trail"},{goal:"StartToRun"},{ambition:""},{ambition:"world_class"},{age:16},{age:NaN}]){
      const p=buildBetaProjection(bike,{...ctx,...c});
      expect(p.goalFit.rows.every(r=>r.reference==null&&r.gap==null&&r.relation==="non_evalue")).toBe(true);
    }
  });
  it("la VMA documentée n'est comparée que sur route, jamais transposée à la course après le vélo",()=>{
    const run:DossierSnapshot={date,vma:17,field_sources:{vma:{source:"vma_test"}},critical_metrics:{trackVma:{date,protocol:"6min_20min",metres6:1700,metres20:4800}}};
    const p=buildBetaProjection(run,{...ctx,goal:"Marathon"});
    expect(row(p,"vma")).toMatchObject({gap:-1,relation:"position_arithmetique"});
    expect(row(p,"csvma").gap).toBeNull();
    expect(row(buildBetaProjection(run,ctx),"vma").reference).toBeNull();
    expect(row(buildBetaProjection({...run,critical_metrics:{}},{...ctx,goal:"Marathon"}),"vma").gap).toBeNull();
  });
  it("cohérence hiérarchie, coach, athlète et Brief B sans modifier A",()=>{
    const before=JSON.stringify(bike),p=buildBetaProjection(bike,ctx);
    const md=betaBriefMarkdown("PRESCRIPTION STABLE",p,"Fictif"),coach=betaReportChapterHTML(p,"coach"),athlete=betaReportChapterHTML(p,"athlete");
    for(const t of [md.split("# Partie B")[1],coach,athlete,p.hierarchy[0].detail])expect(t).toContain("3,38 W/kg");
    expect(md.split("# Partie B")[0]).not.toContain("Goal Fit");
    expect(md.split("# Partie B")[0]).toContain("PRESCRIPTION STABLE");
    expect(athlete).toContain("pas une invitation à perdre du poids");
    for(const text of [coach,md])expect(text).toContain("peut différer des cibles ajustées de TFCL 2.1");
    expect(athlete).toContain("peuvent différer de ceux de ton rapport habituel");
    expect(JSON.stringify(bike)).toBe(before);
  });
});

describe("Goal Fit : inventaire séparé des limites sans nouveau classement",()=>{
  it("distingue le contexte absent de données documentées : pas de faux déficit",()=>{
    const p=buildBetaProjection(bike,{...ctx,goal:null});
    expect(row(p,"ftpkg").relation).toBe("non_evalue");
    expect(row(p,"ftpkg").obstacles.map(o=>o.kind)).toEqual(["context"]);
    const p2=buildBetaProjection(bike,ctx);
    expect(row(p2,"ftpkg").obstacles).toEqual([]);
  });
  it("sépare les preuves manquantes de l’absence de repère VMA pour un triathlon",()=>{
    const p=buildBetaProjection({date,ftp:270,weight_kg:80,vma:17},ctx);
    expect(row(p,"ftpkg").obstacles.map(o=>o.kind)).toEqual(["evidence"]);
    expect(row(p,"vma").obstacles.map(o=>o.kind)).toEqual(["method","evidence"]);
    expect(row(p,"vma").gap).toBeNull();
    expect(p.hierarchy[0].review?.observations[0].status).toContain("Données à vérifier");
    expect(betaReportChapterHTML(p,"coach")).toContain('data-beta-fit-obstacle-matrix="true"');
    expect(betaBriefMarkdown("STABLE",p,"Fictif")).toContain("Données à vérifier");
  });
  it("un manque de norme ne devient pas un manque de données si la mesure n'est pas directement comparable",()=>{
    const run:DossierSnapshot={date,vma:17,field_sources:{vma:{source:"vma_test"}},critical_metrics:{trackVma:{date,protocol:"6min_20min",metres6:1700,metres20:4800}}};
    const p=buildBetaProjection(run,ctx);
    expect(row(p,"vma").obstacles.map(o=>o.kind)).toEqual(["method"]);
    expect(row(p,"vma").relation).toBe("non_evalue");
    expect(row(p,"vma").display).toContain("17");
  });
  it("la masse suit le même contrat de date explicite que les autres preuves",()=>{
    const {testDate,...rest}=mass;
    for(const m of [{...rest,date:testDate},{...mass,date:testDate}]){
      const p=buildBetaProjection({...bike,field_sources:{...bike.field_sources as object,weight_kg:m}},ctx);
      expect(row(p,"ftpkg").gap).toBeCloseTo(-0.625);
    }
    for(const m of [{...mass,date:null},{...rest,date:null},{...mass,date:"2026-12-19"}]){
      const p=buildBetaProjection({...bike,field_sources:{...bike.field_sources as object,weight_kg:m}},ctx);
      expect(row(p,"ftpkg").gap).toBeNull();
      expect(row(p,"ftpkg").obstacles.map(o=>o.kind)).toContain("evidence");
    }
  });
  it("une ambition hors grille constitue une limite de méthode, pas une information à inventer",()=>{
    const p=buildBetaProjection(bike,{...ctx,ambition:"world_class"});
    expect(row(p,"ftpkg").obstacles.map(o=>o.kind)).toEqual(["method"]);
    expect(row(p,"ftpkg").reference).toBeNull();
  });
});
it("une VMA enregistrée mais exclue reste visible dans la matrice, sans comparaison",()=>{
  const p=buildBetaProjection({date,vma:15,field_sources:{vma:{source:"calculator",estimate:true}}},{...ctx,goal:"Marathon"});
  const v=row(p,"vma");
  expect(v.display).toContain("15 km/h");
  expect(v.display).toContain("comparaison suspendue");
  expect(v.gap).toBeNull();
  expect(v.obstacles.map(o=>o.kind)).toEqual(["evidence"]);
});


it("une déclaration de masse versionnée est liée exactement à la valeur et ne certifie pas une provenance physique",()=>{
  const meta={...mass,captureProtocol:"tfcl-mass-v1",value:80,confirmed:true};
  const project=(m:object)=>buildBetaProjection({...bike,field_sources:{...bike.field_sources as object,weight_kg:m}},ctx);
  expect(row(project(meta),"ftpkg").gap).toBeCloseTo(-0.625);
  expect(row(project(meta),"ftpkg").detail).toContain("non certifiée par TFCL");
  for(const m of [{...meta,value:81},{...meta,confirmed:false},{...meta,captureProtocol:"tfcl-mass-v2"},{...meta,testDate:"2026-12-31"},{...meta,date:"2026-12-19"}]){
    expect(row(project(m),"ftpkg").gap).toBeNull();
    expect(row(project(m),"ftpkg").obstacles.some(o=>o.kind==="evidence")).toBe(true);
  }
});

it("conserve les rapports entre puissances courtes sans FTP dans le dossier, sans orientation liée à la distance",()=>{
  const p=buildBetaProjection({date,ftp:240,p30s_w:450,p60s_w:385,pmax_5s:720,
    field_sources:{ftp:{estimate:true,source:"estimated"}}},ctx);
  const g=p.readings[0].reading.gIndex.native.mechanicalProfile!;
  expect(g.direction).toBe("partial");
  expect(g.ratios.map(r=>r.secondLabel)).toEqual(["60 s","30 s"]);
  expect(row(p,"gindex-bike")).toMatchObject({display:"Efforts courts disponibles · FTP à confirmer · Indicatif",relation:"non_evalue",gap:null});
  expect(row(p,"gindex-bike").athleteLine).not.toContain("orientation pour ta distance");
  expect(row(p,"gindex-bike").athleteLine).toContain("L'adéquation à ton objectif n'est pas évaluée");
  expect(p.hierarchy.filter(r=>r.kind==="gindex").every(r=>r.rank===null)).toBe(true);
});
