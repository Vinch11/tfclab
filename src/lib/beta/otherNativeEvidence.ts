/** Existing CSS and running-economy values, not additional scores or physiological assessments.
 * The Day label and the load-time "measured" flag are not test provenance.
 */
import { criticalEnvelope } from "@/lib/criticalMetrics";
import { validTestDate } from "@/lib/testMeasurementReview";
import { computeRunEconomyScore } from "@/lib/runningEconomySnapshot";
import { dateLimits, readEvidenceDate } from "./criticalFitReview";
import type { DossierSnapshot, DossierContext, DossierSport } from "./fromDossier";

const obj=(x:unknown):Record<string,unknown>=>x!=null&&typeof x==="object"&&!Array.isArray(x)?x as Record<string,unknown>:{};
const numeric=(v:unknown):v is number=>typeof v==="number"&&Number.isFinite(v);
const pos=(v:unknown):v is number=>numeric(v)&&v>0;
const fmt=(v:number)=>v.toLocaleString("fr-FR",{maximumFractionDigits:2});
const day=(v:string)=>v.split("-").reverse().join("/");
const same=(a:number,b:number)=>Math.abs(a-b)<=32*Number.EPSILON*Math.max(1,Math.abs(a),Math.abs(b));
const source=(raw:unknown)=>typeof raw==="string"?raw.trim().toLowerCase():typeof obj(raw).source==="string"?String(obj(raw).source).trim().toLowerCase():"";
const testDate=(m:Record<string,unknown>)=>readEvidenceDate(m).date;
const conflict=(m:Record<string,unknown>)=>readEvidenceDate(m).conflict;

export type OtherNativeEvidence={id:"css"|"economy";label:string;display:string;detail:string;athleteLine:string;evidenceIssue:string|null};

function cssEvidence(s:DossierSnapshot,ctx:DossierContext,today:string):OtherNativeEvidence {
  const raw=obj(s.field_sources).css,m=obj(raw),origin=source(raw),date=testDate(m);
  const a=obj(criticalEnvelope(s.critical_metrics).poolDay);
  const unitOK=m.unit==null||typeof m.unit==="string"&&["s/100m","s/100 m","sec/100m","sec/100 m"].includes(m.unit.trim().toLowerCase());
  // Native Pool Day stores only these raw chronos, NOT their date, sprint chronos or vmax.
  // Source label can stay unchanged on completeInPlace, and old poolDay can survive a new CSS.
  const archiveOK=(a.poolMetres===25||a.poolMetres===50)&&pos(a.t200)&&pos(a.t400)&&a.t400>a.t200;
  const replay=archiveOK?(Number(a.t400)-Number(a.t200))/2:null;
  const has=numeric(s.css),value=has?Number(s.css):null,profile=pos(ctx.profileCss)?ctx.profileCss:null;
  const inStableRange=value!=null&&value>=50&&value<=200; // effectiveRefs existing input validation, not a new physiological threshold
  const match=value!=null&&replay!=null&&same(replay,value);
  const linked=match&&unitOK&&inStableRange&&origin==="swim_pool_day"&&validTestDate(date)&&!conflict(m)&&
    a.date===date&&m.estimate!==true&&m.nonMaximal!==true&&m.maximal!==false;
  const display=value!=null?fmt(value)+(unitOK?" s/100 m":" (unité non confirmée)"):profile!=null?fmt(profile)+" s/100 m (profil, hors bilan)":"—";
  const limits=[
    ...(!unitOK?["Unité déclarée incompatible, aucune conversion supposée."]:[]),
    ...(value!=null&&!inStableRange?["Hors intervalle de saisie accepté par les références effectives stables (50–200 s/100 m), aucune interprétation."]:[]),
    ...(value!=null||replay!=null?dateLimits(date,today,"de CSS"):[]),
    ...(conflict(m)||a.date!=null&&a.date!==date?["Dates CSS contradictoires."]:[]),
    ...(m.estimate===true||m.nonMaximal===true||m.maximal===false?["Estimation ou effort non maximal déclaré."]:[]),
    ...(value!=null&&!linked?["Provenance du champ ou lien daté avec les chronos non établi : le nom Pool/Tri Day ne prouve ni le test réel, ni sa date."]:[]),
  ];
  const archive=archiveOK?` Archive Pool Day : bassin ${a.poolMetres} m, 200 m ${fmt(Number(a.t200))} s, 400 m ${fmt(Number(a.t400))} s ; (t400 − t200) / 2 = ${fmt(replay!)} s/100 m${match?" (concordance arithmétique).":" (sans concordance avec une CSS du bilan)."}`:Object.keys(a).length?" Archive Pool Day incomplète ou incohérente.":" Aucun couple brut 200/400 m disponible.";
  const fallback=profile!=null?(value==null?" Référence du profil hors bilan, sans date de test.":!inStableRange||!same(profile,value)?` Référence profil distincte : ${fmt(profile)} s/100 m (hors bilan, date non établie).`:""):"";
  return {id:"css",label:"CSS · natation",display,evidenceIssue:linked&&!limits.length?null:value!=null||profile!=null?"CSS enregistrée ; vérifier origine, chronos bruts et date réelle.":"CSS absente du bilan et du profil.",detail:`${display} · ${value==null?"CSS du bilan absente":linked?"Calcul Pool Day documenté (rejeu arithmétique)":"Valeur enregistrée"}${validTestDate(date)&&value!=null?" · date déclarée "+day(date):""}.${archive}${fallback} ${limits.join(" ")} Vmax de nage et profil glycolytique non évalués : les chronos sprint ne sont pas archivés dans ce champ. Aucun repère Goal Fit ni rang ajouté.`,
    athleteLine:`Natation — CSS : ${display}. ${linked&&!limits.length?"Le calcul à partir des chronos de 200 et 400 m est cohérent.":"Cette valeur ne confirme pas à elle seule une capacité actuelle ; ton coach vérifie les sources du test."} Ce repère ne mesure pas ta glycolyse et ne suffit pas pour juger ton objectif.`};
}

function economyEvidence(s:DossierSnapshot,today:string):OtherNativeEvidence {
  const raw=obj(s.field_sources).run_economy_score,m=obj(raw),declared=source(raw);
  const flag=s.run_economy_score_source??"";
  const estimatePaths:Record<string,string>={estimated_vma:"VMA",estimated_pace:"allure seuil CAP",blend:"VMA et allure seuil CAP"};
  const estimate=Object.prototype.hasOwnProperty.call(estimatePaths,flag)?estimatePaths[flag]:null;
  const rawScore=s.run_economy_score;
  const valid=numeric(rawScore)&&rawScore>=0&&rawScore<=100;
  const unitOK=m.unit==null||typeof m.unit==="string"&&["/100","score/100","score"].includes(m.unit.trim().toLowerCase());
  const display=numeric(rawScore)?fmt(rawScore)+(unitOK?" /100 (score stable)":" (unité non confirmée)"):"—";
  // SnapshotManager can calculate the persisted "measured" score from heart rate and pace.
  // Numerical coincidence is NOT proof of provenance. Never convert the number to ml O2/kg/km.
  const clean=(v:unknown)=>pos(v)?v:null;
  const replay=pos(s.run_pace_ref_sec_per_km)&&pos(s.run_hr_ref_bpm)?computeRunEconomyScore({
    paceSec:s.run_pace_ref_sec_per_km,hr:s.run_hr_ref_bpm,durationMin:clean(s.run_duration_min),
    driftPct:numeric(s.run_hr_drift_pct)?s.run_hr_drift_pct:null,fcMax:clean(s.fc_max),
  }):null;
  const match=valid&&replay?.score===rawScore;
  const metaDate=testDate(m);
  const kind=estimate?`Estimation TFCL au chargement ; entrées : ${estimate}${pos(s.vlamax_run)?" ; terme éventuel lié à la VLamax CAP enregistrée":" (pas de mesure de VLamax CAP associée)"}`:
    m.estimate===true||/estim|model/.test(declared)?"Estimation déclarée, méthode à confirmer":"Score enregistré, méthode non certifiée";
  const details=[
    ...(valid?[kind]:numeric(rawScore)?["Score hors domaine 0–100 de sa propre échelle, non interprétable."]:["Aucun score CAP du bilan ; aucun transfert d'une estimation vélo."]),
    ...(valid&&flag==="measured"?["Le marqueur « measured » du chargement signale seulement une valeur préexistante ; il ne certifie pas une mesure de coût en oxygène."]:[]),
    ...(match?["Valeur compatible numériquement avec le calcul stable d'allure/FC/durée/dérive/FCmax (avec ses éventuelles valeurs par défaut ; pas la preuve de son origine) ; ne pas compter ces entrées une seconde fois."]:replay&&valid&&!estimate?["Valeur différente du calcul stable rejoué sur les entrées cardio/allure disponibles ; pas de substitution."]:[]),
    ...(valid&&!unitOK?["Unité déclarée incompatible."]:[]),
    ...(valid&&conflict(m)?["Dates d'économie contradictoires."]:[]),
    ...(valid&&!estimate&&validTestDate(metaDate)?["Date déclarée : "+day(metaDate)+"."]:[]),
    ...(valid&&!estimate?dateLimits(metaDate,today,"d'économie CAP"):estimate?["Les dates/provenances des entrées doivent être vérifiées ; aucun test d'économie indépendant."]:[]),
  ];
  return {id:"economy",label:"Économie CAP · score existant",display,evidenceIssue:valid?null:"Score CAP absent ou non admissible sur sa propre échelle.",detail:`${display} · ${details.join(" ")} Aucun coût O₂/kg/km déduit, aucune catégorie, cible, conclusion ou priorité bêta.`,
    athleteLine:`Économie CAP : ${display}. ${estimate?"Cette valeur est estimée à partir d'autres indicateurs de ton bilan.":"Ce score ne démontre pas une mesure directe de ton coût énergétique."} Ton coach la relit avec les données existantes ; elle ne crée pas de priorité.`};
}

export function readOtherNativeEvidence(snapshot:DossierSnapshot|null,ctx:DossierContext,sports:readonly DossierSport[],today:string):OtherNativeEvidence[] {
  const s=snapshot??{},goal=ctx.goal??"";
  const swim=sports.includes("swim")||(!/duathlon/i.test(goal)&&/ironman|\bim\b|70[.,]?3|triathl|sprint|olymp|lcw|703/i.test(goal));
  return [...(swim?[cssEvidence(s,ctx,today)]:[]),...(sports.includes("run")?[economyEvidence(s,today)]:[])];
}
