/** Exact bridge from the previously frozen Nolio 1200 s record audit into
 * the shared profile. Window remains the original 19/09–17/12/2026.
 * Inputs are authorized locally; no Nolio I/O, no personal identifiers returned.
 */
import {assessRecord,checkActivity} from "./nolioSourcedRecord.mjs";
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
const no=state=>Object.freeze({state,evidence:null,testingWaived:false,prescriptionAllowed:false});
export function adaptNolio20minRecord(input){
  if(!input||typeof input!=="object"||Array.isArray(input))return no("invalid_scope");
  const {spec,response,activity,account,subjectKey,sport,context,scopeReviewed,traceKey,dependencyKey}=input;
  const kind=sport==="run"&&context==="route"?"par":sport==="bike"&&["route","trainer"].includes(context)?"ppr":null;
  if(!kind||scopeReviewed!==true||spec?.category!==kind||typeof account!=="string"||!account.trim()||
     !opaque(subjectKey)||!opaque(traceKey)||!opaque(dependencyKey)||traceKey===subjectKey||dependencyKey===subjectKey||
     [subjectKey,traceKey,dependencyKey].includes(account))return no("invalid_scope");
  const state=assessRecord(spec,response);
  if(state!=="sourced")return no(state);
  const rec=response.data[0];
  const matched=checkActivity(rec,activity,account);
  if(matched!=="matched")return no(matched);
  // Sensor accuracy and maximality were not established by the old audit.
  // This is a dated observation only; the "protocolReviewed" flag here
  // concerns the matched record's definition (1200 s), not a test protocol.
  const evidence=Object.freeze({
    metric:sport==="run"?"record_pace_20min":"record_power_20min",
    kind:"observation",method:"matched_1200s_record",origin:"nolio_history",
    subjectKey,sport,context,key:traceKey,dependencyKey,date:rec.date,
    value:rec.value,unit:sport==="run"?"s/km":"W",provenanceReviewed:true,
    sensorReviewed:false,protocolReviewed:true,maximalityReviewed:false,review:"accepted",
  });
  return Object.freeze({state:"sourced_observation_only",evidence,
    testingWaived:false,prescriptionAllowed:false});
}
