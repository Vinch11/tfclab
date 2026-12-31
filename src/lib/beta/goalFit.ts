import type { OtherNativeEvidence } from "./otherNativeEvidence";
/** Goal Fit: transparent conditional reading of existing TFCL coaching landmarks.
 * No global fit score, ranking, outcome prediction, or new physiological target. */
import { getFtpKgTargetByAmbition,getVmaTargetByAmbition } from "@/lib/physiologicalTargets";
import { CS_VMA_ZONE,CS_VMA_REFERENCE_NOTE } from "@/lib/criticalSpeedVmaReference";
import { CRITICAL_POLICY } from "@/lib/criticalEfforts";
import { validTestDate } from "@/lib/testMeasurementReview";
import { dateLimits } from "./criticalFitReview";
import { resolveGoalFitContext,existingTteReference } from "./goalFitContext";
import type { DossierContext,DossierSnapshot,DossierSport } from "./fromDossier";
import {durabilityDisplay,type DurabilityEvidence} from "./durabilityEvidence";
import type { CrossReading } from "./crossReading";

export type GoalFitRow = {
  id:string; sport:DossierSport; label:string; display:string;
  reference:string|null; gap:number|null;
  /** Same-unit values for a display-only chart; only when the comparison is admitted. */
  plot?:{value:number; reference:number; unit:string};
  relation:"non_evalue"|"position_arithmetique"|"position_experimentale"|"repere_descriptif";
  detail:string; athleteLine:string; inputs:string[];
};
export type GoalFit = { contextLine:string; note:string; rows:GoalFitRow[]; coachLines:string[]; athleteLines:string[] };
const pos=(n:unknown):n is number=>typeof n==="number"&&Number.isFinite(n)&&n>0;
const fmt=(n:number,d=2)=>n.toLocaleString("fr-FR",{maximumFractionDigits:d});
const obj=(v:unknown):Record<string,unknown>=>v&&typeof v==="object"&&!Array.isArray(v)?v as Record<string,unknown>:{};
const signed=(n:number,unit:string)=>`${n>0?"+":n<0?"−":""}${fmt(Math.abs(n))} ${unit}`;
const sports={bike:"Vélo",run:"CAP",swim:"Natation"} as const;
const noRef="Aucun repère direct pour cette discipline et cet objectif.";
const noVerdict="Repères internes TFCL non calibrés par sexe, âge, distance et ambition ; aucun score global, rang, chrono ou verdict de préparation. La table historique directe peut différer des cibles ajustées de TFCL 2.1 ; elle ne les remplace pas.";
function massEvidence(s:DossierSnapshot,today:string) {
  const meta=obj(obj(s.field_sources).weight_kg);
  const declared=typeof meta.source==="string"?meta.source.trim().toLowerCase():"";
  const unitOk=meta.unit==null || typeof meta.unit==="string"&&meta.unit.trim().toLowerCase()==="kg";
  // Nolio terrain reader verifies POIDS in kg before storing an observed declaration.
  // 'nonMaximal' on that capture says nothing about a body-mass observation.
  const storedNolio=declared==="nolio"&&meta.assistant==="nolio_terrain"&&typeof meta.protocol==="string"&&meta.protocol.startsWith("Nolio · POIDS · ")&&meta.estimate===false;
  const declaredMass=["manual","lab"].includes(declared)&&meta.measurement==="mass"&&meta.unit==="kg"&&meta.estimate===false;
  const limits=[...(!pos(s.weight_kg)?["Masse positive absente du bilan."]:[]),
    ...(!unitOk?["Unité de masse incompatible : aucune conversion supposée."]:[]),
    ...(!storedNolio&&!declaredMass?["Origine et nature de la masse non documentées."]:[]),
    ...(meta.date!=null&&meta.date!==meta.testDate?["Dates de masse contradictoires."]:[]),
    ...dateLimits(meta.testDate,today,"de masse")];
  const date=validTestDate(meta.testDate)?meta.testDate:null;
  const detail=storedNolio?"Masse déclarée Nolio en kg (capture terrain, pas une pesée certifiée)":declaredMass?"Masse en kg déclarée et documentée":"Masse enregistrée, provenance non vérifiée";
  return {limits,date,unitOk,detail};
}
function numericPosition(value:number|null,target:number|null,unit:string,limits:string[]) {
  const gap=value!=null&&Number.isFinite(value)&&target!=null&&Number.isFinite(target)&&!limits.length?value-target:null;
  return {gap,plot:gap==null?undefined:{value:value!,reference:target!,unit},reference:target==null?null:`${fmt(target)} ${unit} (table historique TFCL par ambition, non calibrée)`,
    relation:gap==null?"non_evalue" as const:"position_arithmetique" as const,
    line:gap==null?`Non évalué — ${limits.join(" ")||noRef}`:`Écart arithmétique au repère : ${signed(gap,unit)}. Ni insuffisance démontrée ni prédiction de performance.`};
}

export function readGoalFit(snapshot:DossierSnapshot|null,ctx:DossierContext,readings:{sport:DossierSport;reading:CrossReading}[],durability:DurabilityEvidence[]=[] , other:OtherNativeEvidence[]=[]):GoalFit {
  const s=snapshot??{}, scope=resolveGoalFitContext(ctx);
  const today=validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10);
  const contextLine=scope.reason??`Repères directs de la grille TFCL : ${scope.key} · ambition déclarée. ${scope.ageNote}`;
  const rows:GoalFitRow[]=[];
  for(const {sport,reading} of readings){
    if(sport==="swim")continue;
    const g=reading.gIndex;
    const get=(k:string)=>reading.rows.find(r=>r.key===k);
    const allowed=!scope.reason&&scope.key&&scope.ambition;
    if(sport==="bike"){
      const ftp=g.native.entries.find(e=>e.field==="ftp");
      const mass=massEvidence(s,today);
      const ftpLimits=ftp?.verdict==="utilisee"&&ftp.provenance.startsWith("Provenance déclarée :")?
        dateLimits(ftp.date,today,"FTP"):[ftp?.reason??"FTP : provenance ou protocole non vérifié."];
      const limits=[...(scope.reason?[scope.reason]:scope.family!=="triathlon"?[noRef]:[]),...ftpLimits,...mass.limits];
      const ftpConflict=g.native.powerConflicts?.some(c=>c.fields.includes("ftp"))===true;
      const otherPowerConflict=g.native.powerConflicts?.some(c=>!c.fields.includes("ftp"))===true;
      if(ftpConflict) limits.push("Conflit de cohérence directement lié à la FTP et aux puissances enregistrées.");
      if(ftp?.date&&mass.date&&Math.abs(Date.parse(ftp.date)-Date.parse(mass.date))/86400000>CRITICAL_POLICY.maxDateSpanDays)
        limits.push(`FTP et masse à plus de ${CRITICAL_POLICY.maxDateSpanDays} jours d'écart : garde technique existante.`);
      const ftpMeta=obj(obj(s.field_sources).ftp);
      const ftpUnitOk=ftpMeta.unit==null||typeof ftpMeta.unit==="string"&&["w","watt","watts"].includes(ftpMeta.unit.trim().toLowerCase());
      const rawRatio=pos(s.ftp)&&pos(s.weight_kg)&&mass.unitOk&&ftpUnitOk?s.ftp/s.weight_kg:null;
      const ratio=pos(rawRatio)?rawRatio:null;
      const target=allowed&&scope.family==="triathlon"?getFtpKgTargetByAmbition(scope.key!,scope.ambition!):null;
      const p=numericPosition(ratio,target,"W/kg",limits);
      const display=ratio==null?`FTP ${ftp?.display??"—"} · masse ${pos(s.weight_kg)?fmt(s.weight_kg)+" (enregistrée)":"—"}`:`${fmt(ratio)} W/kg (calcul sur valeurs enregistrées)`;
      rows.push({id:"ftpkg",sport,label:"FTP / masse",display,reference:p.reference,gap:p.gap,plot:p.plot,relation:p.relation,
        detail:`${p.line} ${ftp?.provenance??"FTP absente"} ; ${mass.detail}${mass.date?" du "+mass.date:""}.${otherPowerConflict&&!ftpConflict?" Un conflit entre efforts de puissance ne concerne pas directement la FTP : voir la lecture du G-Index séparément. Cela ne valide pas les efforts en conflit.":""} Le relief, l'aérodynamique et la durée modifient la pertinence de W/kg ; ce n'est pas un objectif de poids.`,
        athleteLine:`À vélo : ${display}. ${p.reference?"Le repère interne est "+p.reference+". ":""}${p.gap==null?"Les données ou l'objectif ne permettent pas de situer ce rapport.":"L'écart arithmétique est "+signed(p.gap,"W/kg")+", sans verdict sur ta course."} Ton coach tient aussi compte du parcours et de l'endurance ; ce n'est pas une invitation à perdre du poids.`,
        inputs:["FTP","masse"]});
    }else{
      const vma=get("aerobic");
      const limits=[...(scope.reason?[scope.reason]:scope.family!=="road"?["Pas de repère VMA routier transféré à la course après le vélo."]:[]),
        ...(!vma||vma.state==="indetermine"||vma.state==="enregistre"||vma.state==="estimation"?["VMA non établie par un test admissible."]:[]),...(vma?.limitations??[])];
      const target=allowed&&scope.family==="road"?getVmaTargetByAmbition(scope.key!,scope.ambition!):null;
      const p=numericPosition(pos(s.vma)?s.vma:null,target,"km/h",limits);
      rows.push({id:"vma",sport,label:"VMA",display:vma?.display??"—",reference:p.reference,gap:p.gap,plot:p.plot,relation:p.relation,
        detail:`${p.line} ${vma?.provenance??"VMA absente"}. Une VMA de terrain n'est pas une prédiction de chrono ; économie et endurance comptent aussi.`,
        athleteLine:`En course : VMA ${vma?.display??"—"}. ${p.reference?"Repère interne "+p.reference+". ":""}${p.gap==null?"Pas de comparaison fiable pour cette donnée.":"Écart arithmétique "+signed(p.gap,"km/h")+", à mettre en perspective avec ton endurance et ton économie de course."}`,
        inputs:["VMA"]});
      const cs=get("utilisation"), csRef=allowed?`${fmt(CS_VMA_ZONE.low,1)}–${fmt(CS_VMA_ZONE.high,1)} % (repère descriptif, course à frais)`:null;
      const csOk=!!csRef&&!!cs?.gauge&&!cs.limitations.length;
      rows.push({id:"csvma",sport,label:"Vitesse critique / VMA",display:cs?.display??"—",reference:csRef,gap:null,relation:csOk?"repere_descriptif":"non_evalue",
        detail:`${csOk?"Repère descriptif uniquement : non spécifique à la distance ou l'ambition.":"Non évalué : "+(scope.reason??(cs?.limitations.length?cs.limitations.join(" "):"VC et VMA admissibles nécessaires."))} ${cs?.provenance??""} ${CS_VMA_REFERENCE_NOTE} Entrée VMA commune, pas un deuxième déficit indépendant.`,
        athleteLine:`Fraction de vitesse critique / VMA : ${cs?.display??"—"}. ${csOk?"Le repère général "+csRef+" décrit la course à frais, pas ta capacité après le vélo.":"Pas de conclusion comparative en l'état."}`,
        inputs:["VMA","efforts de vitesse critique"]});
    }
    const tte=get("tte"), ref=existingTteReference(scope,sport);
    rows.push({id:"tte-"+sport,sport,label:"Durée au seuil",display:tte?.display??"—",reference:ref==null?null:`${ref} min (table historique TFCL non calibrée)`,gap:null,relation:"non_evalue",
      detail:`Non évalué : ${scope.reason??(tte?.limitations.length?tte.limitations.join(" "):ref==null?noRef:tte?.state==="duree_declaree"?"Épuisement déclaré, durée de terrain : aucune comparaison calibrée.":"Type d'arrêt non établi ou durée absente : pas de TTE mesurée.")} ${tte?.provenance??""}. ${scope.ageNote}`,
      athleteLine:`${sports[sport]} : durée au seuil ${tte?.display??"—"}. ${tte?.state==="duree_declaree"?"Le type d’arrêt est déclaré ; cette durée n’établit pas à elle seule ta limite physiologique.":"Sans effort jusqu'à la limite documenté, on ne sait pas combien de temps tu pourrais réellement tenir."}`,
      inputs:[sport==="bike"?"FTP":"allure seuil","durée au seuil"]});
    const cmp=g.native.comparison;
    rows.push({id:"gindex-"+sport,sport,label:"G-Index",display:g.native.value==null?"—":g.display,reference:cmp.ranges.length?"Deux repères historiques TFCL non calibrés":null,gap:null,
      relation:cmp.ranges.length?"position_experimentale":"non_evalue",detail:`${cmp.relationLabel} — ${cmp.line} Même estimation native, aucune indépendance ajoutée par Goal Fit.`,
      athleteLine:`${sports[sport]} : le profil glycolytique reste une estimation expérimentale. ${cmp.ranges.length?"Les anciens repères permettent seulement de discuter d'une tendance.":"L'adéquation à ton objectif n'est pas évaluée."}`,inputs:g.native.entries.filter(e=>e.verdict==="utilisee").map(e=>e.label)});
    const dur=get("durability"), d=durability.find(x=>x.sport===sport);
    rows.push({id:"durability-"+sport,sport,label:"Durabilité",display:d&&(d.long.status!=="absent"||d.pair.status!=="absent")?`Best20 ${durabilityDisplay(d.long)} · deux blocs ${durabilityDisplay(d.pair)}`:dur?.state!=="indetermine"&&dur?.display?`Dérive/découplage du bilan ${dur.display}`:"—",reference:null,gap:null,relation:"non_evalue",
      detail:`Non évalué : durée, intensité, conditions et fatigue préalable nécessaires ; pas de déduction à partir du TTE. Les deux méthodes descriptives sont détaillées dans la lecture durabilité, sans verdict pour l’objectif. ${dur?.provenance??""} ${dur?.limitations.join(" ")??""}`,
      athleteLine:`${sports[sport]} : tenir tes capacités sous fatigue reste à apprécier séparément, sans le déduire d'un test court.`,inputs:["observations sous fatigue"]});
  }
  const css=other.find(e=>e.id==="css"),economy=other.find(e=>e.id==="economy");
  if(css||scope.family==="triathlon"||readings.some(r=>r.sport==="swim"))
    rows.push({id:"swim",sport:"swim",label:"Natation",display:css?.display??"—",reference:null,gap:null,relation:"non_evalue",detail:"Aucun repère Goal Fit natation retenu ; voir la provenance CSS séparément. Aucun verdict sur l'ensemble du triathlon.",athleteLine:"Natation : cette lecture n'évalue pas encore ton adéquation à l'objectif.",inputs:css?["CSS"]:[]});
  if(economy)
    rows.push({id:"economy",sport:"run",label:"Économie CAP",display:economy.display,reference:null,gap:null,relation:"non_evalue",detail:"Score stable, sans mesure directe ni repère Goal Fit admis ; voir les sources du bilan, aucun classement.",athleteLine:"Économie CAP : ce score ne constitue pas un verdict pour ton objectif.",inputs:["score existant"]});
  const coachLines=[contextLine,noVerdict,...rows.map(r=>`${sports[r.sport]} · ${r.label} : ${r.display}. ${r.reference?"Repère : "+r.reference+". ":""}${r.detail} ${r.inputs.length?"Entrées : "+r.inputs.join(", ")+".":""}`)];
  const athleteLines=[scope.reason?"La comparaison à ton objectif reste non évaluée.":"On situe tes capacités par rapport à des repères de coaching, pas à une norme de réussite.","Ces repères historiques peuvent différer de ceux de ton rapport habituel et ne les remplacent pas. Ils ne prédisent ni ton chrono ni ton classement.",...rows.map(r=>r.athleteLine)];
  return {contextLine,note:noVerdict,rows,coachLines,athleteLines};
}
