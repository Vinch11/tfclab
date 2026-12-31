import {afterEach,beforeEach,describe,expect,it,vi} from "vitest";
import {cleanup,fireEvent,render,screen,waitFor} from "@testing-library/react";
import {MemoryRouter} from "react-router-dom";
import {BIKE_TTE_FTP} from "@/data/testProtocolsLibrary";
import TestsPage from "../TestsPage";

const mocks=vi.hoisted(()=>{
 const a={id:"fake-a",name:"Athlète A",active_snapshot_id:"fake-bilan"},b={id:"fake-b",name:"Athlète B",active_snapshot_id:"other-bilan"};
 const snapshot={id:a.active_snapshot_id,athlete_id:a.id,date:"2026-12-21",updated_at:"2026-12-21T12:15:00Z",ftp:270,tte_observed_min:34,
   field_sources:{ftp:{source:"test_20min",testDate:"2026-12-10",testPowerW:284,durationSec:1200,measurement:"power",estimate:false,maximal:true},tte_observed_min:{refW:270,testDate:"2026-12-13"}}};
 const chain={select:vi.fn(),eq:vi.fn(),maybeSingle:vi.fn().mockResolvedValue({data:{nolio_id:null}})};
 chain.select.mockReturnValue(chain);chain.eq.mockReturnValue(chain);
 return {a,b,snapshot,selected:a.id,chain,add:vi.fn(),update:vi.fn(),insert:vi.fn(),toast:{success:vi.fn(),error:vi.fn(),warning:vi.fn(),info:vi.fn()}};
});
vi.mock("@/contexts/AthleteContext",()=>({useAthletes:()=>({athletes:[mocks.a,mocks.b],selectedAthleteId:mocks.selected,setSelectedAthleteId:vi.fn()})}));
vi.mock("@/contexts/CloudDataContext",()=>({useCloudDataContext:()=>({tests:[],snapshots:[mocks.snapshot],addTest:mocks.add,updateSnapshot:mocks.update})}));
vi.mock("@/integrations/supabase/client",()=>({supabase:{from:(table:string)=>table==="athletes"?mocks.chain:{insert:mocks.insert},auth:{getUser:()=>Promise.resolve({data:{user:{id:"fake-coach"}}})}}}));
vi.mock("sonner",()=>({toast:mocks.toast}));
vi.mock("@/components/ThemeToggle",()=>({ThemeToggle:()=>null}));
vi.mock("@/components/tests/TestLibraryView",()=>({TestLibraryView:()=>null}));
vi.mock("@/components/tests/CompletedTestsView",()=>({CompletedTestsView:()=>null}));
vi.mock("@/components/tests/TestHistoryView",()=>({TestHistoryView:()=>null}));
vi.mock("@/components/TestSessionsNolioExport",()=>({TestSessionsNolioExport:()=>null}));
vi.mock("@/components/FieldHoldForm",()=>({FieldHoldForm:()=>null}));
vi.mock("@/components/FitImportDialog",()=>({FitImportDialog:()=>null}));
vi.mock("@/components/NolioFitPickerDialog",()=>({NolioFitPickerDialog:()=>null}));

const jsx=()=> <MemoryRouter><TestsPage/></MemoryRouter>;
const next=()=>fireEvent.click(screen.getByRole("button",{name:"Suivant"}));
function fill(actual=274){
 next();
 for(const button of screen.getAllByRole("button").filter(b=>b.hasAttribute("aria-pressed")))fireEvent.click(button);
 next();next();next();
 const values:Record<string,string>={ftp_target:"270",tte_minutes:"42",power_avg:String(actual),hr_start:"140",hr_end:"155"};
 for(const f of BIKE_TTE_FTP.inputFields.filter(f=>f.required))fireEvent.change(document.getElementById(f.key)!,{target:{value:values[f.key]}});
 next();
 fireEvent.change(screen.getByLabelText("Date réelle du test"),{target:{value:"2026-12-20"}});
 fireEvent.change(screen.getByLabelText("Identification / source du test préalable du seuil"),{target:{value:"Fictif"}});
 fireEvent.change(screen.getByLabelText("Date du test préalable du seuil"),{target:{value:"2026-12-10"}});
 for(const name of [/cible chiffrée saisie/,/Effort continu/,/Arrêt par épuisement/])fireEvent.click(screen.getByRole("checkbox",{name}));
}
const save=()=>fireEvent.click(screen.getByRole("button",{name:"Enregistrer le test"}));
describe("Test manuel TTE, formulaire et écriture simulée",()=>{
 beforeEach(()=>{
   vi.setSystemTime(new Date("2026-12-31T12:00:00Z"));history.replaceState(null,"","/diagnostic/tests?protocol=bike_tte_ftp");
   mocks.selected=mocks.a.id;mocks.add.mockReset().mockResolvedValue({id:"fake-test",athlete_id:"fake-a",type:"TTE",sport:"bike"});mocks.update.mockReset().mockResolvedValue(true);mocks.insert.mockReset().mockResolvedValue({error:null});
   Object.values(mocks.toast).forEach(f=>f.mockClear());
 });
 afterEach(()=>{cleanup();vi.useRealTimers();history.replaceState(null,"","/");});
 it("n'écrit le bilan et la calibration qu'après sauvegarde confirmée de la fiche",async()=>{
   render(jsx());fill();save();
   await waitFor(()=>expect(mocks.insert).toHaveBeenCalled());
   expect(mocks.add.mock.calls[0][0]).toBe("fake-a");
   expect(mocks.add.mock.calls[0][6]).toMatchObject({captureProtocol:"tfcl-manual-tte-v1",ftp_target:270,power_avg:274,protocolCapped:false,testDate:"2026-12-20"});
   expect(mocks.update).toHaveBeenCalledWith("fake-bilan",expect.objectContaining({tte_observed_min:42,field_sources:expect.objectContaining({tte_observed_min:expect.objectContaining({testId:"fake-test",testDate:"2026-12-20",actualW:274,refW:270})})}),mocks.snapshot.updated_at);
   expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({validity:"OK",used_in_calibration:true}));
 });
 it("échec de création de fiche : pas d'écriture du bilan, pas de calibration, données de saisie conservées",async()=>{
   mocks.add.mockResolvedValue(null);
   render(jsx());fill();save();
   await waitFor(()=>expect(mocks.toast.error).toHaveBeenCalled());
   expect(mocks.update).not.toHaveBeenCalled();expect(mocks.insert).not.toHaveBeenCalled();
   expect(screen.getByLabelText("Date réelle du test")).toHaveValue("2026-12-20");
 });
 it("moyenne hors du critère du protocole : fiche conservée sans modifier le bilan ni utiliser en calibration",async()=>{
   render(jsx());fill(295);
   expect(screen.getByTestId("manual-tte-review")).toHaveTextContent("hors ±3 %");
   save();
   await waitFor(()=>expect(mocks.insert).toHaveBeenCalled());
   expect(mocks.add).toHaveBeenCalledTimes(1);expect(mocks.update).not.toHaveBeenCalled();
   expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({validity:"CHECK",used_in_calibration:false}));
 });
 it("absence de date réelle : fiche seule, aucune inscription de calibration artificiellement datée",async()=>{
   render(jsx());fill();fireEvent.change(screen.getByLabelText("Date réelle du test"),{target:{value:""}});save();
   await waitFor(()=>expect(mocks.toast.info).toHaveBeenCalled());
   expect(mocks.add).toHaveBeenCalledTimes(1);expect(mocks.update).not.toHaveBeenCalled();expect(mocks.insert).not.toHaveBeenCalled();
 });
 it("conflit de version après sauvegarde de la fiche : pas de calibration marquée OK",async()=>{
   mocks.update.mockResolvedValue(false);render(jsx());fill();save();
   await waitFor(()=>expect(mocks.insert).toHaveBeenCalled());
   expect(mocks.toast.warning).toHaveBeenCalled();
   expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({validity:"CHECK",used_in_calibration:false}));
 });
 it("changement d'athlète : jamais de reprise des champs et confirmations de l'autre",()=>{
   const r=render(jsx());fill();
   mocks.selected=mocks.b.id;r.rerender(jsx());
   expect(screen.queryByLabelText("Date réelle du test")).toBeNull();
   expect(screen.getByRole("button",{name:"Suivant"})).toBeTruthy();
   expect(mocks.add).not.toHaveBeenCalled();
 });
});
