/** Two coach-selected testing dossiers, never automatic historical profiling.
 * No latest/nearest lookup, no imputation, no effect on the current dossier or plans. */
import { validTestDate } from "@/lib/testMeasurementReview";
import { criticalEnvelope, parseStoredCriticalMetrics } from "@/lib/criticalMetrics";
import { readNativeGIndex, nativeDisplay, envelopeDisplay, type NativeGIndex } from "./nativeGIndex";
import type { DossierSnapshot } from "./fromDossier";

export type PairSport = "bike" | "run";
export interface PairSnapshot extends DossierSnapshot { id:string; athlete_id:string; }
export interface TestingDaySelection { athleteId:string; firstId:string; secondId:string; sport:PairSport; }
export interface TestingDayPair {
  sport:PairSport;
  first:{date:string; value:string; envelope:string; status:string; coverage:string};
  second:{date:string; value:string; envelope:string; status:string; coverage:string};
  /** A difference on the unchanged native scale, not a physiological progression. */
  delta:number|null;
  envelopeOverlap:boolean|null;
  reasons:string[];
  coachLines:string[];
  athleteLines:string[];
}
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const normalized=(v:unknown)=>typeof v==="string"?v.trim().toLowerCase().replace(/\s+/g," "):"";
const day=(v:string)=>v.split("-").reverse().join("/");
const fields:Record<PairSport,string[]>={bike:["ftp","pmax_5s","p30s_w","p60s_w","map5min_w"],run:["vma","pace_threshold_sec_per_km","sprint_15s_distance"]};
const metas=(s:PairSnapshot,field:string)=>obj(obj(s.field_sources)[field]);
const cpDates=(s:PairSnapshot)=>normalized(metas(s,"ftp").source)==="cp_test"
  ? (parseStoredCriticalMetrics(s.critical_metrics).cycling?.efforts??[]).map(e=>e?.date).filter(validTestDate):[];
/** Replay each explicitly selected dossier as of its declared test window, not
 * "today's" freshness. Future dates never qualify. This is not a current profile. */
function replay(s:PairSnapshot,sport:PairSport,today:string) {
  const critical=criticalEnvelope(s.critical_metrics);
  const candidates=[s.date,...fields[sport].map(f=>metas(s,f).testDate),
    ...(sport==="bike"?cpDates(s):[obj(critical.trackVma).date,obj(critical.trackSprints).date,
      parseStoredCriticalMetrics(s.critical_metrics).running?.latestEffortDate])].filter(validTestDate);
  const asOf=candidates.filter(d=>d<=today).sort().at(-1)??today;
  const g=readNativeGIndex(s,sport,{today:asOf});
  const dates=[...g.entries.filter(e=>e.verdict==="utilisee").map(e=>e.date).filter(validTestDate),...(sport==="bike"?cpDates(s):[])].sort();
  const coverage=g.entries.filter(e=>e.verdict==="utilisee").map(e=>e.field).sort();
  return {g,dates,coverage,asOf};
}
type Replay=ReturnType<typeof replay>;
function display(s:PairSnapshot,r:Replay) {
  const date=r.dates.length?day(r.dates[0])+(r.dates[0]===r.dates.at(-1)?"":" – "+day(r.dates.at(-1)!)):"dates d'effort non établies";
  return {date:`Bilan du ${day(s.date!)} · efforts : ${date}`,value:nativeDisplay(r.g),envelope:envelopeDisplay(r.g),status:r.g.statusLabel,
    coverage:r.g.entries.filter(e=>e.verdict==="utilisee").map(e=>e.label).join(", ")||"aucune entrée retenue"};
}
function methodSignature(s:PairSnapshot,field:string):string|null {
  const m=metas(s,field), source=normalized(m.source), protocol=normalized(m.protocol), conditions=normalized(m.conditions);
  // A duration label, a nominal Day and even matching watt values do not prove
  // comparable test conditions. Explicit declaration, not automatic equivalence.
  if(!source||!protocol||!conditions)return null;
  let fitSignature:unknown=null;
  if(field==="ftp"&&source==="cp_test") {
    const fit=parseStoredCriticalMetrics(s.critical_metrics).cycling;
    if(!fit||!fit.efforts.length||fit.efforts.some(e=>!e||!normalized(e.conditions)))return null;
    fitSignature=fit.efforts.map(e=>[e.durationSec,normalized(e.conditions),e.source,e.measurement]).sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b)));
  }
  return JSON.stringify([source,protocol,conditions,normalized(m.measurement),m.durationSec??m.duration_s??null,fitSignature]);
}
// The only allowed "suspect" path is a like-for-like partial coverage with
// the native FEW_POINTS warning alone: both identical reduced-weight replays,
// no claim about the fitted CP/W′ or the physiological change. Other warnings block.
function partialTwoPoints(g:NativeGIndex){return g.status==="exploratoire"&&g.replayMethod?.cpQuality==="suspect"&&g.replayMethod.cpDiagnostics.length===1&&g.replayMethod.cpDiagnostics[0]==="FEW_POINTS";}
function eligible(g:NativeGIndex){return (g.status==="rejeu_strict"||g.status==="exploratoire")&&g.value!==null&&g.envelope!==null&&!!g.replayMethod&&
  (!["suspect","implausible"].includes(g.replayMethod.cpQuality??"")||partialTwoPoints(g));}
const fmt=(v:number)=>v.toLocaleString("fr-FR",{minimumFractionDigits:2,maximumFractionDigits:2});
/** Each snapshot has its own date window and its own admissible ratios. These
 * observations are historical independently of whether a pair delta is possible. */
function signatureLine(s:PairSnapshot,r:Replay,today:string,label:string):string {
  const m=r.g.mechanicalProfile;
  const prefix=`Signature du bilan ${label} (${day(s.date!)}) · lecture de ce bilan uniquement : `;
  if(s.date!>today||!m?.ratios.length)return prefix+"rapports admissibles non disponibles.";
  return prefix+`${m.label} · confiance au moment du bilan : ${m.quality}. `+
    m.ratios.map(x=>`${x.label} : ${fmt(x.pct)} % (${x.documented?"documenté":"indicatif"})`).join(" ; ")+
    ". Pas le profil actuel, ni une estimation de VLamax.";
}
export function readTestingDayPair(selection:TestingDaySelection|null|undefined,snapshots:readonly PairSnapshot[],athleteId:string,today:string):TestingDayPair|null {
  if(!selection||!athleteId||selection.athleteId!==athleteId||selection.firstId===selection.secondId||
    !["bike","run"].includes(selection.sport)||!validTestDate(today))return null;
  const lookup=(id:string)=>snapshots.filter(s=>s.id===id&&s.athlete_id===athleteId);
  const a=lookup(selection.firstId),b=lookup(selection.secondId);
  if(a.length!==1||b.length!==1||!validTestDate(a[0].date)||!validTestDate(b[0].date))return null;
  const [first,second]=[a[0],b[0]],sport=selection.sport;
  const r1=replay(first,sport,today),r2=replay(second,sport,today);
  const reasons:string[]=[];
  if(sport==="run")reasons.push("Garde-fou CAP : les sorties natives ne sont pas interprétables comme progression glycolytique (discontinuité au sprint 140 m).");
  if(first.date>today||second.date>today)reasons.push("Bilan daté dans le futur.");
  if(first.date>=second.date)reasons.push("Dates de bilans non successives.");
  if(!eligible(r1.g)||!eligible(r2.g))reasons.push("Les deux rejeux ne sont pas admissibles au même calcul technique documenté.");
  if(JSON.stringify(r1.coverage)!==JSON.stringify(r2.coverage))reasons.push("Couverture différente : les mêmes entrées n'ont pas été retenues. Pas de reconstitution de P60 ou de P5.");
  if(r1.g.formula!==r2.g.formula||r1.g.status!==r2.g.status||JSON.stringify(r1.g.replayMethod)!==JSON.stringify(r2.g.replayMethod))reasons.push("Méthode ou niveau de rejeu différent.");
  if(!r1.dates.length||!r2.dates.length||r1.dates.at(-1)!>=r2.dates[0]||r2.dates.at(-1)!>today)
    reasons.push("Fenêtres d'efforts non successives ou chevauchantes : une ancienne mesure peut avoir été reprise dans les deux bilans.");
  if(sport==="bike")for(const f of r1.coverage.filter(f=>r2.coverage.includes(f))){
    const x=methodSignature(first,f),y=methodSignature(second,f);
    if(!x||!y)reasons.push(`${r1.g.entries.find(e=>e.field===f)?.label??f} : protocole ou conditions non déclarés.`);
    else if(x!==y)reasons.push(`${r1.g.entries.find(e=>e.field===f)?.label??f} : protocole, source ou conditions différents.`);
  }
  const one=display(first,r1),two=display(second,r2);
  const delta=reasons.length?null:(Math.round((r2.g.value!-r1.g.value!)*100)/100||0);
  const envelopeOverlap=delta==null?null:Math.max(r1.g.envelope!.low,r2.g.envelope!.low)<=Math.min(r1.g.envelope!.high,r2.g.envelope!.high);
  const firstLine=`Avant — ${one.date} : ${one.value} (enveloppe ${one.envelope}, ${one.status}) ; entrées : ${one.coverage}.`;
  const secondLine=`Après — ${two.date} : ${two.value} (enveloppe ${two.envelope}, ${two.status}) ; entrées : ${two.coverage}.`;
  const summary=delta==null?"Écart non évalué : "+reasons.join(" "):
    `Écart arithmétique sur la même échelle native : ${delta>0?"+":""}${fmt(delta)} ; enveloppes heuristiques ${envelopeOverlap?"se recouvrent":"ne se recouvrent pas"}. Cela ne démontre ni une adaptation physiologique ni une amélioration.${partialTwoPoints(r1.g)?" Couverture partielle identique : seulement deux points de régression CP, poids natifs réduits ; CP/W′ non confirmés.":""}`;
  return {sport,first:one,second:two,delta,envelopeOverlap,reasons,
    coachLines:[firstLine,signatureLine(first,r1,today,"avant"),secondLine,signatureLine(second,r2,today,"après"),summary,"Deux bilans sélectionnés explicitement. Aucun effet sur le profil actuel, le classement, l'objectif ou les prescriptions ; aucun test supplémentaire imposé."],
    athleteLines:[`Ton coach compare deux bilans choisis, sans modifier ton profil actuel : ${one.date} et ${two.date}.`,
      delta==null?"Les conditions ou données ne permettent pas de conclure à un changement de ton profil avec cet indice.":"Les deux calculs peuvent être relus sur la même échelle, mais leur différence ne prouve pas une progression physiologique.",
      "Aucun nouveau test n'est imposé et cette observation ne change pas ton plan."]};
}
