import { useState, useEffect } from 'react';
import { Activity, Sparkles, Check, Search } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { buildTerrainProfile, terrainRecoveryDisplay, readTerrainDraft, type TerrainEvidence, type TerrainResult } from '@/lib/nolioTerrainProfile';
import { canImportReference, decimal, runLabels, runningKeys } from '@/lib/runningReserves';
import { criticalEnvelope } from '@/lib/criticalMetrics';

type Athlete = {id:string;name:string;has_api_access:boolean};
const iso=(d:Date)=>d.toISOString().slice(0,10);
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();
const kindLabel={observed:'Observé',watch:'Montre',estimate:'Estimation'};
type TerrainAction=(data:TerrainEvidence,result:TerrainResult,selected:Set<string>,includeRecovery:boolean)=>void;
type Props={snapshotDate?:string;onSupplement?:(...args:Parameters<TerrainAction>)=>Promise<void>;athleteName:string;current:Record<string,unknown>;initialOpen?:boolean;onApply:TerrainAction};

export function NolioTerrainProfile({athleteName,current,onApply,onSupplement,snapshotDate,initialOpen=false}:Props){
  const [open,setOpen]=useState(initialOpen),[athletes,setAthletes]=useState<Athlete[]|null>(null),[athlete,setAthlete]=useState('');
  const [from,setFrom]=useState(iso(new Date(Date.now()-119*864e5))),[to,setTo]=useState(iso(new Date()));
  const [identity,setIdentity]=useState(false),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [saved,setSaved]=useState(false);
  const [reserveWarning,setReserveWarning]=useState('');
  const [preview,setPreview]=useState<{data:TerrainEvidence;result:TerrainResult}|null>(null),[selected,setSelected]=useState<Set<string>>(new Set()),[recovery,setRecovery]=useState(false);
  const old=readTerrainDraft(current.terrain_import);
  useEffect(()=>{
    if(!open)return;
    let live=true;
    supabase.functions.invoke('nolio-v2-oauth',{body:{action:'catalogues'}}).then(({data,error})=>{
      if(!live)return;
      if(error||!data?.complete||!Array.isArray(data.athletes)){setError('Connexion ou liste Nolio indisponible. Reconnecte Nolio puis réessaie.');return;}
      const list=(data.athletes as Athlete[]).filter(a=>a.has_api_access);
      setAthletes(list);const matches=list.filter(a=>norm(a.name)===norm(athleteName));if(matches.length===1)setAthlete(prev=>prev||matches[0].id);
    }).catch(()=>{if(live)setError('Connexion Nolio indisponible.');});
    return()=>{live=false;};
  },[open,athleteName]);
  const reset=()=>{setSaved(false);setPreview(null);setSelected(new Set());setRecovery(false);setIdentity(false);setError('');};
  const valid=!!from&&!!to&&from<=to&&to<=iso(new Date())&&Date.parse(to)-Date.parse(from)<=180*864e5;
  const search=async()=>{
    setBusy(true);setSaved(false);setError('');setReserveWarning('');setPreview(null);setSelected(new Set());setRecovery(false);
    try{
      const {data,error}=await supabase.functions.invoke('nolio-v2-oauth',{body:{action:'terrain_profile',athlete,from,to}});
      if(error||!data?.complete||data.athlete!==athlete||data.from!==from||data.to!==to||!Array.isArray(data.metrics)||!Array.isArray(data.records))throw new Error('Lecture Nolio incomplète ou indisponible : aucune valeur importée.');
      const response = await supabase.functions.invoke('nolio-v2-oauth', {body:{action:'athlete_targets',athlete,keys:runningKeys}}).catch(() => null);
      const targets = response?.data?.targets;
      const evidence:TerrainEvidence = {...data, runningTargets:Array.isArray(targets) ? targets : []};
      const result = buildTerrainProfile(evidence);
      const unavailable = !Array.isArray(targets) || targets.some(t => ['rate_limited','unreadable'].includes(t.status));
      setReserveWarning(unavailable ? 'Lecture des références de course Nolio incomplète.' : '');
      setPreview({data:evidence,result});
    }catch(e){setError(e instanceof Error?e.message:'Lecture Nolio impossible.');}
    finally{setBusy(false);}
  };
  const toggle=(key:string,checked:boolean)=>setSelected(prev=>{const next=new Set(prev);if(checked)next.add(key);else next.delete(key);return next;});
  const filled=(key:string)=>String(current[key]??'').trim()!=='';
  const critical=criticalEnvelope(current.critical_metrics);
  const previous = old?.runningReferences ?? [];
  const availableReference=(r:typeof previous[number])=>onSupplement?!previous.some(p=>p.key===r.key):canImportReference(r,previous);
  const knownRecovery=!!onSupplement && !!preview && preview.result.recovery.every(m=>old?.recovery.some(previous=>previous.key===m.key));
  const reserveValues = preview?.result.runningReferences ?? [];
  const identityConflict = !!old && !!athlete && old.athlete !== athlete;
  const selectable=preview && !identityConflict?[...preview.result.proposals.filter(p=>!filled(p.field)).map(p=>p.field),...Object.keys(preview.result.critical).filter(k=>!(k in critical)),...reserveValues.filter(availableReference).map(r=>r.key)]:[];
  const validSelection=new Set([...selected].filter(k=>selectable.includes(k)));
  const submit=async()=>{
    if(!preview || busy || identityConflict || !identity || preview.data.athlete!==athlete) return;
    if(onSupplement) {
      setBusy(true);setError('');setSaved(false);
      try {await onSupplement(preview.data,preview.result,validSelection,recovery&&!knownRecovery);setSaved(true);}
      catch(e){setError(e instanceof Error?e.message:'Enregistrement impossible.');return;}
      finally {setBusy(false);}
    } else onApply(preview.data,preview.result,validSelection,recovery);
    setSelected(new Set());setRecovery(false);
  };
  const count=(preview?.result.proposals.length??0)+Object.keys(preview?.result.critical??{}).length+reserveValues.length;
  return <section className="min-w-0 space-y-3 rounded-xl border border-primary/30 bg-primary/5 p-3">
    <button type="button" className="flex w-full min-h-11 items-center gap-3 text-left" aria-expanded={open} disabled={busy} onClick={()=>setOpen(!open)}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Sparkles className="h-5 w-5"/></div>
      <span className="min-w-0 flex-1"><span className="block font-semibold text-sm">Profil de départ Nolio / Garmin</span><span className="block text-xs text-muted-foreground">Option facultative · estimations de terrain à vérifier</span></span>
      <Badge variant="outline">{open?'Fermer':'Ouvrir'}</Badge>
    </button>
    {old&&<p className="text-xs text-muted-foreground">Dernier import : {old.from} → {old.to} · {old.proposals.length} repères de terrain · {old.recovery.length} indicateurs Garmin.</p>}
    {open&&<div className="space-y-4">
      {onSupplement&&<p className="text-sm font-medium">Compléter le bilan du {snapshotDate}. Seules les données manquantes que tu coches seront ajoutées.</p>}
      <p className="text-xs text-muted-foreground">Analyse les records et données quotidiennes disponibles sans exiger de testing. Rien n'est enregistré automatiquement. Les tests, seuils confirmés et cases déjà remplies restent prioritaires.</p>
      <div className="space-y-2">
        <Label htmlFor="terrain-athlete">Athlète Nolio</Label>
        <select id="terrain-athlete" className="h-11 w-full rounded-md border border-input bg-background px-2 text-sm" disabled={busy||!athletes} value={athlete} onChange={e=>{setAthlete(e.target.value);reset();}}>
          <option value="">{athletes?'Sélectionner un athlète':'Chargement…'}</option>{athletes?.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}
        </select>
        <label className="flex items-start gap-2 text-sm py-2"><Checkbox disabled={busy||!athlete} checked={identity} onCheckedChange={v=>{setIdentity(v===true);setPreview(null);}}/><span>Je confirme que cet athlète Nolio correspond à <b>{athleteName}</b>.</span></label>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="min-w-0"><Label htmlFor="terrain-from">Du</Label><Input id="terrain-from" type="date" disabled={busy} value={from} max={to} onChange={e=>{setFrom(e.target.value);reset();}}/></div>
          <div className="min-w-0"><Label htmlFor="terrain-to">Au (inclus)</Label><Input id="terrain-to" type="date" disabled={busy} value={to} min={from} max={iso(new Date())} onChange={e=>{setTo(e.target.value);reset();}}/></div>
        </div>
        {!valid&&<p className="text-xs text-destructive">Choisir une période passée de 180 jours maximum.</p>}
        <Button type="button" className="w-full min-h-11 h-auto whitespace-normal" disabled={busy||!identity||!athlete||!valid} onClick={search}><Search className="mr-2 h-4 w-4 shrink-0"/>{busy?'Lecture Nolio / Garmin…':'Analyser le profil'}</Button>
      </div>
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
      {preview&&<>
        <div className="rounded-lg border bg-background p-3 space-y-2">
          <div className="flex items-baseline justify-between gap-2"><span className="text-sm font-semibold">Repères disponibles</span><Badge variant="secondary">{count}</Badge></div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-muted" role="progressbar" aria-label="Repères prêts à sélectionner" aria-valuenow={selectable.length} aria-valuemax={Math.max(1,count)}><div className="h-full rounded-full bg-primary" style={{width:`${100*selectable.length/Math.max(1,count)}%`}}/></div>
          <p className="text-xs text-muted-foreground">{selectable.length} champs disponibles sur {count}. Les valeurs existantes sont protégées.</p>
        </div>
        {identityConflict&&<p role="alert">Ce bilan contient déjà un import pour un autre identifiant Nolio. Vérifie l’athlète sélectionné.</p>}
        <div className="space-y-2 rounded-lg border bg-background p-3">
          <h4 className="font-semibold">Réserves de course · D′ et W′</h4>
          <p className="text-xs text-muted-foreground">Dernière valeur déclarée par métrique, si elle date de la période choisie.</p>
          {reserveWarning && <p role="status">{reserveWarning}</p>}
          {!reserveWarning && !reserveValues.length && <p className="text-sm">Aucune référence Nolio exploitable sur cette période.</p>}
          {reserveValues.map(r=><label key={r.key} className="flex items-center gap-2 min-h-11 text-sm">
            <Checkbox disabled={busy||identityConflict||!availableReference(r)} checked={validSelection.has(r.key)} onCheckedChange={v=>toggle(r.key,v===true)}/>
            <span>{runLabels[r.key]} · <b>{decimal(r.value)} {r.unit}</b> · {r.date}{!availableReference(r) && ' · Déjà renseigné'}</span>
          </label>)}
          <a className="inline-block py-2 text-sm underline" href="/critical-metrics#reserves-course">Analyser ou simuler une séance de course</a>
        </div>
        {preview.result.restricted.length>0&&<p className="text-xs text-muted-foreground">Données restreintes par le fournisseur : {preview.result.restricted.join(', ')}.</p>}
        {count===0&&<p className="text-sm">Aucun repère exploitable sur cette période. Rien à compléter automatiquement.</p>}
        <div className="space-y-2">
          {preview.result.proposals.map(p=><label key={p.field} className="flex min-w-0 items-start gap-2 rounded-lg border bg-background p-3">
            <Checkbox className="mt-1" aria-label={p.label} disabled={busy||identityConflict||filled(p.field)} checked={validSelection.has(p.field)} onCheckedChange={v=>toggle(p.field,v===true)}/>
            <span className="min-w-0 flex-1 space-y-1">
              <span className="flex flex-wrap items-center justify-between gap-1"><span className="font-medium text-sm">{p.label}</span><Badge variant="outline">{filled(p.field)?'Déjà renseigné':kindLabel[p.kind]}</Badge></span>
              <span className="block text-lg font-semibold tabular-nums">{p.value} <span className="text-xs font-normal text-muted-foreground">{p.unit}</span></span>
              <span className="block text-xs text-muted-foreground">{p.detail} · {p.date}</span>
              {p.range&&<span className="block text-xs text-muted-foreground">{p.range}</span>}
            </span>
          </label>)}
          {Object.entries(preview.result.critical).map(([k,v])=>v&&<label key={k} className="flex items-start gap-2 rounded-lg border bg-background p-3">
            <Checkbox className="mt-1" aria-label={k==='running'?'Vitesse critique indicative':k==='cycling'?'Puissance critique indicative':'Puissance critique CAP indicative'} checked={validSelection.has(k)} disabled={busy||identityConflict||k in critical} onCheckedChange={c=>toggle(k,c===true)}/>
            <span className="min-w-0 flex-1"><span className="block text-sm font-medium">{k==='running'?'Vitesse critique · CAP':k==='cycling'?'Puissance critique · vélo':'Puissance critique · CAP'}</span><span className="block text-lg font-semibold">{k==='running'?`${(v.critical*3.6).toFixed(2)} km/h`:`${Math.round(v.critical)} W`}</span>{k!=='cycling'&&<span className="block text-sm">{k==='running'?`D′ estimée · ${decimal(v.reserve)} m`:`W′ course estimée · ${decimal(v.reserve/1000)} kJ`}</span>}<Badge variant="outline">{k in critical?'Déjà renseigné':'Estimation non validée'}</Badge><span className="block text-xs text-muted-foreground mt-1">{v.efforts.length} records · résidu max. {v.residualPct.toFixed(1)} % · aucune prescription d'intervalles.</span><span className="block text-xs text-muted-foreground">{v.warnings.join(' ')}</span></span>
          </label>)}
        </div>
        {preview.result.recovery.length>0&&<div className="space-y-2 rounded-lg border bg-background p-3">
          <div className="flex items-center gap-2 text-sm font-semibold"><Activity className="h-4 w-4 text-primary"/> Références Garmin · 30 derniers jours</div>
          <div className="grid gap-2 sm:grid-cols-2">
            {preview.result.recovery.map(m=><div key={m.key} className="min-w-0 rounded-md border p-2"><p className="text-xs text-muted-foreground">{m.label}</p><p className="text-lg font-semibold tabular-nums">{terrainRecoveryDisplay(m,m.median)}</p><p className="text-xs text-muted-foreground">Médiane · {m.count} relevés</p><p className="text-xs">Dernier : {terrainRecoveryDisplay(m,m.latest)} ({m.date})</p></div>)}
          </div>
          <label className="flex items-center gap-2 text-sm"><Checkbox disabled={knownRecovery||busy} checked={recovery&&!knownRecovery} onCheckedChange={c=>setRecovery(c===true)}/>{knownRecovery?'Références Garmin déjà renseignées':onSupplement?'Ajouter les références Garmin manquantes':'Conserver ces références dans le bilan (information uniquement)'}</label>
        </div>}
        <p className="text-xs text-muted-foreground">La VO₂max de montre reste informative. Les VLamax/TTE ne sont jamais présentées comme mesurées. Ajuste les valeurs dans la fiche après import.</p>
        <Button type="button" className="w-full min-h-11 h-auto whitespace-normal" disabled={busy||identityConflict||!identity||preview.data.athlete!==athlete||(!validSelection.size&&(!recovery||knownRecovery))} onClick={submit}>
          <Check className="mr-2 h-4 w-4 shrink-0"/>{onSupplement?'Ajouter la sélection au bilan existant':`Préremplir ${validSelection.size} repère${validSelection.size===1?'':'s'} sélectionné${validSelection.size===1?'':'s'}`}{recovery&&!knownRecovery?' + Garmin':''}</Button>
        {saved&&<p role="status" className="text-sm font-medium">Sélection enregistrée dans le bilan du {snapshotDate}.</p>}
        {!onSupplement&&<p className="text-xs text-muted-foreground">Enregistre ensuite normalement le bilan pour actualiser le Compass.</p>}
      </>}
    </div>}
  </section>;
}
