import { validTestDate } from "@/lib/testMeasurementReview";
import type { CriticalEffort } from "@/lib/criticalEfforts";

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
