import { Bike, Footprints, Waves, ChevronDown, BarChart3, ArrowRight } from "lucide-react";
import { GIndexTrack } from "./CrossReadingPanel";
import { SPORT_LABEL, type BetaProjection } from "@/lib/beta/betaProjection";
import { barWidth,visualSports,type VisualPair } from "@/lib/beta/visualSummary";

const icons={bike:Bike,run:Footprints,swim:Waves};
const fmt=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:2});
const evidenceStyle={retained:"border-sky-600/50 bg-sky-50/50 dark:bg-sky-900/15",excluded:"border-amber-500/60 bg-amber-50/40 dark:bg-amber-900/10",unverified:"border-border bg-card",absent:"border-dashed border-border/80 bg-muted/30"};

function PairChart({pair}:{pair:VisualPair}){
  const max=Math.max(pair.first,pair.second);
  return <figure className="rounded-xl border border-border/70 bg-background/70 p-3" data-testid="beta-visual-pair">
    <figcaption className="mb-2 text-sm font-semibold">{pair.label}</figcaption>
    <div role="img" aria-label={`${pair.firstLabel} ${fmt(pair.first)} ${pair.unit} ; ${pair.secondLabel} ${fmt(pair.second)} ${pair.unit}. Échelle de zéro à ${fmt(max)} ${pair.unit}.`} className="space-y-2">
      {([[pair.firstLabel,pair.first,true],[pair.secondLabel,pair.second,false]] as const).map(([label,v,actual])=><div key={label}>
        <div className="flex justify-between gap-2 text-xs"><span>{label}</span><strong className="tabular-nums">{fmt(v)} {pair.unit}</strong></div>
        <div className="mt-1 h-2.5 rounded-full bg-muted"><div style={{width:`${barWidth(v,max)}%`}} className={actual?"h-full rounded-full bg-sky-600 dark:bg-sky-400":"h-full rounded-full border border-sky-600/70 bg-sky-600/20 dark:border-sky-300"}/></div>
      </div>)}
      <div className="flex justify-between text-[10px] text-muted-foreground"><span>0</span><span>{fmt(max)} {pair.unit}</span></div>
    </div>
    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{pair.detail}</p>
  </figure>;
}

/** First-screen synthesis: numbers before explanation, honest blanks before
 * artificial gauges. Tooltips/details are optional, not a second projection. */
export function BetaVisualSummary({projection}:{projection:BetaProjection}){
  const sports=visualSports(projection);
  const priority=projection.hierarchy.find(r=>r.kind==="stable");
  return <div data-testid="beta-visual-summary" className="space-y-4">
    <div className="grid gap-3 md:grid-cols-[1.4fr_1fr]">
      <div className="rounded-2xl bg-gradient-to-br from-slate-950 to-slate-700 p-4 text-slate-50 shadow-sm">
        <p className="text-[11px] font-medium uppercase tracking-wide text-sky-200">Priorité de référence · Brief Stable</p>
        <div className="mt-2 flex items-center gap-3"><span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full border border-sky-300/50 bg-sky-400/15 text-lg font-semibold">{priority?.rank??"—"}</span><p className="text-lg font-semibold leading-tight">{priority?.label??"Aucun rang transmis"}</p></div>
        {priority?.stableComparison&&<div className="mt-3 grid grid-cols-2 gap-2" data-testid="beta-priority-stable-values"><div className="rounded-lg border border-slate-500/40 bg-white/5 px-3 py-2"><p className="text-[11px] text-slate-300">Valeur Stable</p><p className="text-xl font-semibold tabular-nums">{priority.stableComparison.value==null?"—":fmt(priority.stableComparison.value)}</p></div><div className="rounded-lg border border-slate-500/40 bg-white/5 px-3 py-2"><p className="text-[11px] text-slate-300">Cible Stable</p><p className="text-xl font-semibold tabular-nums">{priority.stableComparison.target==null?"—":fmt(priority.stableComparison.target)}</p></div></div>}
        <p className="mt-2 text-xs text-slate-300">Rang repris sans changement. Valeurs Stable reproduites, non revalidées par la Bêta.</p>
      </div>
      <div className="rounded-2xl border border-border/70 bg-card p-4">
        <p className="flex items-center gap-2 text-xs font-medium text-muted-foreground"><BarChart3 className="size-4 text-primary"/> Goal Fit · comparaison par indicateur</p>
        <p className="mt-2 text-2xl font-semibold tabular-nums">{projection.goalFit.rows.filter(r=>r.relation!=="non_evalue").length}<span className="text-sm font-normal text-muted-foreground"> / {projection.goalFit.rows.length} comparaisons</span></p>
        <p className="mt-1 text-xs text-muted-foreground">Couverture des comparaisons, pas un score de forme ni une probabilité de réussite.</p>
      </div>
    </div>
    {projection.vo2Evidence.length>0&&<div className="rounded-xl border border-border/70 bg-card px-4 py-3"><p className="text-xs font-medium text-muted-foreground">VO₂max · observation commune</p>{projection.vo2Evidence.map(e=><details key={e.label}><summary className="cursor-pointer text-sm font-semibold">{e.label}</summary><p className="text-xs text-muted-foreground">{e.detail}</p></details>)}</div>}
    <div className="grid items-start gap-3 lg:grid-cols-2">
      {sports.map(({sport,metrics,pairs,links})=>{const Icon=icons[sport];const reading=projection.readings.find(r=>r.sport===sport)?.reading;const missing=metrics.filter(m=>m.label!=="G-Index"&&(m.value==="—"||m.value==="Indéterminé"));const visible=metrics.filter(m=>!missing.includes(m));return <section key={sport} className={`min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card ${sport==="swim"?"lg:col-span-2":""}`} data-testid={`beta-visual-${sport}`}>
        <header className="flex items-center gap-2 border-b border-border/60 px-4 py-3"><span className="rounded-lg bg-sky-500/10 p-2 text-sky-700 dark:text-sky-300"><Icon className="size-5" aria-hidden/></span><h4 className="font-semibold">{SPORT_LABEL[sport]}</h4></header>
        <div className={`grid ${visible.length>1?"grid-cols-2":"grid-cols-1"} gap-px bg-border/50`}>
          {visible.map(m=><details key={m.label} className={`group min-w-0 bg-card p-3 ${m.evidence==="excluded"?"border-l-2 border-amber-500/70":""}`}><summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden"><div className="flex items-start justify-between gap-1"><span className="text-xs font-medium text-muted-foreground">{m.label}</span><ChevronDown className="size-3 shrink-0 text-muted-foreground group-open:rotate-180" aria-hidden/></div><p className="mt-1 break-words text-base font-semibold leading-snug tabular-nums">{m.value}</p><p className="mt-1 text-[11px] leading-snug text-muted-foreground">{m.state}</p></summary><p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">{m.detail}</p></details>)}
        </div>
        {missing.length>0&&<details className="border-t border-border/60 px-3 py-2"><summary className="cursor-pointer text-xs text-muted-foreground">{missing.length} {missing.length===1?"repère sans valeur":"repères sans valeur"} · afficher</summary><ul className="mt-2 space-y-1 text-xs text-muted-foreground">{missing.map(m=><li key={m.label}><b>{m.label} :</b> {m.detail}</li>)}</ul></details>}
        {reading?.gIndex.native.value!=null&&<div className="border-t border-border/60 px-3 py-2"><p className="text-xs font-semibold">G-Index · sortie et enveloppe technique</p><GIndexTrack reading={reading}/></div>}
        {sport!=="swim"&&<div className="space-y-2 border-t border-border/60 p-3"><h5 className="flex items-center gap-1.5 text-xs font-semibold"><ArrowRight className="size-3.5 text-primary" aria-hidden/> Relations entre capacités</h5>
          {pairs.length?pairs.map(p=><PairChart key={p.label} pair={p}/>):<p className="rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">Les valeurs du dossier restent visibles. Aucun graphique comparatif admissible en l’état des sources.</p>}
          {links.length>0&&<details open={pairs.length===0?true:undefined} className="rounded-xl bg-muted/45 p-2.5" data-testid="beta-source-map"><summary className="cursor-pointer text-xs font-medium text-muted-foreground">Carte des entrées du G-Index · retenues, écartées ou absentes</summary><div className="mt-2"><div className="grid grid-cols-2 gap-1.5">{links.map(m=><details key={m.label} className={`rounded-md border p-2 ${evidenceStyle[m.evidence??"unverified"]}`} data-evidence={m.evidence}><summary className="cursor-pointer text-xs"><span className="block text-muted-foreground">{m.label}</span><b className="text-base tabular-nums">{m.value}</b><span className="block text-[10px] text-muted-foreground">{m.state}</span></summary><p className="mt-1 text-[11px] text-muted-foreground">{m.detail}</p></details>)}</div><div className="mt-1.5 flex flex-col items-center"><div className="h-3 w-px bg-slate-400"/><div className="rounded-md border border-primary/30 bg-card px-3 py-1 text-xs font-medium">Entrées retenues → G-Index · {reading?.gIndex.statusLabel??"non interprétable"}</div></div></div></details>}</div>}
      </section>})}
    </div>
  </div>;
}
