/** Dated observations only. No line joining unlike tests, no physiological trend. */
import { BarChart3,Bike,Footprints,Waves } from "lucide-react";
import { Card,CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { inventoryDate,inventoryNumber,type InventorySeries,type TestInventory } from "@/lib/diagnostic/testInventory";

const sports={bike:"Vélo",run:"CAP",swim:"Natation",other:"Discipline non documentée"};
const icons={bike:Bike,run:Footprints,swim:Waves,other:BarChart3};
function SeriesCard({series:s}:{series:InventorySeries}){
  const Icon=icons[s.sport],signed=s.unit==="%";
  const extent=s.points.reduce((m,p)=>Math.max(m,Math.abs(p.value)),0);
  const max=extent||1;
  return <Card data-testid="test-history-series" data-sport={s.sport} data-series={s.label} className="min-w-0">
    <CardContent className="p-3 sm:p-4">
      <h4 className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-4 shrink-0 text-primary" aria-hidden/>{sports[s.sport]} · {s.label}</h4>
      <p className="mt-1 text-xs text-muted-foreground">{s.points.length} observation(s) · chaque barre représente une fiche datée distincte</p>
      <div className="mt-3 space-y-3">
        {s.points.map(p=>{
          const width=Math.abs(p.value)/max*(signed?50:100);
          const left=signed?(p.value<0?50-width:50):0;
          return <div key={p.id} data-testid="test-history-point">
            <div className="flex flex-wrap justify-between gap-x-2 gap-y-1 text-xs"><span className="min-w-0 font-medium">{inventoryDate(p.day)} <span className="font-normal text-muted-foreground">· {p.name}</span></span><b className="break-all tabular-nums">{signed&&p.value>0?"+":""}{inventoryNumber(p.value)} {s.unit}</b></div>
            <div className="relative mt-1 h-2.5 rounded-full bg-muted" role="img" aria-label={inventoryNumber(p.value)+" "+s.unit}>
              {signed&&<span className="absolute left-1/2 top-0 h-full w-px bg-foreground/50"/>}
              {p.value===0?<span className="absolute left-1/2 top-0 h-full w-1 rounded-full bg-sky-600"/>:<span className="absolute h-full rounded-full bg-sky-600" style={{left:left+"%",width:width+"%"}}/>}
            </div>
            <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{p.state}{p.detail.length?" · "+p.detail.join(" · "):""}</p>
          </div>;
        })}
        <div className="flex justify-between gap-2 text-[10px] text-muted-foreground"><span>{signed?inventoryNumber(-max):"0"} {s.unit}</span>{signed&&<span>0</span>}<span>{signed?"+":""}{inventoryNumber(max)} {s.unit}</span></div>
      </div>
      <p className="mt-3 border-t border-border/60 pt-2 text-xs text-muted-foreground">Échelle commune par discipline et nature de fiche ; les intensités, protocoles et conditions peuvent différer. Aucun écart de progression déduit.</p>
    </CardContent>
  </Card>;
}
export function TestHistoryView({inventory,onShowCompleted}:{inventory:TestInventory;onShowCompleted:()=>void}){
  const {counts,rows,series}=inventory;
  return <div className="space-y-4" data-testid="test-history">
    <section className="space-y-1">
      <h3 className="text-base font-semibold">Observations datées · historique</h3>
      <p className="text-sm text-muted-foreground">Les graphiques utilisent uniquement la date déclarée de l’effort, pas celle de l’inscription dans TFCL. Vélo et CAP sont séparés ; aucun pourcentage de progression physiologique ni gain de confiance n’est calculé.</p>
    </section>
    {counts.undated>0&&<div className="rounded-xl border bg-card p-3"><p className="text-sm font-medium">{counts.undated} fiche(s) sans date d’effort exploitable</p><p className="mt-1 text-xs text-muted-foreground">Elles restent consultables, mais aucun point n’est placé sur une date d’enregistrement supposée être celle de l’effort.</p><Button variant="link" size="sm" className="h-auto px-0 pt-2" onClick={onShowCompleted}>Voir les fiches enregistrées</Button></div>}
    {!series.length?<Card><CardContent className="py-8 text-center"><BarChart3 className="mx-auto mb-2 size-8 text-muted-foreground"/><p className="text-sm font-medium">Aucune observation datée admissible au graphique</p><p className="mt-1 text-xs text-muted-foreground">{rows.length} fiche(s) enregistrée(s). Aucun résultat inventé.</p></CardContent></Card>:
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">{series.map(s=><SeriesCard key={s.key} series={s}/>)}</div>}
  </div>;
}
