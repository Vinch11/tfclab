// Research only. No Nolio access, persistence or prescription.
// Input: one row per anonymous account / discipline / fixed period,
// with status of query and Nolio record values. Output aggregate counts/errors only.
const sports = ["CAP", "Route", "HT"];
const durations = [180, 420, 720];
const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
const finitePositive = v => typeof v === "number" && Number.isFinite(v) && v > 0;
const record = (row, t) => {
  if (!row?.ok || row.has_more) return null;
  const found = row.rows.filter(e => e.inner_val === t && finitePositive(e.value));
  // Top 1 is the frozen protocol; duplicate windows are not silently resolved.
  return found.length === 1 ? found[0] : null;
};
const speedOrPower = (row, t) => {
  const e = record(row, t);
  if (!e) return null;
  const unit = e.unit?.untrusted_text ?? e.unit;
  if (row.sport === "CAP") return unit === "s/km" ? 1000 / e.value : null;
  return unit === "W" ? e.value : null;
};

/** Unweighted work/distance vs time fit on fixed 3/7/12-minute records. */
export function fitObservedRecords(row) {
  const ys = durations.map(t => speedOrPower(row, t));
  if (!ys.every(finitePositive)) return null;
  const work = ys.map((v, i) => v * durations[i]);
  const tx = mean(durations), wy = mean(work);
  const slope = durations.reduce((s, t, i) => s + (t - tx) * (work[i] - wy), 0)
    / durations.reduce((s, t) => s + (t - tx) ** 2, 0);
  const reserve = wy - slope * tx;
  return finitePositive(slope) && finitePositive(reserve) && ys.every(y => slope < y)
    ? { slope, reserve } : null;
}

export function aggregatePilot(rows) {
  const result = {};
  for (const sport of sports) {
    const sub = rows.filter(r => r.sport === sport);
    const coverage = [0, 1].map(p => {
      const all = sub.filter(r => r.p === p);
      const ok = all.filter(r => r.ok && !r.has_more);
      const complete = (r, times) => times.every(t => speedOrPower(r, t) !== null);
      return {
        requested: all.length, successful: ok.length, unavailable: all.length - ok.length,
        any: ok.filter(r => r.rows.length > 0).length,
        sprint: ok.filter(r => complete(r, [10, 30])).length,
        critical: ok.filter(r => complete(r, durations)).length,
        long: ok.filter(r => complete(r, [1200, 3600])).length,
        criticalDistinctSessions: ok.filter(r => complete(r, durations) &&
          new Set(durations.map(t => record(r, t).training_id).filter(Boolean)).size === 3).length,
      };
    });
    const comparisons = [];
    let fitAccepted = 0, fitRejected = 0;
    for (const initial of sub.filter(r => r.p === 0 && durations.every(t => speedOrPower(r, t) !== null))) {
      const fit = fitObservedRecords(initial);
      if (!fit) { fitRejected++; continue; }
      fitAccepted++;
      const later = sub.find(r => r.p === 1 && r.i === initial.i);
      const errors = durations.flatMap(t => {
        const observed = speedOrPower(later, t);
        if (!finitePositive(observed)) return [];
        return [{ model: (fit.slope + fit.reserve / t) / observed - 1,
          baseline: speedOrPower(initial, t) / observed - 1 }];
      });
      if (errors.length) comparisons.push(errors);
    }
    const score = (name, f) => mean(comparisons.map(es => mean(es.map(e => f(e[name])))));
    result[sport] = { coverage, fitAccepted, fitRejected,
      pairedAccounts: comparisons.length, pairedDurations: comparisons.reduce((s, e) => s + e.length, 0),
      modelMAE: score("model", Math.abs), persistenceMAE: score("baseline", Math.abs),
      modelBias: score("model", x => x), persistenceBias: score("baseline", x => x) };
  }
  return result;
}

// Exact algebra of the unclamped branch of the *current TFCL simplified*
// Mader-inspired formula, not a physiological model of reference.
export function mlssIdentifiabilityExample(power, absoluteVO2, efficiency = 0.23) {
  const k = 20.9 * 1000 / 60 * efficiency;
  const alpha = 1.98;
  return absoluteVO2.map(vo2 => {
    const vlamax = (vo2 - power / k) / alpha;
    const fraction = Math.max(0.45, Math.min(0.95, 1 - alpha * vlamax / vo2));
    return { vo2, vlamax, forwardPower: Math.round(k * vo2 * fraction) };
  });
}

// Audit demonstration of the current code's different denominator branches.
// The constants and clipping mirror maderMetabolicModel.ts @ 9cff549...;
// this function is not a proposed correction.
export function auditInverseWithObservedMAP(power, vo2, observedMAP, efficiency = 0.23) {
  const alpha = 1.98, theoreticalMAP = 20.9 * 1000 / 60 * efficiency * vo2;
  const fraction = Math.max(0.45, Math.min(0.95, power / observedMAP));
  const vlamax = Number(Math.max(0.1, Math.min(1.2, (1 - fraction) * vo2 / alpha)).toFixed(3));
  const forwardFraction = Math.max(0.45, Math.min(0.95, 1 - alpha * vlamax / vo2));
  return { theoreticalMAP, vlamax, forwardPower: Math.round(theoreticalMAP * forwardFraction) };
}
