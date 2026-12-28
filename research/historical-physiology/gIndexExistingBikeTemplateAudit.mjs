/** Research only: aggregate a documented Bike Day template, not an actual workout. */
const plain=x=>typeof x==="string"?x:typeof x?.untrusted_text==="string"?x.untrusted_text:"";
const normal=x=>plain(x).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
const windows=[5,10,30,60,300];
export function auditBikeTemplate(frame){
 if(!frame||frame.scope!=="perso"||frame.has_structured_workout!==true||!Array.isArray(frame.workout))throw Error("not a personal structured model");
 const groups=Object.fromEntries(windows.map(w=>[w,{maximalMeanRequested:0,maximalNoMeanInstruction:0,nonMaximalWork:0,rest:0,other:0}]));
 let expanded=0,maximal=0,repeatNodes=0,unknown=0;
 const comments=[];
 function visit(nodes,multiple,depth){
  if(depth>10||!Array.isArray(nodes))throw Error("unsupported structure");
  for(const n of nodes){
   const kind=plain(n.kind);
   if(kind==="repeat"){
    if(!Number.isInteger(n.times)||n.times<1||n.times>100)throw Error("invalid repeat");
    repeatNodes++;visit(n.steps,multiple*n.times,depth+1);continue;
   }
   if(kind!=="step"||!n.duration||plain(n.duration.unit)!=="s"||!Number.isFinite(n.duration.value)||n.duration.value<=0){unknown++;continue;}
   expanded+=multiple;
   const i=plain(n.intensity),x=normal(n.comment);
   comments.push(x);
   if(i==="max_effort")maximal+=multiple;
   const g=groups[n.duration.value];
   if(!g)continue;
   if(i==="max_effort"){
    const documented=/noter\s+(?:la\s+)?puissance\s+(?:pic\s+et\s+)?moyenne/.test(x);
    g[documented?"maximalMeanRequested":"maximalNoMeanInstruction"]+=multiple;
   }else if(i==="rest")g.rest+=multiple;
   else if(i==="work")g.nonMaximalWork+=multiple;
   else g.other+=multiple;
  }
 }
 visit(frame.workout,1,0);
 const words=[frame.name,frame.description,frame.summary].map(normal).concat(comments).join("\n");
 const ftpMention=/\bftp\b|functional threshold power/.test(words);
 const cpMention=/\bcp\b|critical power|puissance critique/.test(words);
 const optionalSprint=/sprints?.{0,80}(si tu es frais|facultatif|optionnel)|facultatif.{0,80}sprint/s.test(words);
 const coverage=w=>{
  const g=groups[w];
  if(unknown)return "indeterminate";
  if(g.maximalMeanRequested>0)return "A";
  if(g.maximalNoMeanInstruction+g.nonMaximalWork+g.rest+g.other>0)return "B";
  return "C";
 };
 return {version:"bike-template-native-coverage-v1",topNodes:frame.workout.length,repeatNodes,expandedSteps:expanded,maximalSteps:maximal,unknownNodes:unknown,durations:groups,ftpMention,cpMention,optionalSprint,
  plannedCoverage:{ftp:unknown||ftpMention?"indeterminate":"C",p30s_w:coverage(30),p60s_w:coverage(60),map5min_w:coverage(300),pmax_5s:coverage(5)},numericAdjudication:null,scientificAdmission:false,diagnosticAllowed:false};
}
