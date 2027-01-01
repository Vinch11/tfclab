import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import type {ReactNode} from "react";
import BikeTrackDayPage from "../BikeTrackDayPage";
import {buildBetaProjection} from "@/lib/beta/betaProjection";

const mocks=vi.hoisted(()=>{
  const athlete={id:"synthetic-bike",nom:"Fictif",refs:{},active_snapshot_id:null};
  const rows=[
    {item_seconds:720,value:275,date_recorded:"2026-11-28",source:"nolio"},
    {item_seconds:300,value:310.2,date_recorded:"2026-11-28",source:"nolio"},
    {item_seconds:180,value:350,date_recorded:"2026-11-28",source:"nolio"},
    {item_seconds:30,value:620,date_recorded:"2026-11-27",source:"nolio"},
    {item_seconds:1200,value:270.2,date_recorded:"2026-11-27",source:"nolio"},
  ];
  const chain={select:vi.fn(),eq:vi.fn(),in:vi.fn(),gte:vi.fn(),lte:vi.fn().mockResolvedValue({data:rows,error:null})};
  for(const name of ["select","eq","in","gte"] as const)chain[name].mockReturnValue(chain);
  return {athlete,chain,snapshots:[] as unknown[],update:vi.fn().mockResolvedValue(true),add:vi.fn().mockResolvedValue({id:"synthetic-snapshot"}),active:vi.fn().mockResolvedValue(true)};
});
vi.mock("@/contexts/AthleteContext",()=>({useAthletes:()=>({athletes:[mocks.athlete],currentAthlete:mocks.athlete,setSelectedAthleteId:vi.fn()})}));
vi.mock("@/contexts/CloudDataContext",()=>({useCloudDataContext:()=>({addSnapshot:mocks.add,updateSnapshot:mocks.update,setActiveSnapshot:mocks.active,snapshots:mocks.snapshots})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:()=>mocks.chain}}));
vi.mock("react-router-dom",()=>({useNavigate:()=>vi.fn()}));
vi.mock("@/components/SidebarLayout",()=>({SidebarLayout:({children}:{children:ReactNode})=><>{children}</>}));
vi.mock("@/components/TestSessionsNolioExport",()=>({TestSessionsNolioExport:()=>null}));
vi.mock("@/components/DayBlockNav",()=>({DayBlockNav:()=>null}));
vi.mock("@/components/DurabilityDayLink",()=>({DurabilityDayLink:()=>null}));
vi.mock("@/components/NolioRestingHrHint",()=>({NolioRestingHrHint:()=>null}));
vi.mock("@/lib/diagnostic/buildDiagnosticProtocolHTML",()=>({openDiagnosticProtocolPrint:vi.fn()}));
vi.mock("@/hooks/useAppLogo",()=>({useAppLogo:()=>({logoUrl:null})}));
vi.mock("@/hooks/use-toast",()=>({toast:vi.fn()}));
vi.mock("@/components/NolioImportPeriodDialog",()=>({NolioImportPeriodDialog:({open,onConfirm}:{open:boolean,onConfirm:(p:{dateFrom:string,dateTo:string,windowMonths:number})=>void})=>open?<button onClick={()=>onConfirm({dateFrom:"2026-11-01",dateTo:"2026-12-10",windowMonths:1})}>Confirmer import fictif</button>:null}));

describe("Bike Day · capture réelle du formulaire, stockage simulé",()=>{
  beforeEach(()=>{localStorage.clear();localStorage.setItem("tfcl_test_bikeday_synthetic-bike",JSON.stringify({testDate:"2026-12-10"}));mocks.add.mockClear();mocks.update.mockClear();mocks.snapshots.length=0;});
  afterEach(cleanup);
  const review=()=>screen.getByRole("checkbox",{name:/Je confirme : trois efforts maximaux mesurés/});
  it("une modification manuelle retire la confirmation, même en revenant aux anciens watts",async()=>{
    render(<BikeTrackDayPage/>);
    const p12=screen.getByPlaceholderText("270"),p5=screen.getByPlaceholderText("350"),p3=screen.getByPlaceholderText("400");
    fireEvent.change(p12,{target:{value:"275"}});
    fireEvent.change(p5,{target:{value:"310"}});
    fireEvent.change(p3,{target:{value:"350"}});
    fireEvent.click(review());expect(review()).toBeChecked();
    fireEvent.change(p5,{target:{value:"311"}});expect(review()).not.toBeChecked();
    fireEvent.change(p5,{target:{value:"310"}});expect(review()).not.toBeChecked();
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    expect(mocks.add.mock.calls[0][0].critical_metrics.cycling.status).toBe("estimate");
  });
  it("une puissance de route calculée reste une estimation et P20 est conservée brute",async()=>{
    render(<BikeTrackDayPage/>);
    const setup=screen.getAllByRole("combobox").find(e=>Array.from((e as HTMLSelectElement).options).some(o=>o.value==="route"))!;
    fireEvent.change(setup,{target:{value:"route"}});
    fireEvent.change(screen.getByPlaceholderText("70"),{target:{value:"75"}});
    fireEvent.change(screen.getAllByPlaceholderText("50")[1],{target:{value:"50"}});
    fireEvent.change(screen.getAllByPlaceholderText("0")[1],{target:{value:"2"}});
    fireEvent.change(screen.getByPlaceholderText("290"),{target:{value:"300"}});
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    const s=mocks.add.mock.calls[0][0];
    expect(s.p30s_w).toBeGreaterThan(0);
    expect(s.field_sources.p30s_w).toMatchObject({source:"estimated",estimate:true,durationSec:30,speedKmh:50,slopePct:2,massKg:75});
    expect(s.ftp).toBe(285);
    expect(s.field_sources.ftp).toMatchObject({source:"test_20min",testPowerW:300,durationSec:1200});
    expect(s.field_sources.ftp.maximal).toBeUndefined();
  });
  it("date importée conservée jusque dans le bilan mocké, sans maximalité inventée",async()=>{
    render(<BikeTrackDayPage/>);
    fireEvent.click(screen.getByRole("button",{name:/Importer depuis Nolio/}));
    fireEvent.click(screen.getByRole("button",{name:"Confirmer import fictif"}));
    await waitFor(()=>expect(screen.getByPlaceholderText("350")).toHaveValue(310));
    expect(review()).not.toBeChecked();
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    const s=mocks.add.mock.calls[0][0];
    expect(s.date).toBe("2026-12-10");
    expect(s.field_sources.p30s_w).toMatchObject({source:"nolio",testDate:"2026-11-27",recordValueW:620});
    expect(s.field_sources.p30s_w.maximal).toBeUndefined();
    expect(s.field_sources.ftp.testDate).toBe("2026-11-28");
    expect(s.critical_metrics.cycling).toMatchObject({status:"estimate",latestEffortDate:"2026-11-28"});
    expect(s.critical_metrics.cycling.efforts.every((e:{source:string,date:string,confirmed:boolean})=>e.source==="nolio"&&e.date==="2026-11-28"&&!e.confirmed)).toBe(true);
  });
  it("conserve le P20 brut lorsque le calcul CP gagne la convention historique",async()=>{
    render(<BikeTrackDayPage/>);
    for(const [placeholder,value] of [["270","275"],["350","310"],["400","350"],["290","270"]]){
      fireEvent.change(screen.getByPlaceholderText(placeholder),{target:{value}});
    }
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    expect(mocks.add.mock.calls[0][0]).toMatchObject({ftp:241,
      critical_metrics:{cycling:{status:"estimate"},bikeDayThresholdReview:{selectedOrigin:"cp_test",proposedFtpW:241,
      p20:{valueW:270,ftpConventionW:256.5,source:"manual",testDate:null,durationSec:1200}}}});
  });
  it("la confirmation des efforts ne vaut pas décision de remplacement ; le coach peut l'exprimer séparément",async()=>{
    mocks.snapshots.push({id:"old",athlete_id:mocks.athlete.id,date:"2026-11-25",source:"bike_track_day",ftp:275,tte_observed_min:42,
      field_sources:{ftp:{source:"cp_test",testDate:"2026-11-25"},tte_observed_min:{refW:275}},
      critical_metrics:{cycling:{critical:285,reserve:18000,status:"confirmed",efforts:[],warnings:[],latestEffortDate:"2026-11-25"}}});
    render(<BikeTrackDayPage/>);
    const p5=screen.getByPlaceholderText("350");
    fireEvent.change(screen.getByPlaceholderText("270"),{target:{value:"275"}});
    fireEvent.change(p5,{target:{value:"310"}});
    fireEvent.change(screen.getByPlaceholderText("400"),{target:{value:"350"}});
    const adopt=()=>screen.getByRole("checkbox",{name:/Adopter cette nouvelle CP/});
    expect(adopt()).toBeDisabled();
    fireEvent.click(review());expect(review()).toBeChecked();
    expect(adopt()).toBeEnabled();expect(adopt()).not.toBeChecked();
    fireEvent.click(adopt());expect(adopt()).toBeChecked();
    fireEvent.change(p5,{target:{value:"311"}});expect(adopt()).not.toBeChecked();
    fireEvent.change(p5,{target:{value:"310"}});
    fireEvent.click(review());expect(adopt()).not.toBeChecked();
    fireEvent.click(screen.getByRole("radio",{name:/Créer un nouveau bilan/}));
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    expect(mocks.add.mock.calls[0][0]).toMatchObject({ftp:275,tte_observed_min:42,critical_metrics:{cycling:{critical:285},cyclingCandidate:{status:"confirmed"},bikeDayThresholdReview:{referenceKept:true}}});
  });

  const reviewP20=()=>screen.getByRole("checkbox",{name:/Je confirme : effort 20 min maximal mesuré/});
  it("transmet une confirmation P20 explicite au lecteur Bêta, sans présumer une mesure directe de FTP",async()=>{
    render(<BikeTrackDayPage/>);
    const p20=screen.getByPlaceholderText("290");
    fireEvent.change(p20,{target:{value:"270"}});
    expect(reviewP20()).toBeDisabled();
    const date=screen.getByLabelText("Date réelle de l'effort 20 min");
    fireEvent.change(date,{target:{value:"2026-12-08"}});
    fireEvent.click(reviewP20());expect(reviewP20()).toBeChecked();
    fireEvent.change(date,{target:{value:"2026-12-09"}});
    expect(reviewP20()).not.toBeChecked();
    fireEvent.change(date,{target:{value:"2026-12-08"}});
    expect(reviewP20()).not.toBeChecked();
    fireEvent.click(reviewP20());expect(reviewP20()).toBeChecked();
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    const s=mocks.add.mock.calls[0][0];
    expect(s).toMatchObject({ftp:257,field_sources:{ftp:{source:"test_20min",testDate:"2026-12-08",testPowerW:270,maximal:true,estimate:false}},
      critical_metrics:{bikeDayThresholdReview:{p20:{valueW:270,testDate:"2026-12-08",maximal:true,estimate:false}}}});
    const ctx={goal:"703",ambition:"competitor",today:"2026-12-10",age:50};
    // La masse documentée est un prérequis indépendant du test P20.
    const snapshot={...s,weight_kg:75,field_sources:{...s.field_sources,weight_kg:{source:"manual",measurement:"mass",unit:"kg",testDate:"2026-12-08",estimate:false}}};
    const p=buildBetaProjection(snapshot,ctx);
    expect(p.readings.find(r=>r.sport==="bike")?.reading.gIndex.native.entries.find(e=>e.field==="ftp")).toMatchObject({date:"2026-12-08",calculated:true,calculationSource:{kind:"bike_20min"}});
    expect(p.goalFit.rows.find(r=>r.id==="ftpkg")?.relation).toBe("position_arithmetique");
    const unconfirmed=buildBetaProjection({...snapshot,field_sources:{...snapshot.field_sources,ftp:{...snapshot.field_sources.ftp,maximal:undefined,estimate:undefined}}},ctx);
    expect(unconfirmed.goalFit.rows.find(r=>r.id==="ftpkg")?.relation).toBe("non_evalue");
    expect(p.bikeThresholdReview?.p20?.maximal).toBe(true);
  });
  it("un P20 importé est non confirmé et une réimportation retire même une déclaration explicite",async()=>{
    render(<BikeTrackDayPage/>);
    const importRecords=async()=>{
      fireEvent.click(screen.getByRole("button",{name:/Importer depuis Nolio/}));
      fireEvent.click(screen.getByRole("button",{name:"Confirmer import fictif"}));
      await waitFor(()=>expect(screen.getByPlaceholderText("290")).toHaveValue(270));
    };
    await importRecords();
    expect(reviewP20()).not.toBeChecked();
    expect(screen.queryByLabelText("Date réelle de l'effort 20 min")).toBeNull();
    fireEvent.click(reviewP20());expect(reviewP20()).toBeChecked();
    await importRecords();
    await waitFor(()=>expect(reviewP20()).not.toBeChecked());
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    const s=mocks.add.mock.calls[0][0];
    expect(s.critical_metrics.bikeDayThresholdReview.p20).toMatchObject({valueW:270,recordValueW:270.2,testDate:"2026-11-27",source:"nolio"});
    expect(s.critical_metrics.bikeDayThresholdReview.p20).not.toHaveProperty("maximal");
  });

  it("sans nouvel ajustement CP, le formulaire annonce la référence conservée et sauvegarde le P20 séparément en mode compléter",async()=>{
    mocks.snapshots.push({id:"old",athlete_id:mocks.athlete.id,date:"2026-11-25",source:"bike_track_day",ftp:275,tte_observed_min:42,
      field_sources:{ftp:{source:"cp_test",testDate:"2026-11-25"},tte_observed_min:{refW:275,testDate:"2026-11-26"}},
      critical_metrics:{cycling:{critical:285,reserve:18000,status:"confirmed",efforts:[],warnings:[],latestEffortDate:"2026-11-25"}}});
    render(<BikeTrackDayPage/>);
    fireEvent.change(screen.getByPlaceholderText("290"),{target:{value:"270"}});
    fireEvent.change(screen.getByLabelText("Date réelle de l'effort 20 min"),{target:{value:"2026-12-08"}});
    fireEvent.click(reviewP20());
    expect(screen.getByTestId("bike-reference-review")).toHaveTextContent("Référence actuelle conservée");
    fireEvent.click(screen.getByRole("button",{name:/Compléter le bilan/}));
    await waitFor(()=>expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(mocks.add).not.toHaveBeenCalled();
    const [id,s]=mocks.update.mock.calls[0];
    expect(id).toBe("old");
    expect(s).toMatchObject({ftp:275,tte_observed_min:42,field_sources:{ftp:{source:"cp_test",testDate:"2026-11-25"}},
      critical_metrics:{cycling:{critical:285},bikeDayThresholdReview:{referenceKept:true,selectedOrigin:"test_20min",proposedFtpW:257,p20:{maximal:true,testDate:"2026-12-08"}}}});
  });

  const powerReview=(label:string)=>screen.getByRole("checkbox",{name:new RegExp("Je confirme : "+label+" maximal mesuré")});
  it("confirme séparément les quatre efforts réellement mesurés et rejoue le G-Index sans modifier la valeur numérique de l'estimateur",async()=>{
    render(<BikeTrackDayPage/>);
    const p5s=screen.getByLabelText("Meilleure puissance sur 5 s, si enregistrée (W)");
    for(const [input,value] of [[p5s,"1050"],[screen.getByPlaceholderText("800"),"760"],[screen.getByPlaceholderText("500"),"500"],[screen.getByPlaceholderText("350"),"310"]] as const){
      fireEvent.change(input,{target:{value}});
    }
    for(const label of ["5 s","30 s","60 s","5 min"]){
      expect(powerReview(label)).toBeDisabled();
      fireEvent.change(screen.getByLabelText("Date réelle de l'effort "+label),{target:{value:"2026-12-08"}});
      fireEvent.click(powerReview(label));expect(powerReview(label)).toBeChecked();
    }
    fireEvent.change(screen.getByLabelText("Date réelle de l'effort 30 s"),{target:{value:"2026-12-09"}});
    expect(powerReview("30 s")).not.toBeChecked();
    expect(powerReview("60 s")).toBeChecked();
    fireEvent.change(screen.getByLabelText("Date réelle de l'effort 30 s"),{target:{value:"2026-12-08"}});
    expect(powerReview("30 s")).not.toBeChecked();
    fireEvent.click(powerReview("30 s"));
    fireEvent.change(screen.getByPlaceholderText("290"),{target:{value:"284"}});
    fireEvent.change(screen.getByLabelText("Date réelle de l'effort 20 min"),{target:{value:"2026-12-08"}});
    fireEvent.click(reviewP20());
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    const s=mocks.add.mock.calls[0][0];
    const fields=[["pmax_5s",5,1050],["p30s_w",30,760],["p60s_w",60,500],["map5min_w",300,310]] as const;
    for(const [field,durationSec,valueW] of fields)expect(s.field_sources[field]).toMatchObject({captureProtocol:"tfcl-bike-power-v1",valueW,durationSec,testDate:"2026-12-08",maximal:true,estimate:false});
    const ctx={goal:"703",ambition:"competitor",today:"2026-12-10",age:50};
    const g=buildBetaProjection(s,ctx).readings.find(r=>r.sport==="bike")!.reading.gIndex.native;
    expect(g.status).toBe("rejeu_strict");
    const noDeclaration={...s,field_sources:{ftp:s.field_sources.ftp}};
    const technical=buildBetaProjection(noDeclaration,ctx).readings.find(r=>r.sport==="bike")!.reading.gIndex.native;
    expect(technical.status).toBe("technique");expect(technical.value).toBe(g.value);
  });
  it("un changement de watts, un changement de setup et une réimportation retirent les preuves, jamais les records bruts",async()=>{
    render(<BikeTrackDayPage/>);
    const importRecords=async()=>{
      fireEvent.click(screen.getByRole("button",{name:/Importer depuis Nolio/}));
      fireEvent.click(screen.getByRole("button",{name:"Confirmer import fictif"}));
      await waitFor(()=>expect(screen.getByPlaceholderText("800")).toHaveValue(620));
    };
    await importRecords();
    expect(powerReview("30 s")).not.toBeChecked();
    fireEvent.click(powerReview("30 s"));expect(powerReview("30 s")).toBeChecked();
    fireEvent.change(screen.getByPlaceholderText("800"),{target:{value:"621"}});
    fireEvent.change(screen.getByPlaceholderText("800"),{target:{value:"620"}});
    expect(powerReview("30 s")).not.toBeChecked();
    await importRecords();fireEvent.click(powerReview("30 s"));expect(powerReview("30 s")).toBeChecked();
    const setup=screen.getAllByRole("combobox").find(e=>Array.from((e as HTMLSelectElement).options).some(o=>o.value==="route"))!;
    fireEvent.change(setup,{target:{value:"route"}});
    expect(screen.queryByRole("checkbox",{name:/Je confirme : 30 s maximal mesuré/})).toBeNull();
    fireEvent.change(setup,{target:{value:"ht"}});
    expect(powerReview("30 s")).not.toBeChecked();
    fireEvent.click(powerReview("30 s"));expect(powerReview("30 s")).toBeChecked();
    await importRecords();await waitFor(()=>expect(powerReview("30 s")).not.toBeChecked());
    fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
    await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    expect(mocks.add.mock.calls[0][0].field_sources.p30s_w).toMatchObject({recordValueW:620,testDate:"2026-11-27",source:"nolio"});
    expect(mocks.add.mock.calls[0][0].field_sources.p30s_w).not.toHaveProperty("maximal");
  });
  it.each(["complete","new","new-campaign"] as const)("la masse automatique reste attachée à sa preuve et date de mesure : %s",async(mode)=>{
    const mass={captureProtocol:"tfcl-mass-v1",source:"manual",measurement:"mass",unit:"kg",estimate:false,confirmed:true,value:75,testDate:mode==="new-campaign"?"2026-09-09":"2026-11-24"};
    mocks.snapshots.push({id:"old",athlete_id:mocks.athlete.id,date:mode==="new-campaign"?"2026-09-10":"2026-11-25",source:"manual",weight_kg:75,field_sources:{weight_kg:mass}});
    render(<BikeTrackDayPage/>);
    fireEvent.change(screen.getByPlaceholderText("290"),{target:{value:"284"}});
    if(mode==="new")fireEvent.click(screen.getByRole("radio",{name:/Créer un nouveau bilan/}));
    const button=mode==="complete"?screen.getByRole("button",{name:/Compléter le bilan/}):screen.getByRole("button",{name:"Créer un nouveau bilan"});
    fireEvent.click(button);
    const save=mode==="complete"?mocks.update:mocks.add;await waitFor(()=>expect(save).toHaveBeenCalledTimes(1));
    const s=mode==="complete"?save.mock.calls[0][1]:save.mock.calls[0][0];
    expect(s).toMatchObject({weight_kg:75,field_sources:{weight_kg:mass}});
  });

});
