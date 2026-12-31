import type { DbSnapshot } from "@/hooks/useCloudData";
import type { Json } from "@/integrations/supabase/types";

const KEY="tfcl_legacy_tte_mask_v1";
const fields=["tte_observed_min","tte_observed_min_run"] as const;
type Field=typeof fields[number];
type Row=Record<string,unknown>;
const obj=(v:unknown):Row=>v&&typeof v==="object"&&!Array.isArray(v)?v as Row:{};
const own=(r:Row,k:string)=>Object.prototype.hasOwnProperty.call(r,k);
const maskOf=(row:DbSnapshot)=>{
  const raw=obj(obj(row.field_sources)[KEY]);
  return raw.snapshotId===row.id&&raw.athleteId===row.athlete_id?raw:{};
};
const matches=(row:DbSnapshot,field:Field,entry:unknown)=>{
  const m=obj(entry),source=obj(obj(row.field_sources)[field]);
  return typeof m.value==="number"&&Number.isFinite(m.value)&&m.value>0&&row[field]===m.value&&
    m.kind==="historical_day_formula"&&source.source!=="manual_tte";
};

/** Old Day forms wrote a formula into the observed TTE field. Only mask identifiable
 * untouched legacy values on read. Keep a versioned, same-row marker in memory
 * for the next legitimate write so a note edit cannot unmask them. No migration. */
export function fieldDayObservations<T extends DbSnapshot>(row: T): T {
  const prior=maskOf(row),marker:Row={...prior,snapshotId:row.id,athleteId:row.athlete_id};
  let next={...row};
  for(const field of fields){
    if(matches(row,field,prior[field])&&!(field==="tte_observed_min"&&row.tte_mode==="OBSERVED"))next={...next,[field]:null};
  }
  if(row.tte_mode!=="OBSERVED"&&row.created_at&&row.created_at===row.updated_at){
    let field:Field|null=null;
    if(row.source==="bike_track_day"&&row.tte_observed_min&&row.coach_notes?.includes(` · TTE ${Math.round(row.tte_observed_min)}min`))field="tte_observed_min";
    if(row.source==="track_day"&&row.tte_observed_min_run&&row.vma&&row.pace_threshold_sec_per_km&&row.coach_notes?.startsWith("TFCL Track Day™")){
      const estimated=(pace:number)=>Math.max(25,Math.min(75,30+(3600/pace/row.vma!-0.85)*400));
      if(row.tte_observed_min_run>=Math.round(estimated(row.pace_threshold_sec_per_km+0.5))&&row.tte_observed_min_run<=Math.round(estimated(row.pace_threshold_sec_per_km-0.5)))field="tte_observed_min_run";
    }
    if(field&&obj(obj(row.field_sources)[field]).source!=="manual_tte"){
      marker[field]={kind:"historical_day_formula",value:row[field],source:row.source,originalCreatedAt:row.created_at};
      next={...next,[field]:null};
    }
  }
  if(fields.some(field=>marker[field]!=null))next={...next,field_sources:{...obj(row.field_sources),[KEY]:marker} as Json};
  return next;
}

/** Preserve a mask only for the EXACT loaded row and unchanged duration. The
 * legitimate write must use its revision because field_sources is a JSON column.
 * A new explicit duration (including a clear) removes that sport's marker. */
export function prepareLegacyTteUpdate(current:DbSnapshot|undefined,updates:Partial<DbSnapshot>){
  if(!current)return {updates,requiresRevision:false};
  const prior=maskOf(current);
  if(!fields.some(field=>prior[field]!=null))return {updates,requiresRevision:false};
  const marker={...prior};
  for(const field of fields)if(own(updates as Row,field))delete marker[field];
  const sources={...obj(own(updates as Row,"field_sources")?updates.field_sources:current.field_sources)};
  if(fields.some(field=>marker[field]!=null))sources[KEY]=marker;
  else delete sources[KEY];
  return {updates:{...updates,field_sources:sources as Json},requiresRevision:true};
}
