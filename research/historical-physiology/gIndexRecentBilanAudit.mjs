/** Research only, new non-overlapping window; no I/O. No raw fields in aggregate. */
export const WINDOW=Object.freeze({from:"2026-12-18",to:"2026-12-27"});
const plain=x=>typeof x==="string"?x:typeof x?.untrusted_text==="string"?x.untrusted_text:"";
const normal=x=>plain(x).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase().replace(/(30|60|300)\s+(?:s|sec|secondes?)\b/g,"$1s").replace(/[^a-z0-9]+/g," ").trim();
const test=/\b(?:test(?:ing|s)?|bilan(?:s)?|assessment|evaluation)\b/;
const anchor=/\b(?:vma|mas|ftp|pma|map|seuil|threshold|sprint|glycolytique|vlamax|30s|60s|300s)\b/;
export function isBilanTitle(name){
 const n=normal(name);
 return (test.test(n)&&anchor.test(n))||/\b(?:bike day|run day|jour test|journee test|tfcl test)\b/.test(n)||/^(?:test|testing|bilan)$/.test(n);
}
export function inWindow(d){return typeof d==="string"&&/^\d{4}-\d{2}-\d{2}(?:$|T| )/.test(d)&&d.slice(0,10)>=WINDOW.from&&d.slice(0,10)<=WINDOW.to;}
export function selectRecent(pages){
 if(!Array.isArray(pages)||pages.length!==5||new Set(pages.map(p=>p.index)).size!==5)throw Error("frozen sample");
 const seen=new Set(),candidates=[],stats={accounts:5,completeAccounts:0,calendarPages:0,rows:0,restricted:0,duplicates:0,outsideWindow:0,readableTitles:0,matchedTitles:0,accountsWithRows:0};
 for(const p of pages){
  if(!Array.isArray(p.rows)||!Number.isInteger(p.pages)||p.pages<0)throw Error("invalid page");
  stats.calendarPages+=p.pages;stats.completeAccounts+=p.complete===true;stats.accountsWithRows+=p.rows.length>0;
  for(const r of p.rows){
   stats.rows++;
   if(typeof r?.id!=="string"||seen.has(r.id)){stats.duplicates++;continue}
   seen.add(r.id);
   if(!inWindow(r.date_start)){stats.outsideWindow++;continue}
   if(r.restriction){stats.restricted++;continue}
   stats.readableTitles+=!!plain(r.name).trim();
   if(isBilanTitle(r.name)){stats.matchedTitles++;candidates.push({index:p.index,id:r.id,date:r.date_start,sport:r.sport})}
  }
 }
 return {stats,candidates};
}
export function summarizeRecent(pages,details){
 const {stats,candidates}=selectRecent(pages);
 const expected=new Map(candidates.map(a=>[a.id,a])),seen=new Set(),accounts=new Set();
 const counts={candidateAccounts:new Set(candidates.map(x=>x.index)).size,nonBikeRunOrUnknown:0,detailsAttempted:0,detailsMatched:0,detailsUnavailable:0,detailsConflict:0,lapsRestricted:0,documentedNumericBySport:{cap:0,velo:0},strictCompleteBySport:{cap:0,velo:0}};
 // Only adjudicate after source has been inspected locally. A positive proof requires separate
 // evidence record, not a convenient boolean or a title/lap. This availability reducer
 // never returns an admissible dossier from declarations.
 for(const d of details){
  if(!expected.has(d.id)||seen.has(d.id))throw Error("unexpected detail");
  seen.add(d.id);const c=expected.get(d.id);
  if(d.sportEligible===false){counts.nonBikeRunOrUnknown++;continue;}
  counts.detailsAttempted++;
  const t=d.training;
  if(!t||t.restriction){counts.detailsUnavailable++;continue}
  if(d.index!==c.index||t.id!==c.id||t.date_start!==c.date||t.sport!==c.sport||d.ownershipMatched!==true){counts.detailsConflict++;continue}
  counts.detailsMatched++;counts.lapsRestricted+=!!t.laps_restriction;
  accounts.add(c.index);
 }
 return {...stats,...counts,matchedDetailAccounts:accounts.size,incompleteCandidateDisposition:candidates.length-seen.size,scientificAdmission:false,diagnosticAllowed:false};
}
