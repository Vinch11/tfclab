/** Coach-facing orientation of the existing evidence, not a second ranking.
 * Only canonical Stable metric identifiers are mapped. No score, equivalent
 * physiological claim, prescription, new target or causal intervention.
 */
import type { CrossReading } from "./crossReading";
import type { DossierSport } from "./fromDossier";
import {holdDisplay,type HoldEvidence} from "./holdEvidence";
import {fitObstacleLabels,type GoalFit} from "./goalFit";
import type { Vo2Evidence } from "./vo2Evidence";
import type { OtherNativeEvidence } from "./otherNativeEvidence";
import {durabilityDisplay,type DurabilityEvidence} from "./durabilityEvidence";

export const REVIEW_STATES = {
  comparaison:"Écart arithmétique disponible",
  descriptif:"Lecture descriptive",
  ecart_stable:"Écart du Brief Stable · indicatif",
  suspendu:"Comparaison non évaluée",
  distinct:"Pas d’équivalence",
  non_couvert:"Non relu par la Bêta",
} as const;
export type LimiterReview = {
  state:keyof typeof REVIEW_STATES;
  observations:{label:string;value:string;status:string}[];
  check:string;
  /** Strictly arithmetic on the two fields transmitted by the Stable Brief. */
  stableGap?:{display:string;note:string};
};
type Evidence = {goalFit:GoalFit;readings:{sport:DossierSport;reading:CrossReading}[];
  vo2Evidence:Vo2Evidence[];durabilityEvidence:DurabilityEvidence[];otherNativeEvidence:OtherNativeEvidence[];holdEvidence:HoldEvidence[]};
const sportLabel:Record<DossierSport,string>={bike:"Vélo",run:"CAP",swim:"Natation"};
const normalize=(label:string)=>label.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"").replace(/₂/g,"2").replace(/′/g,"'").trim();
/** Exact canonical label mapping only; never infer a quantity from a loose match. */
export function stableFitMetricId(label:string):"ftpkg"|"vma"|"csvma"|null {
  const metric=normalize(label);
  return metric==="ftp/kg"||metric==="ftp / masse"?"ftpkg":metric==="vma"?"vma":["vitesse critique","cs/vma","vitesse critique / vma"].includes(metric)?"csvma":null;
}
const unavailable=(value:string)=>!value||value==="—"||value==="Indéterminé";
const nonCovered=():LimiterReview=>({state:"non_couvert",observations:[],check:"Aucune règle de lecture spécifique dans la Bêta. Relire le diagnostic Stable et son origine ; ne pas assimiler ce rang à une autre capacité."});
const fitObservation=(row:GoalFit["rows"][number])=>({label:row.label,value:row.display,status:row.relation==="position_arithmetique"?"Repère interne":row.relation==="repere_descriptif"?"Repère descriptif":"Comparaison non évaluée"+(row.obstacles.length?" · "+fitObstacleLabels(row).join(" · "):"")});

type StablePair={value:number|null;target:number|null};
/** The canonical Stable metric and its own target form a separate arithmetic
 * pair, never a comparison to the Goal Fit landmark or a measure validation.
 * Relative percentage describes the recorded distance from that target only. */
export function stableBriefGap(label:string,pair?:StablePair):LimiterReview["stableGap"] {
  const id=stableFitMetricId(label);
  if(id!=="ftpkg"&&id!=="vma")return undefined;
  const v=pair?.value,t=pair?.target;
  if(typeof v!=="number"||typeof t!=="number"||!Number.isFinite(v)||!Number.isFinite(t)||v<=0||t<=0)return undefined;
  const gap=v-t,relative=100*gap/t;
  if(!Number.isFinite(relative))return undefined;
  const signed=(n:number,d:number)=>{
    const rounded=Math.round(Math.abs(n)*10**d)/10**d;
    return (rounded===0?"":n>0?"+":"−")+rounded.toLocaleString("fr-FR",{maximumFractionDigits:d});
  };
  return {display:`${signed(gap,2)} (${signed(relative,1)} % de la cible Stable)`,
    note:"Écart brut entre la valeur et la cible du même rang Stable, unité non transmise séparément. La provenance et l'adéquation Goal Fit restent à confirmer ; ce n’est ni une mesure revalidée, ni une nouvelle priorité."};
}

/** Stable rank is deliberately not an input: evidence cannot reorder it. */
export function reviewStableLimiter(label:string,e:Evidence,stablePair?:StablePair):LimiterReview {
  const metric=normalize(label);
  const bike=e.readings.find(r=>r.sport==="bike")?.reading;
  const run=e.readings.find(r=>r.sport==="run")?.reading;
  const cpShared=bike?.gIndex.native.entries.some(v=>v.field==="ftp"&&v.calculationSource?.kind==="cp_fit")&&bike.rows.some(r=>r.key==="capacity"&&!unavailable(r.display));
  const csShared=run?.gIndex.native.entries.some(v=>v.field==="pace_threshold_sec_per_km"&&v.calculationSource?.kind==="cs_fit")&&run.rows.some(r=>r.key==="capacity"&&!unavailable(r.display));
  const vmaSource=run?.gIndex.native.entries.find(v=>v.field==="vma")?.calculationSource;
  const vo2Shared=vmaSource?.kind==="track_6min"&&e.vo2Evidence.some(v=>v.calculationSource?.date===vmaSource.date&&v.calculationSource.display===vmaSource.display);
  const coupling=cpShared?" FTP calculée et W′ viennent du même ajustement CP ; relire cette source commune, pas deux preuves distinctes.":"";
  const vcCoupling=csShared?" Allure seuil issue de la VC et D′ viennent du même ajustement ; relire la source commune.":"";
  const vo2Coupling=vo2Shared?" VMA et VO₂max estimée proviennent du même effort de 6 min ; une seule source, pas deux tests.":"";
  const fitId=stableFitMetricId(label);
  if(fitId){
    const row=e.goalFit.rows.find(r=>r.id===fitId);
    if(!row)return {state:"suspendu",observations:[],check:"Aucune lecture correspondante dans la discipline de cet objectif. Ne pas transférer un repère d’un autre sport."};
    const stableGap=row.relation==="non_evalue"?stableBriefGap(label,stablePair):undefined;
    const state=row.relation==="position_arithmetique"?"comparaison":row.relation==="repere_descriptif"?"descriptif":stableGap?"ecart_stable":"suspendu";
    const check=fitId==="ftpkg"?"Relire FTP et masse datées ; tenir compte du parcours et de l’endurance. Ce repère ne fixe pas un objectif de poids."
      :fitId==="vma"?"Relire le test de VMA indépendant et l’économie ; ne pas confondre vitesse aérobie de frais et performance après le vélo."
      :"Relire les efforts de VC et la VMA ; la même VMA intervient dans plusieurs lectures. Un ratio à frais ne démontre pas la tenue après le vélo.";
    return {state,...(stableGap?{stableGap}:{}),observations:[...(stableGap?[{label:"Écart brut du Brief Stable",value:stableGap.display,status:stableGap.note}]:[]),fitObservation(row)],check:check+(fitId==="ftpkg"?coupling:fitId==="vma"?vo2Coupling:vcCoupling)};
  }
  if(metric==="vlamax"){
    const relevant=e.readings.filter(r=>r.sport!=="swim");
    return {state:"distinct",observations:[
      ...relevant.flatMap(({sport,reading})=>{
        const m=reading.gIndex.native.mechanicalProfile;
        return m?.ratios.length?[{label:"Signature mécanique TFCL · "+sportLabel[sport],value:m.label,status:m.quality+" · "+m.relevanceLabel}]:[];
      }),
      ...relevant.map(({sport,reading})=>({label:"Estimateur historique G-Index · "+sportLabel[sport],value:reading.gIndex.native.value==null?"—":reading.gIndex.display,status:reading.gIndex.statusLabel}))
      ],
      check:"La signature TFCL décrit les capacités courtes et soutenues. Utiliser une orientation actuelle documentée ou indicative comme piste de coaching, à confronter à l’objectif et aux capacités soutenues. L’estimateur historique reste distinct de la VLamax : aucune conversion ni validation du rang Stable."};
  }
  if(metric==="vo2max"){
    return {state:e.vo2Evidence.length?"descriptif":"suspendu",observations:e.vo2Evidence.map(r=>({label:r.label,value:r.display,status:r.state})),
      check:"Distinguer mesure des gaz, estimation liée à un test et montre. Vérifier la discipline et la date ; ne pas compter une estimation de VMA/PMA comme une seconde capacité mesurée."+vo2Coupling};
  }
  if(metric==="tte"){
    const rows=e.readings.flatMap(({sport,reading})=>sport!=="swim"?reading.rows.filter(r=>r.key==="tte").map(r=>({label:sportLabel[sport]+" · durée au seuil",value:r.display,status:r.stateLabel+(r.limitations.length?" · à vérifier":"")})):[]);
    const holds=e.holdEvidence.flatMap(h=>h.windows.filter(w=>w.scope==="through").map(w=>({label:sportLabel[h.sport]+" · fiches de tenue",value:holdDisplay(w),status:w.status==="bornes"?"Bornes conditionnelles":"À vérifier"})));
    return {state:rows.some(r=>!unavailable(r.value))||holds.some(h=>h.status==="Bornes conditionnelles")?"descriptif":"suspendu",observations:[...rows,...holds],check:"Vérifier seuil de référence, date et type d’arrêt. Une durée enregistrée ou une borne conditionnelle n’est pas une TTE mesurée ; le rang Stable ne désigne pas ici une discipline."};
  }
  if(metric==="durabilite (decouplage)"||metric==="durabilite"){
    const rows=e.durabilityEvidence.flatMap(d=>[
      {label:sportLabel[d.sport]+" · Best20",value:durabilityDisplay(d.long),status:d.long.status==="descriptif"?"Observation descriptive":d.long.status==="enregistre"?"Archive à vérifier":"Absente"},
      {label:sportLabel[d.sport]+" · deux blocs",value:durabilityDisplay(d.pair),status:d.pair.status==="descriptif"?"Observation descriptive":d.pair.status==="enregistre"?"Archive à vérifier":"Absente"},
    ]);
    const descriptive=e.durabilityEvidence.some(d=>d.long.status==="descriptif"||d.pair.status==="descriptif");
    return {state:descriptive?"descriptif":"suspendu",observations:rows,check:"Relire les deux méthodes séparément, leurs conditions et la fatigue préalable. Ni un TTE ni un chiffre de découplage ne suffit à confirmer ce rang ; pas de transfert vélo → CAP."};
  }
  if(metric==="w' (kj)"||metric==="w'"||metric==="d'"){
    const sport=metric==="d'"?"run":"bike";
    const r=e.readings.find(x=>x.sport===sport)?.reading.rows.find(x=>x.key==="capacity");
    return {state:r&&!unavailable(r.display)?"descriptif":"suspendu",observations:r?[{label:r.label,value:r.display,status:r.stateLabel+(r.limitations.length?" · à vérifier":"")}]:[],
      check:"Relire l’ajustement des efforts critiques, ses dates et conditions. La réserve critique ne mesure pas directement la glycolyse et n’ajoute pas de vote indépendant."+(sport==="bike"?coupling:vcCoupling)};
  }
  if(metric==="economie"||metric==="economie cap"||metric==="css"){
    const id=metric==="css"?"css":"economy", row=e.otherNativeEvidence.find(x=>x.id===id);
    return {state:row&&!unavailable(row.display)?"descriptif":"suspendu",observations:row?[{label:row.label,value:row.display,status:id==="css"?"Repère enregistré":"Score Stable, pas un coût énergétique mesuré"}]:[],
      check:id==="css"?"Relire tailles de bassin, chronos et protocole. Aucun repère natation Goal Fit ne valide ce rang.":"Relire l’origine du score et ses entrées (allure/FC ou estimations). Aucun coût énergétique direct ni classement Bêta n’est déduit."};
  }
  if(metric==="fatmax")return {state:"non_couvert",observations:[],check:"FatMax n’est pas relu par ce moteur Bêta. Ne pas le déduire du G-Index, du TTE ou du découplage."};
  return nonCovered();
}
export const limiterReviewLine=(r:LimiterReview)=>REVIEW_STATES[r.state]+(r.observations.length?" · "+r.observations.map(x=>x.label+" : "+x.value+" ("+x.status+")").join(" ; "):"")+". "+r.check;
