/** TFCL research-only diagnostic differential. No new test, model, scoring,
 * ranking, target calibration, storage, prescription or external AI export.
 * Input: existing locked research projections; never production limiter rows.
 */
const LOCK=Object.freeze({scientificAdmission:false,rank:null,usedForPlan:false,usedForLimiter:false,prescriptionAllowed:false,externalPayload:null,newTestRequired:false});
const finite=x=>typeof x==="number"&&Number.isFinite(x);
const positive=x=>finite(x)&&x>0;
const relation=(lo,hi,r)=>hi<r.min?"entirely_below":lo>r.max?"entirely_above":lo>=r.min&&hi<=r.max?"entirely_inside":"boundary_ambiguous";
const gap=(x,r)=>Math.round((x<r.min?x-r.min:x>r.max?x-r.max:0)*1e9)/1e9;
const validRange=r=>r&&positive(r.min)&&positive(r.max)&&r.min<=r.max;
const baseG=()=>({...LOCK,id:"g_index",label:"G-Index · limiteur potentiel",status:"indeterminate",category:"Indéterminé",objectiveFit:"Non évaluée",distance:null,comparison:null,
  note:"La dominante glycolytique reste un limiteur potentiel à part entière. Les données actuelles ne permettent pas de la classer."});

/** Preserve the native historical arithmetic and its uncertainty; never invent
 * an index, a target or a priority. Both existing tables must agree before
 * describing an apparent directional gap, still non-normative. */
export function projectExperimentalGIndex(replay,scope){
 const out=baseG();
 if(!replay||!scope||replay.researchOnly!==true||replay.scientificAdmission!==false||
    replay.diagnosticPermission!==false||replay.limiterPermission!==false||replay.planPermission!==false||
    replay.externalAiExportPermission!==false||replay.status!=="experimental_arithmetic_only")return out;
 const p=replay.profile,c=replay.comparison;
 if(!p?.valid||p.physiologicalCategoryAdmitted!==false||p.rangeIsCalibrated!==false||
    p.scale!=="native_estimator_scale"||p.sport!==scope.sport||!["cap","velo"].includes(p.sport)||
    !positive(p.effective)||!Array.isArray(p.heuristicRange)||p.heuristicRange.length!==2)return out;
 const [lo,hi]=p.heuristicRange;
 const max=p.sport==="cap"?0.90:1.05;
 if(!positive(lo)||!positive(hi)||lo<0.20||hi>max||lo>p.effective||p.effective>hi)return out;
 // Labels are inherited from the pinned reader, not reclassified here.
 const categories=p.sport==="cap"?["Très faible","Faible","Intermédiaire","Élevé","Très élevé","Indéterminé"]:
 ["Profil très aérobie","Profil équilibré","Profil glycolytique","Profil très glycolytique","Indéterminé"];
 const category=categories.includes(p.category)?p.category:"Indéterminé";
 const comparison={...out,category,arithmetic:{point:p.effective,heuristicRange:[lo,hi],scale:"échelle historique expérimentale",calibrated:false}};
 if(!c||c.objective!==scope.objective||c.ambition!==scope.ambition||c.chronoUsed!==false||
    c.referenceStatus!=="historical_coaching_hypotheses_not_validated"||
    !validRange(c.historical?.range)||!validRange(c.canonical?.range))return comparison;
 const ranges=[c.historical.range,c.canonical.range];
 const details=ranges.map(r=>({range:{min:r.min,max:r.max},relation:relation(lo,hi,r),pointGap:gap(p.effective,r),gapRange:[gap(lo,r),gap(hi,r)]}));
 const same=details[0].relation===details[1].relation;
 const direction=same?details[0].relation:"references_disagree";
 const candidate=direction==="entirely_above"||direction==="entirely_below";
 return {...comparison,status:candidate?"provisional_directional_gap":direction==="entirely_inside"?"within_experimental_references":"indeterminate",
   objectiveFit:candidate?(direction==="entirely_above"?"Au-dessus des deux repères historiques":"En dessous des deux repères historiques"):
    direction==="entirely_inside"?"Dans les deux repères historiques (non validés)":"Indéterminée — repères divergents ou frontière",
   distance:{historical:details[0].gapRange,canonical:details[1].gapRange},
   comparison:{objective:c.objective,ambition:c.ambition,historical:details[0],canonical:details[1],direction,referenceStatus:"hypothèses historiques non validées"},
   note:candidate?"Écart arithmétique compatible avec une piste glycolytique à examiner en priorité si elle est confirmée. Ni causalité, ni rang validé.":
    "Pas de conclusion de limiteur à partir de ces repères non calibrés. Le G-Index reste un axe distinct."};
}

const CLASSES={
 existing_descriptive:"Observation disponible",
 observed_tte_unvalidated:"TTE observée · non validée",
 paired_change_unvalidated:"Variation appariée · non validée",
 lower_bound:"Borne inférieure uniquement",
 proxy_only:"Proxy uniquement",
 conflicting:"Sources contradictoires",
 needs_review:"Source à revoir",
 review_required:"Source à revoir",
 estimate_not_admitted:"Estimation non admise",
};
function describe(id,label,rows,explain) {
 const found=rows.filter(r=>id.includes(r.id));
 return {label,metrics:found.map(r=>({id:r.id,label:r.label,state:r.state,status:CLASSES[r.state]??"Non établi",value:r.formatted,
    observations:r.observations.filter(x=>typeof x==="string")})),explain};
}
/** Called after projectCoachPreview's existing fail-closed checks. */
export function buildDifferentialReview(sport,rows) {
 if(!["run","bike"].includes(sport)||!Array.isArray(rows))return null;
 const bike=sport==="bike";
 if(!rows.some(r=>r.id==="g_index"))throw Error("G-Index must remain visible");
 const axes=[
  describe(bike?["mpp","apr"]:["mss","asr"],"Qualités explosives et réserve mécanique",rows,"Une réserve importante n'est pas une mesure de glycolyse."),
  describe(bike?["pma","ramp_peak_power","vo2peak"]:["vma","speed_6min","vo2peak"],"Capacité aérobie",rows,"La performance de 5/6 min ou de rampe n'est pas une mesure directe de VO₂max."),
  describe(bike?["cp_pma"]:["cs_vma"],"Fraction d'utilisation",rows,"Rapport mécanique distinct ; ne pas lui attribuer automatiquement une cause glycolytique."),
  describe(["tte"],"Endurance au seuil (TTE)",rows,"Une tenue courte ne prouve pas une forte glycolyse. Un arrêt prévu donne seulement une borne."),
  describe(["durability"],"Durabilité",rows,"Une perte après charge se lit séparément ; le découplage cardiaque seul reste un proxy."),
 ];
 const g=baseG();
 return {...LOCK,existingHierarchy:"unchanged",gIndex:g,axes,
  coachText:"Le G-Index reste un limiteur potentiel distinct, y compris si un autre axe paraît faible. Examiner les observations explosives, aérobies, la fraction d'utilisation, la TTE et la durabilité sans inférer de causalité ni compter deux fois une donnée dérivée. Aucune priorité glycolytique ne peut être confirmée par ce dossier de recherche.",
  athleteText:"Ton profil combine des qualités de puissance et d'endurance. Nous regardons chacune séparément pour comprendre ce qui peut t’aider à atteindre ton objectif. Les observations disponibles ne permettent pas encore de déterminer avec certitude si ta dominante glycolytique est un frein. Ton coach conserve ses repères habituels.",
  testingText:"Aucun nouveau test obligatoire ; exploiter les Testing Days et bilans existants. Une donnée absente reste à confirmer."};
}
