import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { DossierBetaReading, BetaDashboardOverview, BetaReadingBody } from "@/components/beta/DossierBetaReading";
import { buildBetaProjection } from "@/lib/beta/betaProjection";
import { readTestingDayPair } from "@/lib/beta/testingDayPair";
vi.mock("@/components/beta/VersionSwitch", () => ({ BETA_ROUTE: "/beta", useVersionMode: () => ({ beta: true, setBeta: () => {} }) }));
afterEach(cleanup);
describe("contexte d'ambition sans valeur supposée", () => {
  it("garde la lecture accessible sur les trois surfaces même sans ambition déclarée", () => {
    const props = { athleteId: "fictif", athleteName: "Fictif", goal: "IM", ambition: "", snapshot: null };
    for (const view of ["compass", "reports", "brief"] as const) {
      const rendered = render(<MemoryRouter><DossierBetaReading view={view} {...props} /></MemoryRouter>);
      expect(screen.getByTestId("dossier-beta")).toBeTruthy();
      expect(screen.getByText(/Objectif du profil : Ironman · Ambition : non renseignée ou non reconnue/)).toBeTruthy();
      rendered.unmount();
    }
  });
});

it("rend la même réserve de lecture sur Compass, hiérarchie, rapports et Brief sans jauge de TTE", () => {
  const snapshot = { date: "2026-12-20", source: "bike_track_day", ftp: 270, map5min_w: 310,
    p30s_w: 760, p60s_w: 500, pmax_5s: 1050, tte_observed_min: 38,
    field_sources: { ftp: { source: "cp_test" }, tte_observed_min: { refW: 210, testDate: "2026-12-20" } } };
  const props = { athleteId: "fictif", athleteName: "Fictif", goal: "IM", ambition: "competitor", snapshot, today: "2026-12-30" };
  for (const view of ["compass", "reports", "brief"] as const) {
    const rendered = render(<MemoryRouter><DossierBetaReading view={view} {...props} /></MemoryRouter>);
    expect(screen.getAllByText(/Durée tenue à un autre seuil/).length).toBeGreaterThan(0);
    expect(screen.getByTestId("dossier-beta-rank-piste").textContent).toContain("autre seuil");
    if (view === "compass") {
      const row = within(screen.getByTestId("dossier-beta-bike")).getByTestId("beta-axis-tte");
      expect(row.textContent).toContain("comparaison suspendue");
      expect(row.querySelector('[role="img"]')).toBeNull();
    }
    rendered.unmount();
  }
});

it("rend une seule observation VO₂max non attribuée dans les lectures triathlon et conserve le rang stable",()=>{
  const props={athleteId:"fictif",athleteName:"Fictif",goal:"IM",ambition:"competitor",today:"2026-12-30",
    snapshot:{date:"2026-12-20",source:"bike_track_day",vo2max:55},stableHierarchy:["VO₂max"]};
  for(const view of ["compass","reports","brief"] as const){
    const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
    expect(screen.getAllByTestId("dossier-beta-vo2")).toHaveLength(1);
    expect(screen.getByTestId("dossier-beta-vo2").textContent).toContain("55 ml/kg/min · Valeur enregistrée · discipline non documentée");
    expect(screen.getByTestId("dossier-beta-rank-stable").textContent).toContain("discipline non documentée");
    rendered.unmount();
  }
});

it("rend un même écart Goal Fit conditionnel sur les trois surfaces",()=>{
  const props={athleteId:"fictif",athleteName:"Fictif",goal:"IM",ambition:"competitor",today:"2026-12-30",stableHierarchy:["FTP/kg"],
    snapshot:{date:"2026-12-20",ftp:270,weight_kg:80,field_sources:{ftp:{source:"test_20min",testDate:"2026-12-20",durationSec:1200,measurement:"power",estimate:false,maximal:true,testPowerW:284},
      weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:"2026-12-20"}}}};
  for(const view of ["compass","reports","brief"] as const){
    const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
    const card=screen.getByTestId("goal-fit-ftpkg");
    expect(card.textContent).toContain("3,38 W/kg");
    expect(card.textContent).toContain("4 W/kg");
    expect(card.textContent).toContain("Écart arithmétique");
    expect(screen.getByTestId("dossier-beta-rank-stable").textContent).toContain("Goal Fit");
    rendered.unmount();
  }
});

it("rend avec le même bilan les deux blocs existants sur les trois surfaces sans verdict de Goal Fit",()=>{
 const props={athleteId:"fictif",athleteName:"Fictif",goal:"IM",ambition:"competitor",today:"2026-12-30",stableHierarchy:["Durabilité"],
   snapshot:{date:"2026-12-20"},durabilityTests:[{athlete_id:"fictif",type:"tfcl-durability-paired-v1",sport:"bike",
     raw:{day:"2026-12-15",sport:"bike",between:80,target:"200",early:"200",late:"200",hr1:140,hr2:150,rpe1:3,rpe2:5,context:"Conditions fictives"}}]};
 for(const view of ["compass","reports","brief"] as const){
  const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
  expect(screen.getByTestId("durability-bike").textContent).toContain("+6,7 %");
  expect(screen.getByTestId("durability-run").textContent).not.toContain("+6,7 %");
  const goalFit=screen.getByTestId("goal-fit-durability-bike");
  expect(goalFit.textContent).toContain("Repère descriptif");
  expect(goalFit.textContent).toContain("+6,7 %");
  expect(goalFit.textContent).toContain("Pas de repère applicable");
  expect(goalFit.textContent).not.toContain("Écart arithmétique");
  expect(screen.getByTestId("goal-fit-durability-run").textContent).toContain("Non évalué");
  expect(screen.getByTestId("dossier-beta-rank-stable").textContent).toContain("+6,7 %");
  rendered.unmount();
 }
});

it("montre les mêmes repères CSS et économie existants sur les trois surfaces",()=>{
 const props={athleteId:"fictif",athleteName:"Fictif",goal:"IM",ambition:"competitor",today:"2026-12-30",stableHierarchy:["CSS","Économie CAP"],
   snapshot:{date:"2026-12-20",source:"swim_pool_day",css:90,critical_metrics:{poolDay:{poolMetres:25,t200:170,t400:350}},run_economy_score:62,run_economy_score_source:"measured"}};
 for(const view of ["compass","reports","brief"] as const){
  const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
  expect(screen.getByTestId("beta-native-css").textContent).toContain("90 s/100 m");
  expect(screen.getByTestId("beta-native-css").textContent).toContain("Date du test de CSS absente");
  expect(screen.getByTestId("beta-native-economy").textContent).toContain("62 /100");
  expect(screen.getByTestId("beta-native-economy").textContent).toContain("ne certifie pas une mesure");
  expect(screen.getByTestId("goal-fit-swim").textContent).toContain("Non évalué");
  expect(screen.getByTestId("goal-fit-economy").textContent).toContain("Non évalué");
  expect(screen.getAllByTestId("dossier-beta-rank-stable")).toHaveLength(2);
  if(view==="reports") expect(screen.getByTestId("dossier-beta-reports-note").textContent).not.toContain("dernier chapitre");
  rendered.unmount();
 }
});

it("rend les mêmes ratios mécaniques documentés sans réhabiliter le G-Index technique",()=>{
  const date="2026-10-15";
  const effort=(durationSec:number)=>({source:"manual",measurement:"power",estimate:false,maximal:true,durationSec,testDate:date,unit:"W"});
  const props={athleteId:"fiction",athleteName:"Fictif",goal:"703",ambition:"competitor",today:"2026-10-25",
    stableHierarchy:["FTP/kg"],snapshot:{date,ftp:250,p30s_w:640,p60s_w:465,pmax_5s:900,map5min_w:335,field_sources:{p30s_w:effort(30),p60s_w:effort(60),pmax_5s:effort(5),map5min_w:effort(300),ftp:{...effort(1200),source:"test_20min",testPowerW:263}}}};
  for(const view of ["compass","reports","brief"] as const){
    const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
    const bike=within(screen.getByTestId("dossier-beta-bike"));
    expect(bike.getByTestId("beta-short-power-ratios").textContent).toContain("256 %");
    expect(bike.getByTestId("beta-short-power-ratios").textContent).toContain("186 %");
    expect(bike.getByTestId("beta-gindex").getAttribute("data-status")).toBe("technique");
    expect(within(screen.getByTestId("beta-visual-bike")).getAllByTestId("beta-visual-pair")).toHaveLength(2);
    expect(screen.getByTestId("beta-mechanical-overview").textContent).toContain("Tendance explosive");
    expect(screen.getByTestId("beta-mechanical-overview").textContent).toContain("Piste limitante potentielle");
    expect(screen.getByTestId("dossier-beta-rank-stable").textContent).toContain("FTP/kg");
    rendered.unmount();
  }
});

it("rend le rapport vitesse moyenne sur 15 s / VMA uniquement comme observation mécanique",()=>{
  const date="2026-10-15";
  const props={athleteId:"fiction",athleteName:"Fictif",goal:"Semi",ambition:"competitor",today:"2026-10-25",
    snapshot:{date,vma:17,pace_threshold_sec_per_km:250,sprint_15s_distance:110,
      field_sources:{vma:{source:"vma_test"},pace_threshold_sec_per_km:{source:"test_20min"},sprint_15s_distance:{source:"track_day",protocol:"Sprint 15 s maximal déclaré",durationSec:15,testDate:date,measurement:"distance",estimate:false,maximal:true}},
      critical_metrics:{trackSprints:{date,flying15Metres:110},trackVma:{date,protocol:"6min_20min",metres6:1700,metres20:4800}}}};
  for(const view of ["compass","reports","brief"] as const){
    const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
    const cap=within(screen.getByTestId("dossier-beta-run"));
    expect(cap.getByTestId("beta-sprint-mean-ratio").textContent).toContain("155,3 %");
    expect(cap.getByTestId("beta-sprint-mean-ratio").textContent).toContain("ni ASR, ni G-Index");
    expect(cap.getByTestId("beta-gindex").getAttribute("data-status")).toBe("garde_fou");
    rendered.unmount();
  }
});

it("rend les archives historiques dans la même revue coach sans changer les rangs ni les comparaisons",()=>{
  const props={athleteId:"fiction",athleteName:"Fictif",goal:"703",ambition:"competitor",today:"2026-10-25",
    stableHierarchy:["FTP/kg"],snapshot:{id:"reference",date:"2026-10-15",ftp:250},
    archiveTests:[{id:"sprint-old",athlete_id:"fiction",date:"2026-06-05T15:10:00Z",type:"VLAMAX",sport:"run",
      raw:{category:"CAP_TEST",source:"CAP_TESTING_WEEK",dayKey:"D1",sprint_attempts:[111,116],bestDistance:116}}]};
  for(const view of ["compass","reports","brief"] as const){
    const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
    const review=screen.getByTestId("beta-review-agenda");
    expect(review.textContent).toContain("Sprint 15 s CAP : 1 fiche historique, date d’enregistrement UTC 05/06/2026");
    expect(review.textContent).not.toContain("116");
    expect(screen.getByTestId("dossier-beta-rank-stable").textContent).toContain("FTP/kg");
    expect(screen.getByTestId("goal-fit-gindex-run").textContent).toContain("Non évalué");
    rendered.unmount();
  }
});

it("le tableau de bord, le Compass et les rapports affichent la même hiérarchie sans fabriquer un résultat",()=>{
 const props={athleteId:"fiction",athleteName:"Fictif",goal:"703",ambition:"competitor",today:"2026-10-25",stableHierarchy:["FTP/kg"],snapshot:{id:"ref",date:"2026-10-15",ftp:250}};
 const dashboard=render(<MemoryRouter><BetaDashboardOverview {...props}/></MemoryRouter>);
 const hierarchy=screen.getByTestId("dossier-beta-hierarchy").textContent;
 expect(screen.getByTestId("beta-dashboard-overview").getAttribute("data-snapshot-id")).toBe("ref");
 expect(screen.getByTestId("beta-dashboard-goal-fit").textContent).toContain("aucun indicateur comparable");
 expect(screen.getByTestId("beta-visual-summary").textContent).toContain("250 W");
 expect(screen.queryAllByTestId("beta-visual-pair")).toHaveLength(0);
 dashboard.unmount();
 for(const view of ["compass","reports","brief"] as const){
  const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
  expect(screen.getByTestId("dossier-beta-hierarchy").textContent).toBe(hierarchy);
  rendered.unmount();
 }
});

it("rend la nature de la lecture dans chaque rang, et la priorité en tête, sans reclassement",()=>{
  const props={athleteId:"fictif",athleteName:"Fictif",goal:"IM",ambition:"competitor",today:"2026-12-30",
    snapshot:{date:"2026-12-20",ftp:250,weight_kg:75},stableHierarchy:["FTP/kg","VLamax","FatMax"]};
  for(const view of ["compass","reports","brief"] as const){
    const rendered=render(<MemoryRouter><DossierBetaReading view={view} {...props}/></MemoryRouter>);
    const ranks=screen.getAllByTestId("dossier-beta-rank-stable");
    expect(ranks.map(r=>within(r).getByTestId("beta-rank-review").getAttribute("data-review-state"))).toEqual(["suspendu","distinct","non_couvert"]);
    expect(screen.getByTestId("beta-priority-review")).toHaveTextContent("Comparaison non évaluée");
    expect(ranks[0]).toHaveTextContent("Rang 1");
    expect(ranks[1]).toHaveTextContent("Pas d’équivalence");
    expect(ranks[2]).toHaveTextContent("Non relu par la Bêta");
    rendered.unmount();
  }
});

it("transmet le chrono et les fiches de tenue jusqu'aux vues réelles et recalcule sans changer de bilan",()=>{
  const props={athleteId:"fiction",athleteName:"Fictif",goal:"703",ambition:"competitor",today:"2026-12-30",stableHierarchy:["TTE"],
    snapshot:{date:"2026-12-20",ftp:270,field_sources:{ftp:{source:"test_20min",testDate:"2026-12-01",durationSec:1200,measurement:"power",estimate:false,maximal:true,testPowerW:284}}},
    performanceGoal:{minutes:270,bikeWatts:210},
    holdTests:[{id:"fictif",athlete_id:"fiction",sport:"bike",type:"tfcl-continuous-hold-v1",date:"2026-12-17",
      raw:{protocol:"tfcl-continuous-hold-v1",sport:"bike",day:"2026-12-17",reference:270,referenceDate:"2026-12-01",intensity:280,minutes:42,exhausted:false,comparable:true,conditions:"home-trainer"}}]};
  for(const view of ["compass","reports","brief","dashboard"] as const){
    const jsx=(p:typeof props)=> <MemoryRouter>{view==="dashboard"?<BetaDashboardOverview {...p}/>:<DossierBetaReading view={view} {...p}/>}</MemoryRouter>;
    const rendered=render(jsx(props));
    expect(screen.getByTestId("beta-race-demand")).toHaveTextContent("4 h 30 min 00 s");
    expect(screen.getByTestId("beta-hold-evidence")).toHaveTextContent("≥ 42 min");
    expect(screen.getByTestId("dossier-beta-rank-stable")).toHaveTextContent("≥ 42 min");
    rendered.rerender(jsx({...props,performanceGoal:{minutes:280,bikeWatts:205},holdTests:[]}));
    expect(screen.getByTestId("beta-race-demand")).toHaveTextContent("4 h 40 min 00 s");
    expect(screen.queryByTestId("beta-hold-evidence")).toBeNull();
    rendered.unmount();
  }
});

it("affiche l'écart brut du Brief séparément du Goal Fit dans les quatre vues Bêta",()=>{
  const props={athleteId:"fiction",athleteName:"Fictif",goal:"703",ambition:"competitor",today:"2026-12-30",
    snapshot:{date:"2026-12-20",ftp:240,weight_kg:75},stableHierarchy:["FTP/kg"],
    stableLimiterDetails:[{metric:"FTP/kg",value:3.2,target:3.8,note:null}]};
  for(const view of ["compass","reports","brief","dashboard"] as const){
    const rendered=render(<MemoryRouter>{view==="dashboard"?<BetaDashboardOverview {...props}/>:<DossierBetaReading view={view} {...props}/>}</MemoryRouter>);
    expect(screen.getByTestId("beta-priority-review")).toHaveTextContent("Écart du Brief Stable · indicatif");
    expect(screen.getByTestId("beta-priority-stable-gap")).toHaveTextContent("−0,6 (−15,8 % de la cible Stable)");
    expect(screen.getByTestId("dossier-beta-rank-stable")).toHaveTextContent("Comparaison non évaluée");
    expect(screen.getByTestId("dossier-beta-rank-stable")).toHaveTextContent("Rang 1");
    rendered.unmount();
  }
});

it("oriente vers les bilans existants sans transférer leurs valeurs dans les quatre vues",()=>{
  const props={athleteId:"fiction",athleteName:"Fictif",goal:"703",ambition:"competitor",today:"2026-12-30",
    snapshot:{id:"reference",athlete_id:"fiction",date:"2026-12-20",ftp:240,weight_kg:75},
    comparisonSnapshots:[{id:"old-bike",athlete_id:"fiction",date:"2026-12-12",p30s_w:617,map5min_w:319},
      {id:"old-run",athlete_id:"fiction",date:"2026-12-10",sprint_15s_distance:113},
      {id:"foreign",athlete_id:"different",date:"2026-12-19",sprint_15s_distance:151,vma:18}],
    stableHierarchy:[]};
  for(const view of ["compass","reports","brief","dashboard"] as const){
    const rendered=render(<MemoryRouter>{view==="dashboard"?<BetaDashboardOverview {...props}/>:<DossierBetaReading view={view} {...props}/>}</MemoryRouter>);
    const card=screen.getByTestId("beta-existing-gindex-tests");
    expect(card).toHaveTextContent("12/12/2026");
    expect(card).toHaveTextContent("Puissance 30 s · Puissance 5 min");
    expect(card).toHaveTextContent("10/12/2026");
    expect(card).toHaveTextContent("Sprint 15 s");
    expect(card).not.toHaveTextContent("617");
    expect(card).not.toHaveTextContent("113");
    expect(card).not.toHaveTextContent("19/12/2026");
    expect(screen.getByTestId("beta-mechanical-overview")).toHaveTextContent("Profil non déterminé");
    rendered.unmount();
  }
});

it("rend immédiatement le résultat choisi même si les bilans ne sont pas comparables",()=>{
  const a={id:"old",athlete_id:"fiction",date:"2026-06-30",vma:16,sprint_15s_distance:105,pace_threshold_sec_per_km:260};
  const b={id:"new",athlete_id:"fiction",date:"2026-12-18",vma:17};
  const today="2026-12-30";
  const pair=readTestingDayPair({athleteId:"fiction",firstId:a.id,secondId:b.id,sport:"run"},[a,b],"fiction",today)!;
  expect(pair.delta).toBeNull();
  const projection=buildBetaProjection(b,{goal:"Semi",ambition:"competitor",today},pair);
  render(<MemoryRouter><BetaReadingBody projection={projection} view="compass" athleteName="Fictif"/></MemoryRouter>);
  const result=screen.getByTestId("testing-day-result");
  expect(result.closest("details")).toBeNull();
  expect(result).toHaveTextContent("Écart non évalué");
  expect(result).toHaveTextContent("Signature du bilan avant (30/06/2026)");
  expect(result).toHaveTextContent("Signature du bilan après (18/12/2026)");
});
