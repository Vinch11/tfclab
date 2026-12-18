import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { supabase } from '@/integrations/supabase/client';
import { streamSteps, type ReserveMode, type ReserveStep } from '@/lib/runningReserves';

type Session = { id:string; date:string; name:string; sportBase:string };
type Streams = Record<string,(number|null)[]>;
type Lap = {duration?:number; distance?:number; stats?:{watts_avg?:number | {value?:number}}};
type Props = {athlete:string; mode:ReserveMode; children:(steps:ReserveStep[])=>React.ReactNode};
const iso=(date:Date)=>date.toISOString().slice(0,10);
async function read(body:Record<string,string>) {
  const {data,error}=await supabase.functions.invoke('nolio-v2-oauth',{body});
  if(error) throw new Error('Lecture Nolio indisponible. Vérifie la connexion et les droits sur les séances.');
  return data;
}

export function lapSteps(laps:Lap[],mode:ReserveMode):ReserveStep[] | null {
  if(!laps.length) return null;
  const result:ReserveStep[]=[];
  for(const lap of laps) {
    const seconds=lap.duration;
    const watts=lap.stats?.watts_avg;
    const value=mode==='distance'?lap.distance:typeof watts==='number'?watts:watts?.value;
    if(typeof seconds!=='number'||!Number.isFinite(seconds)||seconds<=0||typeof value!=='number'||!Number.isFinite(value)||value<0) return null;
    result.push({seconds,intensity:mode==='distance'?value/seconds:value});
  }
  return result;
}

export function RunReserveSession({athlete,mode,children}:Props) {
  const [from,setFrom]=useState(iso(new Date(Date.now()-41*864e5))),[to,setTo]=useState(iso(new Date()));
  const [sessions,setSessions]=useState<Session[]|null>(null),[session,setSession]=useState('');
  const [streams,setStreams]=useState<Streams|null>(null),[laps,setLaps]=useState<Lap[]|null>(null);
  const [method,setMethod]=useState('laps'),[speedUnit,setSpeedUnit]=useState('');
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  const clear=()=>{setLaps(null);setStreams(null);setError('');setSpeedUnit('');};
  const reset=()=>{clear();setSessions(null);setSession('');};
  const load=async()=>{
    reset();setBusy(true);
    try {
      const data=await read({action:'test_sessions',athlete,from,to});
      if(!data.complete||!Array.isArray(data.sessions)) throw new Error('Liste des séances incomplète.');
      setSessions(data.sessions.filter((s:Session)=>s.sportBase==='running').sort((a:Session,b:Session)=>b.date.localeCompare(a.date)));
    } catch(e){setError((e as Error).message);} finally{setBusy(false);}
  };
  const inspect=async()=>{
    clear();setBusy(true);
    try {
      const args={athlete,from,to,training:session};
      const [l,s]=await Promise.allSettled([read({...args,action:'test_session'}),read({...args,action:'protocol_session'})]);
      const rows=l.status==='fulfilled'&&Array.isArray(l.value?.laps)?l.value.laps:[];
      const data=s.status==='fulfilled'&&s.value?.available?s.value.streams:{};
      if(!rows.length&&!Object.keys(data).length) throw new Error('Tours et signal indisponibles pour cette séance.');
      setLaps(rows);setStreams(data);setMethod(lapSteps(rows,mode)?'laps':'signal');
    }catch(e){setError((e as Error).message);}finally{setBusy(false);}
  };
  const signal=mode==='power'?(streams?.stream_watts??streams?.stream_power):(streams?.stream_speed??streams?.stream_velocity);
  const scale=mode==='power'?1:speedUnit==='km/h'?1/3.6:speedUnit==='m/s'?1:0;
  const steps=method==='laps'?lapSteps(laps??[],mode):streamSteps(streams?.stream_time??[],signal??[],scale);
  const periodOK=!!from && !!to && from<=to && to<=iso(new Date()) && Date.parse(to)-Date.parse(from)<=180*864e5;
  return <section className="space-y-3">
    <div className="grid gap-3 sm:grid-cols-2">{([['Du',from,setFrom],['Au',to,setTo]] as const).map(([label,date,set])=><label key={label} className="min-w-0 text-sm">{label}<Input className="w-full min-w-0" type="date" disabled={busy} value={date} onChange={e=>{reset();set(e.target.value);}}/></label>)}</div>
    <Button type="button" variant="outline" disabled={!periodOK||busy} onClick={load}>Lister les courses réalisées</Button>
    {!periodOK&&<p className="text-sm">Choisis une période passée de 180 jours maximum.</p>}
    {sessions?.length===0&&<p className="text-sm">Aucune course sur cette période.</p>}
    {!!sessions?.length&&<div className="flex flex-wrap gap-2"><select className="min-h-11 max-w-full rounded border bg-background px-2" aria-label="Course réalisée" disabled={busy} value={session} onChange={e=>{clear();setSession(e.target.value);}}>
      <option value="">Choisir une séance</option>{sessions.map(s=><option key={s.id} value={s.id}>{s.date} · {s.name}</option>)}</select>
      <Button type="button" disabled={busy||!session} onClick={inspect}>Lire la séance</Button></div>}
    {busy&&<p role="status">Lecture Nolio…</p>}{error&&<p role="alert">{error}</p>}
    {laps!==null&&<><label className="block text-sm">Données de la séance <select className="min-h-11 rounded border bg-background" value={method} onChange={e=>setMethod(e.target.value)}><option value="laps">Moyenne de chaque tour</option><option value="signal">Signal horodaté</option></select></label>
      {method==='signal'&&mode==='distance'&&<label className="block text-sm">Unité du signal de vitesse <select className="min-h-11 rounded border bg-background" value={speedUnit} onChange={e=>setSpeedUnit(e.target.value)}><option value="">Vérifier l’unité</option><option>m/s</option><option>km/h</option></select></label>}
      <p className="text-xs text-muted-foreground">{method==='laps'?'Calcul sur les moyennes des tours. Des accélérations au sein d’un tour peuvent être masquées.':'Calcul TFCL sur le signal enregistré. Une interruption de plus de cinq secondes empêche une courbe continue.'}</p>
      {steps?children(steps):<p className="text-sm">Données ou unité insuffisantes pour cette lecture.</p>}</>}
  </section>;
}
