// Offline projection of one complete top-1 response for one person and cycling discipline.
// Callers resolve active sport and allowed windows from the account catalog before this step.
import {checkActivity} from "./nolioSourcedRecord.mjs";
const durations = [30, 60, 300, 1200];
const label = x => typeof x === "string" ? x : x?.untrusted_text;

export function projectCyclingRecords(response, activities, account, sport) {
  const unknown = {state:"unavailable", observations:[], missing:null, rejected:null};
  if (!account || !sport || !response || response.has_more !== false ||
      response.restriction || !Array.isArray(response.data)) return unknown;
  const rows = response.data;
  if (rows.some(r => !r || !durations.includes(r.inner_val))) return unknown;
  const observations = [], missing = [], rejected = [];
  for (const seconds of durations) {
    const matches = rows.filter(r => r.inner_val === seconds);
    if (!matches.length) { missing.push(seconds); continue; }
    const r = matches[0];
    const validDate = typeof r.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(r.date) &&
      r.date >= "2026-09-19" && r.date <= "2026-12-17" && Number.isFinite(Date.parse(r.date)) &&
      new Date(r.date).toISOString().slice(0,10) === r.date;
    if (matches.length !== 1 || !validDate || r.restriction || r.cat !== "ppr" ||
        r.record_type !== "time" || label(r.unit) !== "W" || r.sport_id !== sport ||
        !Number.isFinite(r.value) || r.value <= 0 ||
        typeof r.training_id !== "string" || !/^trn_\S+$/.test(r.training_id) ||
        checkActivity(r,activities.get(r.training_id),account) !== "matched") {
      rejected.push(seconds);
      continue;
    }
    observations.push({seconds, watts:r.value, unit:"W", date:r.date, training:r.training_id});
  }
  return {state:rejected.length ? "verify_source" : observations.length ? "observed" : "empty",
    observations, missing, rejected};
}
