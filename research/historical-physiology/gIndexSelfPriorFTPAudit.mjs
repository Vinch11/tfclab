// Research-only reducer for two frozen prior-FTP documentary probes.
// Input: minimized local response envelope, never a proof of source authenticity.
// Actual catalogue/series selection & title filtration are the collector's responsibility.
// Positive candidates require manual protocol adjudication; no estimate is ever made here.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
const dateOK=d=>typeof d==="string"&&/^\d{4}-\d{2}-\d{2}$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d&&d>="2026-06-01"&&d<="2026-09-30";
const count=(rows,p)=>rows.filter(p).length;
export function auditPriorFTP(x){
 const r={version:"self-prior-ftp-v1",catalog:"unavailable",series:"not_read",seriesRows:null,contexts:{},calendarPages:null,calendarTotal:null,datedFTP:false,bilanHT:false,protocolAttested:false,nativeCalls:0,scientificAdmission:false,prescriptionAllowed:false,externalPayload:null};
 if(x?.catalog?.complete===true&&Array.isArray(x.catalog.rows)){
  const ftp=x.catalog.rows.filter(m=>typeof m.key==="string"&&m.key.trim().toUpperCase()==="FTP");
  if(ftp.length===0)r.catalog="absent";
  else if(ftp.length!==1||ftp[0].unit!=="W"||ftp[0].value_type!=="numeric"||ftp[0].computation!==null)r.catalog="ambiguous";
  else r.catalog="unique_native_watts";
 }
 if(r.catalog==="unique_native_watts"&&x.series){
  if(x.series.restricted===true)r.series="restricted";
  else if(x.series.complete!==true||!Array.isArray(x.series.rows))r.series="unavailable";
  else {
   r.seriesRows=x.series.rows.length;
   // This reducer is deliberately negative-only: no positive claim from an unverified declaration.
   r.series=r.seriesRows===0?"empty":"requires_source_adjudication";
  }
 }
 const c=x?.calendar;
 if(c?.complete!==true||!Array.isArray(c.rows)||!Number.isInteger(c.pages)||c.pages<4||!Number.isInteger(c.total)||c.total<c.rows.length)return r;
 r.calendarPages=c.pages;r.calendarTotal=c.total;
 const consistent=c.rows.every(a=>a.owner==="self"&&dateOK(a.date)&&typeof a.ref==="string"&&a.ref.length>0&&a.hasSource===true&&["route","trainer"].includes(a.context)&&typeof a.restricted==="boolean"&&typeof a.titleReadable==="boolean"&&(a.restricted?a.titleCandidate===null:typeof a.titleCandidate==="boolean"));
 if(!consistent||new Set(c.rows.map(a=>a.ref)).size!==c.rows.length){r.calendar="conflict";return r}
 for(const kind of ["route","trainer"]){
  const rows=c.rows.filter(a=>a.context===kind), restricted=count(rows,a=>a.restricted),unreadable=count(rows,a=>!a.restricted&&!a.titleReadable), candidates=count(rows,a=>!a.restricted&&a.titleReadable&&a.titleCandidate===true);
  r.contexts[kind]={rows:rows.length,restricted,unreadable,candidates,state:restricted||unreadable?"incomplete":candidates?"requires_source_adjudication":"no_matching_title"};
 }
 // A visible title is not a validated result, and any restriction precludes claiming full coverage.
 r.bilanHT=r.contexts.trainer.state==="requires_source_adjudication";
 return r;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 try{process.stdout.write(JSON.stringify(auditPriorFTP(JSON.parse(readFileSync(0,"utf8"))))+"\n")}
 catch{process.stderr.write("Invalid minimized input; no result.\n");process.exitCode=1}
}

