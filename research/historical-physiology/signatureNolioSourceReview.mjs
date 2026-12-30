/** Local-only bridge for the exact audited 1200s Nolio observation.
 * No Nolio I/O, no physiology estimation, no inference of objective.
 */
import {buildSignatureProfile} from "./signatureProfileReview.mjs";
import {adaptNolio20minRecord} from "./signatureNolioRecordAdapter.mjs";
const freeze=Object.freeze;
const opaque=x=>typeof x==="string"&&/^ref-[a-z0-9-]{1,60}$/.test(x);
export const SOURCE_REVIEW_VERSION="signature-nolio-source-review-v1";
const slots=freeze({run:freeze(["route"]),bike:freeze(["route","trainer"])});
const actions=freeze({
 sourced_observation_only:"describe_existing_observation",
 empty:"retrieve_existing_activity",sport_absent:"retrieve_existing_activity",
 unavailable:"verify_access",conflict:"review_source",incomplete:"review_source",invalid_scope:"review_source",
});
const own=(o,k)=>Object.hasOwn(o,k);
const deny=()=>freeze({version:SOURCE_REVIEW_VERSION,status:"invalid_scope",profile:null,views:null,
 scientificCandidate:false,prescriptionAllowed:false,externalPayload:null,activationAllowed:false});
export function buildNolioSourceReview(input){
 if(!input||typeof input!=="object"||!own(slots,input.sport)||!opaque(input.subjectKey)||
 typeof input.account!=="string"||!input.account||!Array.isArray(input.sources)||
 input.sources.length!==slots[input.sport].length||
 !slots[input.sport].every(context=>input.sources.filter(x=>x?.context===context).length===1))return deny();
 const {sport,subjectKey,account}=input;
 const metric=sport==="run"?"record_pace_20min":"record_power_20min";
 const evidence=[],sourceSearch=[];
 for(const context of slots[sport]){
   const src=input.sources.find(x=>x.context===context);
   const p={...src,sport,context,subjectKey,account};
   // If the sports catalogue itself is unavailable there is no sport scope to assert.
   // Preserve the access problem instead of guessing its category/handle.
   const result=src.spec?.sportsRead===false?{state:"unavailable",evidence:null}:
     adaptNolio20minRecord(p);
   if(result.evidence)evidence.push(result.evidence);
   const state=own(actions,result.state)?result.state:"invalid_scope";
   sourceSearch.push(freeze({context,state,action:actions[state],trace:result.evidence?.key??null,
     testsWaived:false,sourceCoverage:"top_1_1200s_only"}));
 }
 const hasNonAccess=sourceSearch.some(x=>x.state!=="unavailable");
 const base=buildSignatureProfile({sport,subjectKey,objective:"observation_only",asOf:"2026-12-20",
     evidence,requestedTargets:[],coverage:{[metric]:{history:hasNonAccess?"partial":"unavailable",tests:"not_searched"}}});
 if(!base.profile)return deny();
 // Catch accidental duplicate or invalid entries in the canonical ledger. No
 // observation may be presented as admissible when the ledger quarantined it.
 const existing=base.profile.metrics.find(x=>x.id===metric);
 if(existing.observations.length!==evidence.length)return deny();
 const search=freeze(sourceSearch);
 const metrics=freeze(base.profile.metrics.map(m=>m.id===metric?freeze({...m,sourceSearch:search,
   testingAction:"review_source_specific_actions",sourceCoverage:"not_full_history"}):m));
 const profile=freeze({...base.profile,metrics});
 const views=freeze({compass:profile,testing:profile,briefLocal:profile,
   hierarchy:freeze({profile,existingHierarchy:"unchanged",candidateRanking:null,weights:null})});
 return freeze({...base,version:SOURCE_REVIEW_VERSION,profile,views});
}
