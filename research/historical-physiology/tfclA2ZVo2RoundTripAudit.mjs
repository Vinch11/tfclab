import {readFileSync,writeFileSync,mkdtempSync,rmSync} from 'node:fs';
import {resolve,join,basename} from 'node:path';import {tmpdir} from 'node:os';import {pathToFileURL} from 'node:url';import {createHash} from 'node:crypto';import {stripTypeScriptTypes} from 'node:module';import assert from 'node:assert/strict';
const manifest={
  "src/components/SnapshotManager.tsx": "11868aca05e765c79e26140b8667d5e699305c3c",
  "src/lib/snapshotTestDays.ts": "a4ef84efcb86c43534e12c63ecec5e8e8d96e386",
  "src/lib/zones/thresholdOrigin.ts": "138c0a38b49f9f0f54bec5b959569a3f58f484ae",
  "src/lib/diagnostic/daySnapshot.ts": "a5031fe057896f07779f7ab33d0e8c0dc0c60122",
  "src/lib/referenceSnapshot.ts": "06fa8d02afcdc2329056b6ee8ac756c7153db0cc",
  "src/lib/criticalMetrics.ts": "5477f51096e15dbf0fd33253c12e1e1546d9332d",
  "src/lib/criticalEfforts.ts": "8f58cfd7885feefedd52aa259ac56aa6b0edb2b9",
  "src/lib/nolioV2Records.ts": "fa8bd8eb5f38edc1b5c1188b2c6e8a7288a4c5a0"
};
const root=resolve(process.argv[2]??'.'),src={};for(const [p,sha] of Object.entries(manifest)){const b=readFileSync(resolve(root,p));assert.equal(createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex'),sha,p);src[basename(p).replace(/\.tsx?$/,'')]=b.toString();}
const L=(n,a,b=a)=>src[n].split('\n').slice(a-1,b).join('\n');
const tmp=mkdtempSync(join(tmpdir(),'tfcl-a2z17bis-'));
const write=(n,s)=>writeFileSync(join(tmp,n+'.mjs'),stripTypeScriptTypes(s,{mode:'transform'}).replace(/\bfrom\s+(['"])([^'"]+)\1/g,(m,q,p)=>'from "./'+basename(p).replace(/\.(mjs|ts)$/,'')+'.mjs"'));
for(const n of ['referenceSnapshot','criticalEfforts','criticalMetrics','nolioV2Records','daySnapshot','thresholdOrigin'])write(n,src[n]);write('snapshotVo2',L('snapshotTestDays',62,101));
write('form',`
import {readVo2max,writeVo2max as nativeWriter} from './snapshotVo2.mjs';
import {withThresholdOrigin} from './thresholdOrigin.mjs';
export function edit(s,changes,candidate){
 const editingSnapshot=s;
 const formData={date:s.date,ftp_origin:'test_20min',pace_threshold_origin:'test_20min',vma_origin:'vma_test',
 ${L('SnapshotManager',253,254)}
 ...changes};
 const parseNum=v=>v===''?null:Number(v);
 const writeVo2max=(fieldSources,value,origin,date)=>{
  const prior=readVo2max(editingSnapshot);
  if(candidate&&prior.value!=null&&value===prior.value&&(origin||null)===prior.origin){
   return {vo2max:editingSnapshot.vo2max??null,field_sources:fieldSources};
  }
  return nativeWriter(fieldSources,value,origin,date);
 };
 ${L('SnapshotManager',446,450)}
 return {...editingSnapshot,vo2max,field_sources:vo2.field_sources};
}
`);
const M=await import(pathToFileURL(join(tmp,'form.mjs')).href),V=await import(pathToFileURL(join(tmp,'snapshotVo2.mjs')).href),D=await import(pathToFileURL(join(tmp,'daySnapshot.mjs')).href);
const day='2026-12-29',prior='2026-12-15';
const make=(kind)=>{
 let s={date:day,vo2max:null,field_sources:{arbitrary:{note:'keep'},ftp:{source:'test_20min'},pace_threshold_sec_per_km:{source:'test_20min'},vma:{source:'vma_test'}}};
 if(kind==='watch')return {...s,...V.writeVo2max(s.field_sources,48,'watch',prior)};
 const [value,source,protocol,sport]={
 lab:[60,'lab','synthetic gas','bike'],entered:[57,'entered','synthetic entered','run'],cap:[42,'estimated','Estimation TFCL (3,5 × VMA, Track Day)','run'],bike:[44,'estimated','Estimation TFCL vélo (10,8 × P5min / masse + 7, Bike Day)','bike'],unknown:[52,null,'synthetic unspecified',null]}[kind];
 return {...s,vo2max:value,field_sources:{...s.field_sources,vo2max:{...(source?{source}:{}),protocol,...(sport?{sport}:{}),testDate:prior}}};
};
const cases=['lab','entered','cap','bike','watch','unknown'].map(kind=>({kind,change:{},unchanged:true}));
cases.push({kind:'lab',change:{vo2max:'61'},expected:61,origin:'lab'},{kind:'bike',change:{vo2max:'50',vo2max_origin:'lab'},expected:50,origin:'lab'},{kind:'watch',change:{vo2max:'49'},expected:49,origin:'watch'},{kind:'lab',change:{vo2max:''},expected:null,origin:null});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function run(candidate){return cases.map(c=>{
 const before=make(c.kind),frozen=JSON.stringify(before),after=M.edit(before,c.change,candidate),read=V.readVo2max(after),old=V.readVo2max(before);
 const expected=c.unchanged?old:{value:c.expected,origin:c.origin};
 const expMeta=c.unchanged?before.field_sources.vo2max??null:c.origin==='lab'?{source:'lab',protocol:'Laboratoire (mesure des gaz)'}:null;
 const expWatch=c.unchanged?before.field_sources.vo2max_watch??null:c.origin==='watch'?{...before.field_sources.vo2max_watch,value:49,date:day}:null;
 const expectedDate=c.unchanged?D.testDateOf(before,'vo2max'):day;
 const check={value:read.value===expected.value,origin:read.origin===expected.origin,column:after.vo2max===(expected.origin==='watch'?null:expected.value),meta:eq(after.field_sources.vo2max??null,expMeta),watch:eq(after.field_sources.vo2max_watch??null,expWatch),date:D.testDateOf(after,'vo2max')===expectedDate,other:eq(after.field_sources.arbitrary,before.field_sources.arbitrary),unchanged:JSON.stringify(before)===frozen};
 return {case:c,expected:{...expected,meta:expMeta,watch:expWatch,date:expectedDate},actual:{...read,meta:after.field_sources.vo2max??null,watch:after.field_sources.vo2max_watch??null,date:D.testDateOf(after,'vo2max')},check};
});}
try{console.log(JSON.stringify({native:run(false),candidate:run(true)},null,2));}finally{rmSync(tmp,{recursive:true,force:true});}
