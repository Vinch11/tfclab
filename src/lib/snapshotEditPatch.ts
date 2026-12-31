/** Sparse save of the existing reference-sheet editor.
 * A form redraw / administrative edit is not evidence of a new test.
 * Numerical calculations are still those produced by the existing serializer.
 */
import type {DbSnapshot} from "@/hooks/useCloudData";
import type {Json} from "@/integrations/supabase/types";
import {captureMassDeclaration, reviewedMassCapture} from "./testMeasurementReview";
import {TTE_THRESHOLD_TOLERANCE} from "./snapshotTestDays";

type Form=Record<string,unknown>;
type Row=Record<string,unknown>;
const obj=(v:unknown):Row=>v&&typeof v==="object"&&!Array.isArray(v)?v as Row:{};
const own=(r:Row,k:string)=>Object.prototype.hasOwnProperty.call(r,k);
const positive=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>0;
function canonical(v:unknown):unknown{
  if(Array.isArray(v))return v.map(canonical);
  if(v&&typeof v==="object")return Object.fromEntries(Object.keys(obj(v)).sort().filter(k=>obj(v)[k]!==undefined).map(k=>[k,canonical(obj(v)[k])]));
  return v??null;
}
export const sameSnapshotValue=(a:unknown,b:unknown)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
const same=sameSnapshotValue;
const meta=(v:unknown)=>typeof v==="string"?{source:v}:obj(v);
const knownDate=(v:unknown)=>own(obj(v),"testDate")||own(obj(v),"date");

/** Keep the complete evidence of an observation that exits the active column.
 * A bilan date is not a new test date. Preserve an existing independent archive. */
export function archiveHeldDuration(sources:Row,column:string,record:string,refKey:string,value:unknown,ref:number,threshold:number){
  const old=meta(sources[column]),previous=sources[record];
  const archived:Row={...old,value,[refKey]:ref,threshold,note:"Tenue à un autre seuil : hors calculs, à refaire."};
  if(!knownDate(old))archived.testDate=null;
  if(previous!=null&&!same(previous,archived)) archived.previousRecord=previous;
  sources[record]=archived;
  delete sources[column];
}

const direct:Record<string,string>={
  date:"date",cycle_tag:"cycle_tag",sport_main:"sport_main",fc_max:"fc_max",fc_repos:"fc_repos",
  weight_kg:"weight_kg",fat_pct:"fat_pct",ftp:"ftp",vma:"vma",css:"css",vo2max:"vo2max",
  vlamax:"vlamax",vlamax_run:"vlamax_run",pmax_5s:"pmax_5s",p30s_w:"p30s_w",p60s_w:"p60s_w",map5min_w:"map5min_w",
  pace_threshold:"pace_threshold_sec_per_km",sprint_15s:"sprint_15s_distance",run_pace_ref:"run_pace_ref_sec_per_km",
  run_hr_ref:"run_hr_ref_bpm",run_duration_min:"run_duration_min",run_hr_drift_pct:"run_hr_drift_pct",
  run_power_max:"running_power_max",run_power_threshold:"running_power_threshold",run_power_1s:"running_power_1s",
  run_power_5s:"running_power_5s",run_power_30s:"running_power_30s",run_power_60s:"running_power_60s",run_power_5min:"running_power_5min",
  tss_7d:"tss_7d",fatigue_state:"fatigue_state",coach_notes:"coach_notes",
};
const originFields:Record<string,string>={ftp:"ftp_origin",vma:"vma_origin",pace_threshold_sec_per_km:"pace_threshold_origin",vo2max:"vo2max_origin"};
const datedFields=new Set(["ftp","vma","pace_threshold_sec_per_km","vo2max","css","pmax_5s","p30s_w","p60s_w","map5min_w","sprint_15s_distance","vlamax","vlamax_run","run_hr_drift_pct","run_economy_score","weight_kg"]);
const confidenceInputs=["critical_metrics","ftp","ftp_origin","pace_threshold","pace_threshold_origin","vma","vma_origin","map5min_w","css","vo2max","vo2max_origin","terrain_import","protocol_quality"];
const economyInputs=["run_pace_ref","run_hr_ref","run_duration_min","run_hr_drift_pct","fc_max"];
const terrainKeys=["source","assistant","protocol","testDate","estimate","nonMaximal","workingRange","value"];

/** Candidate is the existing serializer's full result; only explicitly edited
 * fields and their existing derived dependencies may enter the database patch. */
export function snapshotEditPatch(base:DbSnapshot,before:Form,form:Form,candidate:Partial<DbSnapshot>):Partial<DbSnapshot>{
  const prev=base as unknown as Row,cand=candidate as Row,patch:Row={};
  const oldSources=obj(base.field_sources),newSources=obj(candidate.field_sources),sources={...oldSources};
  const edit=(key:string)=>!same(before[key],form[key]);
  const any=(keys:string[])=>keys.some(edit);
  const put=(key:string)=>{if(own(cand,key)&&!same(prev[key],cand[key]))patch[key]=cand[key];};
  for(const [formKey,column] of Object.entries(direct))if(edit(formKey))put(column);
  if(edit("vo2max_origin"))put("vo2max");
  if(any(confidenceInputs)){put("confidence");put("protocol_quality");}
  if(any(["critical_metrics","lab_mlss_w","lab_lactate_mmol"]))put("critical_metrics");
  if(any(economyInputs)){put("run_economy_score");put("run_economy_label");}
  if(any(["vlamax","vlamax_run","vo2max","vo2max_origin","vlamax_from_lab"])){
    for(const k of ["metabolic_profile","metabolic_score","source","vlamax_source","vlamax_protocol","vlamax_is_reference"])put(k);
  }
  if(edit("vlamax_is_reference"))put("vlamax_is_reference");
  const terrainChanged=edit("terrain_import");
  const freshTerrain=(key:string)=>{
    const m=obj(newSources[key]);
    if(!terrainChanged||m.assistant!=="nolio_terrain"||same(m,oldSources[key]))return null;
    return Object.fromEntries(terrainKeys.filter(k=>own(m,k)).map(k=>[k,m[k]]));
  };
  const relevant=new Set([...Object.values(direct), "run_economy_score"]);
  for(const column of relevant){
    if(["date","cycle_tag","sport_main","coach_notes","fatigue_state"].includes(column))continue;
    const origin=originFields[column],originEdited=origin&&edit(origin);
    const valueEdited=own(patch,column);
    if(!valueEdited&&!originEdited&&!(column==="run_economy_score"&&any(economyInputs)))continue;
    // Never reattach raw effort, confirmation or old date to a different value.
    if(column==="vo2max"){
      delete sources.vo2max;delete sources.vo2max_watch;
      const watch=obj(newSources.vo2max_watch);
      if(!positive(cand.vo2max)&&form.vo2max_origin==="watch"&&positive(watch.value)){
        sources.vo2max_watch=freshTerrain("vo2max_watch")??{source:"watch",value:watch.value,testDate:null,protocol:watch.protocol};
      }else if(positive(cand.vo2max)){
        const m=meta(newSources.vo2max);
        sources.vo2max=freshTerrain("vo2max")??{...(typeof form.vo2max_origin==="string"&&form.vo2max_origin?{source:form.vo2max_origin,protocol:m.protocol}:{}),testDate:null};
      }
      continue;
    }
    const value=own(patch,column)?patch[column]:prev[column];
    if(value==null){delete sources[column];continue;}
    const fresh=freshTerrain(column),m=meta(newSources[column]);
    // The chosen origin is a declaration, not a new test date. A blank
    // selector can't silently certify a revised value with the former origin.
    const declared=origin&&typeof form[origin]==="string"&&form[origin]?{source:form[origin],protocol:m.protocol}:{};
    if(fresh)sources[column]=fresh;
    else if(datedFields.has(column)||own(oldSources,column)||origin)sources[column]={...declared,testDate:null};
  }
  // Watch-only value edits don't change the null DB column.
  if(edit("vo2max")&&!own(patch,"vo2max")&&!edit("vo2max_origin")&&form.vo2max_origin==="watch"){
    const watch=obj(newSources.vo2max_watch);
    delete sources.vo2max_watch;
    if(positive(watch.value))sources.vo2max_watch=freshTerrain("vo2max_watch")??{source:"watch",value:watch.value,testDate:null,protocol:watch.protocol};
  }
  if((terrainChanged||Object.keys(patch).some(k=>obj(oldSources[k]).assistant==="nolio_terrain")||Object.keys(originFields).some(k=>edit(originFields[k])))&&own(newSources,"nolioTerrain"))sources.nolioTerrain=newSources.nolioTerrain;
  for(const [column,record,refKey,durationKey,refForm,thresholdKey] of [
    ["tte_observed_min","tte_observed_min_record","refW","tte_observed_min","tte_ref_w","ftp"],
    ["tte_observed_min_run","tte_observed_min_run_record","refPaceSec","tte_observed_min_run","tte_ref_pace","pace_threshold_sec_per_km"],
  ]){
    const changed=edit(durationKey)||edit(refForm);
    if(changed){
      put(column);
      // Explicit removal is respected; the sole visible archived value must
      // not reappear after clearing the duration in the editor.
      delete sources[column];
      const active=meta(newSources[column]),archive=obj(newSources[record]);
      if(positive(cand[column]))sources[column]={...active,testDate:null};
      else if(positive(archive.value)){
        const next={...archive};delete next.date;next.testDate=null;
        if(oldSources[record]!=null&&!same(oldSources[record],next))next.previousRecord=oldSources[record];
        sources[record]=next;
      }else delete sources[record];
    }else if(own(patch,thresholdKey)&&positive(prev[column])){
      // Only a known active reference can justify the existing >5% rule.
      // An old archive never becomes active again merely by editing a threshold.
      const ref=meta(oldSources[column])[refKey],now=patch[thresholdKey];
      if(positive(ref)&&positive(now)&&Math.abs(ref-now)/now>TTE_THRESHOLD_TOLERANCE){
        archiveHeldDuration(sources,column,record,refKey,prev[column],ref,now);
        patch[column]=null;
      }
    }
  }
  if(own(patch,"tte_observed_min")&&positive(patch.tte_observed_min))patch.tte_mode="OBSERVED";
  // A corrected campaign date is not a declaration of new test dates.
  if(own(patch,"date")){
    for(const key of [...datedFields,"tte_observed_min","tte_observed_min_run"]){
      const value=own(patch,key)?patch[key]:prev[key];
      if(value!=null&&!knownDate(sources[key]))sources[key]={...meta(sources[key]),testDate:null};
    }
  }
  if(any(["mass_origin","mass_date","mass_confirmed_value"])){
    const declaration=captureMassDeclaration(form,new Date().toISOString().slice(0,10));
    const weight=own(patch,"weight_kg")?patch.weight_kg:prev.weight_kg;
    if(declaration.evidence&&reviewedMassCapture(declaration.evidence,weight))
      sources.weight_kg=declaration.evidence;
  }
  if(!same(sources,oldSources))patch.field_sources=sources as Json;
  return patch as Partial<DbSnapshot>;
}
