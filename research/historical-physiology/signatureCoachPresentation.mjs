/** Shared, browser-safe descriptive projection. No network, score, or prescription. */
import {buildSignatureShortPowerReview} from "./signatureShortPowerReview.mjs";
import {previewFixtures} from "./signatureCoachPreviewFixtures.mjs";
import {gIndexReviewStatus,sampledLactatePeakProtocol} from "./signatureProfileReview.mjs";
import {buildDifferentialReview} from "./differentialLimiterReview.mjs";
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
   rows,shortGroups,differential:buildDifferentialReview(p.sport,rows),dependencies:p.derivedEvidenceDependencies.map(d=>({metric:labels[d.metric],from:d.from.map(m=>labels[m])})),
   shared:p.sharedDependencyMetricSets.map(g=>g.map(m=>labels[m]??m))};
}
export function generateCases(){
 return previewFixtures().map(f=>({id:f.id,label:f.label,...projectCoachPreview(buildSignatureShortPowerReview(f.input))}));
}

/** Separate manual research view, never part of projectCoachPreview/Brief export.
 * Input from reviewGIndexHistory; sources retained locally, rendered without raw IDs.
 */
export function projectGIndexHistoryReview(review){
 const contextNames={bike_route:"Vélo route",bike_trainer:"Home trainer",run_route:"Course à pied"};
 const comparisons={
  mechanical_comparison_available:"Comparer les records de durée du même contexte uniquement. Segment exact, maximalité, capteur et ancre aérobie indépendante non établis par cette vue ; hypothèse glycolytique indéterminée. Rechercher un bilan existant daté si nécessaire.",
  mechanical_source_conflict:"Revoir les sources : ordre mécanique des fenêtres contradictoire.",
  missing_comparable_observations:"Chercher uniquement les observations ou bilans déjà disponibles dans ce contexte ; hypothèse glycolytique indéterminée."
 };
 const deps={at_least_one_shared_activity:"Au moins une fenêtre courte et celle de 5 min proviennent de la même activité : preuves dépendantes.",
    distinct_activities_not_independent_proof:"Activités distinctes : pas de preuve métabolique indépendante."};
 if(!review||review.profile!=="indeterminate"||review.score!==null||review.goalFit!==null||review.scientificAdmission!==false||
   review.rank!==null||review.prescriptionAllowed!==false||review.externalPayload!==null||
   !Array.isArray(review.contexts)||review.contexts.length!==3||new Set(review.contexts.map(c=>c.context)).size!==3)
    throw Error("Unlocked or divergent provisional review");
 const window=review.reviewWindow;
 const validDay=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
 if(Object.hasOwn(review,"reviewWindow")&&(!window||window.kind!=="live_declared_consultation"||
   ![window.dateFrom,window.dateTo,window.reviewDate,window.retrievedDate].every(validDay)||
   window.reviewDate!==window.retrievedDate||window.dateFrom>window.dateTo||window.dateTo>=window.reviewDate))
  throw Error("Invalid consultation projection window");
 const rows=review.contexts.map(c=>{
  if(!Object.hasOwn(contextNames,c.context)||c.sport!==(c.context==="run_route"?"run":"bike")||!Object.hasOwn(comparisons,c.comparison)||c.profile!=="indeterminate"||
    c.goalFit!==null||c.rank!==null||c.scientificAdmission!==false||c.prescriptionAllowed!==false||c.testingWaived!==false||
    c.externalPayload!==null||!Array.isArray(c.cells))throw Error("Unlocked provisional context");
  const expected=c.context==="run_route"?[15,300]:[15,30,60,300];
  if(c.cells.length!==expected.length||c.cells.some((a,i)=>a.durationSec!==expected[i]))throw Error("Invalid observation windows");
  const cells=c.cells.map(a=>{
    const o=a.observation;
    if(!Object.hasOwn(stateLabels,a.state)||((a.state==="sourced_observation_only")!==!!o))throw Error("Invalid observation state");
    if(o&&(!num(o.value)||o.value<=0||o.unit!==(c.context==="run_route"?"s/km":"W")||o.durationSec!==a.durationSec||
      o.sensorStatus!=="not_verified"||o.maximalityStatus!=="not_verified"||o.origin!=="nolio_history"||
      o.context!==(c.context==="bike_trainer"?"trainer":"route")||typeof o.date!=="string"||!/^\d{4}-\d{2}-\d{2}$/.test(o.date)))throw Error("Invalid observation provenance");
    if(o&&window&&(!validDay(o.date)||o.date<window.dateFrom||o.date>window.dateTo))throw Error("Observation outside consultation window");
    // The generic formatter also accepts typed physiological observations. A historical
    // record cannot acquire those meanings from extra metadata on the local object.
    const record=o?{durationSec:o.durationSec,value:o.value,unit:o.unit,date:o.date,origin:o.origin,
      context:o.context,sensorStatus:o.sensorStatus,maximalityStatus:o.maximalityStatus}:null;
    return {durationSec:a.durationSec,state:a.state,stateLabel:stateLabels[a.state],observation:record?obsText(record):null};
  });
  const has300=c.cells.some(a=>a.durationSec===300&&a.observation),shorts=c.cells.filter(a=>a.durationSec<300&&a.observation);
  const observed=c.cells.flatMap(a=>a.observation?[a.observation]:[]);
  const monotonic=observed.every((a,i)=>observed.slice(i+1).every(b=>c.context==="run_route"?a.value<=b.value:a.value>=b.value));
  const compare=has300&&shorts.length?(monotonic?"mechanical_comparison_available":"mechanical_source_conflict"):"missing_comparable_observations";
  const long=c.cells.find(a=>a.durationSec===300)?.observation;
  if(observed.some(o=>typeof o.activityRef!=="string"||!/^activity-\d+$/.test(o.activityRef)))throw Error("Invalid local activity grouping");
  const dependency=has300&&shorts.length?(shorts.some(a=>a.observation.activityRef===long.activityRef)?"at_least_one_shared_activity":"distinct_activities_not_independent_proof"):null;
  if(c.comparison!==compare||c.dependency!==dependency)throw Error("Inconsistent comparison or dependency");
  const sourceReview=c.cells.some(a=>["conflict","incomplete"].includes(a.state))?"Revoir les sources incomplètes ou contradictoires.":c.cells.some(a=>a.state==="unavailable")?"Vérifier l’accès aux sources concernées.":null;
  return {context:contextNames[c.context],cells,review:comparisons[compare],sourceReview,dependency:dependency===null?null:deps[dependency]};
 });
 return {title:"G-Index TFCL — exploratoire",profile:"Indéterminé",objectiveFit:"Non évaluée",
   uncertainty:"Non calibré ; observations mécaniques uniquement, pas de mesure glycolytique.",
   manualReviewOnly:true,rows,prescriptionAllowed:false,externalPayload:null,
   ...(window?{consultation:{dateFrom:window.dateFrom,dateTo:window.dateTo,declaredReviewDate:window.reviewDate,
     note:"Consultation déclarée de données vivantes, pas une preuve de disponibilité à une date passée. La période ne constitue pas un critère de fraîcheur physiologique."}}:{})};
}
