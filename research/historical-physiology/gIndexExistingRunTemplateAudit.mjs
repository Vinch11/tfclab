/** Research-only documentary reducer: selected CAP model definitions, never realized efforts.
 * No positive physiological inference; novel evidence requires manual adjudication.
 */
const plain=x=>typeof x==="string"?x:typeof x?.untrusted_text==="string"?x.untrusted_text:"";
const normal=x=>plain(x).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().trim().replace(/\s+/g," ");
const groups=["J2 CS","CS Express"];
const family=t=>{
 const n=normal(t).replace(/^(?:(?:tfcl|test|bilan)\s*[-:–]?\s*)+/,"");
 return /^j2 cs\b/.test(n)?groups[0]:/^cs express\b/.test(n)?groups[1]:null;
};
function row(r){
 if(!r||r.idMatch!==true||r.nameMatch!==true||r.sportMatch!==true||r.scope!=="perso"||!Array.isArray(r.workout)||!groups.includes(r.group)||family(r.name)!==r.group)throw Error("unverified selected model");
 const counts={topNodes:r.workout.length,repeatNodes:0,expandedSteps:0,unknownNodes:0,maximalDistance:0,maximalTime:0,exact15sMax:0,exact360sMax:0};
 const comments=[];
 function visit(nodes,multiple,depth){
  if(!Array.isArray(nodes)||depth>10||multiple>10000)throw Error("unsupported structure");
  for(const n of nodes){
   if(!n||typeof n!=="object")throw Error("invalid node");
   if(plain(n.kind)==="repeat"){
    if(!Number.isInteger(n.times)||n.times<1||n.times>100)throw Error("invalid repeat");
    counts.repeatNodes++;visit(n.steps,multiple*n.times,depth+1);continue;
   }
   const t=n.duration,d=n.distance;
   const validTime=plain(t?.unit)==="s"&&Number.isFinite(t?.value)&&t.value>0;
   const validDist=["m","km"].includes(plain(d?.unit))&&Number.isFinite(d?.value)&&d.value>0;
   if(plain(n.kind)!=="step"||Number(validTime)+Number(validDist)!==1){counts.unknownNodes++;continue;}
   counts.expandedSteps+=multiple;comments.push(normal(n.comment));
   if(plain(n.intensity)!=="max_effort")continue;
   if(validDist)counts.maximalDistance+=multiple;
   else{
    counts.maximalTime+=multiple;
    if(t.value===15)counts.exact15sMax+=multiple;
    if(t.value===360)counts.exact360sMax+=multiple;
   }
  }
 }
 visit(r.workout,1,0);
 const words=[r.name,r.description,r.summary].map(normal).concat(comments).join("\n");
 const vmaMention=/\bvma\b|\bmas\b|vitesse maximale aerobie|vitesse a vo2max/.test(words);
 const thresholdMention=/seuil|threshold/.test(words);
 const csMention=/\bcs\b|vitesse critique/.test(words);
 const priorSprint=/apres les sprints/.test(words);
 const exact15Mention=/\b15\s*(?:s|sec|secondes)\b/.test(words);
 // Lack of marker is a documentary result restricted to the reviewed family.
 // Any positive test marker or unknown structure requires manual review, never automatic A.
 const coverage=counts.unknownNodes?{vma:"review_required",threshold:"review_required",sprint15:"review_required"}:{
  vma:vmaMention||counts.exact360sMax?"review_required":"C",
  threshold:thresholdMention?"review_required":csMention?"B":"C",
  sprint15:exact15Mention||counts.exact15sMax?"review_required":priorSprint?"B":"C"
 };
 return {group:r.group,counts,vmaMention,thresholdMention,csMention,priorSprint,exact15Mention,coverage};
}
export function auditRunTemplates(records){
 if(!Array.isArray(records)||!records.length)throw Error("no evaluable models");
 const rr=records.map(row),out={version:"cap-cs-template-native-coverage-v1",models:rr.length,groups:{}};
 for(const group of groups){
  const g=rr.filter(r=>r.group===group);
  const a={models:g.length,counts:{},markers:{},coverage:{}};
  for(const k of Object.keys(rr[0].counts))a.counts[k]=g.reduce((n,r)=>n+r.counts[k],0);
  for(const k of ["vmaMention","thresholdMention","csMention","priorSprint","exact15Mention"])a.markers[k]=g.filter(r=>r[k]).length;
  for(const k of ["vma","threshold","sprint15"])a.coverage[k]=Object.fromEntries(["A","B","C","review_required"].map(z=>[z,g.filter(r=>r.coverage[k]===z).length]));
  out.groups[group]=a;
 }
 return {...out,completeNativePacketsDemonstrated:0,numericAdjudication:null,scientificAdmission:false,diagnosticAllowed:false};
}
