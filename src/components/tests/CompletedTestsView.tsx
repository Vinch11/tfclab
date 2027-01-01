/** Test evidence inventory. A recorded test is not a successful calibration. */
import { Bike, Footprints, Waves, ClipboardList, Calendar } from "lucide-react";
import { Card,CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {inventoryDate,inventoryNumber,type TestInventory,type InventoryRow} from "@/lib/diagnostic/testInventory";

const icons={bike:Bike,run:Footprints,swim:Waves,other:ClipboardList};
const styles={structured:"border-sky-600/30 bg-sky-500/10",dated:"border-border bg-muted/50",archive:"border-border bg-muted/30",check:"border-amber-500/50 bg-amber-500/10"};
const monthLabel=(date:string|null)=>date?new Date(date.slice(0,7)+"-01T12:00:00Z").toLocaleDateString("fr-FR",{month:"long",year:"numeric",timeZone:"UTC"}):"Date d’enregistrement non documentée";
function RowCard({r}:{r:InventoryRow}){
  const Icon=icons[r.sport];
  return <Card data-testid="test-inventory-row" data-state={r.state} className="min-w-0">
    <CardContent className="p-3 sm:p-4">
      <div className="flex items-start gap-3">
        <span className="rounded-lg bg-primary/10 p-2 text-primary shrink-0"><Icon className="size-4" aria-hidden/></span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5"><h4 className="text-sm font-semibold break-words">{r.name}</h4><Badge variant="outline">{r.sportLabel}</Badge></div>
          <p className="mt-1 text-xs text-muted-foreground">{r.family}</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            <Badge variant="outline" className={styles[r.state]}>{r.stateLabel}</Badge>
            {r.linked&&<Badge variant="outline" className="border-sky-600/30">Rattachée au bilan affiché</Badge>}
          </div>
          <div className="mt-2 grid grid-cols-1 gap-1 text-xs sm:grid-cols-2">
            <div><span className="text-muted-foreground">Date d’effort déclarée : </span><b>{inventoryDate(r.effortDay)}</b>{!r.effortDay&&r.declaredDay&&<span className="text-muted-foreground"> · {inventoryDate(r.declaredDay)} à vérifier</span>}</div>
            <div><span className="text-muted-foreground">Enregistrement UTC : </span><b>{inventoryDate(r.registration)}</b></div>
          </div>
        </div>
      </div>
      {r.values.length>0&&<div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {r.values.map((v,i)=><div className="min-w-0 rounded-lg bg-muted/50 p-2" key={v.label+i}><p className="text-xs leading-tight text-muted-foreground">{v.label}</p><p className="mt-1 break-all font-semibold tabular-nums">{inventoryNumber(v.value)}{v.unit?" "+v.unit:""}</p></div>)}
      </div>}
      {!!r.detail.length&&<p className="mt-2 text-xs text-muted-foreground leading-relaxed">{r.detail.join(" · ")}</p>}
      {!!r.notes.length&&<details className="mt-2 border-t border-border/60 pt-2"><summary className="cursor-pointer text-xs font-medium">Conditions de lecture</summary><ul className="mt-1 space-y-1 text-xs text-muted-foreground">{r.notes.map((n,i)=><li key={i}>{n}</li>)}</ul></details>}
    </CardContent>
  </Card>;
}
export function CompletedTestsView({inventory}:{inventory:TestInventory}){
  const {rows,counts}=inventory;
  const groups=new Map<string,InventoryRow[]>();
  for(const row of rows){const key=row.registration?.slice(0,7)??"";const list=groups.get(key)??[];list.push(row);groups.set(key,list);}
  if(!rows.length&&!counts.omitted)return <div className="py-12 text-center text-muted-foreground"><ClipboardList className="mx-auto mb-3 size-10 opacity-50"/><p className="font-medium">Aucune fiche enregistrée</p></div>;
  return <div className="space-y-5" data-testid="test-inventory">
    <section className="space-y-2">
      <h3 className="text-base font-semibold">Qualité des informations enregistrées</h3>
      <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
        {([["Fiches",rows.length],["Date d’effort déclarée",counts.dated],["Fiches structurées déclarées",counts.structured],["Lien au bilan identifié",counts.linked]] as const).map(([label,n])=><Card key={label}><CardContent className="p-3"><p className="text-xl font-semibold tabular-nums">{n}</p><p className="text-xs leading-tight text-muted-foreground">{label}</p></CardContent></Card>)}
      </div>
      <div className="rounded-xl border bg-card p-3" data-testid="test-inventory-date-coverage">
        <p className="text-sm font-medium">Couverture des dates d’effort</p>
        {rows.length>0&&<div className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-muted" role="img" aria-label={counts.dated+" datées ; "+counts.undated+" non datées"}>
          <div className="bg-sky-600" style={{width:100*counts.dated/rows.length+"%"}}/><div className="bg-slate-400/40" style={{width:100*counts.undated/rows.length+"%"}}/>
        </div>}
        <div className="mt-2 flex flex-wrap justify-between gap-2 text-xs text-muted-foreground"><span>{counts.dated} avec date déclarée</span><span>{counts.undated} sans date exploitable</span></div>
        <p className="mt-2 text-xs text-muted-foreground">Ces nombres décrivent les fiches ; ni score de confiance, ni preuve d’utilisation en calibration.</p>
      </div>
      {counts.omitted>0&&<p className="text-xs text-muted-foreground">{counts.omitted} fiche(s) sans identifiant unique écartée(s) de l’inventaire.</p>}
    </section>
    {[...groups.entries()].map(([key,list])=><section key={key} className="space-y-2">
      <h3 className="flex items-center gap-2 text-sm font-medium capitalize"><Calendar className="size-4 text-muted-foreground" aria-hidden/>{monthLabel(key||null)} · enregistrements ({list.length})</h3>
      {list.map(r=><RowCard key={r.id} r={r}/>)}
    </section>)}
  </div>;
}
