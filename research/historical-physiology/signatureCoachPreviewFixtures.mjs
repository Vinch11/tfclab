/** Only fictitious fixtures. No athlete import or external source. */
import {SIGNATURE_CATALOG} from "./signatureProfileReview.mjs";
import {WINDOWS} from "./signatureShortPowerReview.mjs";
const scope=(sport,objective)=>({sport,objective,subjectKey:"ref-fictional",asOf:"2026-12-21",evidence:[],requestedTargets:[],coverage:{}});
const row=(s,id,value,index,extra={})=>{
 const d=SIGNATURE_CATALOG[s.sport][id];
 return {sport:s.sport,subjectKey:s.subjectKey,metric:id,kind:d.kind,method:d.method,unit:d.unit,value,
   key:"ref-demo-"+index,dependencyKey:"ref-demo-effort-"+index,date:"2026-12-01",context:"lab",origin:"existing_test_report",
   provenanceReviewed:true,protocolReviewed:true,sensorReviewed:true,maximalityReviewed:true,review:"accepted",...extra};
};
const pair=(s,a,b)=>({subjectKey:s.subjectKey,sport:s.sport,asOf:s.asOf,pairReviewed:true,conditionsReviewed:true,
  criticalTrace:a.key,aerobicTrace:b.key});
const proof=(s,ref,date,sport=s.sport)=>({sport,subjectKey:s.subjectKey,date,origin:"existing_test_report",review:"accepted",
  sensorReviewed:true,protocolReviewed:true,provenanceReviewed:true,contextReviewed:true,protocol:"ref-demo-protocol",evidenceRefs:[ref]});
const anchor=(s,r)=>({kind:s.sport==="bike"?"CP":"CS",value:s.sport==="bike"?r.value:r.value/3.6,
  unit:s.sport==="bike"?"W":"m/s",method:r.method,protocol:"ref-demo-anchor",date:r.date,evidenceRefs:[r.key]});
function shortContext(context){
 const sport="spt_demo_"+context, accountId="usr_demo", untrusted_text=x=>({untrusted_text:x});
 const acts=[0,1].map(i=>({id:"trn_demo_"+context+"_"+i,user:accountId,sport,date_start:"2026-12-0"+(5+i),
   source:"synthetic",duration:{value:3600,unit:untrusted_text("s")}}));
 const powers=context==="route"?[790,690,500,395,310]:[880,815,650,510,365];
 return {context,accountId,ownCalendarReviewed:true,sportCatalog:[{sport,is_active:true,name:untrusted_text(context==="route"?"Vélo - Route":"Vélo - Home Trainer")}],
   catalogComplete:true,powerWindows:[...WINDOWS],response:{has_more:false,data:WINDOWS.map((n,i)=>{
     const a=acts[context==="route"?0:i<4?0:1];
     return {record_type:"time",cat:"ppr",inner_val:n,sport_id:sport,unit:untrusted_text("W"),value:powers[i],source:a.source,training_id:a.id,date:a.date_start};
   })},calendarMatches:acts,details:structuredClone(acts),calendarComplete:true};
}
export function previewFixtures(){
 const a=scope("run","10k"),cs=row(a,"critical_speed",15.3,1,{context:"track",runSetting:"outdoor_track"}),vma=row(a,"vma",18,2,{context:"track",runSetting:"outdoor_track"});
 const mss=row(a,"mss",29,3,{context:"track",runSetting:"outdoor_track",effortCondition:"fresh"});
 const reserveAnchor=(r,metric)=>({sport:a.sport,asOf:a.asOf,subjectKey:a.subjectKey,
   assessmentKey:"ref-demo-block",contextKey:"ref-demo-track",source:"protocol_test",
   protocolReviewed:true,maximalConfirmed:true,signalReviewed:true,freshConfirmed:true,
   effortKey:r.dependencyKey,date:r.date,value:r.value,unit:r.unit,method:r.method,metric,repeatedSprintReviewed:true});
 a.reservePair={sport:a.sport,asOf:a.asOf,pairReviewed:true,short:reserveAnchor(mss,"MSS"),long:reserveAnchor(vma,"vVO2max")};
 a.evidence=[cs,vma,mss];a.goalRunSetting="outdoor_track";a.utilizationPair=pair(a,cs,vma);a.ambition={kind:"finish_time",unit:"s",value:2400};
 a.goalRunCourse={distanceM:10000,setting:"outdoor_track",courseRef:"ref-demo-track",trackLengthM:400,distanceReviewed:true};
 a.runHistoryStatus="partial";a.runPerformances=[{...a.goalRunCourse,subjectKey:a.subjectKey,sport:"run",trace:"ref-demo-chrono",dependencyKey:"ref-demo-chrono-effort",date:"2026-12-02",origin:"existing_test_report",review:"accepted",provenanceReviewed:true,protocolReviewed:true,completed:true,timeSec:2450,unit:"s",timeConventionReviewed:true,timing:"electronic",timingReviewed:true}];
 const b=scope("run","half_marathon");b.evidence=[row(b,"critical_speed",14,1,{review:"conflict"})];
 b.goalRunCourse={distanceM:21097.5,setting:"road_course",courseRef:"ref-demo-road",distanceReviewed:true};
 b.runHistoryStatus="partial";b.runPerformances=[{...b.goalRunCourse,subjectKey:b.subjectKey,sport:"run",trace:"ref-demo-chrono-unknown",dependencyKey:"ref-demo-chrono-effort-unknown",date:null,origin:"existing_test_report",review:"pending",provenanceReviewed:true,protocolReviewed:false,completed:false,timeSec:5700,unit:"s",timeConventionReviewed:true,timing:null,timingReviewed:false}];
 b.requestedTargets=["critical_speed","vma"];b.coverage={vma:{history:"unavailable",tests:"partial"}};
 const c=scope("bike","bike_tt");c.ambition={kind:"mean_power",unit:"W",value:260};
 // Fictitious incompatible sprint report: an existing source to review, not MPP.
 c.evidence=[row(c,"mpp",720,1,{effortCondition:"post_fatigue",method:"repeated_sprint_post_fatigue_peak"}),
 row(c,"post_sprint_lactate_peak",12.3,9,{effortCondition:"fresh",sampledLactateProtocol:{durationSec:30,loadPctBodyMass:9.8,samplingIntervalSec:60,sampleSite:"fingertip",peakRule:"next_sample_not_higher"}}),
 row(c,"mpp",800,2,{effortCondition:"fresh",sprintTrialStatus:"imputed",sprintProtocol:{family:"wingate_fixed_load",durationSec:6,peakWindowSec:.1,start:"rolling",loadPctBodyMass:7.5}})];
 c.shortPowerOwnAccount={reviewed:true,subjectKey:c.subjectKey,accountId:"usr_demo"};c.shortPowerContexts=["route","trainer"].map(shortContext);
 const d=scope("bike","70.3"),cp=row(d,"critical_power",270,1,{oxygenContext:{kind:"normoxia"}}),pma=row(d,"pma",360,2,{oxygenContext:{kind:"normoxia"}});
 d.evidence=[cp,pma];d.goalOxygenContext={kind:"normoxia"};d.utilizationPair=pair(d,cp,pma);
 d.tte={...proof(d,"ref-demo-tte","2026-12-03"),kind:"observed",minutes:35,context:"fresh",continuous:true,atReference:true,stop:"planned",anchor:anchor(d,cp)};
 d.durability={...proof(d,"ref-demo-decoupling","2026-12-06"),kind:"decoupling",context:"same_sport",pct:7.2,loadRef:"ref-demo-load",
  loadDate:"2026-12-06",preloadMinutes:120,comparable:true,loadEvidence:{...proof(d,"ref-demo-load","2026-12-06"),durationMin:120,completed:true}};
 const e=scope("swim","swim_event");e.evidence=[row(e,"css",98,1,{context:"pool"})];e.ambition={kind:"finish_time",unit:"s",value:1900};
 const f=scope("run","ironman"),fcs=row(f,"critical_speed",14.4,1);f.evidence=[fcs];
 f.tte={...proof(f,"ref-demo-tte","2026-12-03"),kind:"observed",minutes:40,context:"fresh",continuous:true,atReference:true,stop:"exhaustion",
  anchor:anchor(f,fcs),realizedExposure:{distanceM:9600,durationSec:2400,trace:"ref-demo-tte"}};
 f.durability={...proof(f,"ref-demo-dur","2026-12-06"),kind:"paired",context:"post_bike",loadRef:"ref-demo-load",loadDate:"2026-12-06",preloadMinutes:120,comparable:true,
   loadEvidence:{...proof(f,"ref-demo-load","2026-12-06","bike"),durationMin:120,completed:true},
   fresh:{...proof(f,"ref-demo-fresh","2026-12-04"),condition:"fresh",metric:"mean_speed",unit:"m/s",value:5,durationSec:1200},
   fatigued:{...proof(f,"ref-demo-fatigued","2026-12-06"),condition:"fatigued",metric:"mean_speed",unit:"m/s",value:4.5,durationSec:1200}};
 return [
  {id:"run-ratio",label:"CAP · 10 km — CS/VMA et ASR descriptives",input:a},
  {id:"run-conflict",label:"CAP · Semi — preuve contestée",input:b},
  {id:"bike-short",label:"Vélo · TT — records courts",input:c},
  {id:"bike-duration",label:"Vélo · 70.3 — tenue et durabilité",input:d},
  {id:"swim-css",label:"Natation — CSS et objectif",input:e},
  {id:"run-tri",label:"CAP · Ironman — après vélo",input:f},
 ];
}

