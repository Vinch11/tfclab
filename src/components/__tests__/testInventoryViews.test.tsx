import {cleanup,fireEvent,render,screen,within} from "@testing-library/react";
import {afterEach,expect,it,vi} from "vitest";
import {CompletedTestsView} from "@/components/tests/CompletedTestsView";
import {TestHistoryView} from "@/components/tests/TestHistoryView";
import {readTestInventory,type InventoryRecord} from "@/lib/diagnostic/testInventory";

const row=(id:string,sport:string,raw:unknown,date:string,type="TTE"):InventoryRecord=>({id,athlete_id:"fictif",name:"Fiche "+id,sport,type,raw,date,reliability:0.98});
const inventory=readTestInventory([
 row("archive","run",{tteObserved:38,tfclImpact:[{confidenceBoost:1}],tteCategory:"Excellent"},"2026-12-24"),
 row("ancien","bike",{tte_minutes:35,testDate:"2026-12-02"},"2026-12-23"),
 row("nouveau","bike",{tte_minutes:40,testDate:"2026-12-19"},"2026-12-20"),
 row("cap","run",{tte_minutes:50,testDate:"2026-12-17"},"2026-12-18")
],{athleteId:"fictif",today:"2026-12-31",sportFilter:"all"});
afterEach(cleanup);
it("tests réalisés : compte de dates, état de la fiche, valeur brute et aucune calibration inventée",()=>{
 render(<CompletedTestsView inventory={inventory}/>);
 expect(screen.getByTestId("test-inventory-date-coverage")).toHaveTextContent("1 sans date exploitable");
 const archive=screen.getAllByTestId("test-inventory-row").find(r=>r.textContent?.includes("Fiche archive"))!;
 expect(archive).toHaveTextContent("38 min");
 expect(archive).toHaveTextContent("Date d’effort déclarée : Non documentée");
 expect(archive).toHaveTextContent("Enregistrement UTC : 24/12/2026");
 expect(archive).toHaveAttribute("data-state","archive");
 expect(screen.getByTestId("test-inventory")).not.toHaveTextContent(/Boost|calibré|Haute confiance|Excellent/);
});
it("historique : séries séparées, dates réelles dans le bon ordre et aucun point pour l'archive",()=>{
 const open=vi.fn();
 render(<TestHistoryView inventory={inventory} onShowCompleted={open}/>);
 const series=screen.getAllByTestId("test-history-series");
 expect(series).toHaveLength(2);
 const bike=series.find(s=>s.getAttribute("data-sport")==="bike")!;
 expect(within(bike).getAllByTestId("test-history-point").map(p=>p.textContent)).toEqual([expect.stringContaining("02/12/2026"),expect.stringContaining("19/12/2026")]);
 expect(bike).not.toHaveTextContent("50 min");
 expect(screen.getByTestId("test-history")).not.toHaveTextContent("38 min");
 fireEvent.click(screen.getByRole("button",{name:"Voir les fiches enregistrées"}));
 expect(open).toHaveBeenCalledTimes(1);
});
