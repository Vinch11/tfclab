import {useState} from "react";
import {Button} from "@/components/ui/button";
import {validTestDate} from "@/lib/testMeasurementReview";
import type {PairSnapshot,PairSport,TestingDaySelection} from "@/lib/beta/testingDayPair";

export function TestingDaySelector({athleteId,snapshots,selection,onSelect}:{athleteId:string;snapshots:readonly PairSnapshot[];selection:TestingDaySelection|null;onSelect:(s:TestingDaySelection|null)=>void}){
  // No default choice or automatic comparison. Only user-selected IDs in memory.
  const initial=selection?.athleteId===athleteId?selection:null;
  const [before,setBefore]=useState(initial?.firstId??"");
  const [after,setAfter]=useState(initial?.secondId??"");
  const [sport,setSport]=useState<PairSport>(initial?.sport??"bike");
  const eligible=snapshots.filter(s=>s.athlete_id===athleteId&&validTestDate(s.date)&&snapshots.filter(other=>other.id===s.id&&other.athlete_id===athleteId).length===1).slice().sort((a,b)=>a.date!.localeCompare(b.date!));
  const options=eligible.map((s,i)=><option value={s.id} key={s.id}>{s.date!.split("-").reverse().join("/")} · Bilan {i+1}</option>);
  const valid=before!==after&&eligible.some(s=>s.id===before)&&eligible.some(s=>s.id===after);
  const input="min-h-11 w-full rounded-lg border border-input bg-background px-2 text-sm";
  return <section data-testid="testing-day-selector" className="rounded-2xl bg-card p-3 space-y-3 print:hidden">
    <h4 className="text-sm font-medium text-foreground">Comparer deux Testing Days</h4>
    <p className="text-xs text-muted-foreground">Choisis deux bilans de cet athlète. Aucun choix automatique ; cette lecture ne change ni le bilan de référence ni le plan.</p>
    {eligible.length<2?<p className="text-xs text-muted-foreground">Moins de deux bilans datés disponibles. Aucun nouveau test exigé.</p>:<>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className="text-xs space-y-1">Premier bilan<select className={input} value={before} onChange={e=>setBefore(e.target.value)} aria-label="Premier bilan"><option value="">Choisir…</option>{options}</select></label>
        <label className="text-xs space-y-1">Second bilan<select className={input} value={after} onChange={e=>setAfter(e.target.value)} aria-label="Second bilan"><option value="">Choisir…</option>{options}</select></label>
      </div>
      <label className="block text-xs space-y-1">Discipline<select className={input} value={sport} onChange={e=>setSport(e.target.value === "run" ? "run" : "bike")} aria-label="Discipline"><option value="bike">Vélo</option><option value="run">Course à pied</option></select></label>
      <div className="flex flex-wrap gap-2">
        <Button type="button" className="min-h-11" disabled={!valid} onClick={()=>onSelect({athleteId,firstId:before,secondId:after,sport})}>Relire les deux bilans</Button>
        {initial&&<Button type="button" variant="ghost" className="min-h-11" onClick={()=>{onSelect(null);setBefore("");setAfter("");}}>Effacer la comparaison</Button>}
      </div>
    </>}
  </section>;
}
