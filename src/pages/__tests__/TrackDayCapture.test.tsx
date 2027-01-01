import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import type {ReactNode} from "react";
import TrackDayPage from "../TrackDayPage";
import {buildBetaProjection} from "@/lib/beta/betaProjection";

const mocks=vi.hoisted(()=>{
  const athlete={id:"synthetic-run",nom:"Fictif",refs:{},active_snapshot_id:null};
  const rows=[
    {item_seconds:15,value:7.333,date_recorded:"2026-11-28",source:"nolio"},
    {item_seconds:360,value:4.7,date_recorded:"2026-11-29",source:"nolio"},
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

vi.mock("@/components/TrackDayModelGuide",()=>({TrackDayModelGuide:()=>null}));
vi.mock("@/components/RunQualitySummary",()=>({RunQualitySummary:()=>null}));

const today="2026-12-10";
const ctx={goal:"Marathon",ambition:"competitor",today};
const entry=(s:Record<string,unknown>,field:string)=>buildBetaProjection(s,ctx).readings.find(r=>r.sport==="run")?.reading.gIndex.native.entries.find(e=>e.field===field);
describe("Track Day · preuves des efforts existants, stockage simulé",()=>{
  beforeEach(()=>{localStorage.clear();localStorage.setItem("tfcl_test_trackday_synthetic-run",JSON.stringify({testDate:today}));mocks.add.mockClear();mocks.update.mockClear();mocks.snapshots.length=0;});
  afterEach(cleanup);
  const sprint=()=>screen.getByPlaceholderText("115");
  const save=()=>fireEvent.click(screen.getByRole("button",{name:"Créer un nouveau bilan"}));
  const selectTimed=()=>fireEvent.change(screen.getByLabelText("Protocole réalisé"),{target:{value:"timed"}});
  const confirm=(label:RegExp)=>fireEvent.click(screen.getByRole("checkbox",{name:label}));
  it("importe une vitesse de record datée, restaure le brouillon, sans qualifier une distance mesurée",async()=>{
    const r=render(<TrackDayPage/>);
    fireEvent.click(screen.getByRole("button",{name:/Importer depuis Nolio/}));
    fireEvent.click(screen.getByRole("button",{name:"Confirmer import fictif"}));
    await waitFor(()=>expect(sprint()).toHaveValue(110));
    expect(screen.getByText(/Record Nolio · 2026-11-28/)).toBeInTheDocument();
    r.unmount();render(<TrackDayPage/>);
    await waitFor(()=>expect(sprint()).toHaveValue(110));
    expect(screen.getByText(/Record Nolio · 2026-11-28/)).toBeInTheDocument();
    save();await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    const s=mocks.add.mock.calls[0][0];
    expect(s).toMatchObject({sprint_15s_distance:110,field_sources:{sprint_15s_distance:{testDate:"2026-11-28",distanceM:110,recordSpeedMps:7.333,recordOrigin:"nolio",measurement:"speed"}}});
    expect(s.field_sources.sprint_15s_distance.maximal).toBeUndefined();
    expect(entry(s,"sprint_15s_distance")).toMatchObject({date:"2026-11-28",provenance:"Record Nolio · distance convertie"});
  });
  it("une déclaration 15 s est liée à la valeur et date et ne survit pas à une modification",async()=>{
    render(<TrackDayPage/>);
    fireEvent.change(sprint(),{target:{value:"110"}});
    const date=screen.getByLabelText("Date réelle de l'effort 15 s");
    const box=screen.getByRole("checkbox",{name:/Je confirme : effort 15 s lancé/});
    expect(box).toBeDisabled();
    fireEvent.change(date,{target:{value:"2026-12-07"}});fireEvent.click(box);expect(box).toBeChecked();
    fireEvent.change(sprint(),{target:{value:"111"}});expect(box).not.toBeChecked();
    fireEvent.change(sprint(),{target:{value:"110"}});
    fireEvent.change(date,{target:{value:"2026-12-07"}});expect(box).not.toBeChecked();
    fireEvent.click(box);save();await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    const s=mocks.add.mock.calls[0][0];
    expect(s).toMatchObject({field_sources:{sprint_15s_distance:{testDate:"2026-12-07",distanceM:110,maximal:true,measurement:"distance"}}});
    expect(entry(s,"sprint_15s_distance")).toMatchObject({date:"2026-12-07",reason:null});
  });
  it("6 min et 20 min à leurs dates propres, avec preuve distincte",async()=>{
    render(<TrackDayPage/>);selectTimed();
    fireEvent.change(screen.getByLabelText("Distance en 6 min (m)"),{target:{value:"1700"}});
    fireEvent.change(screen.getByLabelText("Date réelle de l'effort 6 min"),{target:{value:"2026-12-06"}});
    confirm(/Je confirme : effort 6 min indépendant/);
    fireEvent.change(screen.getByLabelText("Distance en 20 min (m, facultatif)"),{target:{value:"4800"}});
    fireEvent.change(screen.getByLabelText("Date réelle de l'effort 20 min"),{target:{value:"2026-11-25"}});
    confirm(/Je confirme : effort 20 min maximal/);
    // The other effort's fields cannot change this exact declaration.
    expect(screen.getByRole("checkbox",{name:/Je confirme : effort 6 min indépendant/})).toBeChecked();
    save();await waitFor(()=>expect(mocks.add).toHaveBeenCalledTimes(1));
    const s=mocks.add.mock.calls[0][0];
    expect(s).toMatchObject({vma:17,pace_threshold_sec_per_km:250,vo2max:59.5,field_sources:{vma:{testDate:"2026-12-06",maximal:true},pace_threshold_sec_per_km:{testDate:"2026-11-25",maximal:true},vo2max:{testDate:"2026-12-06",source:"estimated",estimate:true}}});
    expect(entry(s,"vma")).toMatchObject({date:"2026-12-06",calculationSource:{kind:"track_6min"}});
    expect(entry(s,"pace_threshold_sec_per_km")).toMatchObject({date:"2026-11-25",calculationSource:{kind:"track_20min"}});
    expect(buildBetaProjection(s,ctx).vo2Evidence[0].calculationSource).toMatchObject({date:"2026-12-06",display:"1700 m / 6 min"});
  });
  it.each(["complete","new"] as const)("sauvegarde %s : conserve la preuve d'un 20 min antérieur et la masse du bilan",async mode=>{
    const old={id:"old",athlete_id:mocks.athlete.id,date:"2026-11-28",source:"track_day",weight_kg:75,pace_threshold_sec_per_km:250,
      field_sources:{weight_kg:{source:"manual",testDate:"2026-11-28",measurement:"mass",unit:"kg"},pace_threshold_sec_per_km:{source:"test_20min",testDate:"2026-11-25"}},
      critical_metrics:{trackVma:{protocol:"6min_20min",date:"2026-11-25",metres6:null,metres20:4800}}};
    mocks.snapshots.push(old);
    render(<TrackDayPage/>);selectTimed();
    fireEvent.change(screen.getByLabelText("Distance en 6 min (m)"),{target:{value:"1700"}});
    fireEvent.change(screen.getByLabelText("Date réelle de l'effort 6 min"),{target:{value:"2026-12-06"}});
    confirm(/Je confirme : effort 6 min indépendant/);
    if(mode==="new")fireEvent.click(screen.getByRole("radio",{name:/Créer un nouveau bilan/}));
    fireEvent.click(screen.getByRole("button",{name:mode==="new"?"Créer un nouveau bilan":/Compléter le bilan du/}));
    const saveMock=mode==="new"?mocks.add:mocks.update;
    await waitFor(()=>expect(saveMock).toHaveBeenCalledTimes(1));
    const s=mode==="new"?saveMock.mock.calls[0][0]:{...old,...saveMock.mock.calls[0][1]};
    expect(s).toMatchObject({weight_kg:75,pace_threshold_sec_per_km:250,vma:17,
      critical_metrics:{trackVma:{metres6:1700,metres6Date:"2026-12-06",metres20:4800,metres20Date:"2026-11-25"}},
      field_sources:{weight_kg:old.field_sources.weight_kg,pace_threshold_sec_per_km:old.field_sources.pace_threshold_sec_per_km}});
    expect(entry(s,"vma")).toMatchObject({date:"2026-12-06",calculationSource:{kind:"track_6min"}});
    expect(entry(s,"pace_threshold_sec_per_km")).toMatchObject({date:"2026-11-25",calculationSource:{kind:"track_20min"}});
  });

});
