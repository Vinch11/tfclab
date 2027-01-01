import React from "react";
import {createRoot} from "react-dom/client";
import {MemoryRouter} from "react-router-dom";
import {BetaReadingBody} from "../../src/components/beta/DossierBetaReading";
import {buildBetaProjection} from "../../src/lib/beta/betaProjection";
import {syntheticBikePowerEvidence,syntheticFtpEvidence} from "../../src/lib/beta/scenarios";
import {fitCriticalEfforts,type CriticalEffort} from "../../src/lib/criticalEfforts";
import {toStoredCritical} from "../../src/lib/criticalMetrics";
import {bikePowerConfirmationKey,bikePowerEvidence,type BikePowerCapture} from "../../src/lib/diagnostic/bikeDayCapture";
import "../../src/index.css";

// Synthetic-only component fixture. It does not initialize an athlete or fetch a dossier.
const date="2026-12-20";
const tri=buildBetaProjection({date,source:"bike_track_day",ftp:270,weight_kg:80,pmax_5s:850,p30s_w:550,p60s_w:420,map5min_w:310,
  tte_observed_min:38,field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,270),
    weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date},
    tte_observed_min:{refW:270,testDate:date}}},{goal:"IM",ambition:"competitor",performanceGoal:{minutes:600,swimMinutes:60,bikeMinutes:310,runMinutes:220,bikeWatts:210},today:"2026-12-30",
  stableHierarchy:["FTP/kg","VLamax","TTE","FatMax"],stableLimiterDetails:[{metric:"FTP/kg",value:3.375,target:4,note:null}]});
const road=buildBetaProjection({date,vma:18,vo2max:63,time_half_sec:5640,time_half_date:"2026-10-12",
  field_sources:{vma:{source:"vma_test"},vo2max:{source:"estimated",protocol:"Estimation TFCL (3,5 × VMA, Track Day)"}},critical_metrics:{trackVma:{date,protocol:"6min_20min",metres6:1800,metres20:4800}}},{goal:"Semi",ambition:"competitor",today:"2026-12-30",performanceGoal:{minutes:88},stableHierarchy:["VMA","VO₂max"]});
const efforts:CriticalEffort[]=[720,300,180].map((durationSec,i)=>({id:"synthetic-"+i,sport:"cycling",durationSec,value:280+9000/durationSec,date,session:"Protocole fictif",conditions:"home-trainer",source:"manual",confirmed:true,measurement:"power"}));
const cycling=toStoredCritical(fitCriticalEfforts(efforts,"cycling",date),efforts,true,date)!;
const cp=buildBetaProjection({date,ftp:270,weight_kg:75,pmax_5s:850,p30s_w:550,p60s_w:420,map5min_w:320,critical_metrics:{cycling},
  field_sources:{...syntheticBikePowerEvidence(date),ftp:{source:"cp_test"},weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date}}},{goal:"IM",ambition:"competitor",today:"2026-12-30",stableHierarchy:["FTP/kg","W′"]});
const holdReference="2026-12-10";
const holdTests=[{id:"a",athlete_id:"fiction",type:"tfcl-continuous-hold-v1",sport:"bike",date:"2026-12-17",raw:{protocol:"tfcl-continuous-hold-v1",sport:"bike",day:"2026-12-17",reference:270,referenceDate:holdReference,intensity:285,minutes:40,exhausted:false,comparable:true,conditions:"home-trainer"}},
  {id:"b",athlete_id:"fiction",type:"tfcl-continuous-hold-v1",sport:"bike",date:"2026-12-18",raw:{protocol:"tfcl-continuous-hold-v1",sport:"bike",day:"2026-12-18",reference:270,referenceDate:holdReference,intensity:260,minutes:55,exhausted:true,comparable:true,conditions:"home-trainer"}}];
const hold=buildBetaProjection({date,ftp:270,field_sources:{ftp:syntheticFtpEvidence(holdReference,270)}},
  {goal:"703",ambition:"competitor",today:"2026-12-30",athleteId:"fiction",holdTests,stableHierarchy:["TTE","VLamax"]});
const manual=buildBetaProjection({date,ftp:270,tte_observed_min:42,
  field_sources:{ftp:syntheticFtpEvidence(holdReference,270),tte_observed_min:{source:"manual_tte",captureProtocol:"tfcl-manual-tte-v1",testId:"synthetic-test",value:42,testDate:"2026-12-19",thresholdDate:holdReference,thresholdReference:"Test fictif",refW:270,actualW:274,thresholdConfirmed:true,continuousConfirmed:true,exhaustionConfirmed:true,protocolCapped:false,conditionsConfirmed:true}}},
  {goal:"703",ambition:"competitor",today:"2026-12-30",stableHierarchy:["TTE","VLamax"]});
const tier=buildBetaProjection({date,ftp:250,pmax_5s:775,p30s_w:563,p60s_w:425,map5min_w:295,field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,250)}},{today:"2026-12-30",goal:"703",ambition:"elite",stableHierarchy:["FTP/kg"]});
const legacy=buildBetaProjection({date,ftp:240,weight_kg:80,vma:15},{today:"2026-12-30",goal:"703",ambition:"competitor",stableHierarchy:["FTP/kg"],stableLimiterDetails:[{metric:"FTP/kg",value:3,target:3.7,note:null}]});
const bikeCandidate=buildBetaProjection({date,ftp:270,weight_kg:75,field_sources:{ftp:{source:"cp_test",testDate:date}},critical_metrics:{
  cycling,cyclingCandidate:{...cycling,critical:250,status:"estimate",latestEffortDate:date},
  bikeDayThresholdReview:{protocol:"tfcl-bike-threshold-review-v1",date,referenceKept:true,proposedFtpW:241,
    p20:{valueW:270,ftpConventionW:256.5,durationSec:1200,measurement:"power",unit:"W",source:"manual",testDate:date}}}},
  {goal:"703",ambition:"competitor",today:"2026-12-30",stableHierarchy:["FTP/kg"]});
const bikeP20=buildBetaProjection({date,ftp:270,weight_kg:75,field_sources:{ftp:{source:"cp_test",testDate:date}},critical_metrics:{
  cycling,cyclingCandidate:{...cycling,critical:250,status:"estimate",latestEffortDate:date},
  bikeDayThresholdReview:{protocol:"tfcl-bike-threshold-review-v1",date,selectedOrigin:"test_20min",referenceKept:true,proposedFtpW:257,
    p20:{valueW:270,ftpConventionW:256.5,durationSec:1200,measurement:"power",unit:"W",source:"manual",testDate:date,maximal:true,estimate:false}}}},
  {goal:"703",ambition:"competitor",today:"2026-12-30",stableHierarchy:["FTP/kg"]});
// Two disjoint synthetic dossiers, deliberately equal FTP, P5 min and mass.
// The versioned declarations use the actual capture helper, not a bypass.
const declaredBike=(high:boolean)=>{
  const fields=[["pmax_5s","p5s",high?1050:850],["p30s_w","p30s",high?760:550],["p60s_w","p60s",high?500:420],["map5min_w","map5min",310]] as const;
  const sources=Object.fromEntries(fields.map(([column,field,value])=>{
    const capture:BikePowerCapture={field,testDate:date,effortDate:date,setup:"ht",tempC:"20",input:String(value),records:{}};
    return [column,bikePowerEvidence(capture,bikePowerConfirmationKey(capture))];
  }));
  return buildBetaProjection({date,ftp:270,weight_kg:75,...Object.fromEntries(fields.map(([column,,value])=>[column,value])),
    field_sources:{...sources,ftp:syntheticFtpEvidence(date,270),weight_kg:{captureProtocol:"tfcl-mass-v1",source:"manual",measurement:"mass",unit:"kg",estimate:false,confirmed:true,value:75,testDate:date}}},
    {goal:"703",ambition:"competitor",today:"2026-12-30",age:50,stableHierarchy:["FTP/kg"]});
};
const query=new URLSearchParams(location.search);
const projection=query.has("bikeProof")?declaredBike(query.get("bikeProof")==="high"):query.has("bikeP20")?bikeP20:query.has("bikeCandidate")?bikeCandidate:query.has("legacy")?legacy:query.has("road")?road:query.has("cp")?cp:query.has("hold")?hold:query.has("manual")?manual:query.has("tier")?tier:tri;
createRoot(document.getElementById("root")!).render(<MemoryRouter><div className="mx-auto max-w-6xl p-3 sm:p-6"><BetaReadingBody projection={projection} view="compass" athleteName="Athlète fictif" sameDossierNote={false}/></div></MemoryRouter>);
