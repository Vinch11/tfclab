// Offline, pure projection of one authorized completed cycling session response.
// A missing/withheld curve is never a measured absence of an effort.
export function readBandPrefix(response, expected) {
  const label = v => typeof v === "string" ? v : v?.untrusted_text;
  const t = response?.training, s = response?.streams;
  const blocked = reason => ({state:"unknown", reason});
  if (response?.ok !== true || !t) return blocked("read_failed");
  if (t.restriction || response.restriction || response.streams_restriction ||
      s?.restriction || s?.streams_restriction) return blocked("restricted");
  if (!expected?.id || !expected.athlete || !expected.sport || t.id !== expected.id ||
      t.user !== expected.athlete || t.sport !== expected.sport ||
      !label(t.source)?.trim()) return blocked("source_unverified");
  if (s?.available !== true || !Array.isArray(s.watts) || s.watts.length===0)
    return blocked("no_watts");
  if (s.from_index!==0 || s.every_nth_sample!==1) return blocked("sampling");
  if (label(s.units?.time)!=="s" || label(s.units?.watts)!=="W") return blocked("unit");
  if (!Array.isArray(s.time) || s.time.length!==s.watts.length || s.time.length>1200)
    return blocked("shape");
  if (s.time.some((x,i) => !Number.isFinite(x) || x<0 || (i>0 && x<=s.time[i-1])))
    return blocked("time");
  const valid = w => Number.isFinite(w) && w>=0 && w<=2500;
  if (!s.watts.some(valid)) return blocked("no_valid_watts");
  const inBand = w => valid(w) && w>=190 && w<=210;
  // Only fully observed seconds can support a statement about the prefix.
  const complete = s.watts.every(valid) && s.time.every((v,i) =>
    i===0 || Math.abs(v-s.time[i-1]-1)<=1e-6);
  let length=0, best=0, first=null;
  for (let i=0;i<s.time.length;i++) {
    if (i && Math.abs(s.time[i]-s.time[i-1]-1)>1e-6) length=0;
    length=inBand(s.watts[i]) ? length+1 : 0;
    if (length>=30 && length>best) { best=length; first=i-length+1; }
  }
  // Second calculation enumerates runs by two indices, including endpoint ties.
  let check=0, checkIndex=null, j=0;
  while (j<s.time.length) {
    if (!inBand(s.watts[j])) { j++; continue; }
    const start=j++;
    while (j<s.time.length && inBand(s.watts[j]) && Math.abs(s.time[j]-s.time[j-1]-1)<=1e-6) j++;
    if (j-start>=30 && j-start>check) { check=j-start; checkIndex=start; }
  }
  if (check!==best || checkIndex!==first) return blocked("replay_mismatch");
  if (!best && !complete) return blocked("incomplete_prefix");
  return {state:best ? "observed" : "no_segment_in_prefix", samples:s.time.length,
          seconds:best, firstIndex:first, complete};
}
