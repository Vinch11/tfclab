// Research only. The caller must pass the selected account's complete response.
const definitions = {FTP: "W", POIDS: "kg"};
const label = x => typeof x === "string" ? x : x?.untrusted_text;

export function assessHistoricalMetric(key, catalog, response, account) {
  if (!Object.hasOwn(definitions,key) || !account || !catalog || catalog.has_more !== false ||
      !Array.isArray(catalog.data)) return "unavailable";
  const matches = catalog.data.filter(m => label(m.key) === key);
  if (!matches.length) return "catalog_absent";
  const unit = definitions[key];
  const metric = matches[0];
  if (matches.length !== 1 || metric.value_type !== "numeric" ||
      label(metric.unit) !== unit || !metric.id) return "ambiguous";
  if (!response || response.has_more !== false || !Array.isArray(response.data)) return "unavailable";
  if (!response.data.length) return "empty";
  let latest = "";
  let values = new Set();
  for (const row of response.data) {
    const day = row?.date_start;
    if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day) ||
        day < "2026-09-19" || day > "2026-12-17" ||
        !Number.isFinite(Date.parse(day)) || new Date(day).toISOString().slice(0,10) !== day ||
        row.item !== metric.id || row.user !== account || label(row.unit) !== unit ||
        !Number.isFinite(row.value) || row.value <= 0) return "ambiguous";
    if (day > latest) {
      latest = day;
      values = new Set();
    }
    if (day === latest) values.add(row.value);
  }
  return values.size === 1 ? "dated" : "conflict";
}
