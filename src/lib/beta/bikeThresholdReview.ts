/** Read-only projection of stored Bike Day evidence. No write path, no new
 * physiological metric, no input to the plan or hierarchy. */
import {criticalEnvelope,parseStoredCriticalMetrics} from "@/lib/criticalMetrics";
import {validTestDate} from "@/lib/testMeasurementReview";

export interface BikeThresholdReviewReading {
  date:string;
  referenceKept:boolean;
  referenceCp:number|null;
  referenceFtp:number|null;
  proposedCp:number|null;
  proposedFtp:number|null;
  proposedStatus:"estimate"|"confirmed"|null;
  p20:{watts:number;convention:number;date:string|null;source:"manual"|"nolio";maximal:boolean}|null;
}
const finitePower=(x:unknown):x is number=>typeof x==="number"&&Number.isFinite(x)&&x>0;
/** Read only the explicit capture envelope. No inference from coach notes,
 * no new threshold and no evidence added to G-Index/Goal Fit. */
export function readBikeThresholdReview(snapshot:{ftp?:number|null;critical_metrics?:unknown}|null|undefined):BikeThresholdReviewReading|null{
  const envelope=criticalEnvelope(snapshot?.critical_metrics);
  const review=criticalEnvelope(envelope.bikeDayThresholdReview);
  if(review.protocol!=="tfcl-bike-threshold-review-v1"||!validTestDate(review.date))return null;
  // A subsequent P20/rampe-only review cannot relabel an older CP candidate.
  const candidate=review.selectedOrigin==="test_20min"||review.selectedOrigin==="entered"?undefined:parseStoredCriticalMetrics({cycling:envelope.cyclingCandidate}).cycling;
  const reference=parseStoredCriticalMetrics(envelope).cycling;
  const kept=review.referenceKept===true&&(!!candidate||finitePower(review.proposedFtpW));
  const raw=criticalEnvelope(review.p20);
  const p20:BikeThresholdReviewReading["p20"]=finitePower(raw.valueW)&&finitePower(raw.ftpConventionW)&&raw.durationSec===1200&&raw.measurement==="power"&&raw.unit==="W"&&
     Math.abs(raw.ftpConventionW-raw.valueW*0.95)<1e-8&&(raw.source==="manual"||raw.source==="nolio")
     ?{watts:raw.valueW,convention:raw.ftpConventionW,date:validTestDate(raw.testDate)?raw.testDate:null,source:raw.source,maximal:raw.maximal===true&&raw.estimate===false&&validTestDate(raw.testDate)&&raw.testDate<=review.date}:null;
  if(!kept&&!p20)return null;
  return {date:review.date,referenceKept:kept,referenceCp:reference?.status==="confirmed"&&reference.coachReview?.verdict!=="reject"?reference.critical:null,referenceFtp:finitePower(snapshot?.ftp)?snapshot.ftp:null,
    proposedCp:kept&&candidate?candidate.critical:null,proposedFtp:kept&&finitePower(review.proposedFtpW)?review.proposedFtpW:null,
    proposedStatus:kept&&candidate?candidate.status:kept&&review.selectedOrigin==="test_20min"&&p20?.maximal&&Math.round(p20.convention)===review.proposedFtpW?"confirmed":null,p20};
}
const formatPower=(n:number|null)=>n==null?"—":n.toLocaleString("fr-FR",{maximumFractionDigits:2})+" W";
export function bikeThresholdReviewRows(r:BikeThresholdReviewReading){
  return [
    ...(r.referenceKept?[{label:"CP de référence",value:formatPower(r.referenceCp)},...(r.proposedCp===null?[]:[{label:"CP en attente",value:formatPower(r.proposedCp)}]),
      {label:"FTP du bilan",value:formatPower(r.referenceFtp)},{label:"FTP proposée",value:formatPower(r.proposedFtp)}]:[]),
    ...(r.p20?[{label:"P20 enregistré",value:formatPower(r.p20.watts)},{label:"Convention P20 × 0,95",value:formatPower(r.p20.convention)}]:[]),
  ];
}
export function bikeThresholdReviewNote(r:BikeThresholdReviewReading){
  const day=(s:string)=>s.split("-").reverse().join("/");
  return [`Bike Day du ${day(r.date)}.`,r.referenceKept?`Proposition ${r.proposedStatus==="confirmed"?"sur efforts déclarés confirmés":"provisoire"} non adoptée ; les références du bilan ont été conservées lors de cet enregistrement. Aucun remplacement ni effet sur les calculs de la Bêta.`:"",
    r.p20?`P20 ${r.p20.source==="nolio"?"importé de Nolio":"saisi"} · ${r.p20.date?day(r.p20.date):"date non documentée"}. ${r.p20.maximal?"Effort maximal mesuré déclaré par le coach ; FTP calculée selon la convention.":"La maximalité n'est pas établie par cet enregistrement."} Aucun écart ni verdict calculé.`:""].filter(Boolean).join(" ");
}
