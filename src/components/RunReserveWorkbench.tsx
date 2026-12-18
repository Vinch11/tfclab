import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { StoredCriticalMetrics, StoredCriticalSport } from '@/lib/criticalMetrics';
import { decimal, reserveCurve, runLabels, type ReserveMode, type ReserveStep, type RunningReference } from '@/lib/runningReserves';
import { RunReserveSession } from './RunReserveSession';

type Anchor = {label:string; critical:number; capacity:number; detail:string};
const timeLabel = (t:number) => Math.floor(Math.round(t)/60)+':'+String(Math.round(t)%60).padStart(2,'0');
function presets(mode:ReserveMode, measured:StoredCriticalSport|undefined, references:RunningReference[]) {
  const anchors:Anchor[]=[];
  if(measured && measured.coachReview?.verdict!=='reject') anchors.push({
    label:measured.status==='confirmed'?'Bilan TFCL · confirmé':'Bilan TFCL · estimation',
    critical:measured.critical,capacity:measured.reserve,
    detail:[measured.latestEffortDate, ...measured.warnings].filter(Boolean).join(' · '),
  });
  const a=references.find(x=>x.key===(mode==='power'?'PUISSANCECRITIQUERUNNING':'VITESSECRITIQUERUNNING'));
  const r=references.find(x=>x.key===(mode==='power'?'RESERVEWRUNNING':'RESERVED'));
  if(a && r && a.date===r.date) anchors.push({label:'Références déclarées dans Nolio',critical:mode==='power'?a.value:a.value/3.6,
    capacity:mode==='power'?r.value*1000:r.value,detail:'Valeurs datées du '+a.date+' · protocole à vérifier.'});
  return anchors;
}

function Numeric({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}) {
  return <label className="min-w-0 text-sm">{label}<Input type="number" step="any" min="0" value={value} onChange={e=>onChange(e.target.value)}/></label>;
}

function Result({mode,steps,critical,capacity,halfLife,rows}:{mode:ReserveMode;steps:ReserveStep[];critical:number;capacity:number;halfLife:number|null;rows:boolean}) {
  const curve=reserveCurve(critical,capacity,steps,halfLife);
  if(!curve) return <p className="text-sm text-muted-foreground">Complète les références et les intensités pour calculer la courbe.</p>;
  const points=curve.points, last=points[points.length-1], scale=mode==='power'?1000:1, unit=mode==='power'?'kJ':'m';
  // Keep the high and low points of each visual bucket at their original timestamps.
  const path=[];
  const block=Math.max(1,Math.ceil(points.length/100));
  for(let i=0;i<points.length;i+=block){
    const group=points.slice(i,i+block);
    const low=group.reduce((a,b)=>a.balance<=b.balance?a:b), high=group.reduce((a,b)=>a.balance>=b.balance?a:b);
    path.push(...[low,high].sort((a,b)=>a.time-b.time));
  }
  path.unshift(points[0]);path.push(last);
  return <div className="min-w-0 space-y-2 rounded-lg border p-3" aria-live="polite">
    <strong>Réserve restante estimée · {mode==='power'?'W′':'D′'}</strong>
    <div className="text-sm">{decimal(capacity/scale)} {unit} au départ · minimum {decimal(curve.minimum/scale)} {unit} · {decimal(last.balance/scale)} {unit} à {timeLabel(last.time)}</div>
    <svg viewBox="0 0 400 110" className="block h-32 w-full" role="img" aria-label="Évolution de la réserve restante estimée en fonction du temps">
      <path d="M3 4V105H397" fill="none" stroke="currentColor" opacity=".3"/>
      <polyline fill="none" stroke="currentColor" strokeWidth="2.5" className="text-primary" points={path.map(p=>(3+394*p.time/last.time)+','+(105-100*p.balance/capacity)).join(' ')}/>
    </svg>
    <div className="flex justify-between text-xs text-muted-foreground"><span>Départ</span><span>{timeLabel(last.time)} min:s</span></div>
    {curve.firstEmpty!==null&&<p className="text-sm">La réserve du scénario atteint zéro à {timeLabel(curve.firstEmpty)}. La lecture s’arrête ici.</p>}
    {rows&&points.length>1&&<details><summary className="cursor-pointer py-2 text-sm">Réserve après chaque étape</summary><ol className="space-y-1 text-sm">{points.slice(1).map((p,i)=><li key={i}>{steps[i]?.label??('Étape '+(i+1))} · {timeLabel(p.time)} · {decimal(p.balance/scale)} {unit}</li>)}</ol></details>}
  </div>;
}

function Scenario({mode,anchors,athlete}:{mode:ReserveMode;anchors:Anchor[];athlete:string}) {
  const speed=mode==='distance', [source,setSource]=useState(anchors.length?'0':'manual');
  const [manualCritical,setCritical]=useState(''),[manualCapacity,setCapacity]=useState('');
  const [tab,setTab]=useState<'planned'|'actual'>('planned'),[half,setHalf]=useState('');
  const firstBlock={count:'4',duration:'120',effort:'',by:'s',rest:'90',easy:''};
  const [blocks,setBlocks]=useState([firstBlock]), [activeBlock,setActiveBlock]=useState(0);
  const {count,duration,effort,by,rest,easy}=blocks[activeBlock];
  const edit=(key:keyof typeof firstBlock,value:string)=>setBlocks(list=>list.map((b,i)=>i===activeBlock?{...b,[key]:value}:b));
  const anchor=source==='manual'?undefined:anchors[Number(source)];
  const critical=anchor?.critical??Number(manualCritical)/(speed?3.6:1);
  const capacity=anchor?.capacity??Number(manualCapacity)*(speed?1:1000);
  const unit=speed?'km/h':'W', reserveUnit=speed?'m':'kJ';
  const hasRest=(Number(count)>1||activeBlock<blocks.length-1)&&Number(rest)>0;
  const steps:ReserveStep[]=[];
  for(const [index,b] of blocks.entries()) {
    const n=Number(b.count), v=Number(b.effort)/(speed?3.6:1), seconds=b.by==='m'?Number(b.duration)/v:Number(b.duration);
    const restSec=Number(b.rest), needRest=(n>1||index<blocks.length-1)&&restSec>0;
    if(!Number.isInteger(n)||n<1||n>100||!(v>0)||!(seconds>0)||!Number.isFinite(seconds)||!b.rest.trim()||restSec<0||
       (needRest&&(!b.easy.trim()||Number(b.easy)<0))) {steps.length=0;break;}
    for(let i=0;i<n;i++){
      steps.push({seconds,intensity:v,label:'Bloc '+(index+1)+' · effort '+(i+1)});
      if((i<n-1||index<blocks.length-1)&&needRest) steps.push({seconds:restSec,intensity:Number(b.easy)/(speed?3.6:1),label:'Récupération'});
    }
  }
  const settings={mode,critical,capacity,halfLife:half===''?null:Number(half)};
  return <div className="space-y-4">
    <label className="block text-sm">Références pour le calcul <select className="min-h-11 max-w-full rounded border bg-background px-2" value={source} onChange={e=>setSource(e.target.value)}>{anchors.map((a,i)=><option value={i} key={a.label}>{a.label}</option>)}<option value="manual">Saisie pour ce scénario</option></select></label>
    {anchor?<p className="text-sm">{decimal(critical*(speed?3.6:1))} {unit} · {decimal(capacity/(speed?1:1000))} {reserveUnit}. {anchor.detail}</p>:
      <div className="grid gap-3 sm:grid-cols-2"><Numeric label={speed?'Vitesse critique (km/h)':'Puissance critique course (W)'} value={manualCritical} onChange={setCritical}/><Numeric label={speed?'Réserve D′ (m)':'Réserve W′ course (kJ)'} value={manualCapacity} onChange={setCapacity}/></div>}
    <details className="rounded border px-3"><summary className="cursor-pointer py-2 text-sm">Hypothèse de récupération · {half?half+' s de demi-vie':'sans recharge'}</summary>
      <p className="mb-2 text-sm text-muted-foreground">Par défaut, le calcul cumule la dépense au-dessus de la valeur critique. Pour explorer une recharge, indique le temps supposé nécessaire pour restaurer la moitié du déficit sous cette intensité.</p>
      <Numeric label="Demi-vie hypothétique (s, facultatif)" value={half} onChange={setHalf}/></details>
    <div className="flex flex-wrap gap-2"><Button type="button" aria-pressed={tab==='planned'} variant={tab==='planned'?'default':'outline'} onClick={()=>setTab('planned')}>Simuler des intervalles</Button>
      <Button type="button" aria-pressed={tab==='actual'} variant={tab==='actual'?'default':'outline'} onClick={()=>setTab('actual')}>Analyser une séance Nolio</Button></div>
    {tab==='planned'?<>
      <div className="flex flex-wrap gap-2">
        {blocks.map((_,i)=><Button type="button" variant={i===activeBlock?'secondary':'outline'} aria-pressed={i===activeBlock} key={i} onClick={()=>setActiveBlock(i)}>Bloc {i+1}</Button>)}
        <Button type="button" variant="outline" disabled={blocks.length>=12} onClick={()=>{setActiveBlock(blocks.length);setBlocks([...blocks,{...blocks[activeBlock]}]);}}>Ajouter un bloc</Button>
        {blocks.length>1&&<Button type="button" variant="ghost" onClick={()=>{setBlocks(blocks.filter((_,i)=>i!==activeBlock));setActiveBlock(Math.max(0,activeBlock-1));}}>Retirer ce bloc</Button>}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Numeric label="Répétitions (1–100)" value={count} onChange={v=>edit('count',v)}/>
        <Numeric label={by==='m'?'Distance par effort (m)':'Durée par effort (s)'} value={duration} onChange={v=>edit('duration',v)}/>
        {speed&&<label className="text-sm">Effort défini en <select className="block min-h-10 rounded border bg-background" value={by} onChange={e=>{const by=e.target.value;setBlocks(list=>list.map((b,i)=>i===activeBlock?{...b,by,duration:''}:b));}}><option value="s">Secondes</option><option value="m">Mètres</option></select></label>}
        <Numeric label={'Intensité de l’effort ('+unit+')'} value={effort} onChange={v=>edit('effort',v)}/>
        <Numeric label="Récupération entre efforts (s)" value={rest} onChange={v=>edit('rest',v)}/>
        {hasRest&&<Numeric label={'Intensité de récupération ('+unit+', 0 si arrêt)'} value={easy} onChange={v=>edit('easy',v)}/>}
      </div>
      <Result {...settings} steps={steps} rows/>
    </>:athlete?<RunReserveSession athlete={athlete} mode={mode}>{s=><Result {...settings} steps={s} rows={s.length<=100}/>}</RunReserveSession>:
      <p className="text-sm">Associe d’abord ton athlète via le profil de départ Nolio / Garmin dans la <a className="underline" href="/?vue=bilans">fiche athlète</a>.</p>}
  </div>;
}

export function RunReserveWorkbench({metrics,references,athlete}:{metrics:StoredCriticalMetrics;references:RunningReference[];athlete:string}) {
  const [mode,setMode]=useState<ReserveMode>('distance');
  return <Card id="reserves-course" className="min-w-0 scroll-mt-20">
    <CardHeader><CardTitle>Réserves de course · D′ et W′</CardTitle></CardHeader><CardContent className="space-y-4">
      <p className="text-sm">D′ exprime la distance disponible au-dessus de la vitesse critique. W′ exprime le travail disponible au-dessus de la puissance critique de course.</p>
      {references.length>0&&<dl className="grid grid-cols-2 gap-2">{references.map(r=><div key={r.key} className="rounded border p-2"><dt className="text-sm">{runLabels[r.key]}</dt><dd className="font-semibold">{decimal(r.value)} {r.unit}</dd><dd className="text-xs">Nolio · {r.date}</dd></div>)}</dl>}
      <p className="text-xs text-muted-foreground">Le calcul part d’une réserve pleine. Les paires Nolio de même date sont proposées ensemble. Pour d’autres dates, vérifie les valeurs avant de les saisir pour le scénario.</p>
      <div className="flex flex-wrap gap-2">{(['distance','power'] as const).map(m=><Button type="button" key={m} aria-pressed={mode===m} variant={mode===m?'secondary':'outline'} onClick={()=>setMode(m)}>{m==='distance'?'D′ · distance':'W′ · puissance course'}</Button>)}</div>
      <Scenario key={mode} mode={mode} athlete={athlete} anchors={presets(mode,mode==='distance'?metrics.running:metrics.runningPower,references)}/>
    </CardContent></Card>;
}
