/** Descriptive protocol metadata only. No scientific approval or quality inference. */
const pos=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const starts=["standing","rolling"];
const families={wingate_fixed_load:"loadPctBodyMass",isokinetic:"cadenceRpm",field_self_selected:null};
export function bikeSprintProtocol(x){
 if(!x||typeof x!=="object"||Array.isArray(x)||!Object.hasOwn(families,x.family)||
    !pos(x.durationSec)||!pos(x.peakWindowSec)||x.peakWindowSec>x.durationSec||!starts.includes(x.start))return null;
 const extra=families[x.family],keys=["family","durationSec","peakWindowSec","start",...(extra?[extra]:[])];
 if(Object.keys(x).length!==keys.length||keys.some(k=>!Object.hasOwn(x,k))||(extra&&!pos(x[extra])))return null;
 return Object.freeze(Object.fromEntries(keys.map(k=>[k,x[k]])));
}
export function sameBikeSprintProtocol(a,b){
 const x=bikeSprintProtocol(a),y=bikeSprintProtocol(b);
 return !!x&&!!y&&Object.keys(x).length===Object.keys(y).length&&Object.keys(x).every(k=>Object.hasOwn(y,k)&&x[k]===y[k]);
}
export function bikeSprintTrialStatus(r){
 if(r?.sprintTrialStatus==="imputed")return "trial_imputed_not_measurement";
 if(r?.sprintTrialStatus==="invalid")return "trial_invalid";
 if(r?.sprintTrialStatus!=="observed_valid")return "trial_quality_not_documented";
 if(!bikeSprintProtocol(r.sprintProtocol))return "protocol_not_documented";
 return "declared_protocol_and_trial_not_independently_verified";
}
