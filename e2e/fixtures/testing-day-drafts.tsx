import React, {useState} from "react";
import {createRoot} from "react-dom/client";
import {useTestFormPersistence} from "../../src/hooks/useTestFormPersistence";

// Local synthetic fixture only; not a route in the deployed application.
const first="tfcl-e2e-fictif-a",second="tfcl-e2e-fictif-b";
localStorage.setItem(first,JSON.stringify({watts:"620",date:"2026-11-28"}));
localStorage.removeItem(second);
let resolveImport:(()=>void)|undefined;
function Form(){
  const [athlete,setAthlete]=useState(first);
  const [watts,setWatts]=useState("");
  const [date,setDate]=useState("2026-12-31");
  const persistence=useTestFormPersistence(athlete,{
    watts:{value:watts,set:setWatts,default:""},
    date:{value:date,set:setDate,default:"2026-12-31"}
  });
  return <section aria-label="Testing Day fictif">
    <label>Athlète fictif<select value={athlete} onChange={e=>setAthlete(e.target.value)}>
      <option value={first}>Athlète A</option><option value={second}>Athlète B</option>
    </select></label>
    <p><label>Puissance fictive<input value={watts} onChange={e=>setWatts(e.target.value)}/></label></p>
    <p><label>Date fictive<input value={date} onChange={e=>setDate(e.target.value)}/></label></p>
    <button disabled={!persistence.ready} onClick={()=>{resolveImport=()=>{if(persistence.isCurrentScope())setWatts("999")}}}>Début import fictif</button>
    <button onClick={()=>resolveImport?.()}>Fin import fictif</button>
  </section>;
}
createRoot(document.getElementById("root")!).render(<Form/>);
