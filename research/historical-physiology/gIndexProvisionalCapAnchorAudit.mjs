/** Isolated CAP anchor provenance audit. No IO, no native estimate. */
const label=x=>typeof x==="string"?x:x?.untrusted_text;
const norm=x=>(label(x)??"").normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/[_-]+/g," ").replace(/\s+/g," ").trim();
const KEY={vma:new Set(["vma","aerobicspeed","aerobic speed","vitesse maximale aerobie","vma cap","vma course a pied"]),
 threshold:new Set(["allure seuil","allure au seuil","allure seuil cap","allure seuil course a pied","allure seuil anaerobie","running threshold pace","threshold pace","pace threshold","pace threshold sec per km","seuil cap"])};
const generic=new Set(["seuil","seuil anaerobie","threshold","seuil lactique","lactate threshold"]);
const unitOK=(kind,u)=>kind==="vma"?["km/h","m/s"].includes(label(u)):label(u)==="s/km";
const date=x=>typeof x==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;
const validWindow=x=>date(x)&&x>="2026-09-19"&&x<="2026-12-17";
const pos=x=>typeof x==="number"&&Number.isFinite(x)&&x>0;
const available=x=>date(x)&&x<"2026-12-18";

export function selectCapAnchor(kind, catalogs){
 if(!Object.hasOwn(KEY,kind)||!Array.isArray(catalogs)||catalogs.length!==4||catalogs.some(c=>c?.ok!==true||c.has_more!==false||!Array.isArray(c.data)))return {state:"unavailable"};
 const map=new Map();
 for(const c of catalogs)for(const m of c.data){
   const key=norm(m?.key);if(!KEY[kind].has(key)&&!(kind==="threshold"&&generic.has(key)))continue;
   if(typeof m?.id!=="string"||!m.id)return {state:"ambiguous_definition"};
   const sig=JSON.stringify([key,label(m.unit),m.value_type,m.computation??null]);
   if(map.has(m.id)&&map.get(m.id).sig!==sig)return {state:"ambiguous_definition"};
   map.set(m.id,{m,key,sig});
 }
 const exact=[...map.values()].filter(x=>KEY[kind].has(x.key));
 if(!exact.length)return {state:map.size?"ambiguous_definition":"catalog_absent"};
 if(exact.length!==1)return {state:"ambiguous_definition"};
 const m=exact[0].m;
 if(m.computation!=null||m.value_type!=="numeric"||!unitOK(kind,m.unit))return {state:"ambiguous_definition"};
 return {state:"ready",metric:{id:m.id,unit:label(m.unit)}};
}
export function assessCapAnchor(kind, selection, response, account){
 if(selection?.state!=="ready")return {state:selection?.state??"unavailable"};
 const metric=selection.metric;
 if(response?.ok!==true||response.has_more!==false||!Array.isArray(response.data))return {state:"unavailable"};
 if(response.restriction||response.data.some(x=>x?.restriction))return {state:"restricted"};
 if(!response.data.length)return {state:"empty"};
 if(response.data.some(x=>!validWindow(x?.date_start)||x.user!==account||x.item!==metric.id||label(x.unit)!==metric.unit||!pos(x.value)))return {state:"conflict"};
 const latest=response.data.reduce((d,x)=>x.date_start>d?x.date_start:d,"");
 const rows=response.data.filter(x=>x.date_start===latest);
 if(new Set(rows.map(x=>x.value)).size!==1)return {state:"conflict"};
 const protocols=kind==="vma"?"vma_test":"running_threshold_pace";
 const explicit=rows.every(r=>label(r.protocol)===protocols&&label(r.sport)==="run"&&validWindow(r.observed_date)&&r.observed_date===r.date_start&&available(r.available_date)&&r.available_date>=r.observed_date&&typeof label(r.source)==="string"&&label(r.source).trim()!=="");
 const sources=new Set(rows.map(r=>label(r.source)));
 const raw=rows[0].value;
 return {state:"dated",value:kind==="vma"&&metric.unit==="m/s"?raw*3.6:raw,explicit:explicit&&sources.size===1,source:explicit&&sources.size===1?label(rows[0].source):null};
}
export function aggregateCapAnchors(input){
 if(!Array.isArray(input)||input.length!==5||new Set(input.map(x=>x?.account)).size!==5)throw Error("frozen sample must be five distinct accounts");
 const results={accounts:5,vma:{},threshold:{},datedPairs:0,strictPairs:0,invertedPairs:0,pairWithoutProtocol:0,primary:false,half:false,nativeCalls:0};
 for(const x of input){
   const a=assessCapAnchor("vma",selectCapAnchor("vma",x.catalogs),x.responses?.vma,x.account);
   const b=assessCapAnchor("threshold",selectCapAnchor("threshold",x.catalogs),x.responses?.threshold,x.account);
   results.vma[a.state]=(results.vma[a.state]??0)+1;results.threshold[b.state]=(results.threshold[b.state]??0)+1;
   if(a.state!=="dated"||b.state!=="dated")continue;
   results.datedPairs++;
   if(3600/b.value>a.value)results.invertedPairs++;
   if(a.explicit&&b.explicit&&a.source!==b.source&&3600/b.value<=a.value)results.strictPairs++;
   else if(!a.explicit||!b.explicit||a.source===b.source)results.pairWithoutProtocol++;
 }
 results.primary=results.datedPairs>=1;results.half=results.datedPairs>=3;
 return results;
}
