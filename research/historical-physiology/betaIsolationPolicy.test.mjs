import {test} from "node:test";
import assert from "node:assert/strict";
import {assessBetaReadiness,betaEntryDecision} from "./betaIsolationPolicy.mjs";
const m={productionOrigin:"https://stable.example",betaOrigin:"https://beta.example",productionProject:"a",betaProject:"b",productionIssuer:"issuer-a",betaIssuer:"issuer-b",
 separateAuthStorageVerified:true,separateAccountsVerified:true,noPreviewTokenBridgeVerified:true,
 rlsAndEdgeAuthorizationVerified:true,coachAllowlistVerified:true,noProductionCredentialVerified:true,
 noProductionDataConnectionVerified:true,noLiveNolioTokensVerified:true,noPlanPublicationVerified:true,
 fixedAllowlistedDestinationVerified:true,crossEnvironmentTokenRejectionVerified:true,killSwitchVerified:true,sandboxWatermarkVerified:true,ownerApprovedActivation:true};
const s={authenticated:true,coachRoleVerified:true,allowlisted:true,killSwitchEnabled:true};
test("disabled by default and until explicit approval",()=>{assert.equal(betaEntryDecision({},s).showLink,false);assert.equal(betaEntryDecision({...m,ownerApprovedActivation:false},s).showLink,false)});
test("separate origin project and issuer mandatory",()=>{for(const bad of [{betaOrigin:m.productionOrigin},{betaProject:m.productionProject},{betaIssuer:m.productionIssuer}])assert.equal(assessBetaReadiness({...m,...bad}).ready,false)});
test("no token bridge, prod access or live writes",()=>{for(const k of ["noPreviewTokenBridgeVerified","noProductionCredentialVerified","noProductionDataConnectionVerified","noLiveNolioTokensVerified","noPlanPublicationVerified","crossEnvironmentTokenRejectionVerified"])assert.equal(betaEntryDecision({...m,[k]:false},s).showLink,false)});
test("server-side RLS and coach checks, allowlist and kill switch",()=>{for(const k of ["authenticated","coachRoleVerified","allowlisted","killSwitchEnabled"])assert.equal(betaEntryDecision(m,{...s,[k]:false}).showLink,false);assert.equal(betaEntryDecision({...m,rlsAndEdgeAuthorizationVerified:false},s).showLink,false)});
test("no arbitrary redirect path credentials or query",()=>{for(const u of ["http://beta.example","https://beta.example/path","https://beta.example?token=abc","https://user@beta.example"])assert.equal(betaEntryDecision({...m,betaOrigin:u},s).showLink,false)});
test("fixed isolated destination only for approved coach",()=>assert.deepEqual(betaEntryDecision(m,s),{showLink:true,destination:m.betaOrigin}));
