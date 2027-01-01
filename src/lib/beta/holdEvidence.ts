/** Read-only replay of already documented continuous holds. These are conditional
 * bounds under the existing monotonic assumption, never a point estimate of TTE. */
import {fieldHoldBounds,fieldIntensity,HOLD_PROTOCOL,validHold,type HoldSport} from "@/lib/diagnostic/fieldHold";
import {validTestDate} from "@/lib/testMeasurementReview";
import {dateLimits} from "./criticalFitReview";
import {sourceEntry} from "./nativeGIndex";
import {registrationDay} from "./testArchiveReview";
import type {CrossReading} from "./crossReading";
import type {DossierContext,DossierSnapshot} from "./fromDossier";

export type HoldTestRecord={id:string;athlete_id:string;type:string;sport:string|null;date:string;raw:unknown};
export type HoldWindow={
  scope:"through"|"outside";
  label:string;
  status:"bornes"|"contradiction"|"non_evalue";
  low:number|null;high:number|null;
  note:string; excluded:number;
};
export type HoldEvidence={sport:HoldSport;reference:string;windows:HoldWindow[];unattached:number;lines:string[]};
export const HOLD_LIMIT="Bornes conditionnelles en conditions déclarées comparables, sous hypothèse monotone. Ni TTE mesurée, ni prévision, ni durabilité après un effort long.";
const fmt=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:2});
export const holdDisplay=(w:HoldWindow)=>w.status==="contradiction"?"Bornes contradictoires":w.status==="non_evalue"?"Non évalué":
  [w.low==null?null:"≥ "+fmt(w.low)+" min",w.high==null?null:"≤ "+fmt(w.high)+" min"].filter(Boolean).join(" ; ");

export function readHoldEvidence(snapshot:DossierSnapshot|null,sport:HoldSport,ctx:DossierContext,reading:CrossReading):HoldEvidence|null{
  const {athleteId}=ctx;
  if(!athleteId)return null;
  const records=(ctx.holdTests??[]).filter(r=>r.athlete_id===athleteId&&r.type===HOLD_PROTOCOL&&r.sport===sport);
  if(!records.length)return null;
  const today=validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10);
  const day=snapshot?.date;
  const field=sport==="bike"?"ftp":"pace_threshold_sec_per_km";
  const ref=snapshot?.[field];
  const native=sourceEntry(reading.gIndex.native.entries.find(e=>e.field===field));
  const documented=typeof ref==="number"&&Number.isFinite(ref)&&ref>0&&native?.verdict==="utilisee"&&!native.reason
    &&native.provenance.startsWith("Provenance déclarée :")&&validTestDate(native.date)&&validTestDate(day)&&day<=today&&native.date<=day
    &&!dateLimits(native.date,today,"de référence").length&&!reading.gIndex.native.powerConflicts?.some(c=>c.fields.includes(field));
  const reference=documented?fieldIntensity(sport,ref)+" · seuil du "+native.date:"Seuil du bilan non documenté pour ces fiches";
  const groups:{through:boolean;rows:{row:HoldTestRecord;day:string}[]}[]=[{through:true,rows:[]},{through:false,rows:[]}];
  const ids=new Map<string,number>();
  for(const r of records)ids.set(r.id,(ids.get(r.id)??0)+1);
  let unattached=0;
  for(const row of records){
    const registered=registrationDay(row.date);
    if(!registered||registered>today||!validTestDate(day)||day>today){unattached++;continue;}
    groups[registered<=day?0:1].rows.push({row,day:registered});
  }
  const windows:HoldWindow[]=groups.filter(g=>g.rows.length).map(g=>{
    const scope=g.through?"through":"outside";
    const label=g.through?"Enregistrées au plus tard le jour du bilan":"Hors bilan de référence";
    const invalid=(note:string,excluded=g.rows.length):HoldWindow=>({scope,label,status:"non_evalue",low:null,high:null,note,excluded});
    if(!documented)return invalid("Seuil daté et provenance admissible nécessaires ; aucune durée transférée.");
    const accepted=g.rows.flatMap(({row,day})=>{
      const h=row.raw;
      if(typeof row.id!=="string"||!row.id||ids.get(row.id)!==1||!validHold(h,today)||h.sport!==sport||h.day>day||
        h.reference!==ref||h.referenceDate!==native.date||dateLimits(h.day,today,"de tenue").length)return [];
      return [{...row,date:day,raw:h}];
    });
    const excluded=g.rows.length-accepted.length;
    if(!accepted.length)return invalid("Aucune fiche compatible : date, seuil exact (valeur et date), conditions, arrêt et fraîcheur à vérifier.",excluded);
    const latest=accepted.reduce((m,r)=>r.raw.day>m?r.raw.day:m,"");
    if(new Set(accepted.filter(r=>r.raw.day===latest).map(r=>r.raw.conditions.trim().toLowerCase())).size>1)
      return invalid("Conditions divergentes au dernier jour d’effort : aucune série choisie arbitrairement.",excluded);
    // Existing reader selects only the most recent comparable conditions and
    // date window; it does not interpolate between intensities.
    const bounds=fieldHoldBounds(accepted,athleteId,sport,ref,today);
    if(!bounds)return invalid("Fiches compatibles mais aucune borne dans les conditions et la fenêtre retenues.",excluded);
    const low=bounds.low>0?bounds.low:null,high=bounds.high;
    return {scope,label,status:bounds.conflict?"contradiction":"bornes",low,high,excluded,note:bounds.note+(bounds.conflict?" · Contradiction : ne pas combiner ni conclure.":"")};
  });
  const lines=[reference,...windows.map(w=>w.label+" : "+holdDisplay(w)+(w.status==="contradiction"?" (minimum "+fmt(w.low!)+" min ; maximum "+fmt(w.high!)+" min)":"")+". "+w.note+(w.excluded?" · "+w.excluded+" fiche(s) écartée(s).":"")),
    ...(unattached?[unattached+" fiche(s) non rattachable(s) à un bilan daté."]:[]),HOLD_LIMIT];
  return {sport,reference,windows,unattached,lines};
}
