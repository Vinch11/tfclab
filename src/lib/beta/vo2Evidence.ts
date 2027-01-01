/** Shared recorded VO₂max: never duplicate or attribute an undifferentiated
 * snapshot field to two sports. Observation only; no ranking or prescription. */
import { criticalEnvelope } from "@/lib/criticalMetrics";
import { validTestDate, matchesTrackDistance } from "@/lib/testMeasurementReview";
import { dateLimits, readEvidenceDate } from "./criticalFitReview";
import type { DossierSnapshot } from "./fromDossier";

const obj=(v:unknown):Record<string,unknown>=>v && typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const positive=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>0;
const nonempty=(v:unknown):v is string=>typeof v==="string"&&!!v.trim();
const format=(v:number)=>v.toLocaleString("fr-FR",{maximumFractionDigits:1});
const sportName=(v:unknown):string|null=>{
  switch(typeof v==="string"?v.trim().toLowerCase():""){
    case "bike": case "cycling": return "Vélo";
    case "run": case "running": return "Course à pied";
    case "swim": case "swimming": return "Natation";
    default: return null;
  }
};
const day=(v:string)=>v.split("-").reverse().join("/");

export interface Vo2Evidence {
  label:string;
  display:string;
  state:string;
  detail:string;
  athleteLine:string;
  /** Strict replay of the same raw Track Day distance; never inferred from equal VMA. */
  calculationSource?:{kind:"track_6min";date:string;display:string};
}
export function readVo2Evidence(s:DossierSnapshot|null,today:string):Vo2Evidence[] {
  if(!s) return [];
  const sources=obj(s.field_sources), meta=obj(sources.vo2max), watch=obj(sources.vo2max_watch);
  const rows:Vo2Evidence[]=[];
  if(positive(s.vo2max)) {
    const source=(typeof sources.vo2max==="string"?sources.vo2max:nonempty(meta.source)?meta.source:"").trim().toLowerCase();
    const declaration=readEvidenceDate(meta);
    const validDate=declaration.date;
    const protocol=nonempty(meta.protocol)?meta.protocol.trim():null;
    const unitOK=meta.unit==null||(typeof meta.unit==="string"&&["ml/kg/min","ml·kg⁻¹·min⁻¹"].includes(meta.unit.toLowerCase().trim()));
    const track=obj(criticalEnvelope(s.critical_metrics).trackVma);
    const sixDate=Object.prototype.hasOwnProperty.call(track,"metres6Date")?track.metres6Date:track.date;
    // Exact original Track Day arithmetic on the raw distance. Not a measurement
    // of oxygen uptake; no retrospective attribution from a coincident VMA alone.
    const trackDeclared=source==="estimated"&&protocol==="Estimation TFCL (3,5 × VMA, Track Day)";
    const versioned=typeof meta.captureProtocol==="string"&&meta.captureProtocol.startsWith("tfcl-track-distance-");
    const versionMatch=trackDeclared&&versioned&&positive(meta.distanceM)&&
      matchesTrackDistance(meta,meta.distanceM/100,360,today)&&validDate===meta.testDate&&
      Math.round(meta.distanceM/100*3.5*10)/10===s.vo2max;
    const trackMatch=versioned?versionMatch:trackDeclared&&track.protocol==="6min_20min"&&positive(track.metres6)&&
      Math.round(track.metres6/100*3.5*10)/10===s.vo2max&&validTestDate(sixDate)&&
      (!declaration.declared||declaration.date===sixDate);
    const date=trackMatch?(versioned?validDate:sixDate as string):validDate;
    const sport=sportName(meta.sport);
    const trackConflict=trackMatch&&sport!=null&&sport!=="Course à pied";
    const attribution=trackConflict?"discipline conflictuelle":trackMatch?"Course à pied (calcul Track Day)":sport??"discipline non documentée";
    const gas=meta.measurement==="gas_exchange"||(nonempty(meta.sensor)&&/gaz|gas analy[sz]er|metabolic cart/i.test(meta.sensor));
    const measured=source==="lab"&&!!protocol&&gas&&!!sport&&unitOK&&!!date&&meta.estimate!==true;
    const estimated=/^(estimated|estimation|estimate|calculator|model)$/.test(source)||meta.estimate===true;
    const watchColumn=source==="watch";
    const kind=watchColumn?"Estimation de montre":estimated?"Estimation":measured?"Mesure des gaz déclarée":"Valeur enregistrée";
    const limits=[
      ...(unitOK?[]:["Unité déclarée incompatible : aucune conversion ni comparaison."]),
      ...dateLimits(date,today,"de VO₂max"),
      ...(declaration.conflict?["Dates de VO₂max contradictoires."]:[]),
      ...(trackConflict?["Conflit entre discipline déclarée et protocole Track Day."]:[]),
      ...(!sport&&!trackMatch?["Discipline non confirmée ; ne pas attribuer aux deux sports."]:[]),
      ...(trackDeclared&&!trackMatch?["Calcul Track Day déclaré, distance source ou date non concordante."]:[]),
      ...(source==="lab"&&!measured?["Mesure des gaz, discipline ou protocole non suffisamment documentés."]:[]),
      ...(source===""?["Origine non documentée ; le type du bilan ne prouve pas l'origine de cette valeur."]:[]),
      ...(watchColumn?["Montre : information seulement."]:[]),
      ...(estimated?["Pas de mesure directe ; ne pas compter comme preuve indépendante de son test source."]:[]),
    ];
    const label="VO₂max du bilan";
    const value=unitOK?`${format(s.vo2max)} ml/kg/min`:`${format(s.vo2max)} (unité non confirmée)`;
    rows.push({label,display:value,...(trackMatch&&date&&!trackConflict&&!declaration.conflict&&unitOK?{calculationSource:{kind:"track_6min" as const,date,display:`${versioned?meta.distanceM:track.metres6} m / 6 min`}}:{}),state:kind+" · "+attribution+(dateLimits(date,today,"de VO₂max").length?" · date à vérifier":""),detail:`${value} · ${kind} · ${attribution}${date?` · test du ${day(date)}`:""}${trackMatch?" · dépendance : VMA (distance 6 min en m ÷ 100) × 3,5":protocol?" · protocole déclaré : "+protocol:""}${limits.length?" · "+limits.join(" "):""} Aucun nouveau classement bêta.`,
      athleteLine:`VO₂max : ${value}. ${kind==="Mesure des gaz déclarée"?"Mesure en laboratoire déclarée.":estimated||watchColumn?"C'est une estimation, pas une mesure directe de l'oxygène.":"L'origine de cette valeur doit être précisée avant de l'interpréter."} ${trackMatch&&!trackConflict?"Elle vient du test de course de 6 minutes, pas d'un deuxième test indépendant.":sport&&!trackConflict?"Discipline déclarée : "+sport+".":"Elle ne décrit pas automatiquement ton niveau dans les deux sports."}${limits.length?" Ton coach vérifie sa provenance et sa date.":""}`});
  }
  if(positive(watch.value)){
    const date=validTestDate(watch.date)?watch.date:null;
    rows.push({label:"VO₂max montre (information séparée)",display:format(watch.value)+" ml/kg/min",state:"Estimation de montre · information séparée",detail:`${format(watch.value)} ml/kg/min · estimation de montre${date?" · du "+day(date):" · date non établie"} · ${sportName(watch.sport)??"discipline non documentée"}. Information seulement, pas une mesure ni une entrée du G-Index.`,
      athleteLine:`Ta montre estime une VO₂max de ${format(watch.value)} ml/kg/min. Cette information reste séparée et ne change pas ton plan.`});
  }
  return rows;
}
