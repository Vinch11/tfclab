// Summarize read-only responses from list_metrics; return only counts.
// This is a feasibility screen of catalogue definitions, never a label.
export function screenCatalogues(responses) {
  const field = v => typeof v === "string" ? v : v?.untrusted_text;
  const clean = v => String(field(v) ?? "").normalize("NFKD").replace(/\p{M}/gu,"")
    .toLowerCase().replace(/[^a-z0-9]/g,"");
  const groups = { accounts:responses.length, complete:0, incomplete:0, definitions:0,
    candidates:0, accountsWithCandidates:0, computedCandidates:0 };
  for (const response of responses) {
    const page=response?.data;
    if (response?.ok !== true || page?.has_more !== false || !Array.isArray(page.data) ||
        page.data.some(m => typeof field(m?.key) !== "string" || (m.unit != null && typeof field(m.unit) !== "string"))) {
      groups.incomplete++;
      continue;
    }
    groups.complete++;
    groups.definitions+=page.data.length;
    const matches=page.data.filter(m => /lactat|lactem|vlamax|vlapeak|mmol/.test(clean(m.key)+" "+clean(m.unit)));
    groups.candidates+=matches.length;
    groups.accountsWithCandidates+=Number(matches.length>0);
    groups.computedCandidates+=matches.filter(m=>m.computation!=null).length;
  }
  return groups;
}
