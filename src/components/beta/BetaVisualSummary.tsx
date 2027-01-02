import {bikeThresholdReviewRows,bikeThresholdReviewNote,type BikeThresholdReviewReading} from "@/lib/beta/bikeThresholdReview";
import {holdDisplay,HOLD_LIMIT,type HoldEvidence} from "@/lib/beta/holdEvidence";
import {durationLabel,type RaceDemand} from "@/lib/beta/raceDemand";
import { REVIEW_STATES } from "@/lib/beta/limiterReview";
import { Bike, Footprints, Waves, ChevronDown, BarChart3, ArrowRight } from "lucide-react";
import { GIndexTrack } from "./CrossReadingPanel";
import { SPORT_LABEL, type BetaProjection } from "@/lib/beta/betaProjection";
import { barWidth,visualSports,signedBar,signedPct,fitStates,fitMatrix,fitReferenceCards,headlineMetric,FIT_REFERENCE_NOTE,FIT_STABLE_REFERENCE_NOTE,FIT_MATRIX_COLUMNS,FIT_MATRIX_NOTE,BEST20_CAPTION,GINDEX_FLOW_NOTE,type GIndexInputFlow,type Best20Visual,type VisualPair,type VisualMetric,type SharedInputVisual,type VisualSport } from "@/lib/beta/visualSummary";

const icons={bike:Bike,run:Footprints,swim:Waves};
const fmt=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:2});
const evidenceStyle={retained:"border-sky-600/50 bg-sky-50/50 dark:bg-sky-900/15",excluded:"border-amber-500/60 bg-amber-50/40 dark:bg-amber-900/10",unverified:"border-border bg-card",absent:"border-dashed border-border/80 bg-muted/30"};
const fitStyle={position_arithmetique:"bg-sky-600 dark:bg-sky-400",position_experimentale:"bg-violet-500 dark:bg-violet-400",repere_descriptif:"bg-teal-500 dark:bg-teal-400",non_evalue:"bg-slate-400/40 dark:bg-slate-500/50"};

const raceColors={swim:"bg-sky-400",bike:"bg-sky-700",run:"bg-teal-500",remainder:"bg-slate-400"};
function RaceDemandCard({d}:{d:RaceDemand}){
  return <section className="min-w-0 rounded-2xl border border-border/80 bg-card p-4" data-testid="beta-race-demand" data-status={d.status}>
    <h4 className="text-sm font-semibold">Chrono cible du profil</h4>
    {d.target?<p className="mt-1 text-2xl font-semibold tabular-nums">{d.target}</p>:<p className="mt-1 text-sm text-muted-foreground">{d.lines[0]}</p>}
    {d.parts.length>0&&d.totalMinutes!=null&&<div className="mt-3" data-testid="beta-race-splits">
      <div className="flex h-3 overflow-hidden rounded-full bg-muted" aria-hidden>{d.parts.map(p=><span key={p.kind} className={raceColors[p.kind]} style={{width:100*p.minutes/d.totalMinutes!+"%"}}/>)}</div>
      <div className="mt-2 grid grid-cols-2 gap-2">{d.parts.map(p=><div key={p.kind} className="min-w-0 text-xs"><span className="flex items-center gap-1.5 text-muted-foreground"><span aria-hidden className={`size-2 shrink-0 rounded-sm ${raceColors[p.kind]}`}/>{p.label}</span><b className="block tabular-nums">{durationLabel(p.minutes*60)}</b></div>)}</div>
    </div>}
    {d.family==="triathlon"&&d.target&&!d.parts.length&&<p className="mt-2 text-xs text-muted-foreground">Aucun split déclaré : aucune allure déduite du chrono global.</p>}
    {d.recordSeconds!=null&&d.totalMinutes!=null&&<div className="mt-3 space-y-1.5" data-testid="beta-road-chrono-bars">
      {([["Chrono enregistré",d.recordSeconds,"bg-slate-400"],["Chrono cible",d.totalMinutes*60,"bg-sky-600"]] as const).map(([label,seconds,color])=><div key={label}><div className="flex flex-wrap justify-between gap-1 text-xs"><span>{label}</span><b className="tabular-nums">{durationLabel(seconds)}</b></div><div className="mt-1 h-2 rounded-full bg-muted" aria-hidden><div className={`h-full rounded-full ${color}`} style={{width:100*seconds/Math.max(d.recordSeconds!,d.totalMinutes!*60)+"%"}}/></div></div>)}
      <p className="text-[11px] text-muted-foreground">Même distance · durée, échelle commune à partir de zéro</p>
    </div>}
    {(d.pace||d.bikeWatts||d.recorded)&&<div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
      {d.pace&&<div className="rounded-lg bg-muted/50 p-2"><p className="text-xs text-muted-foreground">{d.family==="triathlon"?"Allure du split CAP déclaré":"Allure cible"}</p><p className="font-semibold tabular-nums">{d.pace} · {fmt(d.speed!)} km/h</p>{d.vmaFraction!=null&&<p className="text-xs text-muted-foreground">{fmt(d.vmaFraction)} % de la VMA documentée · à frais</p>}</div>}
      {d.recorded&&<div className="rounded-lg bg-muted/50 p-2"><p className="text-xs text-muted-foreground">Chrono enregistré · même distance</p><p className="font-semibold tabular-nums">{d.recorded}</p>{d.recordGap&&<p className="text-xs text-muted-foreground">{d.recordGap}</p>}</div>}
      {d.bikeWatts!=null&&<div className="rounded-lg bg-muted/50 p-2"><p className="text-xs text-muted-foreground">Puissance vélo envisagée</p><p className="font-semibold tabular-nums">{fmt(d.bikeWatts)} W</p></div>}
    </div>}
    <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{d.note}</p>
    {d.lines.length>2&&<details className="mt-2 border-t border-border/60 pt-2"><summary className="cursor-pointer text-xs font-medium">Conditions de lecture</summary><ul className="mt-1 space-y-1 text-xs text-muted-foreground">{d.lines.slice(1,-1).map(l=><li key={l}>{l}</li>)}</ul></details>}
  </section>;
}
function HoldEvidenceCard({h}:{h:HoldEvidence}){
  return <section className="min-w-0 rounded-2xl border border-border/80 bg-card p-4" data-testid="beta-hold-evidence">
    <h4 className="text-sm font-semibold">Tenue au seuil · {SPORT_LABEL[h.sport]}</h4><p className="mt-1 text-xs text-muted-foreground">{h.reference}</p>
    {h.windows.map(w=><div key={w.label} className="mt-3 border-t border-border/60 pt-2" data-status={w.status}>
      <p className="text-xs font-medium">{w.label} · {holdDisplay(w)}</p>
      {w.status!=="non_evalue"&&<div className="mt-2 grid grid-cols-2 gap-2">{([["Borne inférieure déclarée",w.low,"≥"],["Borne supérieure déclarée",w.high,"≤"]] as const).map(([label,v,op])=><div key={label} className="min-w-0 rounded-lg border border-border/60 bg-muted/40 p-2"><p className="text-xs text-muted-foreground">{label}</p><p className="font-semibold tabular-nums">{v==null?"—":op+" "+fmt(v)+" min"}</p></div>)}</div>}
      <p className="mt-2 text-xs text-muted-foreground">{w.note}{w.excluded?" · "+w.excluded+" fiche(s) écartée(s).":""}</p>
    </div>)}
    {h.unattached>0&&<p className="mt-2 text-xs">{h.unattached} fiche(s) non rattachable(s).</p>}
    <p className="mt-2 text-xs text-muted-foreground">{HOLD_LIMIT}</p>
  </section>;
}
function GoalFitCoverage({projection}:{projection:BetaProjection}){
  const states=fitStates(projection), total=projection.goalFit.rows.length, matrix=fitMatrix(projection), references=fitReferenceCards(projection);
  return <section className="rounded-2xl border border-border/70 bg-card p-4" data-testid="beta-goal-fit-coverage">
    <h4 className="flex items-center gap-2 text-sm font-semibold"><BarChart3 className="size-4 text-primary"/> Goal Fit · nature des lectures</h4>
    {total>0&&states.every(s=>s.relation==="non_evalue"||s.count===0)?<p className="mt-2 text-sm font-medium" data-testid="beta-fit-unassessed">{total} indicateurs non évalués</p>:<>
      {total>0&&<div role="img" aria-label={states.map(s=>`${s.label} : ${s.count}`).join(" ; ")} className="mt-2 flex h-2.5 overflow-hidden rounded-full bg-muted">
        {states.filter(s=>s.count).map(s=><div key={s.relation} style={{width:`${100*s.count/total}%`}} className={fitStyle[s.relation]}/>)}</div>}
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1">{states.filter(s=>s.count>0).map(s=><div key={s.relation} className="flex items-center gap-1.5"><span aria-hidden className={`size-2 shrink-0 rounded-sm ${fitStyle[s.relation]}`}/><span className="text-[11px] leading-tight text-muted-foreground">{s.label}</span><b className="text-sm tabular-nums">{s.count}</b></div>)}</div>
      {!total&&<p className="mt-2 text-xs text-muted-foreground">Aucun indicateur transmis.</p>}
    </>}
    <p className="mt-1.5 text-xs text-muted-foreground">Répartition des lectures, pas un score de forme. « Non évalué » ne signifie pas un déficit.</p>
    {references.length>0&&<div className="mt-3 border-t border-border/60 pt-3" data-testid="beta-fit-reference-cards">
      <h5 className="text-sm font-semibold">Valeurs enregistrées et repères disponibles</h5>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{FIT_REFERENCE_NOTE}</p>
      <div className={`mt-2 grid gap-2 ${references.length>1?"lg:grid-cols-2":""}`}>{references.map(r=><section key={r.id} className="min-w-0 rounded-xl border border-border/60 p-2.5" data-testid={`beta-fit-reference-${r.id}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-1"><span className="font-medium text-xs">{SPORT_LABEL[r.sport]} · {r.label}</span><span className="rounded border border-amber-500/45 px-1.5 py-0.5 text-xs font-medium text-foreground">Non évalué</span></div>
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          <div className="min-w-0 rounded-md bg-primary/5 p-2"><span className="block text-xs text-muted-foreground">Bilan enregistré</span><strong className="mt-1 block break-words text-sm tabular-nums">{r.recorded}</strong></div>
          <div className="min-w-0 rounded-md border border-dashed border-border p-2"><span className="block text-xs text-muted-foreground">Repère Goal Fit</span><strong className="mt-1 block break-words text-sm tabular-nums">{r.reference}</strong></div>
        </div>
        {r.stableTarget!==undefined&&<div className="mt-1.5 min-w-0 rounded-md border border-border p-2" data-testid={`beta-stable-target-${r.id}`}><span className="block text-xs text-muted-foreground">Cible du Brief Stable · unité non transmise</span><strong className="mt-1 block break-words text-sm tabular-nums">{r.stableTarget}</strong><p className="mt-1 text-xs leading-relaxed text-muted-foreground">{FIT_STABLE_REFERENCE_NOTE}</p></div>}
      </section>)}</div>
    </div>}
    <details className="group mt-3 border-t border-border/60 pt-3" data-testid="beta-fit-obstacle-disclosure">
      <summary className="flex cursor-pointer items-center justify-between gap-2 list-none text-sm font-semibold [&::-webkit-details-marker]:hidden">Pourquoi la comparaison est limitée <ChevronDown className="size-4 shrink-0 text-muted-foreground group-open:rotate-180" aria-hidden/></summary>
      <div data-testid="beta-fit-obstacle-matrix" className="mt-2">
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">{FIT_MATRIX_NOTE}</p>
      <div className="mt-2 space-y-3">{(["bike","run","swim"] as const).map(sport=>{
        const rows=matrix.filter(r=>r.sport===sport);
        if(!rows.length)return null;
        return <section key={sport} className="min-w-0 rounded-xl border border-border/60 p-2" aria-label={SPORT_LABEL[sport]}>
          <div className="grid grid-cols-[minmax(0,1.7fr)_repeat(3,minmax(0,0.8fr))] items-center gap-1 border-b border-border/60 pb-1.5 text-[10px] font-medium text-muted-foreground">
            <span className="text-foreground">{SPORT_LABEL[sport]}</span>{FIT_MATRIX_COLUMNS.map(c=><span key={c.kind} className="text-center break-words">{c.label}</span>)}
          </div>
          {rows.map(r=><details key={r.id} className="border-b border-border/40 last:border-0" data-testid={`beta-fit-obstacle-${r.id}`}>
            <summary className="grid cursor-pointer grid-cols-[minmax(0,1.7fr)_repeat(3,minmax(0,0.8fr))] items-center gap-1 py-2 text-[10px]">
              <span className="min-w-0 break-words"><span className="block font-medium text-xs">{r.label}</span><span className="block font-semibold tabular-nums">{r.display}</span><span className="block text-muted-foreground">{r.relation}</span></span>
              {r.cells.map(c=><span key={c.kind} data-obstacle-kind={c.kind} data-present={!!c.mark} aria-label={c.mark?c.label:"Aucune limite de cette nature signalée"} className={`rounded px-0.5 py-1 text-center break-words leading-tight ${!c.mark?"text-muted-foreground/60":c.kind==="evidence"?"bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200":c.kind==="context"?"bg-sky-100 text-sky-900 dark:bg-sky-950 dark:text-sky-200":"bg-slate-200 text-slate-800 dark:bg-slate-700 dark:text-slate-100"}`}>{c.mark??"—"}</span>)}
            </summary>
            <div className="pb-2 space-y-1 text-[11px] text-muted-foreground">{r.cells.filter(c=>c.details.length).map(c=><p key={c.kind}><strong>{c.label} :</strong> {c.details.join(" ")}</p>)}<p>{projection.goalFit.rows.find(v=>v.id===r.id)?.detail}</p></div>
          </details>)}
        </section>;
      })}</div>
      </div>
    </details>
  </section>;
}

function Best20Chart({chart}:{chart:Best20Visual}){
  const {points,axis,mean}=chart;
  return <figure className="rounded-xl border border-border/70 bg-background/70 p-3" data-testid="beta-best20-chart">
    <figcaption className="flex flex-wrap items-baseline justify-between gap-1"><span className="text-sm font-semibold">Durabilité · sorties longues</span><strong className="text-lg tabular-nums">{signedPct(mean)} <span className="text-[10px] font-normal text-muted-foreground">moyenne</span></strong></figcaption>
    <div className="mt-2 space-y-2"><div className="grid grid-cols-[minmax(4rem,0.9fr)_minmax(5rem,1.3fr)_3.25rem] items-center gap-2 text-[10px] text-muted-foreground"><span>Sortie</span><div className="flex justify-between tabular-nums"><span>{signedPct(-axis)}</span><span>0</span><span>{signedPct(axis)}</span></div><span className="text-right">Variation</span></div>
      {points.map((r,i)=>{const b=signedBar(r.changePct,axis);return <div key={`${r.date}-${i}`} className="grid grid-cols-[minmax(4rem,0.9fr)_minmax(5rem,1.3fr)_3.25rem] items-center gap-2" data-testid="beta-best20-point"><div className="min-w-0 text-[11px]"><span className="block tabular-nums">{r.date.split("-").reverse().join("/")}</span><span className="block text-[10px] leading-tight text-muted-foreground">{r.durationMin} min{r.afterBilan===true?" · après bilan":r.afterBilan===null?" · bilan non daté":""}</span></div><div className="relative h-4 rounded-sm bg-muted" aria-hidden><span className="absolute inset-y-0 left-1/2 w-px bg-foreground/50"/>{r.changePct===0?<span className="absolute left-1/2 top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-sky-600"/>:<span style={{left:`${b.left}%`,width:`${b.width}%`}} className="absolute inset-y-1 rounded-sm bg-sky-600 dark:bg-sky-400"/>}</div><b className="text-right text-xs tabular-nums">{signedPct(r.changePct)}</b></div>})}
    </div><p className="mt-3 text-[11px] leading-snug text-muted-foreground">{BEST20_CAPTION}</p>
  </figure>;
}

/** The three inputs required for native replay, visible even for incomplete dossiers. */
function GIndexFlow({flow}:{flow:GIndexInputFlow}){
  return <section className="rounded-xl border border-border/70 bg-background/70 p-3" data-testid="beta-gindex-input-flow">
    <h5 className="text-sm font-semibold">G-Index · entrées du calcul</h5>
    <div className="mt-2 grid grid-cols-3 gap-1.5">
      {flow.inputs.map(m=><details key={m.label} className={`min-w-0 rounded-lg border p-2 ${evidenceStyle[m.evidence??"unverified"]}`} data-evidence={m.evidence}>
        <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden"><span className="block break-words text-xs leading-tight text-muted-foreground">{m.label}</span><b className="mt-1 block break-words text-base tabular-nums">{m.value}</b><span className="mt-1 block break-words text-xs leading-tight">{m.state}</span></summary>
        <p className="mt-1 break-words text-xs text-muted-foreground">{m.detail}</p></details>)}
    </div>
    <div aria-hidden className="mx-auto my-1 h-3 w-px bg-slate-400"/>
    <div className="rounded-lg border border-sky-500/30 bg-sky-500/5 p-2.5"><span className="text-xs font-medium text-muted-foreground">Sortie du lecteur natif</span><p className="mt-0.5 break-words text-base font-semibold tabular-nums">{flow.value}</p>{flow.status!==flow.value&&<p className="text-xs">{flow.status}</p>}{flow.reason&&<p className="mt-1 text-xs text-muted-foreground">{flow.reason}</p>}</div>
    {flow.additional.length>0&&<div className="mt-2 flex flex-wrap gap-1.5">{flow.additional.map(m=><span key={m.label} className="min-w-0 rounded-md border border-border/60 px-1.5 py-1 text-xs text-muted-foreground">{m.label} · {m.value} · {m.state}</span>)}</div>}
    {flow.methodLimit&&<p className="mt-2 rounded-md border border-amber-500/40 p-2 text-xs leading-snug" data-testid="beta-gindex-method-limit">{flow.methodLimit}</p>}
    <p className="mt-2 text-xs leading-snug text-muted-foreground">{GINDEX_FLOW_NOTE}</p>
  </section>;
}

function SourceMap({links,status}:{links:VisualMetric[];status:string}){
  const included=links.filter(m=>m.evidence==="retained"||m.evidence==="unverified"), excluded=links.filter(m=>!included.includes(m));
  const cells=(items:VisualMetric[])=><div className="grid grid-cols-2 gap-1.5">{items.map(m=><details key={m.label} className={`rounded-md border p-2 ${evidenceStyle[m.evidence??"unverified"]}`} data-evidence={m.evidence}><summary className="cursor-pointer text-xs"><span className="block text-muted-foreground">{m.label}</span><b className="text-base tabular-nums">{m.value}</b><span className="block text-[10px] text-muted-foreground">{m.state}</span></summary><p className="mt-1 text-[11px] text-muted-foreground">{m.detail}</p></details>)}</div>;
  return <details className="rounded-xl bg-muted/45 p-2.5" data-testid="beta-source-map"><summary className="cursor-pointer text-xs font-medium text-muted-foreground">Carte des entrées du G-Index · {links.length} champs</summary><div className="mt-2 space-y-2">
    {included.length>0?<><p className="text-[11px] font-medium">Entrées retenues par le calcul natif</p>{cells(included)}<div className="flex flex-col items-center"><div className="h-3 w-px bg-slate-400"/><div className="rounded-md border border-primary/30 bg-card px-3 py-1 text-xs font-medium">G-Index · {status}</div></div></>:<p className="rounded-md border border-dashed border-border px-2 py-1.5 text-xs">Aucune entrée retenue · G-Index : {status}</p>}
    {excluded.length>0&&<div className="border-t border-border/70 pt-2"><p className="mb-1.5 text-[11px] font-medium text-muted-foreground">Hors calcul · écartées ou absentes</p>{cells(excluded)}</div>}
    <p className="text-[10px] text-muted-foreground">Entrée retenue ≠ résultat interprétable. Une même donnée utilisée par plusieurs indicateurs n'est pas une preuve indépendante.</p>
  </div></details>;
}

function SharedInputs({groups}:{groups:SharedInputVisual[]}){
  return <section className="space-y-2" data-testid="beta-shared-inputs">
    <h5 className="text-xs font-semibold">Une donnée, plusieurs lectures</h5>
    {groups.map(g=><div key={g.source.label} data-origin-kind={g.originKind??"recorded"} className="grid grid-cols-[minmax(0,0.8fr)_16px_minmax(0,1.3fr)] items-stretch rounded-xl border border-border/70 bg-background/70 p-2.5"><div className={`self-center min-w-0 rounded-lg border p-2 ${evidenceStyle[g.source.evidence??"unverified"]}`}><span className="block break-words text-[11px] text-muted-foreground">{g.source.label}</span><b className="block break-words text-sm tabular-nums">{g.source.value}</b><span className="block text-[10px] leading-tight text-muted-foreground">{g.source.state}</span></div><div aria-hidden className="flex items-center justify-center"><ArrowRight className="size-3.5 text-sky-600"/></div><div className="space-y-1.5">{g.outputs.map(o=><div key={o.label} className="rounded-md border border-sky-500/25 bg-sky-500/5 p-2"><span className="block text-[11px] leading-tight text-muted-foreground">{o.label}</span><b className="block break-words text-sm tabular-nums">{o.value}</b><span className="block text-[10px] leading-tight text-muted-foreground">{o.state}</span></div>)}</div></div>)}
    <p className="text-[11px] leading-snug text-muted-foreground">Entrées communes aux calculs affichés : les flèches ne montrent ni causalité physiologique ni effets d'entraînement, et ne donnent aucun vote supplémentaire à la hiérarchie.</p>
  </section>;
}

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
    <p className="mt-1 text-[11px] leading-snug text-muted-foreground">{pair.detail}{pair.coachDetail&&<> {pair.coachDetail}</>}</p>
  </figure>;
}

function BikeThresholdReviewCard({review}:{review:BikeThresholdReviewReading}){
  return <section className="rounded-2xl border border-border/70 bg-card p-3" data-testid="beta-bike-threshold-review">
    <h4 className="flex items-center gap-2 text-sm font-semibold"><Bike className="size-4 text-primary"/>Bike Day · {review.referenceKept?"référence conservée":"P20 enregistré"}</h4>
    <div className="mt-2 grid grid-cols-2 gap-2">{bikeThresholdReviewRows(review).map(({label,value},i)=><div key={label} className={`rounded-lg border p-2 ${i%2?"border-dashed border-border":"border-sky-500/25 bg-primary/5"}`}><p className="text-[11px] text-muted-foreground">{label}</p><b className="text-sm tabular-nums">{value}</b></div>)}</div>
    <p className="mt-2 text-xs text-muted-foreground">{bikeThresholdReviewNote(review)}</p>
  </section>;
}
function HeadlineMetricCards({sports}:{sports:VisualSport[]}){
  const cards=sports.flatMap(s=>{const metric=headlineMetric(s);return metric?[{sport:s.sport,metric}]:[]});
  if(!cards.length)return null;
  return <section aria-label="Capacités enregistrées par discipline" data-testid="beta-headline-metrics" className={`grid min-w-0 items-stretch gap-2 ${cards.length===3?"grid-cols-3":cards.length===2?"grid-cols-2":"grid-cols-1"}`}>
    {cards.map(({sport,metric:m})=>{const Icon=icons[sport];return <details key={sport} data-testid={`beta-headline-${sport}`} className={`group min-w-0 rounded-xl border bg-card px-2.5 py-3 shadow-sm sm:px-3 ${m.evidence==="excluded"?"border-amber-500/45":"border-border/80"}`}>
      <summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden"><div className="flex min-w-0 items-center gap-1.5 text-[11px] font-medium leading-tight text-primary"><Icon className="size-3.5 shrink-0" aria-hidden/><span className="break-words">{SPORT_LABEL[sport]}</span></div>
        <p className="mt-2 text-[11px] font-medium text-muted-foreground">{m.label}</p><p className="mt-0.5 break-words text-base font-semibold leading-tight tabular-nums sm:text-xl">{m.value}</p>
        <p className="mt-1.5 text-[10px] leading-snug text-muted-foreground sm:text-xs">{m.state}</p>
        <ChevronDown className="mt-1 size-3 text-muted-foreground group-open:rotate-180" aria-hidden/>
      </summary><p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">{m.detail}</p>
    </details>})}
  </section>;
}

/** At a glance: distinguish mechanical orientation from the historical estimator. */
function MechanicalProfileCards({projection}:{projection:BetaProjection}){
  const profiles=projection.readings.flatMap(({sport,reading})=>reading.gIndex.native.mechanicalProfile?[{sport,profile:reading.gIndex.native.mechanicalProfile}]:[]);
  if(!profiles.length)return null;
  return <section aria-label="Signature mécanique G-Index" className="grid gap-3 lg:grid-cols-2" data-testid="beta-mechanical-overview">
    {profiles.map(({sport,profile:p})=>{const scale=Math.max(100,...p.ratios.flatMap(r=>[r.pct,r.referencePct??100]));return <article key={sport} className="min-w-0 rounded-2xl border border-sky-500/25 bg-card p-4 shadow-sm">
      <div className="flex items-start justify-between gap-2"><p className="text-xs font-medium text-primary">G-Index · signature mécanique · {SPORT_LABEL[sport]}</p><span className="shrink-0 rounded-full bg-muted px-2 py-1 text-[10px] font-medium">{p.quality}</span></div>
      <h4 className="mt-1 text-xl font-semibold leading-tight">{p.label}</h4>
      {p.ratios.length>0&&<div className="mt-3 space-y-3">
        {p.ratios.map(r=><div key={r.label}><div className="flex items-baseline justify-between gap-2 text-xs"><span>{r.label}</span><b className="tabular-nums">{fmt(r.pct)} %</b></div><div className="relative mt-1 h-2.5 rounded-full bg-muted" aria-hidden><div className="h-full rounded-full bg-sky-600 dark:bg-sky-400" style={{width:barWidth(r.pct,scale)+"%"}}/><div className="absolute -top-0.5 h-3.5 border-l border-slate-500" style={{left:barWidth(r.referencePct??100,scale)+"%"}}/></div><div className="mt-1 flex justify-between gap-1 text-[10px] text-muted-foreground"><span>{fmt(r.first)} / {fmt(r.second)} {r.unit}</span><span>{r.referencePct!==undefined?"Repère interne "+r.referencePct+" %":"Base 100 %"}</span></div></div>)}
        <p className="text-[11px] text-muted-foreground">Échelle commune en % · trait : repère interne ou base 100 %. Pas de mesure de glycolyse.</p>
      </div>}
      <p className="mt-3 rounded-lg bg-primary/5 p-2 text-xs leading-relaxed"><b className="block">{p.relevanceLabel}</b>{p.goalLine}</p>
      <details className="mt-2 text-xs text-muted-foreground"><summary className="cursor-pointer">Provenance et méthode</summary><p className="mt-2">{p.coachLine}</p></details>
    </article>})}
  </section>;
}

/** First-screen synthesis: numbers before explanation, honest blanks before
 * artificial gauges. Tooltips/details are optional, not a second projection. */
export function BetaVisualSummary({projection}:{projection:BetaProjection}){
  const sports=visualSports(projection);
  const priority=projection.hierarchy.find(r=>r.kind==="stable");
  return <div data-testid="beta-visual-summary" className="space-y-4">
    <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.65fr)]" data-testid="beta-first-screen">
      <div className="rounded-2xl bg-gradient-to-br from-slate-950 to-slate-700 p-4 text-slate-50 shadow-sm">
        <p className="text-[11px] font-medium uppercase tracking-wide text-sky-200">Priorité de référence · Brief Stable</p>
        <div className="mt-2 flex items-center gap-3"><span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-full border border-sky-300/50 bg-sky-400/15 text-lg font-semibold">{priority?.rank??"—"}</span><p className="text-lg font-semibold leading-tight">{priority?.label??"Aucun rang transmis"}</p></div>
        {priority?.stableStatusLabel&&<p className="mt-1 text-[11px] text-slate-300">Statut Stable : {priority.stableStatusLabel}</p>}
        {priority?.stableComparison&&<div className="mt-3 grid grid-cols-2 gap-2" data-testid="beta-priority-stable-values"><div className="rounded-lg border border-slate-500/40 bg-white/5 px-3 py-2"><p className="text-[11px] text-slate-300">Valeur Stable</p><p className="text-xl font-semibold tabular-nums">{priority.stableComparison.value==null?"—":fmt(priority.stableComparison.value)}</p></div><div className="rounded-lg border border-slate-500/40 bg-white/5 px-3 py-2"><p className="text-[11px] text-slate-300">Cible Stable</p><p className="text-xl font-semibold tabular-nums">{priority.stableComparison.target==null?"—":fmt(priority.stableComparison.target)}</p></div></div>}
        {priority?.review&&<div className="mt-3 rounded-lg border border-sky-300/30 bg-sky-300/10 px-3 py-2" data-testid="beta-priority-review"><span className="block text-[10px] text-sky-200">Lecture Bêta</span><b className="block text-sm leading-tight">{REVIEW_STATES[priority.review.state]}</b>{priority.review.stableGap&&<><p className="mt-1 text-xl font-semibold tabular-nums" data-testid="beta-priority-stable-gap">{priority.review.stableGap.display}</p><p className="mt-1 text-[11px] leading-snug text-slate-200">{priority.review.stableGap.note}</p></>}</div>}
        <p className="mt-2 text-xs text-slate-300">Rang repris sans changement. Valeurs Stable reproduites, non revalidées par la Bêta.</p>
      </div>
      <HeadlineMetricCards sports={sports}/>
    </div>
    <MechanicalProfileCards projection={projection}/>
    {!!projection.archiveCandidates?.length&&<section className="rounded-2xl border border-sky-500/25 bg-card p-4" data-testid="beta-existing-gindex-tests">
      <h4 className="text-sm font-semibold">Données de test à retrouver dans les bilans existants</h4>
      <p className="mt-1 text-xs text-muted-foreground">Ces champs manquent au bilan actif mais sont déjà enregistrés ailleurs. Vérifier ces bilans avant d'envisager de nouveaux tests.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">{projection.archiveCandidates.map((candidate,i)=><div key={candidate.sport+candidate.date+i} className="rounded-lg border border-border/70 bg-muted/25 px-3 py-2"><p className="text-xs font-medium text-muted-foreground">{SPORT_LABEL[candidate.sport]} · bilan du {candidate.date.split("-").reverse().join("/")}</p><p className="mt-1 text-sm font-semibold">{candidate.labels.join(" · ")}</p></div>)}</div>
      <p className="mt-2 text-xs text-muted-foreground">Présence dans le dossier, pas de date d'effort certifiée. Aucune valeur n'est fusionnée automatiquement.</p>
    </section>}
    {projection.bikeThresholdReview&&<BikeThresholdReviewCard review={projection.bikeThresholdReview}/>}
    <GoalFitCoverage projection={projection}/>
    {projection.vo2Evidence.length>0&&<div className="rounded-xl border border-border/70 bg-card px-4 py-3"><p className="text-xs font-medium text-muted-foreground">VO₂max · observation commune</p>{projection.vo2Evidence.map(e=><details key={e.label}><summary className="cursor-pointer text-sm font-semibold">{e.label} · {e.display}</summary><p className="text-xs text-muted-foreground">{e.detail}</p></details>)}</div>}
    <div className="grid items-start gap-3 lg:grid-cols-2">
      {sports.map(item=>{const {sport,pairs,links,best20,shared,gIndexFlow}=item;const metrics=item.metrics.filter(m=>m!==headlineMetric(item)&&m.label!=="G-Index · signature mécanique"&&(!gIndexFlow||m.label!=="G-Index"));if(!metrics.length&&!links.length&&!best20&&!pairs.length&&!shared?.length&&!gIndexFlow)return null;const Icon=icons[sport];const reading=projection.readings.find(r=>r.sport===sport)?.reading;const missing=metrics.filter(m=>m.label!=="G-Index"&&(m.value==="—"||m.value==="Indéterminé"));const visible=metrics.filter(m=>!missing.includes(m));return <section key={sport} className={`min-w-0 overflow-hidden rounded-2xl border border-border/80 bg-card ${sport==="swim"?"lg:col-span-2":""}`} data-testid={`beta-visual-${sport}`}>
        <header className="flex items-center gap-2 border-b border-border/60 px-4 py-3"><span className="rounded-lg bg-sky-500/10 p-2 text-sky-700 dark:text-sky-300"><Icon className="size-5" aria-hidden/></span><h4 className="font-semibold">{SPORT_LABEL[sport]}</h4></header>
        {visible.length>0&&<div className={`grid ${visible.length>1?"grid-cols-2":"grid-cols-1"} gap-px bg-border/50`}>
          {visible.map(m=><details key={m.label} className={`group min-w-0 bg-card p-3 ${m.evidence==="excluded"?"border-l-2 border-amber-500/70":""}`}><summary className="cursor-pointer list-none [&::-webkit-details-marker]:hidden"><div className="flex items-start justify-between gap-1"><span className="text-xs font-medium text-muted-foreground">{m.label}</span><ChevronDown className="size-3 shrink-0 text-muted-foreground group-open:rotate-180" aria-hidden/></div><p className="mt-1 break-words text-base font-semibold leading-snug tabular-nums">{m.value}</p><p className="mt-1 text-[11px] leading-snug text-muted-foreground">{m.state}</p></summary><p className="mt-2 break-words text-xs leading-relaxed text-muted-foreground">{m.detail}</p></details>)}
        </div>}
        {missing.length>0&&<details className="border-t border-border/60 px-3 py-2"><summary className="cursor-pointer text-xs text-muted-foreground">{missing.length} {missing.length===1?"repère sans valeur":"repères sans valeur"} · afficher</summary><ul className="mt-2 space-y-1 text-xs text-muted-foreground">{missing.map(m=><li key={m.label}><b>{m.label} :</b> {m.detail}</li>)}</ul></details>}
        {gIndexFlow&&<div className="border-t border-border/60 p-3"><GIndexFlow flow={gIndexFlow}/></div>}
        {reading?.gIndex.native.value!=null&&<details className="border-t border-border/60 px-3 py-2" data-testid="beta-gindex-technical-disclosure"><summary className="cursor-pointer text-xs font-semibold">G-Index · sortie et enveloppe technique</summary><GIndexTrack reading={reading}/></details>}
        {best20&&<div className="border-t border-border/60 p-3"><Best20Chart chart={best20}/></div>}
        {sport!=="swim"&&<div className="space-y-2 border-t border-border/60 p-3"><h5 className="flex items-center gap-1.5 text-xs font-semibold"><ArrowRight className="size-3.5 text-primary" aria-hidden/> Relations entre capacités</h5>
          {!!shared?.length&&<SharedInputs groups={shared}/>}
          {pairs.length?pairs.map(p=><PairChart key={p.label} pair={p}/>):<p className="rounded-xl border border-dashed border-border px-3 py-2 text-xs text-muted-foreground">Les valeurs du dossier restent visibles. Aucun graphique comparatif admissible en l’état des sources.</p>}
          {links.length>0&&<SourceMap links={links} status={reading?.gIndex.statusLabel??"non interprétable"}/>}</div>}
      </section>})}
    </div>
    {(projection.raceDemand||projection.holdEvidence.length>0)&&<div className="grid items-start gap-3 lg:grid-cols-2">
      {projection.raceDemand&&<RaceDemandCard d={projection.raceDemand}/>}
      {projection.holdEvidence.map(h=><HoldEvidenceCard key={h.sport} h={h}/>)}
    </div>}
  </div>;
}
