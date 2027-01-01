import {describe,it,expect} from "vitest";
import {buildBetaProjection,betaReportSectionsHTML,betaBriefMarkdown} from "../betaProjection";
import {BETA_SCENARIOS,SCENARIO_TODAY,syntheticFtpEvidence,syntheticBikePowerEvidence} from "../scenarios";
import {visualSports,signedBar,fitStates,fitReferenceCards,headlineMetric,stableFitTarget,gIndexInputFlow} from "../visualSummary";
import {summarizeDurability} from "@/lib/durability/longSessionDurability";
const ctx={goal:"IM",ambition:"competitor",today:SCENARIO_TODAY,stableHierarchy:["FTP/kg"]};
describe("synthèse visuelle, mêmes données sur écran et PDF",()=>{
  it("sépare les natures de lecture Goal Fit et trace les variations Best20 stockées, sans score",()=>{
    const date="2026-12-20", points=[{id:"a",name:"SECRET_FICTIF",date:"2026-12-19",durationMin:125,early:200,late:190,changePct:-5},{id:"b",name:"SECRET_FICTIF",date:"2026-12-24",durationMin:135,early:200,late:210,changePct:5},{id:"c",name:"SECRET_FICTIF",date:"2026-12-20",durationMin:130,early:200,late:200,changePct:0}];
    const long=summarizeDurability("bike",points,"2026-12-15","2026-12-24","2026-12-25T10:00:00Z")!;
    const p=buildBetaProjection({date,critical_metrics:{durability:{bike:long}}},{...ctx,today:"2026-12-30"});
    const chart=visualSports(p).find(r=>r.sport==="bike")!.best20!;
    expect(chart.points.map(r=>[r.changePct,r.afterBilan])).toEqual([[-5,false],[0,false],[5,true]]);
    expect(chart.mean).toBe(0);expect(chart.axis).toBe(5);
    expect(signedBar(-5,5)).toEqual({left:0,width:50});expect(signedBar(0,5)).toEqual({left:50,width:0});expect(signedBar(5,5)).toEqual({left:50,width:50});
    expect(fitStates(p).map(s=>s.count)).toEqual([0,0,0,p.goalFit.rows.length]);
    for(const audience of ["coach","athlete"] as const){
      const html=betaReportSectionsHTML(p,audience).decision;
      expect(html).toContain('data-beta-best20-chart="true"');expect(html).toContain('data-beta-goal-fit-coverage="true"');expect(html).toContain("après bilan");expect(html).toContain("−5 %");expect(html).toContain("+5 %");expect(html).not.toContain("SECRET_FICTIF");
    }
    const invalid=buildBetaProjection({date,critical_metrics:{durability:{bike:{...long,meanChangePct:90}}}},{...ctx,today:"2026-12-30"});
    expect(visualSports(invalid).find(r=>r.sport==="bike")!.best20).toBeUndefined();
    expect(betaReportSectionsHTML(invalid,"coach").decision).not.toContain('data-beta-best20-chart="true"');
  });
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
    const shared=rows.shared?.find(r=>r.source.label==="FTP");
    expect(shared?.outputs.map(r=>r.label)).toContain("Puissance 30 s / FTP");
    expect(shared?.outputs.map(r=>r.label)).toContain("Puissance 60 s / FTP");
    const html=betaReportSectionsHTML(p,"coach").decision;
    expect(html).toContain('data-beta-shared-inputs="true"');
    expect(betaReportSectionsHTML(p,"athlete").decision).not.toContain('data-beta-shared-inputs="true"');
    expect(html).toContain("760 W");expect(html).toContain("270 W");expect(html).toContain("Rapport mécanique descriptif");
    expect(betaReportSectionsHTML(p,"athlete").decision).toContain('data-beta-visual-summary="true"');
  });
  it("affiche la signature mécanique indicative dans les deux rapports, le Brief et la hiérarchie, sans altérer les rangs ni la sortie native",()=>{
    const snapshot={date:"2026-12-20",ftp:250,p30s_w:550,p60s_w:400,map5min_w:300,pmax_5s:900};
    const p=buildBetaProjection(snapshot,{...ctx,goal:"703"});
    const bike=p.readings.find(r=>r.sport==="bike")!.reading;
    expect(bike.gIndex.native.mechanicalProfile).toMatchObject({direction:"explosive",quality:"Indicatif"});
    expect(visualSports(p).find(r=>r.sport==="bike")!.metrics.find(m=>m.label==="G-Index · signature mécanique")?.value).toBe("Tendance explosive");
    const rank=p.hierarchy.find(h=>h.kind==="gindex"&&h.label.includes("Vélo"));
    expect(rank?.rank).toBeNull();expect(rank?.detail).toContain("Tendance explosive");
    for(const audience of ["coach","athlete"] as const){
      const html=betaReportSectionsHTML(p,audience).decision;
      expect(html).toContain('data-beta-mechanical-profile="bike"');
      expect(html).toContain("Tendance explosive");expect(html).toContain("Indicatif");expect(html).toContain("220 %");
    }
    const brief=betaBriefMarkdown("STABLE EXACT",p,"Fictif");
    expect(brief.split("# Partie B")[0]).not.toContain("Tendance explosive");
    expect(brief.split("# Partie B")[1]).toContain("Tendance explosive");
    expect(p.goalFit.rows.find(r=>r.id==="gindex-bike")?.detail).toContain("Tendance explosive");
  });
  it("encode séparément les conflits entre efforts et les exclusions propres au modèle",()=>{
    const date="2026-12-20";
    const snapshot={date,ftp:250,p30s_w:620,p60s_w:430,map5min_w:320,pmax_5s:1350,
      field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,250)}};
    const p=buildBetaProjection(snapshot,ctx),v=visualSports(p)[0];
    const sprint=v.links.find(m=>m.label==="Puissance 5 s");
    expect(sprint).toMatchObject({evidence:"excluded",value:expect.stringMatching(/1.*350 W/),state:"Écartée du G-Index uniquement · protocole déclaré"});
    const q=buildBetaProjection({...snapshot,pmax_5s:950,p30s_w:420,p60s_w:500},ctx),w=visualSports(q)[0];
    expect(w.links.find(m=>m.label==="Puissance 30 s")).toMatchObject({evidence:"unverified",state:"Conflit de cohérence · à vérifier"});
    expect(w.links.find(m=>m.label==="FTP")?.state).toBe("Retenue · protocole déclaré");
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

describe("repères affichés sans comparaison non justifiée",()=>{
  const date="2026-12-20";
  it("affiche le repère historique existant à côté d'une valeur enregistrée non admissible, sans écart ni mutation",()=>{
    const p=buildBetaProjection({date,ftp:240,weight_kg:80},{...ctx,stableLimiterDetails:[{metric:"FTP/kg",value:3,target:3.7,note:null}]});
    const before=JSON.stringify(p),row=p.goalFit.rows.find(r=>r.id==="ftpkg")!;
    expect(row.relation).toBe("non_evalue");
    expect(row.reference).toBeTruthy();
    expect(row.gap).toBeNull();expect(row.plot).toBeUndefined();
    expect(fitReferenceCards(p).find(r=>r.id==="ftpkg")).toEqual({id:"ftpkg",sport:"bike",label:"FTP / masse",recorded:row.display,reference:row.reference,stableTarget:"3,7"});
    for(const detail of ["decision","complete"] as const){
      const parts=betaReportSectionsHTML(p,"coach",detail);
      const html=detail==="decision"?parts.evidence:parts.decision;
      if(detail==="decision")expect(parts.decision).not.toContain('data-beta-fit-reference="ftpkg"');
      expect(html).toContain('data-beta-fit-reference="ftpkg"');
      expect(html).toContain(row.display);expect(html).toContain(row.reference!);
      expect(html).toContain("ne remplace pas la cible du Brief Stable");
      expect(html).toContain('data-beta-stable-target="true"');
      expect(html).toContain("Cible du Brief Stable · unité non transmise");
      expect(html).toContain("aucune différence calculée entre eux");
    }
    expect(betaReportSectionsHTML(p,"athlete").decision).not.toContain("data-beta-fit-reference-cards");
    const athlete=betaReportSectionsHTML(p,"athlete").decision;
    expect(athlete).not.toContain("Cible du Brief Stable · unité non transmise");
    expect(athlete).not.toContain(row.reference!);
    expect(betaBriefMarkdown("PRESCRIPTION INCHANGÉE",p,"Fictif")).toContain("cible Brief Stable : 3,7 ; repère Goal Fit : "+row.reference);
    expect(p.hierarchy[0].rank).toBe(1);
    expect(visualSports(p).flatMap(s=>s.pairs).filter(r=>r.label.includes("FTP / masse")&&r.label.includes("Goal Fit"))).toHaveLength(0);
    expect(JSON.stringify(p)).toBe(before);
  });
  it("n'invente aucun repère pour objectif absent ni tableau à unités incompatibles",()=>{
    const p=buildBetaProjection({date,ftp:240},{...ctx});
    expect(fitReferenceCards(p).some(r=>r.id==="ftpkg")).toBe(false);
    const q=buildBetaProjection({date,ftp:240,weight_kg:80},{goal:null,ambition:"",today:SCENARIO_TODAY});
    expect(fitReferenceCards(q)).toHaveLength(0);
  });
  it("ne duplique pas un écart déjà admissible dans les cartes de comparaison suspendue",()=>{
    const s={date,ftp:240,weight_kg:80,field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,240),weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date}}};
    const p=buildBetaProjection(s,ctx);
    expect(p.goalFit.rows.find(r=>r.id==="ftpkg")?.relation).toBe("position_arithmetique");
    expect(fitReferenceCards(p).some(r=>r.id==="ftpkg")).toBe(false);
  });
});

describe("première lecture du coach",()=>{
  it("réutilise les valeurs et statuts exacts de la projection sans créer de score",()=>{
    const p=buildBetaProjection({date:"2026-12-20",ftp:150,weight_kg:54,vma:14.2,css:100},ctx);
    const before=JSON.stringify(p);
    for(const [sport,label] of [["bike","FTP"],["run","VMA"],["swim","CSS"]] as const){
      const row=visualSports(p).find(r=>r.sport===sport)!;
      expect(headlineMetric(row)).toBe(row.metrics.find(m=>m.label===label));
      expect(headlineMetric(row)?.value).not.toBe("—");
    }
    expect(JSON.stringify(p)).toBe(before);
  });
  it("ne complète pas des disciplines hors objectif et ne fabrique pas une mesure absente",()=>{
    const p=buildBetaProjection({date:"2026-12-20",vma:15},{...ctx,goal:"Semi"});
    expect(visualSports(p).map(r=>r.sport)).toEqual(["run"]);
    expect(headlineMetric(visualSports(p)[0])?.value).toBe("15 km/h");
    const q=buildBetaProjection({date:"2026-12-20"},ctx);
    for(const row of visualSports(q)){
      const metric=headlineMetric(row);
      if(metric)expect(["—","Indéterminé"]).toContain(metric.value);
    }
  });
});

describe("Bike Day · une proposition documentée reste indépendante de la référence et des calculs",()=>{
  it("mêmes watts dans la fiche de lecture, les deux PDF coach et la partie B, aucun changement de Goal Fit, rang ou G-Index",()=>{
    const date="2026-12-10",old={critical:285,reserve:18000,status:"confirmed",efforts:[],warnings:[],latestEffortDate:"2026-11-25"};
    const snapshot={date,ftp:275,tte_observed_min:42,weight_kg:75,critical_metrics:{cycling:old},
      field_sources:{ftp:{source:"cp_test",testDate:"2026-11-25"}}};
    const before=buildBetaProjection(snapshot,ctx);
    const candidate={...old,critical:250,status:"estimate",latestEffortDate:date};
    const withProposal={...snapshot,critical_metrics:{cycling:old,cyclingCandidate:candidate,
      bikeDayThresholdReview:{protocol:"tfcl-bike-threshold-review-v1",date,referenceKept:true,proposedFtpW:241,p20:{
        valueW:270,ftpConventionW:256.5,durationSec:1200,measurement:"power",unit:"W",testDate:date,source:"manual"}}}};
    const after=buildBetaProjection(withProposal,ctx);
    expect(after.bikeThresholdReview).toMatchObject({referenceKept:true,referenceCp:285,referenceFtp:275,proposedCp:250,proposedFtp:241,proposedStatus:"estimate",p20:{watts:270,convention:256.5}});
    expect(after.readings).toEqual(before.readings);expect(after.goalFit).toEqual(before.goalFit);expect(after.hierarchy).toEqual(before.hierarchy);
    for(const detail of ["decision","complete"] as const){
      const html=betaReportSectionsHTML(after,"coach",detail).decision;
      expect(html).toContain('data-beta-bike-threshold-review="true"');
      for(const value of ["285 W","275 W","250 W","241 W","270 W","256,5 W"])expect(html).toContain(value);
      expect(html).toContain("non adoptée");
    }
    const athlete=betaReportSectionsHTML(after,"athlete").decision;
    expect(athlete).not.toContain('data-beta-bike-threshold-review');
    const brief=betaBriefMarkdown("BASE_STABLE_INCHANGEE",after,"Fiction");
    expect(brief).toContain("BASE_STABLE_INCHANGEE");
    expect(brief).toContain("CP en attente : 250 W");expect(brief).toContain("FTP proposée : 241 W");
    expect(buildBetaProjection(withProposal,{...ctx,goal:"Semi"}).bikeThresholdReview).toBeNull();
    const invalid=buildBetaProjection({...withProposal,critical_metrics:{cycling:old,cyclingCandidate:candidate,bikeDayThresholdReview:{protocol:"other"}}},ctx);
    expect(invalid.bikeThresholdReview).toBeNull();
  });
});

it("les mêmes valeurs clés précèdent les matrices techniques sur les deux éditions coach et sur le rapport athlète",()=>{
  const p=buildBetaProjection({date:"2026-12-20",ftp:240,vma:15,css:100,weight_kg:80},ctx);
  const marker='data-beta-headline-metrics="true"';
  for(const [audience,detail] of [["coach","decision"],["coach","complete"],["athlete","complete"]] as const){
    const parts=betaReportSectionsHTML(p,audience,detail);
    const html=parts.decision;
    expect(html.match(/data-beta-headline-metrics=/g)).toHaveLength(1);
    expect(html.indexOf(marker)).toBeLessThan(html.indexOf('data-beta-goal-fit-coverage="true"'));
    const headline=html.slice(html.indexOf(marker),html.indexOf("</section>",html.indexOf(marker)));
    for(const v of ["240 W","15 km/h","100 s/100 m"])expect(headline).toContain(v);
    if(audience==="coach"){
      if(detail==="decision") {
        expect(html).not.toContain('data-beta-fit-obstacle-matrix="true"');
        expect(parts.evidence).toContain('data-beta-fit-obstacle-matrix="true"');
      } else expect(html.indexOf(marker)).toBeLessThan(html.indexOf('data-beta-fit-obstacle-matrix="true"'));
      expect(html).toContain("indicateurs non évalués");
    }
    if(audience==="coach"&&detail==="decision")expect(html.indexOf(marker)).toBeLessThan(html.indexOf("Priorités structurées du Brief Stable"));
  }
});

it("le P20 confirmé gardé comme alternative ne relabellise pas une ancienne CP candidate",()=>{
  const date="2026-12-10",old={critical:285,reserve:18000,status:"confirmed",efforts:[],warnings:[],latestEffortDate:"2026-11-25"};
  const snapshot={date,ftp:275,tte_observed_min:42,weight_kg:75,critical_metrics:{cycling:old},field_sources:{ftp:{source:"cp_test",testDate:"2026-11-25"}}};
  const before=buildBetaProjection(snapshot,ctx);
  const p=buildBetaProjection({...snapshot,critical_metrics:{cycling:old,cyclingCandidate:{...old,critical:250,status:"estimate"},
    bikeDayThresholdReview:{protocol:"tfcl-bike-threshold-review-v1",date,selectedOrigin:"test_20min",referenceKept:true,proposedFtpW:257,
      p20:{valueW:270,ftpConventionW:256.5,durationSec:1200,measurement:"power",unit:"W",testDate:date,source:"manual",maximal:true,estimate:false}}}},ctx);
  expect(p.bikeThresholdReview).toMatchObject({referenceKept:true,referenceCp:285,referenceFtp:275,proposedCp:null,proposedFtp:257,p20:{maximal:true}});
  expect(p.readings).toEqual(before.readings);expect(p.goalFit).toEqual(before.goalFit);expect(p.hierarchy).toEqual(before.hierarchy);
  for(const variant of ["decision","complete"] as const){
    const html=betaReportSectionsHTML(p,"coach",variant).decision;
    expect(html).toContain("257 W");expect(html).toContain("Effort maximal mesuré déclaré");expect(html).not.toContain("CP en attente");
  }
  expect(betaBriefMarkdown("STABLE",p,"Fictif")).not.toContain("CP en attente");
});

describe("deux sources de repères sans fausse équivalence",()=>{
  const snapshot={date:"2026-12-20",ftp:240,weight_kg:80};
  it("n'infère pas la cible d’un rang ambigu, absent ou sans valeur",()=>{
    for(const details of [[],[{metric:"Seuil",value:3,target:4,note:null}],[{metric:"FTP/kg",value:3,target:0,note:null}]]){
      const p=buildBetaProjection(snapshot,{...ctx,stableLimiterDetails:details});
      expect(stableFitTarget(p,"ftpkg")).toBeUndefined();
      expect(fitReferenceCards(p).find(r=>r.id==="ftpkg")?.stableTarget).toBeUndefined();
    }
    const duplicate=buildBetaProjection(snapshot,{...ctx,stableHierarchy:["FTP/kg","FTP / masse"],stableLimiterDetails:[{metric:"FTP/kg",value:3,target:4,note:null},{metric:"FTP / masse",value:3,target:4.2,note:null}]});
    expect(stableFitTarget(duplicate,"ftpkg")).toBeUndefined();
  });
  it("l'arithmétique admissible conserve son axe Goal Fit ; la cible Stable n’est pas une troisième barre ni une note athlète",()=>{
    const date="2026-12-20", s={...snapshot,field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,240),weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date}}};
    const p=buildBetaProjection(s,{...ctx,stableLimiterDetails:[{metric:"FTP/kg",value:3,target:3.7,note:null}]});
    const pair=visualSports(p)[0].pairs.find(r=>r.label.includes("Goal Fit"))!;
    expect(pair.first).toBe(3);
    expect(pair.second).toBe(p.goalFit.rows.find(r=>r.id==="ftpkg")!.plot!.reference);
    expect(pair.coachDetail).toContain("Cible du Brief Stable : 3,7");
    expect(betaReportSectionsHTML(p,"coach").decision).toContain("Cible du Brief Stable : 3,7");
    expect(betaReportSectionsHTML(p,"athlete").decision).not.toContain("Cible du Brief Stable : 3,7");
  });
});

describe("G-Index : schéma du calcul sans fonction prescriptive",()=>{
  it("montre les trois entrées minimales et les absences, même sans résultat",()=>{
    const p=buildBetaProjection({date:"2026-12-20",ftp:240,vma:15,weight_kg:80},{...ctx,goal:"703"});
    const before=JSON.stringify(p), sports=visualSports(p), bike=sports.find(s=>s.sport==="bike")!.gIndexFlow!;
    expect(bike.inputs.map(m=>m.label)).toEqual(["FTP","Puissance 30 s","Puissance 5 min"]);
    expect(bike.inputs[0].value).toBe("240 W");
    expect(bike.inputs[0].evidence).toBe("unverified");
    expect(bike.inputs.slice(1).map(m=>m.evidence)).toEqual(["absent","absent"]);
    expect(bike.value).toBe("Indéterminé");
    const run=sports.find(s=>s.sport==="run")!.gIndexFlow!;
    expect(run.inputs.map(m=>m.label)).toEqual(["Sprint 15 s","VMA","Allure seuil"]);
    expect(run.methodLimit).toContain("refaire un test ne corrige pas");
    expect(sports.find(s=>s.sport==="swim")?.gIndexFlow).toBeUndefined();
    const coach=betaReportSectionsHTML(p,"coach","decision").decision;
    expect(coach).toContain('data-beta-gindex-input-flow="true"');
    expect(coach).not.toContain('data-beta-gindex-status="true"');
    expect(coach).toContain('data-beta-gindex-method-limit="true"');
    expect(betaReportSectionsHTML(p,"athlete").decision).not.toContain('data-beta-gindex-input-flow');
    const brief=betaBriefMarkdown("PRESCRIPTION INCHANGÉE",p,"Fictif");
    expect(brief).toContain("Entrées minimales : FTP : 240 W");
    expect(brief).not.toContain("Sortie du lecteur : Indéterminé · Indéterminé");
    expect(JSON.stringify(p)).toBe(before);
  });
  it("absence de bilan : aucune fausse valeur, ni score, ni exigence de nouveau test",()=>{
    const p=buildBetaProjection(null,ctx);
    const flow=gIndexInputFlow(p.readings.find(r=>r.sport==="bike")!.reading.gIndex.native)!;
    expect(flow.inputs.map(x=>[x.value,x.state])).toEqual([["—","Non transmise"],["—","Non transmise"],["—","Non transmise"]]);
    expect(flow.value).toBe("Indéterminé");
    expect(flow.reason).toBe("Aucun bilan enregistré.");
  });
  it("garde une provenance rejetée et les sorties techniques distinctes des données absentes",()=>{
    const p=buildBetaProjection({date:"2026-12-20",ftp:240,p30s_w:430,map5min_w:300,field_sources:{p30s_w:{source:"nolio",nonMaximal:true}}},ctx);
    const flow=visualSports(p).find(r=>r.sport==="bike")!.gIndexFlow!;
    expect(flow.inputs[1].value).toBe("430 W");
    expect(flow.inputs[1].evidence).toBe("excluded");
    expect(flow.inputs[1].state).toContain("Écartée");
    expect(p.hierarchy.filter(r=>r.kind==="gindex").every(r=>r.rank===null)).toBe(true);
  });
});


it("édition décisionnelle : contraintes Goal Fit résumées avant les détails, matrice technique en annexe, entrées G-Index non répétées",()=>{
  const p=buildBetaProjection({date:"2026-12-20",ftp:240,vma:15,weight_kg:80},ctx),before=JSON.stringify(p);
  const short=betaReportSectionsHTML(p,"coach","decision"),decision=short.decision,complete=betaReportSectionsHTML(p,"coach","complete").decision;
  const matrix='data-beta-fit-obstacle-matrix="true"',flow='data-beta-gindex-input-flow="true"',constraints='data-beta-fit-constraint-summary="true"';
  expect(short.evidence).toContain(matrix);
  expect(complete).toContain(matrix);
  expect(decision).not.toContain(matrix);
  expect(decision).toContain(constraints);
  expect(decision.indexOf(constraints)).toBeGreaterThan(decision.indexOf('data-beta-goal-fit-coverage="true"'));
  expect(decision.indexOf(constraints)).toBeLessThan(decision.indexOf(flow));
  expect(decision).not.toContain("Carte des entrées du G-Index");
  expect(complete).toContain("Carte des entrées du G-Index");
  for(const sport of ["bike","run","swim"] as const){
    const n=p.goalFit.rows.filter(r=>r.sport===sport).length;
    if(n){expect(decision).toContain('data-beta-fit-sport="'+sport+'"');expect(decision).toContain(n+" / "+n);}
  }
  expect(decision).toContain("pas un score de forme");expect(decision).toContain("Puissance 30 s");
  expect(JSON.stringify(p)).toBe(before);
});
