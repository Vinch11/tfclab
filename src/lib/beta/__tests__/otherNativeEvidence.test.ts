import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaBriefMarkdown,betaReportSectionsHTML} from "../betaProjection";
import {enrichSnapshotWithRunEconomy} from "@/lib/runningEconomySimple";
import {computeRunEconomyScore} from "@/lib/runningEconomySnapshot";
import type {DossierSnapshot,DossierContext} from "../fromDossier";

const today="2026-12-30",date="2026-12-20";
const ctx={goal:"IM",ambition:"competitor",today,stableHierarchy:["CSS","Économie CAP"]};
const s:DossierSnapshot={date,source:"swim_pool_day",css:90,critical_metrics:{poolDay:{poolMetres:25,t200:170,t400:350}}};
const read=(snapshot:DossierSnapshot|null,context:DossierContext=ctx)=>buildBetaProjection(snapshot,context);
const row=(p:ReturnType<typeof read>,id:"css"|"economy")=>p.otherNativeEvidence?.find(e=>e.id===id);
describe("Repères natifs sans fausse preuve de mesure",()=>{
  it("Pool Day : les chronos 200/400 m concordent mais le nom du bilan ne date pas la CSS",()=>{
    const p=read(s),css=row(p,"css")!;
    expect(css.display).toBe("90 s/100 m");
    expect(css.detail).toContain("concordance arithmétique");
    expect(css.detail).toContain("Date du test de CSS absente ou invalide");
    expect(css.detail).toContain("Valeur enregistrée");
    expect(css.detail).toContain("chronos sprint ne sont pas archivés");
    expect(css.detail).not.toContain("date déclarée 20/12/2026");
  });
  it("rejeu CSS documenté uniquement si la source, la date et les chronos concordent",()=>{
    const meta={source:"swim_pool_day",testDate:date,unit:"s/100m"};
    const readCss=(snapshot:DossierSnapshot)=>row(read(snapshot),"css")!;
    expect(readCss({...s,field_sources:{css:meta}}).detail).not.toContain("Calcul Pool Day documenté");
    const confirmed={...s,critical_metrics:{poolDay:{poolMetres:25,t200:170,t400:350,date}},field_sources:{css:meta}};
    expect(readCss(confirmed).detail).toContain("Calcul Pool Day documenté");
    for(const bad of [{...confirmed,css:95},{...confirmed,field_sources:{css:{...meta,date:"2026-12-21"}}},{...confirmed,field_sources:{css:{...meta,unit:"min/100m"}}},{...confirmed,field_sources:{css:{...meta,estimate:true}}}]){
      expect(readCss(bad).detail).not.toContain("Calcul Pool Day documenté");
    }
    expect(readCss({...confirmed,css:95}).detail).toContain("sans concordance");
    expect(readCss({...confirmed,field_sources:{css:{...meta,unit:"min/100m"}}}).display).toContain("unité non confirmée");
  });
  it("sépare la référence du profil, le bilan et une éventuelle archive ancienne sans substitution",()=>{
    const noCss=read({...s,css:null},{...ctx,profileCss:96});
    expect(row(noCss,"css")?.display).toBe("96 s/100 m (profil, hors bilan)");
    expect(row(noCss,"css")?.detail).toContain("CSS du bilan absente");
    expect(row(read({...s,css:96},{...ctx,profileCss:91}),"css")?.detail).toContain("Référence profil distincte : 91");
    expect(row(read({...s,css:30},{...ctx,profileCss:96}),"css")?.detail).toContain("Hors intervalle de saisie");
  });
  it("le marqueur measured ajouté au chargement ne prouve pas une mesure de coût en oxygène",()=>{
    const fields={run_pace_ref_sec_per_km:290,run_hr_ref_bpm:140,run_duration_min:50,run_hr_drift_pct:4,fc_max:190};
    const computed=computeRunEconomyScore({paceSec:290,hr:140,durationMin:50,driftPct:4,fcMax:190});
    const loaded=enrichSnapshotWithRunEconomy({...s,...fields,run_economy_score:computed.score});
    expect(loaded.run_economy_score_source).toBe("measured");
    const e=row(read(loaded),"economy")!;
    expect(e.detail).toContain("il ne certifie pas une mesure de coût en oxygène");
    expect(e.detail).toContain("compatible numériquement");
    expect(e.detail).toContain("pas la preuve de son origine");
    expect(e.detail).toContain("Aucun coût O₂/kg/km déduit");
    expect(row(read({...loaded,run_economy_score:99}),"economy")?.detail).toContain("différente du calcul stable");
  });
  it("une estimation existante reste une estimation dépendante ; aucun transfert vélo",()=>{
    const loaded=enrichSnapshotWithRunEconomy({...s,vma:17,pace_threshold_sec_per_km:280,vlamax_run:0.5});
    const e=row(read(loaded),"economy")!;
    expect(e.detail).toContain("Estimation TFCL au chargement");
    expect(e.detail).toContain("VMA et allure seuil CAP");
    expect(e.detail).toContain("aucun test d'économie indépendant");
    const bikeOnly=read({ftp:260,map5min_w:320});
    expect(row(bikeOnly,"economy")?.display).toBe("—");
    expect(row(bikeOnly,"economy")?.detail).toContain("aucun transfert");
    expect(row(read({run_economy_score:0}),"economy")?.display).toContain("0 /100");
  });
  it("projection unique : rangs stables inchangés, ni cible ni gap Goal Fit, même Brief et rapports",()=>{
    const snapshot={...s,run_economy_score:61,run_economy_score_source:"measured"};
    const before=JSON.stringify(snapshot);
    const p=read(snapshot);
    expect(p.hierarchy.filter(r=>r.kind==="stable").map(r=>[r.rank,r.label])).toEqual([[1,"CSS"],[2,"Économie CAP"]]);
    expect(p.hierarchy.filter(r=>r.kind!=="stable").every(r=>r.rank==null)).toBe(true);
    for(const id of ["swim","economy"]){
      const fit=p.goalFit.rows.find(r=>r.id===id)!;
      expect([fit.relation,fit.gap,fit.reference]).toEqual(["non_evalue",null,null]);
    }
    const md=betaBriefMarkdown("BASE STABLE",p,"Fictif");
    const coach=Object.values(betaReportSectionsHTML(p,"coach")).join("");
    const athlete=Object.values(betaReportSectionsHTML(p,"athlete")).join("");
    expect(md.split("# Partie B")[0]).not.toContain("Autres repères du dossier");
    for(const text of [md,coach,athlete]){
      expect(text).toContain("90 s/100 m");
      expect(text).toContain("61 /100");
    }
    expect(JSON.stringify(snapshot)).toBe(before);
    expect(read(snapshot,{...ctx,goal:"Cyclisme"}).otherNativeEvidence).toEqual([]);
  });
});

it("une CSS à date propre inconnue ne reprend pas une date secondaire même si l'archive concorde",()=>{
  const x={...s,critical_metrics:{poolDay:{poolMetres:25,t200:170,t400:350,date}},field_sources:{css:{source:"swim_pool_day",testDate:null,date,unit:"s/100m"}}};
  const css=row(read(x),"css")!;
  expect(css.detail).not.toContain("Calcul Pool Day documenté");
  expect(css.detail).toContain("Dates CSS contradictoires");
});
