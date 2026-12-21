/** Isolated, deterministic, synthetic-only snapshot of four canonical coach views. */
import {createHash} from "node:crypto";
import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {buildSignatureShortPowerReview} from "./signatureShortPowerReview.mjs";
import {previewFixtures} from "./signatureCoachPreviewFixtures.mjs";
import {gIndexReviewStatus,sampledLactatePeakProtocol} from "./signatureProfileReview.mjs";
import {coachPreviewTheme} from "./signatureCoachPreviewTheme.mjs";
export const VIEWS=Object.freeze(["compass","testing","briefLocal","hierarchy"]);
const labels={record_pace_20min:"Record allure 20 min",speed_6min:"Vitesse moyenne 6 min",critical_speed:"Vitesse critique (CS)",
 d_prime:"D′",vma:"VMA gazeuse",mss:"Vitesse maximale de sprint (MSS)",vo2peak:"VO₂peak gazeux",
 wearable_vo2_estimate:"VO₂ estimée par montre",record_power_20min:"Record puissance 20 min",ftp_reported:"FTP déclarée",
 ramp_peak_power:"Puissance terminale de rampe",post_sprint_lactate_peak:"Pic de lactate sanguin échantillonné",lactate4mmol_power:"Puissance à 4 mmol/L",critical_power:"Puissance critique (CP)",
 w_prime:"W′",pma:"PMA gazeuse",mpp:"Puissance maximale de sprint (MPP)",css:"CSS",lt1:"LT1",lt2:"LT2",mlss:"MLSS",
 vlamax:"VLamax",cs_vma:"CS/VMA",cp_pma:"CP/PMA",asr:"Réserve de vitesse (ASR)",apr:"Réserve de puissance (APR)",
 tte:"TTE",durability:"Durabilité",economy:"Économie",g_index:"G-Index (recherche)",goal_fit:"Adéquation à l’objectif",
 technique:"Technique",record_short_power_windows:"Records de puissance courte",objective_course_time:"Chrono sur parcours",
 objective_run_course_time:"Chrono CAP sur parcours",objective_course_mean_power:"Puissance moyenne sur parcours",objective_swim_pool_time:"Chrono en bassin",swim_pool_time:"Chrono en bassin"};
const stateLabels={existing_descriptive:"Observation descriptive",conflicting:"Preuves contradictoires",needs_review:"Source à revoir",
 unavailable:"Non renseigné",contract_or_calibration_pending:"Calibration non disponible",lower_bound:"Borne inférieure",
 observed_tte_unvalidated:"TTE observé, non validé",paired_change_unvalidated:"Variation appariée, non validée",
 proxy_only:"Proxy uniquement",estimate_not_admitted:"Estimation non admise",review_required:"Revue nécessaire",
 existing_other_context:"Autre contexte",goal_context_not_defined:"Contexte objectif non défini",source_unavailable:"Source inaccessible",
 no_match_in_reviewed_history:"Aucune correspondance dans la recherche",history_not_complete:"Recherche incomplète",
 sourced_observation_only:"Record sourcé",empty:"Fenêtre sans record",sport_absent:"Contexte absent",window_absent:"Fenêtre absente",
 incomplete:"Source incomplète",conflict:"Conflit de source"};
const sprintConditionLabels={not_observed:null,post_fatigue_not_fresh:"Sprint après fatigue : pas une référence à frais",
 freshness_not_documented:"Fraîcheur du sprint non documentée",fresh_declared_not_verified:"À frais déclaré, non vérifié indépendamment"};
const sprintProtocolLabels={trial_imputed_not_measurement:"Valeur imputée : pas une mesure de sprint",trial_invalid:"Sprint invalidé",trial_quality_not_documented:"Validité du sprint non attestée",protocol_not_documented:"Charge, départ, durée ou fenêtre du pic à documenter",different_sprint_protocols:"Protocoles de sprint différents : ne pas comparer",declared_protocol_and_trial_not_independently_verified:"Protocole et essai déclarés, non validés indépendamment"};
const gIndexReviewLabels={mechanical_pair_descriptive:"Réserve mécanique ASR/APR disponible ; pas de profil glycolytique validé.",
 anchors_need_review:"Ancres de sprint et aérobie à vérifier ou à apparier ; aucun profil glycolytique déduit.",
 anchors_not_observed:"Examiner l’historique et les bilans existants : ancres non observées dans ce dossier."};
const runReviewLabels={source_date_missing:"Date de la source inconnue",source_date_not_prior:"Date non antérieure à la revue",timing_method_not_verified:"Méthode de chronométrage non vérifiée",completion_or_time_not_verified:"Achèvement ou convention de temps à vérifier",course_context_not_verified:"Parcours ou distance à vérifier",goal_course_not_verified:"Parcours objectif à vérifier",unreviewed_source:"Revue du bilan nécessaire",ambiguous_trace:"Source ambiguë",wrong_scope:"Source hors périmètre",invalid_source:"Source invalide",invalid_source_collection:"Inventaire invalide"};
const actions={resolve_conflict:"Résoudre le conflit",review_source:"Revoir la source",review_existing_reference:"Revoir la référence existante",
 describe_existing_observation:"Décrire l’observation existante",not_requested:"Aucune demande",verify_access:"Vérifier l’accès",
 retrieve_existing_evidence:"Chercher les preuves déjà disponibles",discuss_targeted_test:"Discuter d’un test ciblé",
 no_automatic_test:"Aucun test automatique",review_existing_observation:"Revoir l’observation existante",review_existing_performance:"Revoir la performance existante"};
const contextLabels={route:"Route",trainer:"Home trainer",track:"Piste",treadmill:"Tapis",lab:"Laboratoire",pool:"Bassin",fresh:"À frais",
 same_sport:"Même discipline",post_bike:"Après vélo"};
const origins={nolio_history:"Historique Nolio",garmin_history:"Historique Garmin",existing_test_report:"Bilan existant"};
const label=(map,k)=>map[k]??"Revue nécessaire";
const num=x=>typeof x==="number"&&Number.isFinite(x);
const textNumber=x=>num(x)?new Intl.NumberFormat("fr-BE",{maximumFractionDigits:2}).format(x):"—";
const fmt=(x,u)=>num(x)?textNumber(x)+(u?" "+u:""):"—";
const obsText=o=>{
 const v=fmt(o.value,o.unit);
 const source=[origins[o.origin??o.source?.origin],o.date??o.source?.date,contextLabels[o.context]].filter(Boolean).join(" · ");
 if(o.relation==="at_least")return "Au moins "+v+" · référence "+fmt(o.reference?.value,o.reference?.unit)+" · arrêt planifié";
 if(o.relation==="cardiac_decoupling_proxy_not_durability")return v+" de découplage · charge "+fmt(o.load?.minutes,"min")+" · proxy, pas une mesure de durabilité";
 if(o.relation==="paired_change_not_a_score")return v+" de variation · "+fmt(o.fresh?.value,o.fresh?.unit)+" à frais → "+fmt(o.fatigued?.value,o.fatigued?.unit)+" après charge "+fmt(o.load?.minutes,"min")+" · "+(contextLabels[o.context]??"Contexte à revoir");
 if(o.interpretation==="mechanical_ratio_not_fractional_vo2")return fmt(o.numerator?.value,o.numerator?.unit)+" / "+fmt(o.denominator?.value,o.denominator?.unit)+" · rapport mécanique, pas une fraction de VO₂max";
 if(o.course&&o.timing)return v+" · "+textNumber(o.course.distanceM)+" m · "+({outdoor_track:"Piste extérieure",indoor_track:"Piste intérieure",road_course:"Route"}[o.course.setting]??"Parcours")+" · "+(o.timing==="manual"?"Chrono manuel":"Chrono électronique")+" · "+source;
 if(o.sampledLactateProtocol){const p=o.sampledLactateProtocol;return v+" · sprint "+p.durationSec+" s · prélèvement toutes les "+p.samplingIntervalSec+" s · pic échantillonné, pas un flux glycolytique ni une VLamax · "+source;}
 if(o.sprintProtocol){const p=o.sprintProtocol;return v+" · "+p.durationSec+" s · pic "+p.peakWindowSec+" s · "+(p.family==="wingate_fixed_load"?p.loadPctBodyMass+" % masse corporelle":p.family==="isokinetic"?p.cadenceRpm+" tr/min":"Terrain")+" · "+(p.start==="rolling"?"départ lancé":"départ arrêté")+" · "+source;}
 if(o.durationSec)return o.durationSec+" s : "+v+" · "+source+" · capteur/maximalité non vérifiés"+(o.durationSec===1?" · pas une MPP":"");
 return v+(source?" · "+source:"")+(o.maximalityStatus==="not_verified"?" · maximalité non vérifiée":"")+(o.sensorStatus==="not_verified"?" · capteur non vérifié":"");
};
function safeRow(m){
 if(!Object.hasOwn(labels,m.id)||!Object.hasOwn(stateLabels,m.state)||!Object.hasOwn(actions,m.testingAction)||
    m.validity!=="not_admitted"||m.uncertainty!=="not_calibrated"||m.testingWaived!==false||m.usedForPlan!==false||m.usedForLimiter!==false||
    !(m.displayValue===null||num(m.displayValue))||!Array.isArray(m.observations))throw Error("Unsupported or unlocked metric");
 if(["g_index","goal_fit","vlamax"].includes(m.id)&&(m.displayValue!==null||m.observations.length))throw Error("Unadmitted metric populated");
 return {id:m.id,label:labels[m.id],state:m.state,stateLabel:stateLabels[m.state],value:m.displayValue,
   formatted:fmt(m.displayValue,m.unit),action:m.testingAction,actionLabel:actions[m.testingAction],count:m.observations.length,
   ...(m.sprintConditionStatus!==undefined?{sprintConditionLabel:sprintConditionLabels[m.sprintConditionStatus]??null}:{}),
   ...(m.id==="g_index"?{reviewLabels:[gIndexReviewLabels[m.gIndexReviewStatus],"G-Index non calibré ; aucun test ou classement automatique."]}:{}),
   ...(m.id==="mpp"?{reviewLabels:(m.sprintProtocolStatuses??[]).map(r=>sprintProtocolLabels[r]??"Protocole à revoir")}:{}),
   ...(m.id==="objective_run_course_time"?{reviewLabels:(m.rejectedReasons??[]).map(r=>runReviewLabels[r]??"Source à revoir")}:{}),
   observations:m.observations.map(obsText)};
}
/** Deliberately refuses divergences and all action/export flags before serialization. */
export function projectCoachPreview(result){
 const p=result?.profile,v=result?.views;
 if(!p||!v||result.status!=="local_descriptive_review"||result.scientificCandidate!==false||result.activationAllowed!==false||
    result.prescriptionAllowed!==false||result.externalPayload!==null||p.score!==null||p.goalFit!==null||
    v.compass!==p||v.testing!==p||v.briefLocal!==p||v.hierarchy?.profile!==p||v.hierarchy.existingHierarchy!=="unchanged"||
    v.hierarchy.candidateRanking!==null||v.hierarchy.weights!==null)throw Error("Divergent or unlocked profile");
 const g=p.metrics.filter(m=>m.id==="g_index"),expected=gIndexReviewStatus(p.sport,p.metrics);
 if(expected===null?g.length!==0:g.length!==1||g[0].gIndexReviewStatus!==expected||
    !Object.hasOwn(gIndexReviewLabels,expected)||g[0].state!=="contract_or_calibration_pending"||
    g[0].kind!=="deferred"||g[0].testingAction!=="no_automatic_test")
    throw Error("G-Index review status inconsistent with descriptive evidence");
 const peaks=p.metrics.filter(m=>m.id==="post_sprint_lactate_peak");
 if(peaks.length>1||peaks.some(m=>p.sport!=="bike"||m.kind!=="reported"||m.unit!=="mmol/L"||m.observations.some(o=>o.interpretation!=="sampled_peak_not_glycolytic_flux"||!sampledLactatePeakProtocol(o.sampledLactateProtocol)||o.unit!=="mmol/L")||m.displayValue!==null&&(m.observations.length!==1||m.displayValue!==m.observations[0].value)))throw Error("Invalid sampled lactate observation");
 const rows=p.metrics.map(safeRow);
 if(new Set(rows.map(r=>r.id)).size!==rows.length)throw Error("Duplicate metric");
 const shortGroups=(p.shortPowerHistory??[]).map(c=>({context:label(contextLabels,c.context),groups:c.activityGroups.map(g=>g.windows.join(", ")+" s"),
  cells:c.cells.map(cell=>({duration:cell.seconds,state:label(stateLabels,cell.state)}))}));
 return {sport:p.sport,objective:p.objective,ambition:p.ambition?{kind:p.ambition.kind,value:p.ambition.value,unit:p.ambition.unit}:null,
   rows,shortGroups,dependencies:p.derivedEvidenceDependencies.map(d=>({metric:labels[d.metric],from:d.from.map(m=>labels[m])})),
   shared:p.sharedDependencyMetricSets.map(g=>g.map(m=>labels[m]??m))};
}
export function generateCases(){
 return previewFixtures().map(f=>({id:f.id,label:f.label,...projectCoachPreview(buildSignatureShortPowerReview(f.input))}));
}
function boot(){
 const data=JSON.parse(document.getElementById("data").textContent),select=document.getElementById("scenario"),tabs=[...document.querySelectorAll("[data-view]")],panel=document.getElementById("panel");
 let view="compass";
 const titles={compass:"Compass",testing:"Testing",briefLocal:"Brief coach local",hierarchy:"Hiérarchie des limiteurs"};
 const descriptions={compass:"Valeurs existantes et limites de leur interprétation.",testing:"Actions de recherche ou de revue avant toute décision de test.",
 briefLocal:"Observations communes, sans export vers un moteur de plan.",hierarchy:"Hiérarchie actuelle inchangée. Aucun nouveau classement."};
 const make=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
 for(const c of data){const option=make("option",null,c.label);option.value=c.id;select.append(option);}
 function render(){
  const c=data.find(x=>x.id===select.value)||data[0];
  const heading=document.getElementById("view-title");heading.textContent=titles[view];
  document.getElementById("view-note").textContent=descriptions[view];
  document.getElementById("ambition").textContent=c.ambition?"Ambition déclarée : "+(c.ambition.kind==="finish_time"?Math.floor(c.ambition.value/60)+" min "+c.ambition.value%60+" s":c.ambition.value+" "+c.ambition.unit)+" · pas une prévision":"Ambition non renseignée";
  tabs.forEach(b=>{b.setAttribute("aria-selected",String(b.dataset.view===view));b.setAttribute("data-state",b.dataset.view===view?"active":"inactive");});
  panel.replaceChildren();panel.dataset.activeView=view;
  const stats=make("div","summary",c.rows.filter(r=>r.count>0).length+" métriques avec observation · "+c.rows.length+" métriques suivies · aucun score ni classement");
  panel.append(stats);
  const grid=make("div","grid");
  for(const r of c.rows){
   const el=make("article","metric ui-card");
   Object.assign(el.dataset,{metric:r.id,state:r.state,value:r.value===null?"null":String(r.value),action:r.action,count:String(r.count)});
   const h=make("h3","ui-card-title",r.label),status=make("p","status ui-badge",r.stateLabel),val=make("p","value metric-value tabular-nums",r.formatted);
   val.setAttribute("data-primary","");el.append(h,status,val);
   if(r.sprintConditionLabel)el.append(make("p","status",r.sprintConditionLabel));
   for(const reason of r.reviewLabels??[])el.append(make("p","status",reason));
   const detail=make("p","action",r.actionLabel);detail.setAttribute("data-action-label","");el.append(detail);
   if(r.observations.length){
    const box=make("details","evidence"),s=make("summary",null,r.count+" observation"+(r.count>1?"s":""));if(view==="briefLocal")box.setAttribute("open","");box.append(s);
    const list=make("ul");for(const o of r.observations)list.append(make("li",null,o));box.append(list);el.append(box);
   }
   grid.append(el);
  }
  panel.append(grid);
  if(c.shortGroups.length){
   const groups=make("section","extra ui-card");groups.append(make("h3",null,"Records : activités sources distinctes"));
   for(const g of c.shortGroups){
    groups.append(make("h4",null,g.context),make("p",null,g.groups.map((w,i)=>"Activité "+(i+1)+" : "+w).join(" · ")+" — fenêtres d’une même activité non indépendantes."));
    const ul=make("ul");for(const x of g.cells)ul.append(make("li",null,x.duration+" s : "+x.state));groups.append(ul);
   }panel.append(groups);
  }
  if(c.dependencies.length||c.shared.length){
   const d=make("section","extra ui-card");d.append(make("h3",null,"Dépendances à ne pas compter deux fois"));
   for(const a of c.dependencies)d.append(make("p",null,a.metric+" dépend de "+a.from.join(" + ")));
   for(const a of c.shared)d.append(make("p",null,a.join(" + ")+" : source partagée"));panel.append(d);
  }
 }
 select.addEventListener("change",render);tabs.forEach(b=>{b.addEventListener("click",()=>{view=b.dataset.view;render();});b.addEventListener("keydown",ev=>{
  if(!["ArrowRight","ArrowLeft","Home","End"].includes(ev.key))return;ev.preventDefault();
  const i=tabs.indexOf(b),next=ev.key==="Home"?0:ev.key==="End"?tabs.length-1:(i+(ev.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
  tabs[next].focus();tabs[next].click();
 });});render();
}
export function renderCoachPreview(){
 const cases=generateCases(),data=JSON.stringify(cases).replace(/</g,"\\u003c");
 const js="("+boot.toString()+")();",hash=createHash("sha256").update(js).digest("base64");
 const theme=coachPreviewTheme();
 return `<!doctype html><html lang="fr" class="bevel"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; connect-src 'none'; object-src 'none'"><title>TFCL · Aperçu coach</title><style>${theme.css}</style></head><body><header class="workspace-toolbar"><div class="brand"><img class="tfcl-sidebar-logo" src="${theme.logo}" alt="Logo Two For Coaching"><span>TFCL 2.1</span></div><span class="ui-badge beta-badge">Bêta · lecture seule</span></header><main class="coach-dashboard" data-bevel-section="dashboard"><header class="coach-header"><div class="dashboard-masthead"><h1 class="workspace-title">Profil physiologique</h1><p class="notice">Aperçu coach · données fictives</p></div><div class="athlete-context"><div class="control"><label for="scenario">Scénario fictif</label><select class="ui-field" id="scenario"></select></div><div class="context-value"><span class="context-label">Objectif et ambition</span><p id="ambition"></p></div></div></header><nav class="workspace-tabs" role="tablist" aria-label="Vues du profil"><button type="button" role="tab" data-view="compass" data-state="active" aria-selected="true">Compass</button><button type="button" role="tab" data-view="testing" data-state="inactive" aria-selected="false">Testing</button><button type="button" role="tab" data-view="briefLocal" data-state="inactive" aria-selected="false">Brief coach</button><button type="button" role="tab" data-view="hierarchy" data-state="inactive" aria-selected="false">Limiteurs</button></nav><h2 id="view-title">Compass</h2><p id="view-note"></p><section id="panel" aria-labelledby="view-title"></section><footer>Aucun indice ou seuil de faiblesse validé. Aucun test prescrit ou dispensé, aucune modification du plan, aucun export.</footer></main><script type="application/json" id="data">${data}</script><script>${js}</script></body></html>\n`;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!process.argv[2])throw Error("Usage: node signatureCoachPreview.mjs output.html");
 writeFileSync(process.argv[2],renderCoachPreview());
}

