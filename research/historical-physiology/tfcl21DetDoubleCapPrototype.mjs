// Research-only R23b: execute one isolated candidate in a temporary process.
// Usage: node tfcl21DetDoubleCapPrototype.mjs <repo root> <path to R23 runner>
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
const root=path.resolve(process.argv[2]??'.');
let runner=fs.readFileSync(process.argv[3]??path.join(import.meta.dirname,'tfcl21DetRaceCalendarAudit.mjs'),'utf8');
if(createHash('sha256').update(runner).digest('hex')!=='f2e144591343169e1cc758bbcfbdc01a200ef41660021c4185f771d0ec7c800d')throw Error('wrong native runner');
const once=(text,old,next)=>{if(text.split(old).length!==2)throw Error('anchor missing or repeated: '+old);return text.replace(old,()=>next)};
const patches=[
 ['sessionsPerWeek:$e,maxSessionsPerDay:i.maxSessionsPerDay,bannedSports:je','sessionsPerWeek:$e,maxSessionsPerDay:i.maxSessionsPerDay,maxDoubleDaysPerWeek:i.maxDoubleDaysPerWeek,bannedSports:je'],
 ['return Number.isInteger(a.maxSessionsPerDay)&&a.maxSessionsPerDay>0','if(Number.isInteger(a.maxDoubleDaysPerWeek)&&a.maxDoubleDaysPerWeek>=0)u={...u,quota:{...u.quota,maxDoubleDaysPerWeek:a.maxDoubleDaysPerWeek}};return Number.isInteger(a.maxSessionsPerDay)&&a.maxSessionsPerDay>0'],
 ['d(k).slots.length<e.maxSessionsPerDay&&!d(k).isRest&&','d(k).slots.length<e.maxSessionsPerDay&&!d(k).isRest&&!(d(k).slots.length===1&&e.maxDoubleDaysPerWeek!==void 0&&l.filter(z=>z.slots.length>=2).length>=e.maxDoubleDaysPerWeek)&&'],
 ['p.isRest||f.length>=i.maxSessionsPerDay||f.some(_=>_.sport===m)','p.isRest||f.length>=i.maxSessionsPerDay||f.length===1&&i.maxDoubleDaysPerWeek!==void 0&&t.filter(z=>z.slots.length>=2).length>=i.maxDoubleDaysPerWeek||f.some(_=>_.sport===m)']
];
runner=once(runner,"let code=bytes.toString('utf8');","let code=bytes.toString('utf8');\n if(trace)for(const [old,next] of "+JSON.stringify(patches)+"){if(code.split(old).length!==2)throw Error('patch anchor not unique');code=code.replace(old,()=>next)}");
runner=once(runner,"const ans=await send({action:'generate',input:structuredClone(input)}),probe=await instrumented({action:'generate',input:structuredClone(input)});","const probe=await instrumented({action:'generate',input:structuredClone(input)}),ans=probe;");
runner=once(runner,"const match=eq(ans,probe);","const match=null; // no native equivalence claimed for modified copy");
runner=once(runner,"v=await send({action:'preview',plan,scope:{kind:'all'}});","v={ok:false,error:'research prototype: no preview/export'};");
runner=once(runner,"{version:expected.version,rows}","{version:'R23b isolated modified copy; not authenticated stable',rows}");
const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tfcl-r23b-'));
try{const file=path.join(dir,'candidate.mjs');fs.writeFileSync(file,runner);const proc=spawnSync(process.execPath,[file,root],{stdio:'inherit'});if(proc.error)throw proc.error;process.exitCode=proc.status??2;}finally{fs.rmSync(dir,{recursive:true,force:true})}
