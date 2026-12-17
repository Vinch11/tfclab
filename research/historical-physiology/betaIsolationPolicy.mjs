// Research-only acceptance contract, NOT deployed authentication or a security boundary.
// The release verifier must establish these assertions independently of browser input.
function httpsOrigin(value){
 try{const u=new URL(value);return u.protocol==="https:"&&u.origin===value?u.origin:null;}
 catch{return null;}
}
const nonempty=x=>typeof x==="string"&&x.trim().length>0;
export function assessBetaReadiness(m){
 const failures=[];
 if(!m||typeof m!=="object")return {ready:false,failures:["missing_manifest"]};
 const prod=httpsOrigin(m.productionOrigin),beta=httpsOrigin(m.betaOrigin);
 if(!prod||!beta||prod===beta)failures.push("separate_https_origins_required");
 if(!nonempty(m.productionProject)||!nonempty(m.betaProject)||m.productionProject===m.betaProject)
  failures.push("separate_backend_projects_required");
 if(!nonempty(m.productionIssuer)||!nonempty(m.betaIssuer)||m.productionIssuer===m.betaIssuer)
  failures.push("separate_auth_issuers_required");
 const required=["separateAuthStorageVerified","separateAccountsVerified","noPreviewTokenBridgeVerified",
  "rlsAndEdgeAuthorizationVerified","coachAllowlistVerified","noProductionCredentialVerified",
  "noProductionDataConnectionVerified","noLiveNolioTokensVerified","noPlanPublicationVerified",
  "fixedAllowlistedDestinationVerified","crossEnvironmentTokenRejectionVerified",
  "killSwitchVerified","sandboxWatermarkVerified"];
 for(const k of required)if(m[k]!==true)failures.push(k);
 // Explicit owner release approval, never automatic after technical checks.
 if(m.ownerApprovedActivation!==true)failures.push("owner_approval_required");
 return {ready:failures.length===0,failures};
}
export function betaEntryDecision(manifest,serverVerifiedSession){
 const state=assessBetaReadiness(manifest);
 const ok=state.ready&&serverVerifiedSession?.authenticated===true&&
  serverVerifiedSession?.coachRoleVerified===true&&serverVerifiedSession?.allowlisted===true&&
  serverVerifiedSession?.killSwitchEnabled===true;
 return {showLink:ok===true,destination:ok===true?manifest.betaOrigin:null};
}
