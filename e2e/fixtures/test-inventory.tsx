import {useState} from "react";
import {createRoot} from "react-dom/client";
import {CompletedTestsView} from "../../src/components/tests/CompletedTestsView";
import {TestHistoryView} from "../../src/components/tests/TestHistoryView";
import {readTestInventory,type InventoryRecord} from "../../src/lib/diagnostic/testInventory";
import "../../src/index.css";

const row=(id:string,sport:string,raw:unknown,date:string,type="TTE"):InventoryRecord=>({id,athlete_id:"fictif",name:"Fiche "+id,sport,type,raw,date,reliability:0.99});
const inventory=readTestInventory([
 row("archive","run",{tteObserved:38,tfclImpact:[{confidenceBoost:1}],tteCategory:"Excellent"},"2026-12-24"),
 row("ancien","bike",{tte_minutes:35,testDate:"2026-12-02"},"2026-12-23"),
 row("nouveau","bike",{tte_minutes:40,testDate:"2026-12-19"},"2026-12-20"),
 row("cap","run",{tte_minutes:50,testDate:"2026-12-17"},"2026-12-18"),
 row("deux blocs","bike",{day:"2026-12-18",sport:"bike",between:90,target:"200",early:"200",late:"200",hr1:140,hr2:150,rpe1:3,rpe2:5,context:"fictif"},"2026-12-19","tfcl-durability-paired-v1"),
],{athleteId:"fictif",today:"2026-12-31",sportFilter:"all"});
export function Fixture(){
 const [tab,setTab]=useState("history");
 return <main className="mx-auto max-w-5xl space-y-4 p-3 sm:p-6">
 <div role="tablist" aria-label="Tests">{["history","completed"].map(t=><button key={t} role="tab" aria-selected={tab===t} className="rounded border px-3 py-2" onClick={()=>setTab(t)}>{t==="history"?"Historique":"Tests réalisés"}</button>)}</div>
 {tab==="history"?<TestHistoryView inventory={inventory} onShowCompleted={()=>setTab("completed")}/>:<CompletedTestsView inventory={inventory}/>}
 </main>;
}
createRoot(document.getElementById("root")!).render(<Fixture/>);
