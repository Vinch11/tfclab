// Isolated research adapter. Supply only completed, account-scoped training pages.
function seconds(duration) {
  const unit = duration?.unit?.untrusted_text ?? duration?.unit;
  return unit === "s" && Number.isFinite(duration.value) && duration.value >= 0
    ? duration.value : null;
}

function validDate(day) {
  return typeof day === "string" && /^\d{4}-\d{2}-\d{2}$/.test(day) &&
    day >= "2026-09-19" && day <= "2026-12-17" && Number.isFinite(Date.parse(day)) &&
    new Date(day).toISOString().slice(0, 10) === day;
}

export function selectActivity(calendar, account, sport) {
  if (!account || !sport || calendar?.complete !== true || !Array.isArray(calendar.rows))
    return {state: "indeterminate"};
  const seen = new Set();
  const candidates = [];
  for (const row of calendar.rows) {
    if (!row || row.user !== account || !row.sport || !validDate(row.date_start) ||
        typeof row.id !== "string" || !/^trn_\S+$/.test(row.id) || seen.has(row.id))
      return {state: "indeterminate"};
    seen.add(row.id);
    if (row.sport !== sport) continue;
    if (row.restricted || row.restriction) return {state: "indeterminate"};
    candidates.push(row);
  }
  candidates.sort((a, b) => (seconds(b.duration) ?? -1) - (seconds(a.duration) ?? -1) ||
    a.date_start.localeCompare(b.date_start) || a.id.localeCompare(b.id));
  return candidates.length ? {state: "verify", row: candidates[0]} : {state: "no_session"};
}

export function corroborate(selection, activity) {
  if (selection?.state === "no_session") return "no_session";
  if (selection?.state !== "verify" || !activity || activity.restriction) return "indeterminate";
  const {row} = selection;
  for (const key of ["user", "id", "sport", "date_start"]) {
    if (row[key] !== activity[key]) return "indeterminate";
  }
  const elapsed = seconds(row.duration);
  if (elapsed !== null && elapsed !== seconds(activity.duration)) return "indeterminate";
  return elapsed !== null && elapsed >= 1200 ? "session_20min_or_longer" : "session_only";
}

// No interface to schedule tests, fit physiology or return power or pace.
export function calendarAction(result) {
  if (result === "session_20min_or_longer") return "describe_session_duration";
  if (result === "session_only") return "describe_participation";
  if (result === "no_session") return "abstain_on_selected_calendar";
  return "verify_source";
}
