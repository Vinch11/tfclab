import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ContextType } from "react";
import { MemoryRouter } from "react-router-dom";
import { AuthContext } from "@/contexts/AuthContext";
import { CoachVersionSwitch, VersionModeProvider, useVersionMode } from "@/components/beta/VersionSwitch";
import { DossierBetaReading, type DossierBetaView } from "@/components/beta/DossierBetaReading";
import { syntheticBikePowerEvidence, syntheticFtpEvidence } from "@/lib/beta/scenarios";
import type { PairSnapshot } from "@/lib/beta/testingDayPair";
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select: () => ({ eq: () => ({ maybeSingle: () => Promise.resolve({ data: { role: "STAFF_COACH" }, error: null }) }) }) }) } }));
const mk=(id:string,date:string,high=false):PairSnapshot=>({id,athlete_id:"fiction",date,source:"bike_track_day",ftp:270,map5min_w:310,
  p60s_w:high?500:420,p30s_w:high?760:550,pmax_5s:high?1050:850,
  field_sources:Object.fromEntries(Object.entries({...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,270)}).map(([field,m])=>[field,{...m,protocol:"test fictif "+field,conditions:"Ergomètre fictif A"}]))});
const before=mk("first","2026-08-20"),after=mk("second","2026-12-20",true);
const other={...before,id:"other",athlete_id:"autre"};
const copied=vi.fn();
function Screen({view,athleteId}:{view:DossierBetaView;athleteId:string}){
 const {testingDaySelection}=useVersionMode();
 return <><CoachVersionSwitch/><span data-testid="selection-state">{testingDaySelection?.firstId??"aucune"}</span><DossierBetaReading view={view} athleteId={athleteId} athleteName="Fictif" goal="IM" ambition="competitor" snapshot={athleteId==="fiction"?after:other} comparisonSnapshots={[before,after,other]} today="2026-12-30" stableHierarchy={["FTP/kg"]} onCopyBetaBrief={copied}/></>;
}
const scene=(view:DossierBetaView,athleteId="fiction",account="coach")=><AuthContext.Provider value={{user:{id:account},loading:false} as ContextType<typeof AuthContext>}><MemoryRouter><VersionModeProvider><Screen view={view} athleteId={athleteId}/></VersionModeProvider></MemoryRouter></AuthContext.Provider>;
afterEach(()=>{cleanup();sessionStorage.clear();copied.mockReset()});
describe("choix coach explicite de deux bilans",()=>{
 it("propagation Compass, rapports, Brief et retour stable, sans conserver d'identifiants en stockage",async()=>{
  const v=render(scene("compass"));
  await waitFor(()=>expect(screen.getByRole("button",{name:"Bêta"})).toBeTruthy());
  expect(screen.queryByTestId("testing-day-selector")).toBeNull();
  act(()=>screen.getByRole("button",{name:"Bêta"}).click());
  expect(screen.queryByTestId("testing-day-result")).toBeNull();
  const btn=screen.getByRole("button",{name:"Relire les deux bilans"});
  expect(btn).toBeDisabled();
  fireEvent.change(screen.getByLabelText("Premier bilan"),{target:{value:"first"}});
  fireEvent.change(screen.getByLabelText("Second bilan"),{target:{value:"second"}});
  expect(screen.getByLabelText("Premier bilan").querySelector('option[value="other"]')).toBeNull();
  fireEvent.click(btn);
  const result=screen.getByTestId("testing-day-result").textContent;
  expect(result).toContain("Écart arithmétique");
  expect(screen.getByTestId("dossier-beta").dataset.snapshotId).toBe("second");
  v.rerender(scene("reports"));
  expect(screen.getByTestId("testing-day-result").textContent).toBe(result);
  v.rerender(scene("brief"));
  expect(screen.getByTestId("testing-day-result").textContent).toBe(result);
  fireEvent.click(screen.getByTestId("beta-brief-copy"));
  expect(copied.mock.calls[0][0].testingDayPair.coachLines.join(" ")).toContain("Écart arithmétique");
  expect(Object.values(sessionStorage).join(" ")).not.toMatch(/first|second|fiction/);
  fireEvent.click(screen.getByRole("button",{name:"TFCL 2.1"}));
  expect(screen.queryByTestId("testing-day-result")).toBeNull();
  expect(screen.getByTestId("selection-state")).toHaveTextContent("aucune");
  fireEvent.click(screen.getByRole("button",{name:"Bêta"}));
  expect(screen.queryByTestId("testing-day-result")).toBeNull();
 });
 it("réinitialise le choix à un changement d'athlète et n'en restaure pas l'ancien au retour",async()=>{
  const v=render(scene("compass"));
  await waitFor(()=>expect(screen.getByRole("button",{name:"Bêta"})).toBeTruthy());
  fireEvent.click(screen.getByRole("button",{name:"Bêta"}));
  fireEvent.change(screen.getByLabelText("Premier bilan"),{target:{value:"first"}});
  fireEvent.change(screen.getByLabelText("Second bilan"),{target:{value:"second"}});
  fireEvent.click(screen.getByRole("button",{name:"Relire les deux bilans"}));
  expect(screen.getByTestId("testing-day-result")).toBeTruthy();
  v.rerender(scene("compass","autre"));
  expect(screen.queryByTestId("testing-day-result")).toBeNull();
  expect(screen.getByTestId("selection-state")).toHaveTextContent("aucune");
  v.rerender(scene("compass"));
  expect(screen.queryByTestId("testing-day-result")).toBeNull();
 });
});
