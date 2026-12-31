import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import type {ReactNode} from "react";
import BikeTrackDayPage from "../BikeTrackDayPage";

const mocks=vi.hoisted(()=>{
  const athlete={id:"synthetic-bike",nom:"Fictif",refs:{},active_snapshot_id:null};
  const rows=[
    {item_seconds:720,value:275,date_recorded:"2026-11-28",source:"nolio"},
    {item_seconds:300,value:310.2,date_recorded:"2026-11-28",source:"nolio"},
    {item_seconds:180,value:350,date_recorded:"2026-11-28",source:"nolio"},
    {item_seconds:30,value:620,date_recorded:"2026-11-27",source:"nolio"},
  ];
  const chain={select:vi.fn(),eq:vi.fn(),in:vi.fn(),gte:vi.fn(),lte:vi.fn().mockResolvedValue({data:rows,error:null})};
  for(const name of ["select","eq","in","gte"] as const)chain[name].mockReturnValue(chain);
  return {athlete,chain,add:vi.fn().mockResolvedValue({id:"synthetic-snapshot"}),active:vi.fn().mockResolvedValue(true)};
});
vi.mock("@/contexts/AthleteContext",()=>({useAthletes:()=>({athletes:[mocks.athlete],currentAthlete:mocks.athlete,setSelectedAthleteId:vi.fn()})}));
vi.mock("@/contexts/CloudDataContext",()=>({useCloudDataContext:()=>({addSnapshot:mocks.add,setActiveSnapshot:mocks.active,snapshots:[]})}));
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
  beforeEach(()=>{localStorage.clear();localStorage.setItem("tfcl_test_bikeday_synthetic-bike",JSON.stringify({testDate:"2026-12-10"}));mocks.add.mockClear();});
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
});
