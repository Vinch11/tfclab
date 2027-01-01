import { BIKE_POWER_CAPTURE, validTestDate } from "@/lib/testMeasurementReview";
import type { CriticalEffort } from "@/lib/criticalEfforts";
import { parseStoredCriticalMetrics,type StoredCriticalSport } from "@/lib/criticalMetrics";

export const BIKE_RECORD_SECONDS = {p5s:5,p10s:10,p30s:30,p60s:60,p12min:720,map5min:300,cp3min:180,p20min:1200} as const;
export type BikeRecordField = keyof typeof BIKE_RECORD_SECONDS;
export type BikeRecord = { valueW:number; dateRecorded:string|null; origin:string; enteredValue:string };
export type BikeRecords = Partial<Record<BikeRecordField,BikeRecord>>;

export function decodeBikeRecords(serialized:string):BikeRecords {
  let raw:unknown;
  try { raw=JSON.parse(serialized); } catch { return {}; }
  if(!raw||typeof raw!=="object"||Array.isArray(raw))return {};
  const out:BikeRecords={};
  for(const key of Object.keys(BIKE_RECORD_SECONDS) as BikeRecordField[]){
    const candidate=(raw as Record<string,unknown>)[key];
    if(!candidate||typeof candidate!=="object"||Array.isArray(candidate))continue;
    const r=candidate as Record<string,unknown>;
    if(typeof r.valueW!=="number"||!Number.isFinite(r.valueW)||r.valueW<=0||typeof r.origin!=="string"||
       typeof r.enteredValue!=="string"||r.enteredValue!==String(Math.round(r.valueW))||
       (r.dateRecorded!==null&&typeof r.dateRecorded!=="string"))continue;
    out[key]={valueW:r.valueW,dateRecorded:typeof r.dateRecorded==="string"?r.dateRecorded:null,origin:r.origin,enteredValue:r.enteredValue};
  }
  return out;
}

export function exactBikeRecord(records:BikeRecords,key:BikeRecordField,input:string):BikeRecord|undefined {
  const r=records[key];
  return r?.enteredValue===input?r:undefined;
}

export function clearBikeRecord(serialized:string,key:BikeRecordField):string {
  const records=decodeBikeRecords(serialized);
  delete records[key];
  return JSON.stringify(records);
}

export type CriticalBikeCapture = {
  testDate:string; setup:"ht"|"route"; tempC:string;
  values:Pick<Record<BikeRecordField,string>,"p12min"|"map5min"|"cp3min">;
  records:BikeRecords;
};
const CP_FIELDS = ["p12min","map5min","cp3min"] as const;
const watts=(s:string)=>{const n=parseFloat(s.replace(",","."));return Number.isFinite(n)&&n>0?n:0;};

/** A declaration belongs to these exact inputs, not to the form or athlete in general. */
export function bikeConfirmationKey(c:CriticalBikeCapture):string|null {
  if(!validTestDate(c.testDate)||CP_FIELDS.some(k=>watts(c.values[k])<=0))return null;
  if(CP_FIELDS.some(k=>{const r=exactBikeRecord(c.records,k,c.values[k]);return r&&!validTestDate(r.dateRecorded);}))return null;
  return JSON.stringify([c.testDate,c.setup,c.tempC,...CP_FIELDS.map(k=>[k,c.values[k],exactBikeRecord(c.records,k,c.values[k])??null])]);
}

export function bikeCriticalEfforts(c:CriticalBikeCapture,approvedKey:string|null):CriticalEffort[] {
  const key=bikeConfirmationKey(c), confirmed=key!==null&&key===approvedKey;
  return CP_FIELDS.flatMap(field=>{
    const value=watts(c.values[field]);
    if(value<=0)return [];
    const durationSec=BIKE_RECORD_SECONDS[field], record=exactBikeRecord(c.records,field,c.values[field]);
    return [{id:`bike-day-${durationSec}`,sport:"cycling",durationSec,value,measurement:"power",
      date:record?(validTestDate(record.dateRecorded)?record.dateRecorded:""):c.testDate,
      session:record?"Record importé Nolio · séance d’origine non identifiée":"TFCL Bike Day · puissance critique",
      conditions:record&&!confirmed?"":c.setup==="ht"?"home-trainer":"route",
      source:record?"nolio":"manual",confirmed} satisfies CriticalEffort];
  });
}

/** These are provenance declarations, not physiological evidence until validated. */
export function bikeRecordMetadata(records:BikeRecords,key:BikeRecordField,input:string) {
  const r=exactBikeRecord(records,key,input);
  if(!r)return undefined;
  return {source:"nolio",testDate:r.dateRecorded,durationSec:BIKE_RECORD_SECONDS[key],unit:"W",
    measurement:"power",recordValueW:r.valueW,recordOrigin:r.origin};
}

export const BIKE_POWER_FIELDS=["p5s","p30s","p60s","map5min"] as const;
export type BikePowerField=typeof BIKE_POWER_FIELDS[number];
export type BikePowerCapture={field:BikePowerField;testDate:string;effortDate:string;setup:"ht"|"route";tempC:string;input:string;records:BikeRecords};

/** The road speed/slope conversions cannot be declared sensor observations.
 * The 5 s and 5 min fields are always entered in watts, independently. */
export function bikePowerConfirmationKey(c:BikePowerCapture):string|null {
  if(c.setup==="route"&&(c.field==="p30s"||c.field==="p60s"))return null;
  const record=exactBikeRecord(c.records,c.field,c.input);
  const effortDate=record?record.dateRecorded:c.effortDate;
  if(!validTestDate(c.testDate)||!validTestDate(effortDate)||effortDate>c.testDate||watts(c.input)<=0)return null;
  return JSON.stringify([c.field,c.testDate,effortDate,c.setup,c.tempC,c.input,record??null]);
}

/** A date, value, duration and source declaration for one measured power
 * window. Unconfirmed imported records retain raw provenance, not maximality. */
export function bikePowerEvidence(c:BikePowerCapture,approvedKey:string|null) {
  if(c.setup==="route"&&(c.field==="p30s"||c.field==="p60s"))return undefined;
  const imported=bikeRecordMetadata(c.records,c.field,c.input);
  const key=bikePowerConfirmationKey(c);
  if(!key||key!==approvedKey)return imported??(watts(c.input)>0?{source:"bike_track_day",testDate:c.effortDate||null,durationSec:BIKE_RECORD_SECONDS[c.field],unit:"W"}:undefined);
  return {...(imported??{source:"bike_track_day",testDate:c.effortDate,durationSec:BIKE_RECORD_SECONDS[c.field],measurement:"power",unit:"W"}),
    captureProtocol:BIKE_POWER_CAPTURE,valueW:watts(c.input),maximal:true,estimate:false,
    conditions:c.setup==="ht"?"home-trainer":"route",temperatureC:c.tempC||null};
}

export type Bike20Capture = {
  testDate:string; effortDate:string; setup:"ht"|"route"; tempC:string;
  input:string; records:BikeRecords;
};

/** A manual P20 may have been performed on another day. A record's own
 * date takes precedence; neither the Day date nor import proves maximality. */
export function bike20ConfirmationKey(c:Bike20Capture):string|null {
  const record=exactBikeRecord(c.records,"p20min",c.input);
  const effortDate=record?record.dateRecorded:c.effortDate;
  if(!validTestDate(c.testDate)||!validTestDate(effortDate)||effortDate>c.testDate||watts(c.input)<=0)return null;
  return JSON.stringify([c.testDate,effortDate,c.setup,c.tempC,c.input,record??null]);
}

/** A raw alternative stays available even when the historical CP-first
 * convention picks another FTP. Only a declaration for the exact capture
 * documents a maximal measured effort; the FTP itself is still calculated. */
export function bike20MinuteEvidence(records:BikeRecords,input:string,testDate:string,
  declaration?:Pick<Bike20Capture,"effortDate"|"setup"|"tempC">&{approvedKey:string|null}){
  const value=watts(input);
  if(!value)return null;
  const raw=bikeRecordMetadata(records,"p20min",input);
  const key=declaration?bike20ConfirmationKey({records,input,testDate,...declaration}):null;
  const confirmed=key!==null&&key===declaration?.approvedKey;
  return {valueW:value,ftpConventionW:value*0.95,durationSec:1200,measurement:"power",unit:"W",
    testDate:raw?raw.testDate:declaration?(declaration.effortDate||null):testDate,source:raw?"nolio":"manual",
    ...(raw?{recordValueW:raw.recordValueW,recordOrigin:raw.recordOrigin}:{}),
    ...(confirmed?{maximal:true as const,estimate:false as const,conditions:declaration!.setup==="ht"?"home-trainer":"route",temperatureC:declaration!.tempC||null}:{})};
}

export type BikeReferenceSource={id?:string;ftp?:number|null;critical_metrics?:unknown};
export function confirmedBikeReference(base:BikeReferenceSource|null|undefined):StoredCriticalSport|undefined{
  const cp=parseStoredCriticalMetrics(base?.critical_metrics).cycling;
  return cp?.status==="confirmed"&&cp.coachReview?.verdict!=="reject"?cp:undefined;
}
/** Keeping an existing declaration does not certify its freshness or
 * physiological accuracy. A dated older test may not silently replace it. */
export function eligibleBikeReferenceReplacement(base:BikeReferenceSource|null|undefined,next:StoredCriticalSport|null|undefined):boolean{
  const old=confirmedBikeReference(base);
  return !!next&&next.status==="confirmed"&&next.coachReview?.verdict!=="reject"&&validTestDate(next.latestEffortDate)&&
    (!old||(validTestDate(old.latestEffortDate)&&next.latestEffortDate>=old.latestEffortDate));
}
