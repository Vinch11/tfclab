/** Chrono saisi dans le profil, distinct du choix de course A et des repères par ambition.
 * Pure arithmetic; no prediction, physiological norm, new ranking or prescription. */
import { goalDistance, readPerformanceGoal, storedPerformance } from "@/lib/coachingCompass/performanceComparison";
import { readExplicitAmbitionLevel } from "@/types/ambitionLevel";
import { validTestDate } from "@/lib/testMeasurementReview";
import { resolveGoalFitContext } from "./goalFitContext";
import type { DossierContext,DossierSnapshot,DossierSport } from "./fromDossier";
import type { CrossReading } from "./crossReading";

export type RaceDemandPart={label:string;minutes:number;kind:"swim"|"bike"|"run"|"remainder"};
export type RaceDemand = {
  status:"declared"|"missing"|"invalid";
  family:"road"|"triathlon";
  target:string|null;
  pace:string|null;
  speed:number|null;
  vmaFraction:number|null;
  recorded:string|null;
  recordSeconds:number|null;
  recordGap:string|null;
  parts:RaceDemandPart[];
  totalMinutes:number|null;
  bikeWatts:number|null;
  note:string;
  lines:string[];
};

const fmt=(n:number,d=1)=>n.toLocaleString("fr-FR",{maximumFractionDigits:d});
export function durationLabel(seconds:number):string{
  // Use one rounding operation, so 59.9 s never prints as 0:60.
  const s=Math.round(seconds), h=Math.floor(s/3600), m=Math.floor(s%3600/60);
  return h ? `${h} h ${String(m).padStart(2,"0")} min ${String(s%60).padStart(2,"0")} s` : `${m} min ${String(s%60).padStart(2,"0")} s`;
}
const paceLabel=(seconds:number)=>`${Math.floor(Math.round(seconds)/60)}′${String(Math.round(seconds)%60).padStart(2,"0")}″/km`;
const finitePositive=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v)&&v>0;
const note="Calcul sur objectif déclaré dans le profil, pas une prévision, une prescription ou un verdict de préparation. Ce chrono n’est pas nécessairement celui de la course A datée.";

export function readRaceDemand(snapshot:DossierSnapshot|null,ctx:DossierContext,readings:{sport:DossierSport;reading:CrossReading}[]):RaceDemand|null {
  const scope=resolveGoalFitContext(ctx);
  if(!scope.family||!scope.key)return null;
  const distance=goalDistance(scope.key);
  if(!distance)return null;
  const today=validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10);
  const raw=readExplicitAmbitionLevel(ctx.ambition)?ctx.performanceGoal:undefined;
  const target=readPerformanceGoal(raw);
  const valid=!!target && (target.distanceKm==null || (!distance.tri&&target.distanceKm===distance.km));
  const status=raw==null?"missing":valid?"declared":"invalid";
  const declared=valid?target:null;
  const totalMinutes=declared?.minutes??null;
  const lines:string[]=[];
  const targetLabel=declared?durationLabel(declared.minutes*60):null;
  const result:RaceDemand={status,family:scope.family,target:targetLabel,pace:null,speed:null,vmaFraction:null,recorded:null,recordSeconds:null,recordGap:null,parts:[],totalMinutes,bikeWatts:null,note,lines};
  lines.push(targetLabel?`Chrono cible déclaré : ${targetLabel}.`:status==="invalid"?"Chrono cible enregistré mais incompatible avec la lecture de cette distance : calcul suspendu.":"Aucun chrono cible renseigné pour ce couple objectif–ambition déclaré.");
  if(distance.tri&&declared){
    for(const [kind,label,minutes] of [["swim","Natation",declared.swimMinutes],["bike","Vélo",declared.bikeMinutes],["run","CAP",declared.runMinutes]] as const)
      if(minutes!=null)result.parts.push({kind,label,minutes});
    if(result.parts.length){
      const remainder=declared.minutes-result.parts.reduce((sum,p)=>sum+p.minutes,0);
      if(remainder>0)result.parts.push({kind:"remainder",label:"Temps non attribué",minutes:remainder});
      lines.push("Répartition déclarée : "+result.parts.map(p=>p.label+" "+durationLabel(p.minutes*60)).join(" · ")+". Le solde n’est pas assimilé à des transitions.");
    }else lines.push("Aucun split déclaré : les allures par discipline ne peuvent pas être déduites du chrono global.");
    if(declared.bikeWatts!=null){result.bikeWatts=declared.bikeWatts;lines.push(`Puissance vélo envisagée par le coach : ${fmt(declared.bikeWatts,2)} W, sans validation de soutenabilité.`);}
  }
  const runMinutes=distance.tri?declared?.runMinutes:declared?.minutes;
  if(finitePositive(runMinutes)){
    const speed=distance.km*60/runMinutes,seconds=runMinutes*60/distance.km;
    if(finitePositive(speed)&&finitePositive(seconds)){
      result.speed=speed;result.pace=paceLabel(seconds);
      lines.push(`Allure moyenne cible ${distance.tri?"du split CAP déclaré (distance nominale du format)":"sur "+fmt(distance.km,4)+" km"} : ${result.pace} · ${fmt(speed,2)} km/h.`);
      const vma=readings.find(r=>r.sport==="run")?.reading.rows.find(r=>r.key==="aerobic");
      // Same existing evidence guard as the Goal Fit VMA row; no use of undocumented VMA.
      const fraction=finitePositive(snapshot?.vma)?100*speed/snapshot.vma:null;
      if(vma&&["mesure","calcul"].includes(vma.state)&&!vma.limitations.length&&finitePositive(fraction)){
        result.vmaFraction=fraction;
        lines.push(`Cela représente ${fmt(fraction)} % de la VMA documentée du bilan (${fmt(snapshot!.vma!,2)} km/h) : rapport de vitesses à frais, pas une fraction de VO₂max ni une intensité soutenable démontrée${distance.tri?", notamment après le vélo":""}.`);
      }else lines.push("VMA non admissible ou absente : rapport à la VMA non affiché.");
    }else lines.push("Allure moyenne non calculable avec le chrono enregistré.");
  }
  // Existing reader accepts only the same road distance, never a fresh time for a triathlon split.
  if(!distance.tri){
    const recorded=storedPerformance(scope.key,snapshot??{});
    if(recorded){
      const dated=validTestDate(recorded.date)&&recorded.date<=today;
      result.recorded=durationLabel(recorded.seconds)+(dated?" · "+recorded.date:" · date absente ou invalide");
      lines.push("Chrono enregistré sur la même distance : "+result.recorded+". Performance de référence déclarée, pas nécessairement actuelle.");
      if(dated&&declared){
        result.recordSeconds=recorded.seconds;
        const delta=Math.round(declared.minutes*60-recorded.seconds);
        if(Number.isFinite(delta)){
          result.recordGap=delta===0?"Chronos identiques":`${durationLabel(Math.abs(delta))} ${delta<0?"plus rapide":"plus lent"} que le chrono enregistré`;
          lines.push("Écart arithmétique demandé : "+result.recordGap+".");
        }
      } else if(declared)lines.push("Écart non calculé : date de la performance enregistrée non établie.");
    }else if(declared)lines.push("Pas de chrono enregistré sur cette même distance : aucun écart historique déduit.");
  }
  lines.push(note);
  return result;
}
