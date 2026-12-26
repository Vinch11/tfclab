// Research only. Inputs are scoped to one account and one active sport upstream.
const units = new Map([["ppr", "W"], ["par", "s/km"]]);
const label = value => typeof value === "string" ? value : value?.untrusted_text;

export function assessRecord(spec, response) {
  if (!spec?.sportsRead || !units.has(spec.category)) return "unavailable";
  if (spec.count === 0) return "sport_absent";
  if (spec.count !== 1 || !spec.sport || !spec.available) return "unavailable";
  if (!response || response.restriction || response.has_more !== false ||
      !Array.isArray(response.data)) return "unavailable";
  if (!response.data.length) return "empty";
  const [row] = response.data;
  if (response.data.length !== 1 || !row || row.restriction) return "unavailable";
  const day = row.date;
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
      day < "2026-09-19" || day > "2026-12-17" || !Number.isFinite(Date.parse(day)) ||
      new Date(day).toISOString().slice(0, 10) !== day) return "incomplete";
  if (row.inner_val !== 1200 || row.record_type !== "time" ||
      row.cat !== spec.category || row.sport_id !== spec.sport ||
      label(row.unit) !== units.get(spec.category) ||
      !Number.isFinite(row.value) || row.value <= 0 ||
      typeof row.training_id !== "string" || !/^trn_\S+$/.test(row.training_id)) return "incomplete";
  return "sourced";
}

export function checkActivity(row, activity, account) {
  if (!activity || activity.restriction || !row || !account) return "unavailable";
  return activity.id === row.training_id && activity.user === account &&
    activity.sport === row.sport_id && activity.date_start === row.date ? "matched" : "conflict";
}

// The only supported request types in this isolated experiment.
export function routeHistory(state, request, referenceStatus = "unreviewed") {
  if (request === "describe_20min" && state === "sourced") return "describe_observation";
  if (["conflict", "incomplete", "unavailable"].includes(state)) return "verify_source";
  if (!["sourced", "empty", "sport_absent"].includes(state)) return "locked";
  if (request === "describe_20min") return "search_existing_activity";
  if (request === "cycling_sprint_lactate") {
    if (referenceStatus === "documented_matching_protocol") return "review_existing_reference";
    if (referenceStatus === "reviewed_no_matching_reference") return "review_targeted_sprint_lactate_test";
    return "search_existing_reference";
  }
  return "locked";
}
