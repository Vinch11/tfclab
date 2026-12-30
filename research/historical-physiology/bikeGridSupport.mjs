// Research only. A1 values are printed to 0.001 mmol/L/s.
export function gridSupport(entries) {
  const visits = new Map();
  for (const [key, printed] of entries) {
    const match = /^(\d+)_([12])$/.exec(key);
    if (!match || !/^[0-9]+\.\d{3}$/.test(printed))
      throw new Error("Unexpected A1 row or precision");
    if (visits.has(key)) throw new Error("Duplicate visit");
    const milli = Number(printed.replace(".", ""));
    if (!Number.isSafeInteger(milli) || milli <= 0) throw new Error("Invalid reference");
    visits.set(key, milli);
  }
  if (visits.size !== 60) throw new Error("Incomplete A1 table");
  let below = 0, above = 0, robust = 0, total = 0, max = 0, robustTotal = 0, robustMax = 0;
  for (let participant = 1; participant <= 30; participant++) {
    if (!visits.has(participant + "_1") || !visits.has(participant + "_2"))
      throw new Error("Incomplete pair");
    const value = visits.get(participant + "_2");
    const distance = Math.max(150 - value, value - 900, 0);
    const halfUnits = Math.max(2 * distance - 1, 0);
    below += Number(value < 150);
    above += Number(value > 900);
    robust += Number(halfUnits > 0);
    total += distance;
    max = Math.max(max, distance);
    robustTotal += halfUnits;
    robustMax = Math.max(robustMax, halfUnits);
  }
  return {n: 30, below, above, robust, meanFloor: total / 30000, maxFloor: max / 1000,
    roundedMeanFloor: robustTotal / 60000, roundedMaxFloor: robustMax / 2000};
}
