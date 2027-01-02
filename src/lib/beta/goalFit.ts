import type { OtherNativeEvidence } from "./otherNativeEvidence";
/** Goal Fit: transparent conditional reading of existing TFCL coaching landmarks.
 * No global fit score, ranking, outcome prediction, or new physiological target. */
import { getFtpKgTargetByAmbition,getVmaTargetByAmbition } from "@/lib/physiologicalTargets";
import { CS_VMA_ZONE,CS_VMA_REFERENCE_NOTE } from "@/lib/criticalSpeedVmaReference";
import { CRITICAL_POLICY } from "@/lib/criticalEfforts";
import { validTestDate, reviewedMassCapture } from "@/lib/testMeasurementReview";
import { dateLimits, readEvidenceDate } from "./criticalFitReview";
import { resolveGoalFitContext,existingTteReference,type GoalFitContext } from "./goalFitContext";
import type { DossierContext,DossierSnapshot,DossierSport } from "./fromDossier";
import {durabilityDisplay,DURABILITY_CURRENT_WINDOW_DAYS,type DurabilityEvidence} from "./durabilityEvidence";
import {sourceEntry,NATIVE_CORE_FIELDS} from "./nativeGIndex";
import type { CrossReading } from "./crossReading";

export const FIT_OBSTACLE_LABELS={context:"Contexte à préciser",evidence:"Données à vérifier",method:"Limite de méthode"} as const;
export type FitObstacle={kind:keyof typeof FIT_OBSTACLE_LABELS;detail:string};
const obstacle=(kind:FitObstacle["kind"],detail:string):FitObstacle=>({kind,detail});
const evidenceObstacle=(limits:string[]):FitObstacle[]=>limits.length?[obstacle("evidence",Array.from(new Set(limits)).join(" "))]:[];
const contextObstacle=(scope:GoalFitContext):FitObstacle[]=>scope.reason&&scope.reasonKind?[obstacle(scope.reasonKind,scope.reason)]:[];
export const fitObstacleLabels=(row:GoalFitRow)=>[...new Set(row.obstacles.map(o=>FIT_OBSTACLE_LABELS[o.kind]))];
export type GoalFitRow = {
  id:string; sport:DossierSport; label:string; display:string;
  reference:string|null; gap:number|null;
  /** Same-unit values for a display-only chart; only when the comparison is admitted. */
  plot?:{value:number; reference:number; unit:string};
  relation:"non_evalue"|"position_arithmetique"|"position_experimentale"|"repere_descriptif";
  detail:string; athleteLine:string; inputs:string[]; obstacles:FitObstacle[];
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
  const storedNolio=!Object.prototype.hasOwnProperty.call(meta,"captureProtocol")&&declared==="nolio"&&meta.assistant==="nolio_terrain"&&typeof meta.protocol==="string"&&meta.protocol.startsWith("Nolio · POIDS · ")&&meta.estimate===false;
  const versioned=Object.prototype.hasOwnProperty.call(meta,"captureProtocol");
  const declaredMass=versioned?reviewedMassCapture(meta,s.weight_kg):["manual","lab"].includes(declared)&&meta.measurement==="mass"&&meta.unit==="kg"&&meta.estimate===false;
  const declaration=readEvidenceDate(meta);
  const limits=[...(!pos(s.weight_kg)?["Masse positive absente du bilan."]:[]),
    ...(!unitOk?["Unité de masse incompatible : aucune conversion supposée."]:[]),
    ...(!storedNolio&&!declaredMass?[versioned?"Déclaration de masse non concordante avec la valeur ou le protocole enregistré.":"Origine et nature de la masse non documentées."]:[]),
    ...(declaration.conflict?["Dates de masse contradictoires."]:[]),
    ...dateLimits(declaration.date,today,"de masse")];
  const date=declaration.date;
  const detail=storedNolio?"Masse déclarée Nolio en kg (capture terrain, pas une pesée certifiée)":declaredMass?(versioned?"Mesure de masse déclarée au coach avec date et valeur, non certifiée par TFCL":"Masse en kg déclarée et documentée"):"Masse enregistrée, provenance non vérifiée";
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
    const descriptiveContext=!!allowed&&(scope.family==="triathlon"||sport==="run"&&scope.family==="road");
    if(sport==="bike"){
      const ftp=sourceEntry(g.native.entries.find(e=>e.field==="ftp"));
      const mass=massEvidence(s,today);
      const ftpLimits=ftp?.verdict==="utilisee"&&ftp.provenance.startsWith("Provenance déclarée :")?
        dateLimits(ftp.date,today,"FTP"):[ftp?.reason??"FTP : provenance ou protocole non vérifié."];
      const dataLimits=[...ftpLimits,...mass.limits];
      const ftpConflict=g.native.powerConflicts?.some(c=>c.fields.includes("ftp"))===true;
      const otherPowerConflict=g.native.powerConflicts?.some(c=>!c.fields.includes("ftp"))===true;
      if(ftpConflict) dataLimits.push("Conflit de cohérence directement lié à la FTP et aux puissances enregistrées.");
      if(ftp?.date&&mass.date&&Math.abs(Date.parse(ftp.date)-Date.parse(mass.date))/86400000>CRITICAL_POLICY.maxDateSpanDays)
        dataLimits.push(`FTP et masse à plus de ${CRITICAL_POLICY.maxDateSpanDays} jours d'écart : garde technique existante.`);
      const ftpMeta=obj(obj(s.field_sources).ftp);
      const ftpUnitOk=ftpMeta.unit==null||typeof ftpMeta.unit==="string"&&["w","watt","watts"].includes(ftpMeta.unit.trim().toLowerCase());
      const rawRatio=pos(s.ftp)&&pos(s.weight_kg)&&mass.unitOk&&ftpUnitOk?s.ftp/s.weight_kg:null;
      const ratio=pos(rawRatio)?rawRatio:null;
      const target=allowed&&scope.family==="triathlon"?getFtpKgTargetByAmbition(scope.key!,scope.ambition!):null;
      const limits=[...(scope.reason?[scope.reason]:scope.family!=="triathlon"?[noRef]:[]),...dataLimits];
      const obstacles=[...contextObstacle(scope),...(!scope.reason&&target==null?[obstacle("method",noRef)]:[]),...evidenceObstacle(dataLimits)];
      const p=numericPosition(ratio,target,"W/kg",limits);
      const display=ratio==null?`FTP ${ftp?.display??"—"} · masse ${pos(s.weight_kg)?fmt(s.weight_kg)+" (enregistrée)":"—"}`:`${fmt(ratio)} W/kg (calcul sur valeurs enregistrées)`;
      rows.push({id:"ftpkg",sport,label:"FTP / masse",display,reference:p.reference,gap:p.gap,plot:p.plot,relation:p.relation,
        detail:`${p.line} ${ftp?.provenance??"FTP absente"} ; ${mass.detail}${mass.date?" du "+mass.date:""}.${otherPowerConflict&&!ftpConflict?" Un conflit entre efforts de puissance ne concerne pas directement la FTP : voir la lecture du G-Index séparément. Cela ne valide pas les efforts en conflit.":""} Le relief, l'aérodynamique et la durée modifient la pertinence de W/kg ; ce n'est pas un objectif de poids.`,
        athleteLine:`À vélo : ${display}. ${p.gap==null?"Les données ou l’objectif ne permettent pas de situer ce rapport. Le repère expérimental, lorsqu’il existe, reste à discuter avec ton coach ; il ne remplace pas ton repère habituel.":(p.reference?"Repère expérimental distinct du repère habituel : "+p.reference+". ":"")+"L’écart arithmétique est "+signed(p.gap,"W/kg")+", sans verdict sur ta course."} Ton coach tient aussi compte du parcours et de l'endurance ; ce n'est pas une invitation à perdre du poids.`,
        inputs:["FTP","masse"],obstacles});
    }else{
      const vma=get("aerobic");
      const rawVma=sourceEntry(g.native.entries.find(e=>e.field==="vma"));
      const vmaDisplay=(!vma?.display||vma.display==="—"||vma.display==="Indéterminé")&&rawVma?.display&&rawVma.display!=="—"
        ?rawVma.display+" (valeur enregistrée, comparaison suspendue)":vma?.display??"—";
      const dataLimits=[...(!vma||vma.state==="indetermine"||vma.state==="enregistre"||vma.state==="estimation"?["VMA non établie par un test admissible."]:[]),...(vma?.limitations??[])];
      const limits=[...(scope.reason?[scope.reason]:scope.family!=="road"?["Pas de repère VMA routier transféré à la course après le vélo."]:[]),...dataLimits];
      const target=allowed&&scope.family==="road"?getVmaTargetByAmbition(scope.key!,scope.ambition!):null;
      const p=numericPosition(pos(s.vma)?s.vma:null,target,"km/h",limits);
      rows.push({id:"vma",sport,label:"VMA",display:vmaDisplay,reference:p.reference,gap:p.gap,plot:p.plot,relation:p.relation,
        detail:`${p.line} ${vma?.provenance??"VMA absente"}. Une VMA de terrain n'est pas une prédiction de chrono ; économie et endurance comptent aussi.`,
        athleteLine:`En course : VMA ${vmaDisplay}. ${p.gap==null?"Pas de comparaison fiable pour cette donnée. Un éventuel repère expérimental ne remplace pas le repère habituel.":(p.reference?"Repère expérimental distinct du repère habituel : "+p.reference+". ":"")+"Écart arithmétique "+signed(p.gap,"km/h")+", à mettre en perspective avec ton endurance et ton économie de course."}`,
        inputs:["VMA"],obstacles:[...contextObstacle(scope),...(!scope.reason&&target==null?[obstacle("method",scope.family!=="road"?"Pas de repère VMA routier transféré à la course après le vélo.":noRef)]:[]),...evidenceObstacle(dataLimits)]});
      const cs=get("utilisation"), csRef=allowed?`${fmt(CS_VMA_ZONE.low,1)}–${fmt(CS_VMA_ZONE.high,1)} % (repère descriptif, course à frais)`:null;
      const csOk=!!csRef&&!!cs?.gauge&&!cs.limitations.length;
      rows.push({id:"csvma",sport,label:"Vitesse critique / VMA",display:cs?.display??"—",reference:csRef,gap:null,relation:csOk?"repere_descriptif":"non_evalue",
        detail:`${csOk?"Repère descriptif uniquement : non spécifique à la distance ou l'ambition.":"Non évalué : "+(scope.reason??(cs?.limitations.length?cs.limitations.join(" "):"VC et VMA admissibles nécessaires."))} ${cs?.provenance??""} ${CS_VMA_REFERENCE_NOTE} Entrée VMA commune, pas un deuxième déficit indépendant.`,
        athleteLine:`Fraction de vitesse critique / VMA : ${cs?.display??"—"}. ${csOk?"Le repère général "+csRef+" décrit la course à frais, pas ta capacité après le vélo.":"Pas de conclusion comparative en l'état."}`,
        inputs:["VMA","efforts de vitesse critique"],obstacles:[...contextObstacle(scope),...evidenceObstacle(!cs?.gauge||cs.limitations.length?cs?.limitations.length?cs.limitations:["VC et VMA admissibles nécessaires."]:[]),obstacle("method","Repère de course à frais, non spécifique à la distance ou l’ambition ; ne démontre pas la tenue après le vélo.")]});
    }
    const tte=get("tte"), ref=existingTteReference(scope,sport);
    const tteDescriptive=descriptiveContext&&!!tte&&!tte.limitations.length&&["duree_declaree","duree_observee","borne"].includes(tte.state);
    rows.push({id:"tte-"+sport,sport,label:"Durée au seuil",display:tte?.display??"—",reference:ref==null?null:`${ref} min (table historique TFCL non calibrée)`,gap:null,relation:tteDescriptive?"repere_descriptif":"non_evalue",
      detail:`${tteDescriptive?`Repère descriptif pour suivre la tenue au seuil actuel : ${tte!.display}. ${tte!.state==="duree_declaree"?"Épuisement déclaré, durée de terrain.":tte!.state==="borne"?"Borne observée, limite réelle inconnue.":"Type d’arrêt non établi : durée observée, pas une TTE mesurée."} Ce repère aide à orienter le travail de tenue au seuil, sans écart calibré ni durée cible imposée.`:`Non évalué : ${scope.reason??(tte?.limitations.length?tte.limitations.join(" "):ref==null?noRef:tte?.state==="duree_declaree"?"Épuisement déclaré, durée de terrain : aucune comparaison calibrée.":"Type d'arrêt non établi ou durée absente : pas de TTE mesurée.")}`} ${tte?.provenance??""}. ${scope.ageNote}`,
      athleteLine:`${sports[sport]} : durée au seuil ${tte?.display??"—"}. ${tteDescriptive?"Ce repère aide ton coach à suivre ta tenue au seuil ; il ne fixe pas à lui seul ta limite physiologique.":tte?.state==="duree_declaree"?"Le type d’arrêt est déclaré ; cette durée n’établit pas à elle seule ta limite physiologique.":"Sans effort jusqu'à la limite documenté, on ne sait pas combien de temps tu pourrais réellement tenir."}`,
      inputs:[sport==="bike"?"FTP":"allure seuil","durée au seuil"],obstacles:[...contextObstacle(scope),...evidenceObstacle([...(tte?.limitations??[]),...(tte?.state==="duree_declaree"?[]:[tteDescriptive?"Type d’arrêt non établi : durée utile comme repère de terrain, pas comme TTE mesurée.":"Durée au seuil et type d’arrêt à établir ; une durée enregistrée n’est pas une TTE mesurée."])]),obstacle("method","Pas de comparaison calibrée de cette durée de terrain à l’objectif, même avec épuisement déclaré.")]});
    const cmp=g.native.comparison;
    const required=NATIVE_CORE_FIELDS[sport].map(e=>e.field);
    const unverified=required.map(k=>sourceEntry(g.native.entries.find(e=>e.field===k))).filter(e=>!e||e.verdict!=="utilisee"||!e.provenance.startsWith("Provenance déclarée :")||!!e.reason);
    const gEvidence=[...unverified.map(e=>e?e.label+" : "+(e.reason??e.provenance??"preuve non établie"):"Entrée requise non transmise."),...(g.native.powerConflicts??[]).map(c=>c.detail)];
    // The historical native estimate and the practical mechanical signature answer
    // different questions. Do not mark the latter as unavailable just because
    // the former cannot be compared. A descriptive orientation never adds a rank.
    const mechanical=g.native.mechanicalProfile;
    const hasMechanical=!!mechanical?.ratios.length&&mechanical.quality!=="Ancien bilan"&&mechanical.quality!=="Insuffisant";
    // The fallback relations between short efforts alone have no threshold
    // denominator. Show them, but don't treat them as distance orientation.
    const shortOnly=sport==="bike"&&hasMechanical&&!mechanical!.ratios.some(r=>r.secondLabel==="FTP");
    const practical=!cmp.ranges.length&&descriptiveContext&&hasMechanical&&!shortOnly&&mechanical!.direction!=="unknown";
    const mechanicalLimits=mechanical?.quality==="Indicatif"?["Signature indicative : consulter la provenance des rapports retenus, sans nouveau test systématique."]:[];
    rows.push({id:"gindex-"+sport,sport,label:"G-Index",display:!cmp.ranges.length&&hasMechanical?`${mechanical!.label} · ${mechanical!.quality}`:g.native.value==null?"—":g.display,reference:cmp.ranges.length?"Deux repères historiques TFCL non calibrés":null,gap:null,
      relation:cmp.ranges.length?"position_experimentale":practical?"repere_descriptif":"non_evalue",
      detail:`${practical?"Repère descriptif de coaching pour la distance déclarée. ":""}${mechanical?mechanical.coachLine+" ":""}Estimateur historique distinct : ${cmp.relationLabel} — ${cmp.line} Même estimation native, aucune indépendance ajoutée par Goal Fit.`,
      athleteLine:`${sports[sport]} : ${mechanical?mechanical.athleteLine+" ":""}${practical?"Cette signature donne une orientation pour ta distance, sans verdict global sur ta préparation.":cmp.ranges.length?"Le profil glycolytique reste une estimation expérimentale. Les anciens repères permettent seulement de discuter d'une tendance.":"L'adéquation à ton objectif n'est pas évaluée."}`,
      inputs:practical?Array.from(new Set(mechanical!.ratios.flatMap(r=>[r.firstLabel,r.secondLabel]))):g.native.entries.filter(e=>e.verdict==="utilisee").map(e=>e.label),
      obstacles:[...contextObstacle(scope),...evidenceObstacle(practical?mechanicalLimits:gEvidence),
        obstacle("method",practical?"Repères mécaniques internes de coaching, pas une mesure de VLamax ni un rang. L’estimateur historique reste distinct et ne conditionne pas cette orientation."+(g.native.tierBoundaryProbe?.length?" "+cmp.line:""):g.native.tierBoundaryProbe?.length?cmp.line+" Estimation expérimentale distincte de la VLamax ; aucun rang validé.":"Estimation expérimentale distincte de la VLamax ; repères internes non calibrés, aucun rang validé.")]});
    const dur=get("durability"), d=durability.find(x=>x.sport===sport);
    // Only the fresh, replayed observations through the reference date can be
    // an operational descriptive marker. Later and older data remain in the detailed reading.
    const currentDur=(r:DurabilityEvidence["long"]|undefined)=>r?.status==="descriptif"&&validTestDate(r.date)&&validTestDate(s.date)&&r.date<=s.date&&r.date<=today&&(Date.parse(today)-Date.parse(r.date))/86400000<=DURABILITY_CURRENT_WINDOW_DAYS;
    const longCurrent=currentDur(d?.long),pairCurrent=currentDur(d?.pair);
    const usableDur=[...(longCurrent&&d?[`Best20 ${durabilityDisplay(d.long)}`]:[]),...(pairCurrent&&d?[`deux blocs ${durabilityDisplay(d.pair)}`]:[])];
    const durDescriptive=descriptiveContext&&usableDur.length>0;
    rows.push({id:"durability-"+sport,sport,label:"Durabilité",display:durDescriptive?usableDur.join(" · "):d&&(d.long.status!=="absent"||d.pair.status!=="absent")?`Best20 ${durabilityDisplay(d.long)} · deux blocs ${durabilityDisplay(d.pair)}`:dur?.state!=="indetermine"&&dur?.display?`Dérive/découplage du bilan ${dur.display}`:"—",reference:null,gap:null,relation:durDescriptive?"repere_descriptif":"non_evalue",
      detail:`${durDescriptive?`Repère descriptif sous fatigue : ${usableDur.join(" ; ")}. Utiliser ces observations pour suivre la tenue en fin d’effort et comparer des conditions similaires ; les conventions des deux méthodes restent distinctes, sans verdict pour l’objectif.`:"Non évalué : durée, intensité, conditions et fatigue préalable nécessaires ; les observations anciennes ou postérieures ne qualifient pas le bilan de référence. Les deux méthodes descriptives sont détaillées dans la lecture durabilité."} Pas de déduction à partir du TTE. ${dur?.provenance??""} ${dur?.limitations.join(" ")??""}`,
      athleteLine:`${sports[sport]} : ${durDescriptive?`tes observations sous fatigue (${usableDur.join(" ; ")}) aident ton coach à suivre la tenue en fin d’effort, sans présumer ce que tu pourras faire en course.`:"tenir tes capacités sous fatigue reste à apprécier séparément, sans le déduire d'un test court."}`,inputs:["observations sous fatigue"],obstacles:[...contextObstacle(scope),...evidenceObstacle(usableDur.length?[]:["Aucune observation actuelle sous fatigue rejouée et rattachable au bilan ; consulter les données déjà disponibles et leurs conditions."]),obstacle("method","Best20 et deux blocs décrivent les observations ; aucun repère d’adéquation calibré à l’objectif.")]});
  }
  const css=other.find(e=>e.id==="css"),economy=other.find(e=>e.id==="economy");
  if(css||scope.family==="triathlon"||readings.some(r=>r.sport==="swim"))
    rows.push({id:"swim",sport:"swim",label:"Natation",display:css?.display??"—",reference:null,gap:null,relation:"non_evalue",detail:"Aucun repère Goal Fit natation retenu ; voir la provenance CSS séparément. Aucun verdict sur l'ensemble du triathlon.",athleteLine:"Natation : cette lecture n'évalue pas encore ton adéquation à l'objectif.",inputs:css?["CSS"]:[],obstacles:[...evidenceObstacle(css?.evidenceIssue?[css.evidenceIssue]:css?[]:["CSS absente du dossier."]),obstacle("method","Aucun repère Goal Fit natation retenu ; aucune conclusion sur le triathlon entier.")]});
  if(economy)
    rows.push({id:"economy",sport:"run",label:"Économie CAP",display:economy.display,reference:null,gap:null,relation:"non_evalue",detail:"Score stable, sans mesure directe ni repère Goal Fit admis ; voir les sources du bilan, aucun classement.",athleteLine:"Économie CAP : ce score ne constitue pas un verdict pour ton objectif.",inputs:["score existant"],obstacles:[...evidenceObstacle(economy.evidenceIssue?[economy.evidenceIssue]:[]),obstacle("method","Score TFCL, pas une mesure directe du coût énergétique ; aucun repère Goal Fit admis.")]});
  const coachLines=[contextLine,noVerdict,...rows.map(r=>`${sports[r.sport]} · ${r.label} : ${r.display}. ${r.reference?"Repère : "+r.reference+". ":""}${r.detail} ${r.obstacles.length?"Nature des limites : "+fitObstacleLabels(r).join(" ; ")+". ":""}${r.inputs.length?"Entrées : "+r.inputs.join(", ")+".":""}`)];
  const athleteLines=[scope.reason?"La comparaison à ton objectif reste non évaluée.":"On situe tes capacités par rapport à des repères de coaching, pas à une norme de réussite.","Ces repères historiques peuvent différer de ceux de ton rapport habituel et ne les remplacent pas. Ils ne prédisent ni ton chrono ni ton classement.",...rows.map(r=>r.athleteLine)];
  return {contextLine,note:noVerdict,rows,coachLines,athleteLines};
}
