/** Existing manual test capture boundary. No new threshold, no inference of
 * actual test date, no writing to another sport/athlete or replacing new data. */
import {MANUAL_TTE_CAPTURE,reviewManualTte,validTestDate} from "@/lib/testMeasurementReview";
import type {Json} from "@/integrations/supabase/types";
import type {DbSnapshot} from "@/hooks/useCloudData";

type LinkSnapshot=Pick<DbSnapshot,"id"|"athlete_id"|"updated_at"|"field_sources"|"ftp"|"pace_threshold_sec_per_km"|"tte_observed_min"|"tte_observed_min_run">;
const record=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const explicitDate=(v:unknown):string|null=>{
  const m=record(v),hasPrimary=Object.prototype.hasOwnProperty.call(m,"testDate"),hasSecondary=Object.prototype.hasOwnProperty.call(m,"date");
  if(hasPrimary&&hasSecondary&&m.testDate!==m.date)return null;
  const d=hasPrimary?m.testDate:m.date;
  return validTestDate(d)?d:null;
};
type LinkResult={ok:true;patch:Partial<DbSnapshot>;expectedUpdatedAt:string}|{ok:false;reason:string};

export function manualTteSnapshotPatch(raw:Record<string,unknown>,sport:string,snapshot:LinkSnapshot|null,athleteId:string,testId:string,today:string):LinkResult {
  const reject=(reason:string):LinkResult=>({ok:false,reason});
  const review=reviewManualTte(raw,sport,today);
  if(review.ok===false)return review;
  if(raw.captureProtocol!==MANUAL_TTE_CAPTURE||!testId)return reject("Fiche sauvegardée et protocole structuré nécessaires.");
  if(!snapshot||snapshot.athlete_id!==athleteId||!snapshot.updated_at)return reject("Bilan de référence ou version non confirmée.");
  const fs=record(snapshot.field_sources);
  const field=sport==="bike"?"ftp":"pace_threshold_sec_per_km";
  const column=sport==="bike"?"tte_observed_min":"tte_observed_min_run";
  const thresholdMeta=record(fs[field]);
  if(typeof thresholdMeta.source!=="string"||!thresholdMeta.source.trim()||thresholdMeta.estimate===true||thresholdMeta.nonMaximal===true||thresholdMeta.maximal===false||
    /^(calculator|watch|estimation|estimated|estimate|inferred|provisional|model)$/i.test(thresholdMeta.source.trim()))
    return reject("La provenance du seuil choisi dans le bilan n’est pas déclarée ou est provisoire.");
  if(snapshot[field]!==review.reference||explicitDate(fs[field])!==review.thresholdDate)
    return reject("La valeur ou la date du seuil du bilan diffère du test déclaré. Fiche conservée, bilan inchangé.");
  // A later or undated active hold must not silently be overwritten, even if
  // the threshold values are identical. Its original metadata stays intact.
  if(snapshot[column]!=null){
    const previous=explicitDate(fs[column]);
    if(!previous||previous>=review.testDate)return reject("Durée déjà au bilan, plus récente, même date ou date inconnue. Fiche conservée sans remplacement.");
  }
  const meta={
    source:"manual_tte",captureProtocol:MANUAL_TTE_CAPTURE,testId,
    value:review.minutes,thresholdReference:raw.thresholdReference as string,testDate:review.testDate,thresholdDate:review.thresholdDate,
    ...(sport==="bike"?{refW:review.reference,actualW:review.actual}:{refPaceSec:review.reference,actualPaceSec:review.actual}),
    thresholdConfirmed:true,continuousConfirmed:true,exhaustionConfirmed:true,conditionsConfirmed:true,protocolCapped:false,
  };
  return {ok:true,patch:{[column]:review.minutes,field_sources:{...fs,[column]:meta} as Json,...(sport==="bike"?{tte_mode:"OBSERVED"}:{})},expectedUpdatedAt:snapshot.updated_at};
}
