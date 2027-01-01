/** Read-only inventory of recorded tests, not a calibration or physiology model.
 * Never use registration date as effort date; separate sport, units and sources.
 */
import {MANUAL_TTE_CAPTURE,reviewManualTte,testRegistrationDay,validTestDate} from "@/lib/testMeasurementReview";
import {HOLD_PROTOCOL,fieldIntensity,validHold} from "./fieldHold";
import {durabilityProtocol,validPair,pairedDecoupling} from "./durabilityDay";

export type InventoryRecord={id:string;athlete_id:string;type:string;name:string;sport?:string|null;date:string;reliability?:number|null;vlamax?:number|null;raw?:unknown};
type ScopeSnapshot={id:string;athlete_id:string;ftp?:number|null;pace_threshold_sec_per_km?:number|null;tte_observed_min?:number|null;tte_observed_min_run?:number|null;field_sources?:unknown};
export type InventorySport="bike"|"run"|"swim"|"other";
export type InventoryValue={label:string;value:number;unit:string;series:string|null};
export type InventoryRow={
  id:string;name:string;type:string;family:string;sport:InventorySport;sportLabel:string;
  registration:string|null;effortDay:string|null;declaredDay:string|null;
  state:"structured"|"dated"|"archive"|"check";stateLabel:string;
  linked:boolean;notes:string[];values:InventoryValue[];detail:string[];
};
export type InventorySeries={key:string;label:string;sport:InventorySport;unit:string;points:{id:string;day:string;name:string;value:number;state:string;detail:string[]}[]};
export type TestInventory={rows:InventoryRow[];counts:{dated:number;structured:number;linked:number;undated:number;omitted:number};series:InventorySeries[]};

const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const positive=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>0;
const finite=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const sportOf=(s:unknown):InventorySport=>s==="bike"||s==="vélo"?"bike":s==="run"?"run":s==="swim"?"swim":"other";
const sports:Record<InventorySport,string>={bike:"Vélo",run:"CAP",swim:"Natation",other:"Discipline non documentée"};
const stateLabel:Record<InventoryRow["state"],string>={structured:"Fiche structurée déclarée",dated:"Date d’effort déclarée",archive:"Archive · date d’effort absente",check:"À vérifier"};
export const inventoryDate=(day:string|null)=>day?day.split("-").reverse().join("/"):"Non documentée";
export const inventoryNumber=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:2});
const familyName:Record<string,string>={TTE:"Durée au seuil",VLAMAX:"Estimation historique VLamax",FATMAX:"FatMax enregistré",ECONOMY:"Économie enregistrée",
  [HOLD_PROTOCOL]:"Tenue continue",[durabilityProtocol]:"Durabilité · deux blocs","sprint-5-10s-velo":"Sprint vélo",FIT_IMPORT:"Import FIT"};

const explicitDate=(v:unknown):string|null=>{
  const meta=obj(v),hasPrimary=Object.prototype.hasOwnProperty.call(meta,"testDate"),hasSecondary=Object.prototype.hasOwnProperty.call(meta,"date");
  if(hasPrimary&&hasSecondary&&meta.testDate!==meta.date)return null;
  const d=hasPrimary?meta.testDate:meta.date;
  return validTestDate(d)?d:null;
};

/** A match proves only the versioned raw capture is the one linked by metadata,
 * not that it was used in calibration or that the threshold is physiologically measured. */
function isLinkedManual(row:InventoryRecord,raw:Record<string,unknown>,review:ReturnType<typeof reviewManualTte>,snapshot:ScopeSnapshot|null|undefined):boolean{
  if(review.ok!==true||!snapshot?.id||snapshot.athlete_id!==row.athlete_id)return false;
  const bike=review.sport==="bike",column=bike?"tte_observed_min":"tte_observed_min_run",field=bike?"ftp":"pace_threshold_sec_per_km";
  const fs=obj(snapshot.field_sources),meta=obj(fs[column]);
  return meta.source==="manual_tte"&&meta.captureProtocol===MANUAL_TTE_CAPTURE&&meta.testId===row.id&&snapshot[column]===review.minutes&&meta.value===review.minutes
    &&explicitDate(meta)===review.testDate&&meta.thresholdDate===review.thresholdDate
    &&(bike?meta.refW:meta.refPaceSec)===review.reference&&(bike?meta.actualW:meta.actualPaceSec)===review.actual
    &&snapshot[field]===review.reference&&explicitDate(fs[field])===review.thresholdDate
    &&meta.exhaustionConfirmed===true&&meta.continuousConfirmed===true&&meta.thresholdConfirmed===true&&meta.conditionsConfirmed===true&&meta.protocolCapped===false
    &&raw.thresholdReference===meta.thresholdReference;
}

function readRow(row:InventoryRecord,today:string,snapshot:ScopeSnapshot|null|undefined):InventoryRow{
  const raw=obj(row.raw),type=typeof row.type==="string"?row.type:"",sport=sportOf(row.sport);
  const family=Object.prototype.hasOwnProperty.call(familyName,type)?familyName[type]:"Autre fiche",registration=testRegistrationDay(row.date);
  const knownDay=type===HOLD_PROTOCOL||type===durabilityProtocol;
  const direct=Object.prototype.hasOwnProperty.call(raw,"testDate"),structuredDay=knownDay&&Object.prototype.hasOwnProperty.call(raw,"day");
  const conflict=direct&&structuredDay&&raw.testDate!==raw.day;
  const day=direct?raw.testDate:structuredDay?raw.day:null;
  const declaredDay=validTestDate(day)?day:null;
  const effortDay=!conflict&&declaredDay&&registration&&registration<=today&&declaredDay<=registration&&declaredDay<=today?declaredDay:null;
  const values:InventoryValue[]=[],notes:string[]=[],detail:string[]=[];
  let structured=false,linked=false,check=false;
  if(!registration||registration>today){notes.push("Date d’enregistrement invalide ou future.");check=true;}
  if(conflict||((direct||structuredDay)&&!effortDay)){notes.push("Date réelle d’effort incompatible, absente ou invalide ; pas de point chronologique.");check=true;}
  if(!effortDay&&!direct&&!structuredDay)notes.push("Date réelle d’effort non transmise.");
  if(sport==="other")notes.push("Discipline non établie.");
  if(raw.sport!=null&&sportOf(raw.sport)!==sport){notes.push("Discipline de la fiche en conflit avec le test enregistré.");check=true;}
  const put=(label:string,v:unknown,unit:string,series:string|null=null,allowZero=false)=>{
    if(allowZero?finite(v):positive(v))values.push({label,value:v as number,unit,series});
  };
  if(type==="TTE"){
    const manual=raw.captureProtocol===MANUAL_TTE_CAPTURE;
    if(!manual&&typeof raw.captureProtocol==="string"&&raw.captureProtocol.startsWith("tfcl-manual-tte-")){notes.push("Version de capture manuelle non reconnue.");check=true;}
    const review=manual?reviewManualTte(raw,row.sport??"",today):null;
    const minutes=[["tte_minutes",raw.tte_minutes],["tteObserved",raw.tteObserved]] as const;
    const declared=minutes.filter(([k])=>Object.prototype.hasOwnProperty.call(raw,k));
    const valid=declared.filter(([,v])=>positive(v));
    const contradictory=declared.length!==valid.length||new Set(valid.map(([,v])=>v)).size>1;
    if(contradictory){check=true;notes.push("Durées enregistrées discordantes ou invalides ; aucune valeur choisie.");for(const [k,v] of valid)put("Durée · "+k,v,"min");}
    else if(valid.length)put("Durée enregistrée",valid[0][1],"min",manual?"Durées · tests manuels":"Durées · autres fiches");
    if(manual){
      if(review?.ok===true&&effortDay&&!contradictory){structured=true;linked=isLinkedManual(row,raw,review,snapshot);
        detail.push("Cible "+fieldIntensity(review.sport,review.reference),"Moyenne déclarée "+fieldIntensity(review.sport,review.actual),"Seuil du "+inventoryDate(review.thresholdDate),"Épuisement déclaré");
        if(!linked)notes.push("Lien exact au bilan affiché non établi ; fiche conservée séparément.");
      } else {check=true;notes.push(review?.ok===false?review.reason:"Fiche manuelle non concordante.");}
    }else notes.push("Durée historique : type d’arrêt et protocole non établis par cette lecture.");
  }else if(type==="VLAMAX"){
    const declarations=[["Valeur enregistrée",row.vlamax],["Estimation déclarée",raw.estimatedVlamax]] as const;
    const nums=declarations.filter(([,v])=>positive(v));
    if(declarations.some(([,v])=>v!=null&&!positive(v))||nums.length>1&&nums[0][1]!==nums[1][1]){
      notes.push("Valeurs VLamax enregistrées distinctes ou invalides ; aucune valeur choisie pour le graphique.");check=true;
      for(const [label,v] of nums)put(label+" VLamax",v,"mmol/L/s");
    }else if(nums.length)put("VLamax enregistrée · origine à vérifier",nums[0][1],"mmol/L/s","VLamax historique · valeurs non comparées");
    put("Distance de sprint enregistrée",raw.bestDistance,"m");
    notes.push("Valeur historique distincte du G-Index ; mesure glycolytique non établie.");
  }else if(type===HOLD_PROTOCOL){
    put("Durée déclarée",raw.minutes,"min","Durées · fiches continues");
    if(validHold(raw,today)&&raw.sport===row.sport&&effortDay){
      structured=true;
      detail.push("Intensité "+fieldIntensity(raw.sport,raw.intensity),"Seuil "+fieldIntensity(raw.sport,raw.reference)+" du "+inventoryDate(raw.referenceDate),raw.exhausted?"Épuisement déclaré":"Arrêt volontaire déclaré");
    }else{check=true;notes.push("Fiche continue incomplète ou discipline/date incompatible.");}
  }else if(type===durabilityProtocol){
    if(validPair(raw)&&raw.sport===row.sport&&effortDay){
      structured=true;
      const change=pairedDecoupling(raw);
      if(change==null){check=true;notes.push("Calcul des deux blocs non exploitable.");}
      else put("Découplage des deux blocs · calcul descriptif",change,"%","Durabilité · deux blocs",true);
      detail.push("FC blocs "+raw.hr1+" / "+raw.hr2+" bpm","Charge intermédiaire "+raw.between+" min");
      notes.push("Conditions déclarées ; pas une mesure de progression.");
    }else{check=true;notes.push("Fiche deux blocs incomplète ou discipline/date incompatible.");}
  }else if(type==="FATMAX"){put("FatMax enregistré",raw.fatmaxW,"W");notes.push("Zone non établie par cette fiche seule.");}
  else if(type==="ECONOMY"){put("Score d’économie enregistré",raw.economyScore,"");notes.push("Score enregistré, pas un coût énergétique mesuré.");}
  else if(type==="sprint-5-10s-velo")put("Puissance enregistrée",raw.puissanceMax,"W");
  // Unknown records stay present in the inventory, without mining arbitrary
  // raw keys or claiming a calibration based on reliability / tfclImpact.
  if(!values.length)notes.push("Aucune valeur numérique interprétable dans ce lecteur.");
  if(check)structured=false;
  if(!structured)linked=false;
  const state=check?"check":structured?"structured":effortDay?"dated":"archive";
  return {id:row.id,name:row.name||"Fiche sans nom",type,family,sport,sportLabel:sports[sport],registration:registration&&registration<=today?registration:null,effortDay,declaredDay,state,stateLabel:stateLabel[state],linked,notes,values,detail};
}
export function readTestInventory(records:readonly InventoryRecord[],ctx:{athleteId:string|null|undefined;today:string;snapshot?:ScopeSnapshot|null;sportFilter:"all"|"bike"|"run"}):TestInventory{
  const today=validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10);
  const athleteRows=ctx.athleteId?records.filter(r=>r.athlete_id===ctx.athleteId):[];
  const scoped=athleteRows.filter(r=>ctx.sportFilter==="all"||sportOf(r.sport)===ctx.sportFilter);
  const ids=new Map<string,number>();for(const r of athleteRows)ids.set(r.id,(ids.get(r.id)??0)+1);
  const rows=scoped.filter(r=>typeof r.id==="string"&&!!r.id&&ids.get(r.id)===1).map(r=>readRow(r,today,ctx.snapshot))
    .sort((a,b)=>(b.registration??"").localeCompare(a.registration??"")||a.id.localeCompare(b.id));
  const groups=new Map<string,InventorySeries>();
  for(const row of rows){
    if(!row.effortDay||row.sport==="other"||row.state==="check")continue;
    for(const v of row.values){
      if(!v.series)continue;
      const key=[row.sport,v.series,v.unit].join("|"),g=groups.get(key)??{key,label:v.series,sport:row.sport,unit:v.unit,points:[]};
      g.points.push({id:row.id,day:row.effortDay,name:row.name,value:v.value,state:row.stateLabel,detail:row.detail});
      groups.set(key,g);
    }
  }
  const series=[...groups.values()].sort((a,b)=>a.key.localeCompare(b.key));
  for(const g of series)g.points.sort((a,b)=>a.day.localeCompare(b.day)||a.id.localeCompare(b.id));
  return {rows,series,counts:{dated:rows.filter(r=>r.effortDay).length,structured:rows.filter(r=>r.state==="structured").length,linked:rows.filter(r=>r.linked).length,undated:rows.filter(r=>!r.effortDay).length,omitted:scoped.length-rows.length}};
}
