export function validTestDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}
/** Exact, coach-declared measured power window. Not independent validation
 * of the sensor, maximality, or a physiological interpretation. */
export const BIKE_POWER_CAPTURE="tfcl-bike-power-v1";
export function reviewedBikePowerCapture(meta:Record<string,unknown>,value:unknown,durationSec:number):boolean {
  return meta.captureProtocol===BIKE_POWER_CAPTURE
    && (meta.source==="bike_track_day"||meta.source==="nolio")
    && typeof value==="number"&&Number.isFinite(value)&&value>0&&meta.valueW===value
    && [5,30,60,300].includes(durationSec)&&meta.durationSec===durationSec
    && meta.measurement==="power"&&meta.unit==="W"&&meta.estimate===false&&meta.maximal===true
    && validTestDate(meta.testDate)&&(meta.conditions==="home-trainer"||meta.conditions==="route")
    && (meta.source==="nolio"?(typeof meta.recordValueW==="number"&&Number.isFinite(meta.recordValueW)
      && meta.recordValueW>0&&Math.round(meta.recordValueW)===value&&typeof meta.recordOrigin==="string"):
      meta.recordValueW==null&&meta.recordOrigin==null);
}
/** Optional coach-declared mass measurement. A date is never taken from the bilan,
 * and changing the numeric value invalidates the declaration. Not a certified weighing. */
export const MASS_CAPTURE = "tfcl-mass-v1";
export const EMPTY_MASS_DECLARATION = { mass_origin:"", mass_date:"", mass_confirmed_value:"" };
type MassEvidence={captureProtocol:typeof MASS_CAPTURE;source:"manual"|"lab";measurement:"mass";unit:"kg";estimate:false;testDate:string;value:number;confirmed:true};
export function captureMassDeclaration(form:Record<string,unknown>,today:string):{evidence:MassEvidence|null;error:string|null}{
  const origin=form.mass_origin,date=form.mass_date,confirmed=form.mass_confirmed_value,raw=form.weight_kg;
  if(!origin&&!date&&!confirmed)return {evidence:null,error:null};
  const fail=(error:string)=>({evidence:null,error});
  if(origin!=="manual"&&origin!=="lab")return fail("Préciser l’origine de la mesure de masse ou effacer la déclaration.");
  if(!validTestDate(today)||!validTestDate(date)||date>today)return fail("Préciser la date réelle de la mesure de masse (non future).");
  const value=typeof raw==="string"&&raw.trim()?Number(raw):NaN;
  if(!Number.isFinite(value)||value<=0||confirmed!==raw)return fail("Confirmer cette valeur de masse et la date de mesure.");
  return {evidence:{captureProtocol:MASS_CAPTURE,source:origin,measurement:"mass",unit:"kg",estimate:false,testDate:date,value,confirmed:true},error:null};
}
export function reviewedMassCapture(meta:Record<string,unknown>,value:unknown):boolean{
  return meta.captureProtocol===MASS_CAPTURE
    && (meta.source==="manual"||meta.source==="lab")&&meta.measurement==="mass"&&meta.unit==="kg"
    && meta.estimate===false&&meta.confirmed===true
    && typeof value==="number"&&Number.isFinite(value)&&value>0&&meta.value===value
    && validTestDate(meta.testDate);
}
export function withMassDeclaration(sources:Record<string,unknown>,form:Record<string,unknown>,today:string){
  const review=captureMassDeclaration(form,today);
  return review.evidence?{...sources,weight_kg:review.evidence}:sources;
}

/** Coach declarations are necessary, never inferred from a test name or confidence. */
function reviewedTteDeclarations(raw: Record<string, unknown>, sport: string): boolean {
  const duration = raw.tte_minutes;
  return (sport === 'run' || sport === 'bike') && typeof duration === 'number' && Number.isFinite(duration) && duration > 0 && duration <= 120
    && raw.thresholdConfirmed === true && raw.continuousConfirmed === true && raw.exhaustionConfirmed === true
    && typeof raw.thresholdReference === 'string' && raw.thresholdReference.trim().length > 0
    && validTestDate(raw.thresholdDate) && validTestDate(raw.testDate)
    && raw.thresholdDate < raw.testDate && raw.protocolCapped !== true && raw.conditionsConfirmed === true;
}

export const MANUAL_TTE_CAPTURE="tfcl-manual-tte-v1";
// Existing manual TTE protocol: mean vs target ±3%; prior threshold test <4 weeks.
// These are technical admission checks of that protocol, not physiological cutoffs.
const MANUAL_TTE_MEAN_TOLERANCE=0.03;
const MANUAL_TTE_REFERENCE_MAX_DAYS=28;
const positive=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>0;
type ManualTteReview={ok:true;sport:"bike"|"run";minutes:number;reference:number;actual:number;thresholdDate:string;testDate:string}|{ok:false;reason:string};

export function reviewManualTte(raw:Record<string,unknown>,sport:string,today:string):ManualTteReview {
  const reject=(reason:string):ManualTteReview=>({ok:false,reason});
  if(raw.captureProtocol!==MANUAL_TTE_CAPTURE)return reject("Provenance de capture non reconnue.");
  if(sport!=="bike"&&sport!=="run")return reject("Discipline non couverte.");
  if(!reviewedTteDeclarations(raw,sport)||raw.protocolCapped!==false)return reject("Date, seuil, continuité, conditions et épuisement non entièrement déclarés.");
  if(!validTestDate(today)||!validTestDate(raw.testDate)||!validTestDate(raw.thresholdDate)||raw.testDate>today)
    return reject("Date réelle du test invalide ou future.");
  if((Date.parse(raw.testDate)-Date.parse(raw.thresholdDate))/86400000>=MANUAL_TTE_REFERENCE_MAX_DAYS)
    return reject("Le protocole manuel exige un test préalable du seuil de moins de quatre semaines.");
  const reference=sport==="bike"?raw.ftp_target:raw.pace_target,actual=sport==="bike"?raw.power_avg:raw.pace_avg;
  if(!positive(reference)||!positive(actual))return reject("Intensité cible et moyenne réelle chiffrées nécessaires.");
  if(Math.abs(actual-reference)>reference*MANUAL_TTE_MEAN_TOLERANCE+Number.EPSILON*reference)
    return reject("Moyenne réelle hors ±3 % de la cible (critère du protocole existant).");
  const minutes=raw.tte_minutes;
  if(!positive(minutes)||!Number.isInteger(minutes)||minutes<10||minutes>(sport==="bike"?120:90))
    return reject("Durée entière hors des limites de saisie du protocole.");
  return {ok:true,sport,minutes,reference,actual,thresholdDate:raw.thresholdDate,testDate:raw.testDate};
}

/** Preserve legacy review exactly. Only new version-marked captures must satisfy
 * the structured input checks; do not retrospectively reclassify old tests. */
export function reviewedTte(raw: Record<string, unknown>, sport: string): boolean {
  if(typeof raw.captureProtocol==="string"&&raw.captureProtocol.startsWith("tfcl-manual-tte-"))
    return raw.captureProtocol===MANUAL_TTE_CAPTURE&&reviewManualTte(raw,sport,new Date().toISOString().slice(0,10)).ok;
  return reviewedTteDeclarations(raw,sport);
}

// Only a valid ISO date or timestamp with explicit timezone is accepted.
// A timestamp is displayed as its UTC registration day; never an effort date.
export function testRegistrationDay(v:unknown):string|null {
  if(validTestDate(v))return v;
  if(typeof v!=="string"||!/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}(?::?\d{2})?)$/.test(v)||!validTestDate(v.slice(0,10)))return null;
  const normalized=v.replace(" ","T").replace(/([+-]\d{2})$/,"$1:00");
  const parsed=new Date(normalized);
  return Number.isFinite(parsed.getTime())?parsed.toISOString().slice(0,10):null;
}

export const TRACK_DISTANCE_CAPTURE = "tfcl-track-distance-v1";
export type TrackDuration = 15 | 360 | 1200;
/** Exact raw distance for each calculation, not an independent sensor validation. */
export function matchesTrackDistance(meta: Record<string, unknown>, value: unknown, duration: TrackDuration, today: string): boolean {
  const d = meta.distanceM;
  return meta.captureProtocol === TRACK_DISTANCE_CAPTURE && meta.durationSec === duration &&
    typeof d === "number" && Number.isFinite(d) && d > 0 &&
    (meta.conditions === "piste" || meta.conditions === "route") &&
    validTestDate(meta.testDate) && meta.testDate <= today &&
    (duration === 15 ? d : duration === 360 ? d / 100 : Math.round(3600 / (d * 0.003))) === value;
}
export function reviewedTrackDistance(meta: Record<string, unknown>, value: unknown, duration: TrackDuration, today: string): boolean {
  return matchesTrackDistance(meta, value, duration, today) &&
    meta.source === (duration === 15 ? "track_day" : duration === 360 ? "vma_test" : "test_20min") &&
    meta.measurement === "distance" && meta.maximal === true && meta.estimate === false &&
    meta.recordSpeedMps == null && meta.recordOrigin == null;
}
