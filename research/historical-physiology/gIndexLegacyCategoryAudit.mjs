// Research-only audit. No athlete data, no product imports or mutation.
// Usage: node --experimental-strip-types gIndexLegacyCategoryAudit.mjs /private/pinned-sources
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const dir = resolve(process.argv[2] ?? ".");
const pinned = {
  "vlamaxV2Engine.ts": "4262694b16929c8d758c4be0e8a7aca37762a5b7",
  "vlamaxBikeV2Enhanced.ts": "0127f08527eae65784d56f64e36577c6cd35d588",
  "vlamaxRunV2Enhanced.ts": "38e70cf2f30fe054cffd651abe3fde33dcbdf3c2",
};
const src = {};
for (const [file, sha] of Object.entries(pinned)) {
  const b = await readFile(resolve(dir,file));
  const digest = createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex");
  assert.equal(digest,sha,"source blob differs: "+file);
  src[file] = b.toString("utf8");
}
// Native engine is standalone TS; import verbatim. Category functions are simple
// standalone functions in larger modules. Strip just their type annotation,
// verify the complete grammar (only ordered number comparisons and literals).
const {computeVLamaxV2,PHYSIOLOGICAL_BOUNDS} = await import(pathToFileURL(resolve(dir,"vlamaxV2Engine.ts")).href);
async function category(file,name,expectedCuts) {
  const pattern = new RegExp("export function "+name+"\\(value: number\\): string \\{\\n([\\s\\S]*?)\\n\\}");
  const body = src[file].match(pattern)?.[1];
  assert.ok(body,"native category not found");
  const lines=body.trim().split("\n").map(x=>x.trim());
  const cuts=lines.slice(0,-1).map(x=>{
    const m=x.match(/^if \(value < (\d+\.\d+)\) return "[^"]+";$/u);
    assert.ok(m,"unexpected category grammar");
    return Number(m[1]);
  });
  assert.deepEqual(cuts,expectedCuts);
  assert.match(lines.at(-1),/^return "[^"]+";$/u);
  const js="export function "+name+"(value) {\n"+body+"\n}";
  return (await import("data:text/javascript;base64,"+Buffer.from(js).toString("base64")))[name];
}
const native = {
  velo: await category("vlamaxBikeV2Enhanced.ts","getVLamaxV2EnhancedCategory",[0.35,0.55,0.75]),
  cap: await category("vlamaxRunV2Enhanced.ts","getRunVLamaxCategory",[0.30,0.40,0.50,0.60]),
};
const bands = {
  velo:[0.35,0.55,0.75],
  cap:[0.30,0.40,0.50,0.60],
};
// This returns a technical, exploratory category-stability code only.
// Never a decision or a display label. No input object is mutated.
function inspect(r) {
  const base={disposition:"indeterminate",admitted:false,usableForDecision:false};
  if (!r||!Object.hasOwn(native,r.sport)||!["estimation","test_terrain","semaine_reference"].includes(r.source)||
      r.isLocked!==false||r.variationWarning!==false)
    return {...base,reason:"source_or_sport_or_variation"};
  const e=r.effective, lo=r.range?.low, hi=r.range?.high, b=PHYSIOLOGICAL_BOUNDS[r.sport];
  if (![e,lo,hi].every(Number.isFinite)||lo<b.min||hi>b.max||lo>e||e>hi)
    return {...base,reason:"invalid_or_missing_range"};
  const fn=native[r.sport], point=fn(e), lower=fn(lo), upper=fn(hi);
  if (!(point===lower&&point===upper)) return {...base,reason:"crosses_native_category"};
  return {...base,disposition:"single_native_band_exploratory",reason:"within_heuristic_band",bandIndex:bands[r.sport].filter(c=>e>=c).length};
}
let guards=0;
function check(v,reason) {
  const o=inspect(v); assert.equal(o.disposition,"indeterminate");
  assert.equal(o.reason,reason); assert.equal(o.admitted,false); assert.equal(o.usableForDecision,false);
  assert.ok(!Object.hasOwn(o,"bandIndex")); guards++;
}
const seed = computeVLamaxV2({rawValue:0.35,sport:"velo",source:"estimation"});
check(null,"source_or_sport_or_variation");
check({...seed,source:"unknown"},"source_or_sport_or_variation");
check({...seed,source:"test_labo",isLocked:true},"source_or_sport_or_variation");
check({...seed,sport:"natation"},"source_or_sport_or_variation");
check({...seed,variationWarning:true},"source_or_sport_or_variation");
check({...seed,range:null},"invalid_or_missing_range");
check({...seed,effective:null},"invalid_or_missing_range");
check({...seed,range:{low:0.36,high:0.4}},"invalid_or_missing_range");
check({...seed,range:{low:0.2,high:0.34}},"invalid_or_missing_range");
check({...seed,range:{low:0.19,high:0.5}},"invalid_or_missing_range");
check({...seed,range:{low:0.34,high:0.35}},"crosses_native_category");
const onCut = inspect({...seed,range:{low:0.35,high:0.35}});
assert.equal(onCut.disposition,"single_native_band_exploratory");
assert.equal(onCut.bandIndex,1); assert.equal(onCut.admitted,false); assert.equal(onCut.usableForDecision,false); guards++;
const results=[];
for (const sport of ["velo","cap"]) {
  const {min,max}=PHYSIOLOGICAL_BOUNDS[sport];
  for (const source of ["estimation","test_terrain"]) {
    const row={sport,source,n:0,stable:0,ambiguous:0,pointCounts:Array(bands[sport].length+1).fill(0),stableCounts:Array(bands[sport].length+1).fill(0),margins:[]};
    for (let c=Math.round(min*100); c<=Math.round(max*100); c++) {
      const r=computeVLamaxV2({rawValue:c/100,source,sport});
      const before=JSON.stringify(r), o=inspect(r), pointIndex=bands[sport].filter(t=>r.effective>=t).length;
      assert.equal(JSON.stringify(r),before); assert.equal(o.admitted,false); assert.equal(o.usableForDecision,false);
      row.n++; row.pointCounts[pointIndex]++;
      const unique=native[sport](r.range.low)===native[sport](r.range.high)&&native[sport](r.effective)===native[sport](r.range.low);
      if (unique) {assert.equal(o.bandIndex,pointIndex);assert.equal(o.disposition,"single_native_band_exploratory");row.stable++;row.stableCounts[pointIndex]++;}
      else {assert.equal(o.disposition,"indeterminate");assert.equal(o.reason,"crosses_native_category");assert.ok(!Object.hasOwn(o,"bandIndex"));row.ambiguous++;}
      if (!row.margins.includes(r.errorMargin)) row.margins.push(r.errorMargin);
    }
    assert.equal(row.n,row.stable+row.ambiguous);results.push(row);
  }
}
console.log(JSON.stringify({version:"legacy-category-audit-v1",pinned,guards,results,clinicalValidation:false,coachingPermission:false},null,2));
