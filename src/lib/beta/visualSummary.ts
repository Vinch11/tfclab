/** Read-only visual presentation of the existing projection. No extra metric,
 * target, confidence score or normalized cross-sport axis. */
import type { BetaProjection } from "./betaProjection";
import type { DossierSport } from "./fromDossier";
import { durabilityDisplay } from "./durabilityEvidence";

export interface VisualMetric {label:string; value:string; state:string; detail:string;}
export interface VisualPair {label:string; firstLabel:string; first:number; secondLabel:string; second:number; unit:string; detail:string;}
export interface VisualSport {sport:DossierSport; metrics:VisualMetric[]; pairs:VisualPair[]; links:VisualMetric[];}
const fmt=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:2});
export const barWidth=(value:number,max:number)=>Number.isFinite(value)&&Number.isFinite(max)&&max>0?Math.max(0,Math.min(100,100*value/max)):0;

export function visualSports(p:BetaProjection):VisualSport[] {
  const result=p.readings.map(({sport,reading})=>{
    const metrics:VisualMetric[]=[], pairs:VisualPair[]=[], links:VisualMetric[]=[];
    const g=reading.gIndex, n=g.native;
    const row=(key:string,label?:string)=>{
      const r=reading.rows.find(v=>v.key===key);
      if(r)metrics.push({label:label??r.label,value:r.display,state:r.stateLabel+(r.limitations.length?" · à confirmer":""),detail:[r.provenance,...r.limitations,...r.notes].join(" · ")});
    };
    if(sport==="swim"){
      const css=p.otherNativeEvidence.find(e=>e.id==="css");
      metrics.push({label:"CSS",value:css?.display??"—",state:css&&css.display!=="—"?"Repère du dossier":"Donnée absente",detail:css?.detail??"Aucune CSS transmise."});
    }else{
      if(sport==="bike"){
        const ftp=n.entries.find(e=>e.field==="ftp");
        metrics.push({label:"FTP",value:ftp?.display??"—",state:ftp?.provenance.startsWith("Provenance déclarée :")?"Protocole déclaré":"Provenance à vérifier",detail:[ftp?.provenance,ftp?.reason].filter(Boolean).join(" · ")});
        const fit=p.goalFit.rows.find(r=>r.id==="ftpkg");
        if(fit)metrics.push({label:"FTP / masse",value:fit.display.startsWith("FTP ")?"—":fit.display.replace(/ \(calcul sur valeurs enregistrées\)$/,""),state:fit.relation==="non_evalue"?"Calcul enregistré · comparaison suspendue":"Calcul · repère interne",detail:fit.detail});
      }
      row("aerobic");row("utilisation");row("tte","Durée au seuil");
      row("capacity");
      if(sport==="run"){const eco=p.otherNativeEvidence.find(e=>e.id==="economy");if(eco)metrics.push({label:"Économie CAP",value:eco.display,state:eco.display==="—"?"Donnée absente":"Score Stable · non mesuré",detail:eco.detail});}
      metrics.push({label:"G-Index",value:n.value==null?"—":g.display,state:g.statusLabel,detail:g.profileLine+" "+g.compatibilityLine+" "+g.rankNote});
      const d=p.durabilityEvidence.find(v=>v.sport===sport);
      if(d){
        metrics.push({label:"Durabilité · Best20",value:durabilityDisplay(d.long),state:d.long.status==="absent"?"Donnée absente":d.long.status==="enregistre"?"Enregistrée · à vérifier":"Observation descriptive",detail:d.long.detail});
        metrics.push({label:"Durabilité · deux blocs",value:durabilityDisplay(d.pair),state:d.pair.status==="absent"?"Donnée absente":d.pair.status==="enregistre"?"Enregistrée · à vérifier":"Observation descriptive",detail:d.pair.detail});
      }
      // A source map is not a gauge: even unqualified numbers can be shown as
      // recorded inputs, but they must not be joined into a quantitative curve.
      for(const e of n.entries.filter(e=>e.display!=="—"&&e.display!==""))links.push({label:e.label,value:e.display,state:e.verdict==="utilisee"?"Entrée retenue":e.verdict==="ecartee_natif"?"Écartée par le calcul":e.verdict==="ecartee"?"Écartée":"Non vérifiée",detail:e.provenance+(e.reason?" · "+e.reason:"")});
      for(const r of n.shortPowerRatios??[])pairs.push({label:`Puissance ${r.durationSec} s / FTP · ${fmt(r.pct)} %`,firstLabel:`${r.durationSec} s`,first:r.watts,secondLabel:"FTP",second:r.ftpWatts,unit:"W",detail:`Rapport mécanique descriptif ; effort ${r.date}, FTP ${r.ftpDate}. Ni G-Index ni catégorie glycolytique.`});
      if(n.sprintMeanRatio){const r=n.sprintMeanRatio;pairs.push({label:`Vitesse moyenne 15 s / VMA · ${fmt(r.pct)} %`,firstLabel:"Moyenne 15 s",first:r.meanKmh,secondLabel:"VMA",second:r.vmaKmh,unit:"km/h",detail:"Rapport mécanique descriptif : ni vitesse maximale de sprint, ni réserve de vitesse, ni G-Index."});}
    }
    for(const fit of p.goalFit.rows.filter(r=>r.sport===sport&&r.relation==="position_arithmetique"&&r.plot)){
      const v=fit.plot!;pairs.push({label:`${fit.label} · Goal Fit`,firstLabel:"Bilan",first:v.value,secondLabel:"Repère interne",second:v.reference,unit:v.unit,detail:"Repère TFCL historique non calibré ; différence arithmétique, pas un verdict sur la préparation."});
    }
    return {sport,metrics,pairs,links};
  });
  // Triathlon Goal Fit exposes swimming as a separate observation even though
  // the cross-reading G-Index only applies to running and cycling.
  if(!result.some(s=>s.sport==="swim")&&p.goalFit.rows.some(r=>r.sport==="swim")){
    const css=p.otherNativeEvidence.find(e=>e.id==="css");
    result.push({sport:"swim",metrics:[{label:"CSS",value:css?.display??"—",state:css&&css.display!=="—"?"Repère du dossier":"Donnée absente",detail:css?.detail??"Aucune CSS transmise."}],pairs:[],links:[]});
  }
  return result;
}
