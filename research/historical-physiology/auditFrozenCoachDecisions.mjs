// Offline evaluation on evidence already checked by a reviewer. No persistence,
// identity resolution, authentication, deployment or application dependencies.
const present = x => typeof x === "string" && x.trim().length > 0;
const finite = Number.isFinite;
function instant(value) {
  if (!present(value) || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{3})?Z$/.test(value)) return NaN;
  const n = Date.parse(value);
  return finite(n) && new Date(n).toISOString() === (value.includes(".") ? value : value.slice(0, -1) + ".000Z") ? n : NaN;
}
export function auditDecisions(frozen, reviews, outcomes) {
  const result = { frozen: frozen.length, abstained: 0, invalid: 0, pendingReview: 0,
    rankComparable: 0, rankAgree: 0, pendingOutcome: 0, outcomeComparable: 0, withinCriterion: 0 };
  const idCounts = new Map();
  for (const f of frozen) idCounts.set(f.id, (idCounts.get(f.id) ?? 0) + 1);
  function unique(rows, f) {
    const linked = rows.filter(r => r.baselineId === f.id);
    if (linked.length !== 1) return null;
    const r = linked[0];
    return r.subject === f.subject && r.sport === f.sport && r.version === f.version &&
      r.objective === f.objective && present(r.evidenceRef) && r.evidenceRef !== f.evidenceRef ? r : null;
  }
  for (const f of frozen) {
    const cutoff = instant(f.cutoff);
    const sealed = instant(f.sealedAt);
    if (idCounts.get(f.id) !== 1 || ![f.id, f.subject, f.sport, f.objective, f.version,
      f.evidenceRef, f.developer].every(present) || !(cutoff <= sealed) ||
      !["rank", "abstain"].includes(f.action)) { result.invalid++; continue; }
    if (f.action === "abstain") { result.abstained++; continue; }
    if (!present(f.firstPriority)) { result.invalid++; continue; }
    const r = unique(reviews, f);
    const o = unique(outcomes, f);
    const hasLinkedOutcome = outcomes.some(item => item.baselineId === f.id);
    // Reference reviewers have the same information cutoff. Both the decision
    // and independent reference precede disclosure and observed follow-up.
    const refSealed = instant(r?.sealedAt);
    const disclosure = instant(r?.disclosedAt);
    if (r && present(r.reviewer) && r.reviewer !== f.developer && present(r.firstPriority) &&
        instant(r.cutoff) === cutoff && cutoff <= refSealed && refSealed < disclosure &&
        sealed < disclosure && (!hasLinkedOutcome || (o && r.evidenceRef !== o.evidenceRef &&
          refSealed < instant(o.performedAt) && sealed < instant(o.performedAt)))) {
      result.rankComparable++;
      if (r.firstPriority === f.firstPriority) result.rankAgree++;
    } else result.pendingReview++;
    const c = f.criterion;
    if (o && c && present(c.metric) && present(c.unit) && present(c.protocol) &&
        c.metric === o.metric && c.unit === o.unit && c.protocol === o.protocol &&
        [c.lower, c.upper, o.value].every(finite) && c.lower <= c.upper &&
        sealed < instant(o.performedAt) && instant(o.performedAt) <= instant(o.recordedAt)) {
      result.outcomeComparable++;
      if (c.lower <= o.value && o.value <= c.upper) result.withinCriterion++;
    } else result.pendingOutcome++;
  }
  return result;
}
