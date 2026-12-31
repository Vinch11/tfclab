/** Read-only visual presentation of the existing projection. No extra metric,
 * target, confidence score or normalized cross-sport axis. */
import type { BetaProjection } from "./betaProjection";
import type { DossierSport } from "./fromDossier";
import { durabilityDisplay, type Best20Point } from "./durabilityEvidence";
import {sourceEntry,type NativeEntry,type PowerConflict} from "./nativeGIndex";

export interface VisualMetric {label:string; value:string; state:string; detail:string; evidence?:"retained"|"excluded"|"unverified"|"absent";}
export interface VisualPair {label:string; firstLabel:string; first:number; secondLabel:string; second:number; unit:string; detail:string;}
export interface Best20Visual {points:Best20Point[]; mean:number; axis:number;}
export interface SharedInputVisual {source:VisualMetric; outputs:{label:string;value:string;state:string}[];}
export interface VisualSport {sport:DossierSport; metrics:VisualMetric[]; pairs:VisualPair[]; links:VisualMetric[]; best20?:Best20Visual; shared?:SharedInputVisual[];}
const fmt=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:2});
export const barWidth=(value:number,max:number)=>Number.isFinite(value)&&Number.isFinite(max)&&max>0?Math.max(0,Math.min(100,100*value/max)):0;
export const signedPct=(n:number)=>`${n>0?"+":n<0?"−":""}${fmt(Math.abs(n))} %`;
/** Symmetric display scale only; zero means equal recorded window averages. */
export function signedBar(n:number,axis:number){
  const half=axis>0 && Number.isFinite(n)&&Number.isFinite(axis)?Math.min(50,Math.abs(n)/axis*50):0;
  return {left:n<0?50-half:50,width:half};
}
export const FIT_STATES={position_arithmetique:"Écart arithmétique",position_experimentale:"Position expérimentale",repere_descriptif:"Repère descriptif",non_evalue:"Non évalué"} as const;
export const fitStates=(p:BetaProjection)=>Object.entries(FIT_STATES).map(([relation,label])=>({relation:relation as keyof typeof FIT_STATES,label,count:p.goalFit.rows.filter(r=>r.relation===relation).length}));
export const BEST20_CAPTION="Variation enregistrée du meilleur effort de 20 min entre les deux fenêtres. Zéro = même valeur ; négatif = puissance/vitesse plus faible en fin de sortie. Conditions et effort volontaire non contrôlés : ni tendance physiologique certifiée, ni classement.";

/** Entry admission (to the legacy arithmetic) is not scientific validation. */
function rawMetric(e:NativeEntry,label=e.label,conflicts:PowerConflict[]=[]):VisualMetric {
  const absent=e.verdict==="absente"||e.verdict==="non_transmise";
  const excluded=e.verdict==="ecartee"||e.verdict==="ecartee_natif";
  const raw=sourceEntry(e)!;
  const verified=raw.provenance.startsWith("Provenance déclarée :")&&!raw.reason;
  const linked=conflicts.filter(c=>c.fields.includes(e.field));
  const evidence=absent?"absent":excluded?"excluded":linked.length?"unverified":verified?"retained":"unverified";
  const state=absent?e.verdict==="non_transmise"?"Non transmise":"Absente":e.verdict==="ecartee_natif"?"Écartée du G-Index uniquement · "+(verified?"protocole déclaré":"source à vérifier"):excluded?"Écartée du calcul":linked.length?"Conflit de cohérence · à vérifier":verified?"Retenue · protocole déclaré":"Entrée retenue · source à vérifier";
  return {label,value:e.display||"—",state,evidence,detail:[e.provenance,e.reason,raw!==e?raw.reason:null,...linked.map(c=>c.detail)].filter(Boolean).join(" · ")};
}
/** Graph only explicit shared dependencies of the existing projection. Edges do
 * not imply an intervention effect, an independent vote or a validated output. */
const INPUT_NAMES:Record<string,string>={ftp:"FTP",map5min_w:"puissance 5 min",pmax_5s:"puissance 5 s",vma:"VMA",sprint_15s_distance:"sprint 15 s"};
function sharedInputs(p:BetaProjection,sport:DossierSport):SharedInputVisual[]{
  const reading=p.readings.find(r=>r.sport===sport)?.reading;if(!reading||sport==="swim")return [];
  const g=reading.gIndex,n=g.native;
  return n.entries.flatMap(e=>{
    if(!e.display||e.display==="—"||e.verdict==="absente"||e.verdict==="non_transmise")return [];
    const key=INPUT_NAMES[e.field];
    const outputs:SharedInputVisual["outputs"]=key?reading.rows.filter(r=>r.state!=="indetermine"&&r.inputs.includes(key)).map(r=>({label:r.label,value:r.display,state:r.stateLabel+(r.limitations.length?" · à confirmer":"")})):[];
    if(e.verdict==="utilisee")outputs.push({label:"G-Index",value:n.value==null?"Indéterminé":g.display,state:g.statusLabel});
    if(e.field==="ftp"){
      const fit=p.goalFit.rows.find(r=>r.id==="ftpkg");
      if(fit&&fit.display.includes("W/kg"))outputs.push({label:fit.label,value:fit.display.replace(/ \(calcul sur valeurs enregistrées\)$/,""),state:FIT_STATES[fit.relation]});
    }
    for(const r of n.shortPowerRatios??[])if(e.field==="ftp"||e.field===`p${r.durationSec}s_w`)outputs.push({label:`Puissance ${r.durationSec} s / FTP`,value:`${fmt(r.pct)} %`,state:"Rapport mécanique descriptif"});
    if(n.sprintMeanRatio&&(e.field==="vma"||e.field==="sprint_15s_distance"))outputs.push({label:"Moyenne 15 s / VMA",value:`${fmt(n.sprintMeanRatio.pct)} %`,state:"Rapport mécanique descriptif"});
    return outputs.length>1?[{source:rawMetric(e,e.label,n.powerConflicts),outputs}]:[];
  });
}
export function visualSports(p:BetaProjection):VisualSport[] {
  const result:VisualSport[]=p.readings.map(({sport,reading})=>{
    const metrics:VisualMetric[]=[], pairs:VisualPair[]=[], links:VisualMetric[]=[];
    let best20:Best20Visual|undefined;
    const g=reading.gIndex, n=g.native;
    const row=(key:string,label?:string,field?:string)=>{
      const r=reading.rows.find(v=>v.key===key), entry=field?n.entries.find(e=>e.field===field):undefined;
      if(r&&(r.display==="Indéterminé"||r.display==="—")&&entry&&entry.display!=="—"&&entry.display!==""){
        const raw=rawMetric(entry,label??r.label,n.powerConflicts);
        metrics.push({...raw,state:"Valeur enregistrée · "+raw.state,detail:[raw.detail,r.provenance,...r.limitations,...r.notes].filter(Boolean).join(" · ")});
      }else if(r)metrics.push({label:label??r.label,value:r.display,state:r.stateLabel+(r.limitations.length?" · à confirmer":""),detail:[r.provenance,...r.limitations,...r.notes].join(" · ")});
    };
    if(sport==="swim"){
      const css=p.otherNativeEvidence.find(e=>e.id==="css");
      metrics.push({label:"CSS",value:css?.display??"—",state:css&&css.display!=="—"?"Repère du dossier":"Donnée absente",detail:css?.detail??"Aucune CSS transmise."});
    }else{
      if(sport==="bike"){
        const ftp=n.entries.find(e=>e.field==="ftp");
        metrics.push(ftp?rawMetric(ftp,"FTP",n.powerConflicts):{label:"FTP",value:"—",state:"Donnée absente",detail:"Aucune FTP transmise."});
        const fit=p.goalFit.rows.find(r=>r.id==="ftpkg");
        if(fit)metrics.push({label:"FTP / masse",value:fit.display.startsWith("FTP ")?"—":fit.display.replace(/ \(calcul sur valeurs enregistrées\)$/,""),state:fit.relation==="non_evalue"?"Calcul enregistré · comparaison suspendue":"Calcul · repère interne",detail:fit.detail});
      }
      row("aerobic",undefined,sport==="bike"?"map5min_w":"vma");row("utilisation");row("tte","Durée au seuil");
      row("durability",sport==="bike"?"Découplage du bilan":"Dérive cardiaque du bilan");
      row("capacity");
      if(sport==="run"){const eco=p.otherNativeEvidence.find(e=>e.id==="economy");if(eco)metrics.push({label:"Économie CAP",value:eco.display,state:eco.display==="—"?"Donnée absente":"Score Stable · non mesuré",detail:eco.detail});}
      metrics.push({label:"G-Index",value:n.value==null?"—":g.display,state:g.statusLabel,detail:g.profileLine+" "+g.compatibilityLine+" "+g.rankNote});
      const d=p.durabilityEvidence.find(v=>v.sport===sport);
      if(d){
        if(d.long.status==="descriptif"&&d.long.value!==null&&d.long.best20Points?.length){
          const points=d.long.best20Points;
          best20={points,mean:d.long.value,axis:Math.max(1,...points.map(r=>Math.abs(r.changePct)))};
        }
        metrics.push({label:"Durabilité · Best20",value:durabilityDisplay(d.long),state:d.long.status==="absent"?"Donnée absente":d.long.status==="enregistre"?"Enregistrée · à vérifier":"Observation descriptive",detail:d.long.detail});
        metrics.push({label:"Durabilité · deux blocs",value:durabilityDisplay(d.pair),state:d.pair.status==="absent"?"Donnée absente":d.pair.status==="enregistre"?"Enregistrée · à vérifier":"Observation descriptive",detail:d.pair.detail});
      }
      // A source map is not a gauge: even unqualified numbers can be shown as
      // recorded inputs, but they must not be joined into a quantitative curve.
      for(const e of n.entries)links.push(rawMetric(e,e.label,n.powerConflicts));
      for(const r of n.shortPowerRatios??[])pairs.push({label:`Puissance ${r.durationSec} s / FTP · ${fmt(r.pct)} %`,firstLabel:`${r.durationSec} s`,first:r.watts,secondLabel:"FTP",second:r.ftpWatts,unit:"W",detail:`Rapport mécanique descriptif ; effort ${r.date}, FTP ${r.ftpDate}. Ni G-Index ni catégorie glycolytique.`});
      if(n.sprintMeanRatio){const r=n.sprintMeanRatio;pairs.push({label:`Vitesse moyenne 15 s / VMA · ${fmt(r.pct)} %`,firstLabel:"Moyenne 15 s",first:r.meanKmh,secondLabel:"VMA",second:r.vmaKmh,unit:"km/h",detail:"Rapport mécanique descriptif : ni vitesse maximale de sprint, ni réserve de vitesse, ni G-Index."});}
    }
    for(const fit of p.goalFit.rows.filter(r=>r.sport===sport&&r.relation==="position_arithmetique"&&r.plot)){
      const v=fit.plot!;pairs.push({label:`${fit.label} · Goal Fit`,firstLabel:"Bilan",first:v.value,secondLabel:"Repère interne",second:v.reference,unit:v.unit,detail:"Repère TFCL historique non calibré ; différence arithmétique, pas un verdict sur la préparation."});
    }
    return {sport,metrics,pairs,links,best20,shared:sharedInputs(p,sport)};
  });
  // Triathlon Goal Fit exposes swimming as a separate observation even though
  // the cross-reading G-Index only applies to running and cycling.
  if(!result.some(s=>s.sport==="swim")&&p.goalFit.rows.some(r=>r.sport==="swim")){
    const css=p.otherNativeEvidence.find(e=>e.id==="css");
    result.push({sport:"swim",metrics:[{label:"CSS",value:css?.display??"—",state:css&&css.display!=="—"?"Repère du dossier":"Donnée absente",detail:css?.detail??"Aucune CSS transmise."}],pairs:[],links:[]});
  }
  return result;
}
