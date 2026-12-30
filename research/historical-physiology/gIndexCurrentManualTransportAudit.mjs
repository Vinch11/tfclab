/** Research-only aggregate checker for a single authorized, minimized current consultation.
 * Input from a verified read-only collector via stdin. Never emits the individual projection or native IDs.
 * Does not authenticate source or retrieval date; the caller checks the live source linkage and scope.
 */
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { reviewCurrentGIndexHistoryCase } from "./gIndexProvisionalHistoryReview.mjs";
import { projectGIndexHistoryReview } from "./signatureCoachPresentation.mjs";

const fields = ["value", "unit", "date", "source"];
let input;
try { input = JSON.parse(readFileSync(0, "utf8")); }
catch { throw Error("Invalid local consultation JSON"); }
const first = reviewCurrentGIndexHistoryCase(input);
const projection = projectGIndexHistoryReview(first);
assert.ok(isDeepStrictEqual(first, reviewCurrentGIndexHistoryCase(input)), "Divergent repeated review");
assert.ok(isDeepStrictEqual(projection, projectGIndexHistoryReview(reviewCurrentGIndexHistoryCase(input))), "Divergent repeated projection");
const cli = spawnSync(process.execPath, [
  fileURLToPath(new URL("./gIndexProvisionalHistoryAudit.mjs", import.meta.url)), "--current-manual-case"
], { input: JSON.stringify(input), encoding: "utf8" });
assert.equal(cli.status, 0, "Protected individual CLI did not succeed");
let cliProjection;
try { cliProjection=JSON.parse(cli.stdout); }
catch { throw Error("Invalid protected CLI output"); }
assert.ok(isDeepStrictEqual(cliProjection,projection), "CLI differs from shared projection");
assert.equal(projection.manualReviewOnly,true);
assert.equal(projection.prescriptionAllowed,false);
assert.equal(projection.externalPayload,null);
assert.equal(projection.profile,"Indéterminé");
assert.equal(projection.objectiveFit,"Non évaluée");
assert.equal(first.scientificAdmission,false);
assert.equal(first.score,null);
assert.equal(first.rank,null);
assert.equal(first.goalFit,null);
assert.ok(!/trn_|usr_|spt_|"score"|"rank"/.test(JSON.stringify(projection)), "Unexpected identifiers or fields");
assert.equal(projection.consultation.dateFrom,input.dateFrom);
assert.equal(projection.consultation.dateTo,input.dateTo);
assert.equal(projection.consultation.declaredReviewDate,input.reviewDate);
const stats = {cells:0,expectedLinked:0,observations:0,exact:0,unsourcedValues:0,states:{},comparisonsAvailable:0};
const contextStats = {};
const responseContextCount = new Map();
for (const c of input.dossier.contexts) for (const r of c.response?.data ?? []) {
  if(typeof r?.training_id !== "string") continue;
  const set = responseContextCount.get(r.training_id) ?? new Set();
  set.add(c.context); responseContextCount.set(r.training_id,set);
}
for (const [i,c] of first.contexts.entries()) {
  const local = {cells:0,expectedLinked:0,observations:0,states:{}};
  const source = input.dossier.contexts[i];
  assert.equal(c.context,source.context);
  const seen = new Set();
  let plausibleComplete = source.scope === "ready" && source.response?.ok === true &&
    source.response?.has_more === false && !source.response.restriction &&
    Array.isArray(source.response.data) && source.response.data.every(r=>r &&
      c.cells.some(cell=>cell.durationSec===r.inner_val) && source.catalogWindows?.includes(r.inner_val) &&
      responseContextCount.get(r.training_id)?.size===1);
  // This checker never certifies a positive source unless the exact candidate joins both independent
  // retrieval surfaces (same service, not an independent physiological measurement).
  for (const [j,cell] of c.cells.entries()) {
    const rendered = projection.rows[i].cells[j];
    assert.equal(rendered.durationSec,cell.durationSec);
    assert.equal(rendered.state,cell.state);
    local.cells++; stats.cells++;
    local.states[cell.state]=(local.states[cell.state]??0)+1;
    stats.states[cell.state]=(stats.states[cell.state]??0)+1;
    const rs=source.response?.data?.filter(r=>r?.inner_val===cell.durationSec) ?? [];
    const r=rs[0];
    const expectedUnit=c.sport==="bike"?"W":"s/km";
    const expectedCat=c.sport==="bike"?"ppr":"par";
    const match=a=>a && !a.restriction && a.id===r.training_id && a.user===input.dossier.subject &&
      a.sport===source.sport && a.date_start===r.date && a.source===r.source &&
      a.duration?.unit==="s" && typeof a.duration.value==="number" &&
      Number.isFinite(a.duration.value) && a.duration.value>=cell.durationSec;
    const cal=source.calendars?.[r?.date], detail=source.details?.[r?.training_id];
    const as=cal?.matches?.filter(a=>a?.id===r?.training_id)??[];
    const day=r?.date;
    const validDate=typeof day==="string" && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
      Number.isFinite(Date.parse(day)) && new Date(day).toISOString().slice(0,10)===day &&
      day>=input.dateFrom && day<=input.dateTo;
    const expected=Boolean(plausibleComplete && rs.length===1 && !r.restriction &&
      r.record_type==="time" && r.cat===expectedCat && r.unit===expectedUnit &&
      typeof r.value==="number" && Number.isFinite(r.value) && r.value>0 &&
      r.sport_id===source.sport && validDate &&
      typeof r.training_id==="string" && /^trn_\S+$/.test(r.training_id) &&
      typeof r.source==="string" && r.source.length>0 &&
      cal?.ok===true && cal.complete===true && as.length===1 && match(as[0]) &&
      detail?.ok===true && !detail.restricted && match(detail.detail) &&
      as[0].duration.value===detail.detail.duration.value);
    if(expected){ local.expectedLinked++; stats.expectedLinked++; }
    assert.equal(Boolean(cell.observation),expected,"Linked record disposition differs");
    if (cell.observation) {
      local.observations++; stats.observations++;
      for(const field of fields)assert.ok(cell.observation[field]===r[field],"Source value changed");
      assert.equal(cell.observation.context,c.context==="bike_trainer"?"trainer":"route");
      assert.equal(cell.observation.sensorStatus,"not_verified");
      assert.equal(cell.observation.maximalityStatus,"not_verified");
      assert.ok(rendered.observation.includes(r.date) && rendered.observation.includes(r.unit),"Source rendering incomplete");
      assert.ok(rendered.observation.includes(new Intl.NumberFormat("fr-BE",{maximumFractionDigits:2}).format(r.value)),"Display value changed");
      assert.ok(rendered.observation.includes("capteur/maximalité non vérifiés"),"Missing observation limits");
      stats.exact++; seen.add(r.training_id);
    }else if(rendered.observation!==null)stats.unsourcedValues++;
  }
  if(c.comparison==="mechanical_comparison_available")stats.comparisonsAvailable++;
  local.uniqueLinkedActivities=seen.size;
  contextStats[c.context]=local;
}
assert.equal(stats.cells,10);
assert.equal(stats.exact,stats.expectedLinked);
assert.equal(stats.unsourcedValues,0);
console.log(JSON.stringify({version:"current-manual-transport-audit-v1", ...stats,contexts:contextStats,
  positiveTransport:stats.exact>=1, repeatedEqual:true, cliProjectionEqual:true, unsupportedOutputCount:0,
  scientificAdmission:false},null,2));
