/** Isolated, deterministic, synthetic-only snapshot of four canonical coach views. */
import {createHash} from "node:crypto";
import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {buildSignatureShortPowerReview} from "./signatureShortPowerReview.mjs";
import {previewFixtures} from "./signatureCoachPreviewFixtures.mjs";
export const VIEWS=Object.freeze(["compass","testing","briefLocal","hierarchy"]);
const labels={record_pace_20min:"Record allure 20 min",speed_6min:"Vitesse moyenne 6 min",critical_speed:"Vitesse critique (CS)",
 d_prime:"D′",vma:"VMA gazeuse",mss:"Vitesse maximale de sprint (MSS)",vo2peak:"VO₂peak gazeux",
 wearable_vo2_estimate:"VO₂ estimée par montre",record_power_20min:"Record puissance 20 min",ftp_reported:"FTP déclarée",
 ramp_peak_power:"Puissance terminale de rampe",lactate4mmol_power:"Puissance à 4 mmol/L",critical_power:"Puissance critique (CP)",
 w_prime:"W′",pma:"PMA gazeuse",mpp:"Puissance maximale de sprint (MPP)",css:"CSS",lt1:"LT1",lt2:"LT2",mlss:"MLSS",
 vlamax:"VLamax",cs_vma:"CS/VMA",cp_pma:"CP/PMA",asr:"Réserve de vitesse (ASR)",apr:"Réserve de puissance (APR)",
 tte:"TTE",durability:"Durabilité",economy:"Économie",g_index:"G-Index (recherche)",goal_fit:"Adéquation à l’objectif",
 technique:"Technique",record_short_power_windows:"Records de puissance courte",objective_course_time:"Chrono sur parcours",
 objective_course_mean_power:"Puissance moyenne sur parcours",objective_swim_pool_time:"Chrono en bassin",swim_pool_time:"Chrono en bassin"};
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
   observations:m.observations.map(obsText)};
}
/** Deliberately refuses divergences and all action/export flags before serialization. */
export function projectCoachPreview(result){
 const p=result?.profile,v=result?.views;
 if(!p||!v||result.status!=="local_descriptive_review"||result.scientificCandidate!==false||result.activationAllowed!==false||
    result.prescriptionAllowed!==false||result.externalPayload!==null||p.score!==null||p.goalFit!==null||
    v.compass!==p||v.testing!==p||v.briefLocal!==p||v.hierarchy?.profile!==p||v.hierarchy.existingHierarchy!=="unchanged"||
    v.hierarchy.candidateRanking!==null||v.hierarchy.weights!==null)throw Error("Divergent or unlocked profile");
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
  tabs.forEach(b=>b.setAttribute("aria-selected",String(b.dataset.view===view)));
  panel.replaceChildren();panel.dataset.activeView=view;
  const stats=make("div","summary",c.rows.filter(r=>r.count>0).length+" métriques avec observation · "+c.rows.length+" métriques suivies · aucun score ni classement");
  panel.append(stats);
  const grid=make("div","grid");
  for(const r of c.rows){
   const el=make("article","metric");
   Object.assign(el.dataset,{metric:r.id,state:r.state,value:r.value===null?"null":String(r.value),action:r.action,count:String(r.count)});
   const h=make("h3",null,r.label),status=make("p","status",r.stateLabel),val=make("p","value",r.formatted);
   val.setAttribute("data-primary","");el.append(h,status,val);
   if(r.sprintConditionLabel)el.append(make("p","status",r.sprintConditionLabel));
   const detail=make("p","action",r.actionLabel);detail.setAttribute("data-action-label","");el.append(detail);
   if(r.observations.length){
    const box=make("details","evidence"),s=make("summary",null,r.count+" observation"+(r.count>1?"s":""));if(view==="briefLocal")box.setAttribute("open","");box.append(s);
    const list=make("ul");for(const o of r.observations)list.append(make("li",null,o));box.append(list);el.append(box);
   }
   grid.append(el);
  }
  panel.append(grid);
  if(c.shortGroups.length){
   const groups=make("section","extra");groups.append(make("h3",null,"Records : activités sources distinctes"));
   for(const g of c.shortGroups){
    groups.append(make("h4",null,g.context),make("p",null,g.groups.map((w,i)=>"Activité "+(i+1)+" : "+w).join(" · ")+" — fenêtres d’une même activité non indépendantes."));
    const ul=make("ul");for(const x of g.cells)ul.append(make("li",null,x.duration+" s : "+x.state));groups.append(ul);
   }panel.append(groups);
  }
  if(c.dependencies.length||c.shared.length){
   const d=make("section","extra");d.append(make("h3",null,"Dépendances à ne pas compter deux fois"));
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
 return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; connect-src 'none'; object-src 'none'"><title>TFCL · Aperçu coach</title><style>
 :root{font-family:system-ui,-apple-system,sans-serif;color:#142b45;background:#eef3f8;line-height:1.55}*{box-sizing:border-box}body{margin:0}main{max-width:1120px;padding:24px;margin:auto}header{background:#102e50;color:#fff;padding:24px 0}header div{max-width:1120px;margin:auto;padding:0 24px}h1{font-size:clamp(1.7rem,4vw,2.4rem);line-height:1.2;margin:.2rem 0}h2{font-size:1.4rem;margin-bottom:.3rem}h3{font-size:1.05rem;margin:.2rem 0;overflow-wrap:anywhere}h4{margin-bottom:0}p{margin:.4rem 0}.notice{font-size:.92rem;color:#c9e6ff}.control{display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:16px}select,button{font:inherit;border:1px solid #9db1c7;border-radius:8px;padding:10px 12px;color:#142b45;background:white;max-width:100%}select{flex:1;min-width:0}nav{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px}button{cursor:pointer;min-width:0;white-space:normal}button[aria-selected=true]{background:#145e9e;color:white;border-color:#145e9e}button:focus-visible,select:focus-visible,summary:focus-visible{outline:3px solid #de940b;outline-offset:3px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,260px),1fr));gap:12px}.metric,.extra{padding:16px;background:white;border-radius:12px;border:1px solid #d5e0ec;min-width:0;overflow-wrap:anywhere}.status{font-size:.86rem;color:#315d7f;line-height:1.3}.value{font-size:1.65rem;font-weight:650;color:#0b3965;line-height:1.2;padding:8px 0}.action{font-size:.91rem;color:#4b6179}[data-active-view="testing"] .action{border-left:3px solid #1972b6;padding:6px 8px;background:#eef5fc;color:#153f68;font-weight:600}[data-active-view="briefLocal"] .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,360px),1fr))}[data-active-view="hierarchy"] .metric{border-left:3px solid #aebdcd}.summary{padding:12px 0;font-weight:600}.extra{margin-top:16px}details{margin-top:12px}summary{cursor:pointer;color:#145e9e}ul{padding-left:1.2rem}footer{margin-top:24px;color:#4b6179;font-size:.88rem}@media(max-width:560px){main{padding:16px}header div{padding:0 16px}nav{grid-template-columns:repeat(2,minmax(0,1fr))}.control{display:grid;grid-template-columns:minmax(0,1fr)}select{width:100%}}
 </style></head><body><header><div><h1>TFCL · Aperçu coach</h1><p class="notice">Données entièrement fictives · expérimentation locale · lecture seule</p></div></header><main><div class="control"><label for="scenario">Scénario</label><select id="scenario"></select></div><nav role="tablist" aria-label="Vues du profil"><button type="button" role="tab" data-view="compass" aria-selected="true">Compass</button><button type="button" role="tab" data-view="testing" aria-selected="false">Testing</button><button type="button" role="tab" data-view="briefLocal" aria-selected="false">Brief coach</button><button type="button" role="tab" data-view="hierarchy" aria-selected="false">Hiérarchie</button></nav><h2 id="view-title">Compass</h2><p id="view-note"></p><p id="ambition"></p><section id="panel" aria-labelledby="view-title"></section><footer>Aucun indice ou seuil de faiblesse validé. Aucun test prescrit ou dispensé, aucune modification du plan, aucun export.</footer></main><script type="application/json" id="data">${data}</script><script>${js}</script></body></html>\n`;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!process.argv[2])throw Error("Usage: node signatureCoachPreview.mjs output.html");
 writeFileSync(process.argv[2],renderCoachPreview());
}
