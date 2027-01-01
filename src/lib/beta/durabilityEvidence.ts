/** Read-only replay of two distinct existing TFCL records. No data fetch, physiological
 * classification, new threshold, TTE reconstruction, or input to the engines. */
import { MIN_DURATION_MIN, MIN_SESSIONS, summarizeDurability, type DurabilitySession } from "@/lib/durability/longSessionDurability";
import { durabilityProtocol, intensity, pairedDecoupling, validPair, type EnduranceSport } from "@/lib/diagnostic/durabilityDay";
import { validTestDate } from "@/lib/testMeasurementReview";
import type { DossierSnapshot } from "./fromDossier";

export type DurabilityTestRecord = { athlete_id:string; type:string; sport?:string|null; raw:unknown };
/** Values from a replayable stored aggregate only; no session names, ids or streams. */
export type Best20Point = { date:string; durationMin:number; changePct:number; afterBilan:boolean|null };
type Readout = { status:"absent"|"enregistre"|"descriptif"; value:number|null; recorded:number|null; date:string|null; detail:string; athleteLine:string; best20Points?:Best20Point[] };
export type DurabilityEvidence = { sport:EnduranceSport; long:Readout; pair:Readout; laterPair:Readout|null; coachLines:string[]; athleteLines:string[] };
/** Existing three-month historical cutoff for descriptive durability observations. */
export const DURABILITY_CURRENT_WINDOW_DAYS=90;
export const DURABILITY_LIMITS = "Résistance mécanique et enchaînement : non évalués sans charge préalable, transition et conditions documentées. Ni le TTE ni la dérive cardiaque isolée ne les établissent.";
const obj=(x:unknown):Record<string,unknown>=>x&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
const json=(x:unknown)=>{ if(typeof x==="string"){try{return obj(JSON.parse(x));}catch{return {};}}return obj(x); };
const finite=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x);
const fmt=(x:number)=>x.toLocaleString("fr-FR",{maximumFractionDigits:1});
const pct=(x:number)=> (x>0?"+":x<0?"−":"")+fmt(Math.abs(x))+" %";
const sportName=(s:EnduranceSport)=>s==="bike"?"Vélo":"CAP";
const no=(detail:string,recorded:number|null=null,date:string|null=null):Readout=>({status:recorded===null?"absent":"enregistre",recorded,value:null,date,detail,athleteLine:recorded===null?"Pas de résultat exploitable : "+detail:"Chiffre enregistré "+pct(recorded)+", à vérifier : "+detail});
const blocked=(detail:string,date:string|null=null,recorded:number|null=null):Readout=>({...no(detail,recorded,date),status:"enregistre"});
export function durabilityDisplay(r:Readout):string {
  return r.value!==null?pct(r.value):r.recorded!==null?pct(r.recorded)+" (enregistré, non vérifié)":r.status==="enregistre"?"Non vérifié":"—";
}

// Native producer independently rounds both window averages and the percentage to 0.1.
// Replay interval arithmetic, not exact division of rounded values (especially for speed).
function roundedChangeCompatible(early:number,late:number,change:number) {
  const lo=100*(Math.max(0,late-.05)/(early+.05)-1);
  const hi=early>.05?100*((late+.05)/(early-.05)-1):Infinity;
  return change+.05>=lo-1e-8&&change-.05<=hi+1e-8;
}
function longEvidence(snapshot:DossierSnapshot|null,sport:EnduranceSport,today:string):Readout {
  const raw=obj(json(snapshot?.critical_metrics).durability)[sport];
  if(raw==null)return no("Aucune estimation de sorties longues enregistrée dans ce bilan. Les sorties habituelles peuvent suffire ; aucun nouveau test obligatoire.");
  const d=obj(raw), recorded=finite(d.meanChangePct)?d.meanChangePct:null;
  const from=d.from,to=d.to;
  const saved=typeof d.savedAt==="string"&&Number.isFinite(Date.parse(d.savedAt))?d.savedAt.slice(0,10):null;
  const date=validTestDate(to)?to:null;
  const rows=Array.isArray(d.sessions)?d.sessions.map(obj):[];
  const restrictions:string[]=[];
  if(d.status!=="estimate"||d.method!=="best20_early_vs_last_third"||d.windowVersion!==2)
    restrictions.push("Méthode/fenêtres natives v2 non établies (archive historique ou protocole inconnu).");
  if(d.unit!==(sport==="bike"?"W":"vitesse"))restrictions.push("Unité incompatible avec la discipline.");
  if(!validTestDate(from)||!validTestDate(to)||from>to||to>today||!validTestDate(saved)||saved>today||saved<from)
    restrictions.push("Période ou date d'enregistrement absente, future ou incohérente.");
  if(rows.length<MIN_SESSIONS||new Set(rows.map(r=>r.id)).size!==rows.length)
    restrictions.push("Sorties distinctes insuffisantes ou doublons : agrégat non rejoué.");
  const validRows=rows.every(r=>typeof r.id==="string"&&!!r.id.trim()&&validTestDate(r.date)&&validTestDate(from)&&validTestDate(to)&&r.date>=from&&r.date<=to&&r.date<=today&&(!saved||r.date<=saved)
    &&finite(r.durationMin)&&r.durationMin>=MIN_DURATION_MIN[sport]&&finite(r.early)&&r.early>0&&finite(r.late)&&r.late>=0
    &&finite(r.changePct)&&roundedChangeCompatible(r.early,r.late,r.changePct));
  if(!validRows)restrictions.push("Au moins une sortie a des dates, durée, fenêtres ou variation enregistrée incohérentes.");
  if(!restrictions.length){
    const replay=summarizeDurability(sport,rows as unknown as DurabilitySession[],from as string,to as string,d.savedAt as string);
    if(!replay||recorded===null||Math.abs(replay.meanChangePct-recorded)>1e-8)restrictions.push("Moyenne des variations enregistrées non reproductible.");
  }
  if(restrictions.length)return blocked(restrictions.join(" "),date,recorded);
  if(recorded===null)return blocked("Moyenne non disponible.",date);
  const days=rows.map(r=>r.date as string).sort();
  const actualLast=days[days.length-1];
  const later=validTestDate(snapshot?.date)?actualLast>snapshot.date: false;
  const timeNote=later?" Sorties postérieures à la date du bilan : observations associées, pas une mesure du jour du bilan.":!validTestDate(snapshot?.date)?" Date du bilan non établie : pas d'attribution au jour du bilan.":"";
  const caution=rows.length<3?" Seulement deux sorties (prudence du lecteur stable).":"";
  const stale=(Date.parse(today)-Date.parse(actualLast))/86400000>DURABILITY_CURRENT_WINDOW_DAYS?" Dernière sortie il y a plus de trois mois : observation historique.":"";
  const detail=`Best20 : ${pct(recorded)} sur ${rows.length} sorties distinctes (${days[0]} → ${actualLast} ; enregistré le ${saved}). Meilleur 20 min dans le premier tiers après 10 min, contre le dernier tiers ; négatif = puissance/vitesse plus faible en fin de sortie. Moyenne et arrondis cohérents avec les champs stockés ; flux et fenêtres réels non rejoués, intensité, terrain, chaleur, ravitaillement et effort volontaire non vérifiés.${sport==="run"?" Unité précise du flux de vitesse non stockée ; seule la variation relative est lue.":""}${timeNote}${caution}${stale}`;
  const best20Points:Best20Point[]=rows.map(r=>({date:r.date as string,durationMin:r.durationMin as number,changePct:r.changePct as number,afterBilan:validTestDate(snapshot?.date)?(r.date as string)>snapshot.date:null})).sort((a,b)=>a.date.localeCompare(b.date));
  return {status:"descriptif",value:recorded,recorded,date:actualLast,best20Points,detail,athleteLine:`Sur ${rows.length} sorties longues, variation de la meilleure ${sport==="bike"?"puissance":"vitesse"} sur 20 min en fin de sortie : ${pct(recorded)}. Cela décrit ce que tu as réalisé, pas ce que tu aurais pu produire au maximum. Ton coach vérifie si les conditions étaient comparables.${timeNote}${caution}${stale}`};
}

function pairEvidence(snapshot:DossierSnapshot|null,sport:EnduranceSport,tests:readonly DurabilityTestRecord[],athleteId:string|undefined,today:string,window:"through"|"after"="through"):Readout|null {
  if(!athleteId)return window==="after"?null:no("Périmètre athlète non établi : aucun test pairé lu.");
  if(!validTestDate(snapshot?.date)||snapshot.date>today)return window==="after"?null:no("Date du bilan non admissible : aucun test pairé associé.");
  const through=snapshot.date;
  const rows=tests.filter(t=>t.athlete_id===athleteId&&t.type===durabilityProtocol)
    .map(t=>({row:t,raw:json(t.raw)}))
    .filter(({row,raw})=>raw.sport===sport||row.sport===sport||(!["bike","run"].includes(String(raw.sport))&&!["bike","run"].includes(String(row.sport))));
  const undated=rows.some(({raw})=>!validTestDate(raw.day)||raw.day>today);
  const later=rows.some(({raw})=>validTestDate(raw.day)&&raw.day>through&&raw.day<=today);
  if(window==="after"&&!later)return null;
  const laterNote=window==="through"&&later?" Des tests postérieurs au bilan existent : ils ne sont pas rattachés à ce jour de référence.":"";
  if(undated)return blocked("Au moins un test pairé du périmètre a une date réelle absente, invalide ou future ; sélection non fiable."+laterNote);
  const dated=rows.filter(({raw})=>validTestDate(raw.day)&&raw.day<=today&&(window==="through"?raw.day<=through:raw.day>through)).sort((a,b)=>String(b.raw.day).localeCompare(String(a.raw.day)));
  if(!dated.length)return no("Aucun test pairé enregistré à la date du bilan."+laterNote);
  const {row,raw}=dated[0],day=String(raw.day);
  if(dated.filter(v=>v.raw.day===day).length!==1)return blocked("Plusieurs tests pairés le même dernier jour : impossibilité de choisir sans preuve.",day);
  if(!validPair(raw)||raw.sport!==sport||(row.sport!=null&&row.sport!==sport)||![raw.target,raw.early,raw.late].every(v=>Number.isFinite(intensity(sport,v))))
    return blocked("Dernier test pairé incomplet ou contradictoire : discipline, durée, cible, valeurs, FC, ressenti ou contexte à vérifier."+laterNote,day);
  const value=pairedDecoupling(raw);
  if(!finite(value))return blocked("Découplage non reproductible à partir des entrées.",day);
  const unit=sport==="bike"?"W":"min/km";
  const detail=`Deux blocs TFCL du ${day} : ${pct(value)} (positif = baisse de puissance/vitesse par battement). Cible déclarée ${raw.target} ${unit} ; début ${raw.early} ${unit}, FC ${raw.hr1} bpm, ressenti ${raw.rpe1}/10 ; fin ${raw.late} ${unit}, FC ${raw.hr2} bpm, ressenti ${raw.rpe2}/10 ; ${raw.between} min entre les blocs de 10 min. FC des 5 dernières minutes déclarée. Calcul natif sur valeurs saisies, contexte libre présent mais respect de la cible, conditions, interruptions et type de charge non établis. Aucun seuil de classement appliqué.${laterNote}`;
  return {status:"descriptif",value,recorded:null,date:day,detail,athleteLine:`Deux blocs du ${day} : découplage ${pct(value)}. On compare la ${sport==="bike"?"puissance":"vitesse"} par battement avant et après ${raw.between} min d'effort. Un chiffre positif indique moins de puissance ou de vitesse par battement, mais ne prouve pas une baisse de capacité ; la chaleur, le terrain, l'intensité et le ravitaillement comptent.${laterNote}`};
}
export function readDurabilityEvidence(snapshot:DossierSnapshot|null,sport:EnduranceSport,ctx:{today:string;athleteId?:string;durabilityTests?:readonly DurabilityTestRecord[]}):DurabilityEvidence {
  const long=longEvidence(snapshot,sport,ctx.today),pair=pairEvidence(snapshot,sport,ctx.durabilityTests??[],ctx.athleteId,ctx.today)!;
  const laterPair=pairEvidence(snapshot,sport,ctx.durabilityTests??[],ctx.athleteId,ctx.today,"after");
  const laterLabel="Observation pairée postérieure — hors bilan";
  const laterNote=" Cette observation ne remplace pas celle du bilan et ne change ni son Goal Fit ni son rang.";
  const prefix=sportName(sport);
  return {sport,long,pair,laterPair,coachLines:[`${prefix} · Sorties longues (Best20) : ${long.status==="enregistre"&&long.recorded!==null?durabilityDisplay(long)+". ":""}${long.detail}`,`${prefix} · Découplage (deux blocs) : ${pair.detail}`,...(laterPair?[`${prefix} · ${laterLabel} : ${laterPair.detail}${laterNote}`]:[]),DURABILITY_LIMITS],
    athleteLines:[`${prefix} · Sorties longues : ${long.athleteLine}`,`${prefix} · Deux blocs : ${pair.athleteLine}`,...(laterPair?[`${prefix} · ${laterLabel} : ${laterPair.athleteLine}${laterNote}`]:[]),DURABILITY_LIMITS]};
}
