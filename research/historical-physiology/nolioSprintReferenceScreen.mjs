// Research only. Run locally in the authorized connector context; never export the input rows.
// pages: [{index, complete, pages, rows}], details: [{index, result}] (or training object).
// Returns only aggregate availability, never a physiological label or decision.
export function auditSprintReferenceScreen(pages, details) {
  const clean = s => (typeof s === "string" ? s : (typeof s?.untrusted_text === "string" ? s.untrusted_text : "")).normalize("NFD").replace(/\p{Diacritic}/gu,"").toLowerCase();
  const term = /lactat\w*|lactiqu\w*|lactemi\w*|\bv[\s._-]*la[\s._-]*(max|peak)\b|\bmmol\b/;
  const test = /\b(?:test\w*|bilan\w*)/;
  const sprint = /\b(?:sprint\w*|anaerob\w*|glycolyti\w*)/;
  const title = r => clean(r.name);
  const fields = r => [r.name,r.description,r.debrief?.comment].map(clean).join(" ");
  const ids=new Map(), restricted=new Set(), candidates=new Set(), sensitivity=new Set(), seenDetails=new Set();
  const a={accounts:pages.length,completeAccounts:0,calendarPages:0,rows:0,duplicates:0,restrictedRows:0,eligibleRows:0,readableTitles:0,nonemptyComments:0,outsideWindow:0,accountsWithRows:0,primaryCandidates:0,candidateAccounts:0,genericTestTitles:0,genericSprintTitles:0,sensitivityTitles:0,sensitivityDetailsReceived:0,sensitivityDetailsMatched:0,sensitivityDetailRestricted:0,sensitivityLactateTerms:0,sensitivityFilesNotOpened:0,unexpectedDetails:0,sensitivityDebriefs:0};
  const candidateAccounts=new Set();
  for (const p of pages){
    a.completeAccounts+=p.complete===true; a.calendarPages+=p.pages; a.accountsWithRows+=p.rows.length>0;
    for (const r of p.rows) {
      a.rows++;
      if (ids.has(r.id)){a.duplicates++;continue}
      ids.set(r.id,{account:p.index,row:r});
      if(typeof r.date_start!=="string"||r.date_start.slice(0,10)<"2026-09-19"||r.date_start.slice(0,10)>"2026-12-17"){a.outsideWindow++;continue}
      if(r.restriction){restricted.add(r.id);a.restrictedRows++;continue}
      a.eligibleRows++;a.readableTitles+=!!title(r).trim();a.nonemptyComments+=!!clean(r.debrief?.comment).trim();
      const testTitle=test.test(title(r)), sprintTitle=/\bsprint\w*/.test(title(r));
      a.genericTestTitles+=testTitle; a.genericSprintTitles+=sprintTitle;
      if(term.test(fields(r))||(testTitle&&sprint.test(title(r)))){candidates.add(r.id);candidateAccounts.add(p.index)}
      if(testTitle||sprintTitle)sensitivity.add(r.id);
    }
  }
  a.primaryCandidates=candidates.size; a.candidateAccounts=candidateAccounts.size; a.sensitivityTitles=sensitivity.size;
  for(const d of details){
    const t=d.result?.structuredContent?.training??d.training??{};
    if(!sensitivity.has(t.id)||seenDetails.has(t.id)){a.unexpectedDetails++;continue}
    seenDetails.add(t.id);a.sensitivityDetailsReceived++;
    const orig=ids.get(t.id);
    if(orig.account!==d.index||t.date_start!==orig.row.date_start||t.sport!==orig.row.sport)continue;
    a.sensitivityDetailsMatched++;
    if(t.restriction){a.sensitivityDetailRestricted++;continue}
    a.sensitivityLactateTerms+=term.test(fields(t));a.sensitivityDebriefs+=!!clean(t.debrief?.comment).trim();a.sensitivityFilesNotOpened+=!!t.file_url;
  }
  // This audit is an availability screen only; candidate text is never a reference.
  return a;
}
