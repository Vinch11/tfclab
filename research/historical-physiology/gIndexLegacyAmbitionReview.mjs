// Research-only: faithful transcription of TFCL's historical ambition table.
// Usage (from repo root): node --experimental-strip-types research/historical-physiology/gIndexLegacyAmbitionReview.mjs .
// No production imports, athlete files, network, writes, prescriptions or releases.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const PINS = Object.freeze({
  "src/lib/physiologicalTargets.ts": "d2efff28ffa293ddd9e13b270b7065d14d9c124b",
  "src/lib/v2/vlamaxTargets.ts": "12004f17098bf8187d3e90c1c39cbe3d7f03a4c3",
  "src/types/ambitionLevel.ts": "c2d3b9df524aa770310ccb6c88daef8c057c8dfd",
  "src/lib/v2/vlamaxV2Engine.ts": "4262694b16929c8d758c4be0e8a7aca37762a5b7",
  "src/lib/v2/vlamaxRunV2Enhanced.ts": "38e70cf2f30fe054cffd651abe3fde33dcbdf3c2",
  "src/lib/v2/vlamaxBikeV2Enhanced.ts": "0127f08527eae65784d56f64e36577c6cd35d588",
});
const AMBITIONS = Object.freeze({finisher:"Découverte",age_group:"Confirmé",competitor:"Compétiteur",elite:"Qualifiable"});
const CONTEXT = Object.freeze({
  "cap:5k": {key:"5K",canonical:"5k",discipline:"run"},
  "cap:10k": {key:"10km",canonical:"10k",discipline:"run"},
  "cap:semi": {key:"Semi",canonical:"semi",discipline:"run"},
  "cap:marathon": {key:"Marathon",canonical:"marathon",discipline:"run"},
  "velo:sprint_tri": {key:"Sprint",canonical:"sprint_tri",discipline:"bike"},
  "velo:olympic_tri": {key:"Olympic",canonical:"olympic_tri",discipline:"bike"},
  "velo:703": {key:"703",canonical:"703",discipline:"bike"},
  "velo:im": {key:"IM",canonical:"im",discipline:"bike"},
});
const LOCK = Object.freeze({
  researchOnly:true, scientificAdmission:false, diagnosticPermission:false,
  limiterPermission:false, planPermission:false, externalAiExportPermission:false,
});

const own = (o,k) => Object.hasOwn(o,k);
const finite = x => typeof x === "number" && Number.isFinite(x);
const round = x => Math.round(x*1e9)/1e9;
const band = (min,max) => Object.freeze({min,max});
function rangeValid(r,b) {
  return r && finite(r.min) && finite(r.max) && r.min<=r.max &&
    r.min>=b.min && r.max<=b.max;
}
function tableStructure(a,b) {
  if (a.min===b.min && a.max===b.max) return "identical";
  if (a.max < b.min || a.min > b.max) return "disjoint";
  if (a.max===b.min || a.min===b.max) return "boundary_contact";
  if (a.min>=b.min && a.max<=b.max) return "historical_inside_canonical";
  if (a.min<=b.min && a.max>=b.max) return "canonical_inside_historical";
  return "partial_overlap";
}
const gap = (x,r) => round(x < r.min ? x-r.min : x > r.max ? x-r.max : 0);
function position(point,lo,hi,r) {
  const relation = hi<r.min ? "entirely_below" : lo>r.max ? "entirely_above" :
    lo>=r.min && hi<=r.max ? "entirely_inside" : "boundary_ambiguous";
  return {range:{...r},relation,pointGap:gap(point,r),gapRange:[gap(lo,r),gap(hi,r)]};
}

// Parse the actual pinned legacy table, not a copied or retuned numeric grid.
function parseLegacy(s) {
  const body=s.match(/const AMBITION_TARGETS: Record<string, AmbitionTargets> = \{\n([\s\S]*?)\n\};/)?.[1];
  assert.ok(body,"legacy table missing");
  const table=Object.create(null);
  let objective=null, ambition=null;
  for (const line of body.split("\n")) {
    const obj=line.match(/^  (?:"([^"]+)"|([A-Za-z0-9_]+)): \{$/);
    if(obj){
      objective=obj[1]??obj[2];
      assert.ok(!own(table,objective),"duplicate objective");
      table[objective]=Object.create(null);ambition=null;continue;
    }
    const lev=line.match(/^    (finisher|age_group|competitor|elite): \{$/);
    if(lev){
      assert.ok(objective && !own(table[objective],lev[1]),"duplicate ambition");
      ambition=lev[1];continue;
    }
    const row=line.match(/^      vlamax: \{ min: (\d+\.\d+), max: (\d+\.\d+), optimal: (\d+\.\d+) \},$/);
    if(row){
      assert.ok(objective && ambition && !own(table[objective],ambition),"duplicate legacy cell");
      const [min,max,opt]=row.slice(1).map(Number);
      assert.ok(min<=opt && opt<=max,"source ordering inconsistent");
      table[objective][ambition]=band(min,max);ambition=null;
    }
  }
  for(const rows of Object.values(table))assert.deepEqual(Object.keys(rows),Object.keys(AMBITIONS));
  return table;
}
function parseCategory(s,name,expectedCuts) {
  const body=s.match(new RegExp("export function "+name+"\\(value: number\\): string \\{\\n([\\s\\S]*?)\\n\\}"))?.[1];
  assert.ok(body,"category missing");
  const lines=body.trim().split("\n").map(l=>l.trim());
  const cuts=[],labels=[];
  for(const line of lines.slice(0,-1)){
    const r=line.match(/^if \(value < (\d+\.\d+)\) return "([^"]+)";$/u);
    assert.ok(r,"category grammar changed");
    cuts.push(Number(r[1]));labels.push(r[2]);
  }
  const last=lines.at(-1).match(/^return "([^"]+)";$/u);assert.ok(last);
  labels.push(last[1]);assert.deepEqual(cuts,expectedCuts);
  return {labels,index:x=>cuts.filter(c=>x>=c).length};
}

export async function makeHistoricalReview(root) {
  const src={};
  for(const [path,pin] of Object.entries(PINS)){
    const b=await readFile(resolve(root,path));
    assert.equal(createHash("sha1").update("blob "+b.length+"\0").update(b).digest("hex"),pin,"source changed: "+path);
    src[path]=b.toString("utf8");
  }
  const old=src["src/lib/physiologicalTargets.ts"];
  assert.ok(old.includes('const TRIATHLON_OBJECTIVE_KEYS = new Set(["IM", "703", "Sprint", "Olympic"]);'));
  const ambitions=src["src/types/ambitionLevel.ts"];
  for(const [id,label] of Object.entries(AMBITIONS))
    assert.ok(ambitions.includes('id: "'+id+'",\n    label: "'+label+'"'),"ambition label changed");
  const legacy=parseLegacy(old);
  const native=await import(pathToFileURL(resolve(root,"src/lib/v2/vlamaxV2Engine.ts")).href);
  const {getVlamaxTarget}=await import(pathToFileURL(resolve(root,"src/lib/v2/vlamaxTargets.ts")).href);
  const categories={
    cap:parseCategory(src["src/lib/v2/vlamaxRunV2Enhanced.ts"],"getRunVLamaxCategory",[0.30,0.40,0.50,0.60]),
    velo:parseCategory(src["src/lib/v2/vlamaxBikeV2Enhanced.ts"],"getVLamaxV2EnhancedCategory",[0.35,0.55,0.75]),
  };
  const capLabels=["Très faible","Faible","Intermédiaire","Élevé","Très élevé"];
  const rows=[];
  const comparisons=new Map();
  for(const [id,c] of Object.entries(CONTEXT)){
    const [sport,objective]=id.split(":");
    const b=native.PHYSIOLOGICAL_BOUNDS[sport];
    const current=getVlamaxTarget(c.canonical,c.discipline);
    const canonical=band(current.min,current.max);
    assert.ok(rangeValid(canonical,b),"canonical bound invalid");
    for(const [ambition,label] of Object.entries(AMBITIONS)){
      const historical=legacy[c.key]?.[ambition];
      assert.ok(rangeValid(historical,b),"historical bound invalid");
      const row=Object.freeze({sport,objective,ambition,label,historical,canonical,
        structure:tableStructure(historical,canonical),
        minDelta:round(historical.min-canonical.min),maxDelta:round(historical.max-canonical.max)});
      rows.push(row);comparisons.set(id+":"+ambition,row);
    }
  }
  assert.equal(rows.length,32);
  function profile(result){
    if(!result || !own(categories,result.sport) ||
      !["estimation","test_terrain","semaine_reference"].includes(result.source) ||
      result.isLocked!==false || result.variationWarning!==false)
      return {valid:false,category:"Indéterminé",reason:result?.source==="test_labo"?"laboratory_reference_separate":"source_sport_or_variation"};
    const p=result.effective, lo=result.range?.low,hi=result.range?.high;
    const b=native.PHYSIOLOGICAL_BOUNDS[result.sport];
    if(![p,lo,hi].every(finite)||lo<b.min||hi>b.max||lo>p||p>hi)
      return {valid:false,category:"Indéterminé",reason:"invalid_or_missing_range"};
    const cat=categories[result.sport];
    const i=cat.index(p),l=cat.index(lo),h=cat.index(hi),unique=i===l&&i===h;
    return {valid:true,source:result.source,sport:result.sport,scale:"native_estimator_scale",
      effective:p,heuristicRange:[lo,hi],rangeIsCalibrated:false,categoryCount:cat.labels.length,
      category:unique?(result.sport==="cap"?capLabels[i]:cat.labels[i]):"Indéterminé",
      nativeCategory:unique?cat.labels[i]:null,reason:unique?"single_historical_band":"crosses_category_cut",
      // Explicitly non-admitted even when a native category is arithmetically stable.
      physiologicalCategoryAdmitted:false};
  }
  function review(result,context){
    const p=profile(result);
    const embargo={...LOCK,profile:p,comparison:null};
    if(!p.valid)return {...embargo,reason:p.reason};
    if(!context || typeof context.objective!=="string" || typeof context.ambition!=="string" ||
      context.sport!==p.sport)
      return {...embargo,reason:"missing_or_incompatible_context"};
    const row=comparisons.get(context.sport+":"+context.objective+":"+context.ambition);
    if(!row)return {...embargo,reason:"no_direct_historical_cell"};
    const [lo,hi]=p.heuristicRange;
    return {...embargo,reason:"arithmetic_comparison_only",comparison:{
      objective:row.objective,ambition:row.ambition,ambitionLabel:row.label,
      chronoUsed:false,referenceStatus:"historical_coaching_hypotheses_not_validated",
      historical:position(p.effective,lo,hi,row.historical),
      canonical:position(p.effective,lo,hi,row.canonical),
    }};
  }
  return {rows,review,native};
}

function countBy(rows,key){
  const c={};for(const r of rows){const k=r[key];c[k]=(c[k]??0)+1;}return c;
}
async function run(root) {
  const {rows,review,native}=await makeHistoricalReview(root);
  let tests=0;
  const check=(fn)=>{fn();tests++;};
  check(()=>assert.equal(new Set(rows.map(r=>r.sport+":"+r.objective+":"+r.ambition)).size,32));
  check(()=>assert.equal(new Set(rows.map(r=>r.sport+":"+r.objective)).size,8));
  check(()=>assert.equal(new Set(rows.map(r=>r.ambition)).size,4));
  const adjacency={n:0,nonIncreasingBoth:0,increasesOneOrBoth:0,sameInterval:0,overlapInclusive:0,disjoint:0};
  for(let i=0;i<rows.length;i+=4){
    const group=rows.slice(i,i+4);
    check(()=>assert.deepEqual(group.map(r=>r.ambition),Object.keys(AMBITIONS)));
    check(()=>assert.ok(group.every(r=>r.sport===group[0].sport&&r.objective===group[0].objective)));
    for(let j=1;j<4;j++){
      const a=group[j-1].historical,b=group[j].historical;
      adjacency.n++;
      if(b.min<=a.min&&b.max<=a.max)adjacency.nonIncreasingBoth++;else adjacency.increasesOneOrBoth++;
      if(b.min===a.min&&b.max===a.max)adjacency.sameInterval++;
      if(Math.max(a.min,b.min)<=Math.min(a.max,b.max))adjacency.overlapInclusive++;else adjacency.disjoint++;
    }
  }
  const examples=[];
  const source="estimation";
  for(const [sport,rawValue,objectives] of [["cap",0.67,["5k","semi","marathon"]],["velo",0.45,["703","im"]]]){
    const nativeResult=native.computeVLamaxV2({sport,source,rawValue});
    const before=JSON.stringify(nativeResult);
    let common=null;
    for(const objective of objectives)for(const ambition of Object.keys(AMBITIONS)){
      const context={sport,objective,ambition};
      const r=review(nativeResult,context);
      if(common===null)common=r.profile;
      check(()=>assert.deepEqual(r.profile,common));
      check(()=>assert.ok(r.comparison));
      check(()=>{for(const key of Object.keys(LOCK))assert.equal(r[key],LOCK[key]);});
      check(()=>assert.deepEqual(review(nativeResult,{...context,chrono:"1h23"}),r));
      examples.push(r);
    }
    check(()=>assert.equal(JSON.stringify(nativeResult),before));
  }
  const cap=native.computeVLamaxV2({sport:"cap",source:"estimation",rawValue:0.67});
  const ctx={sport:"cap",objective:"semi",ambition:"age_group"};
  for(const [v,c,reason] of [
    [null,ctx,"source_sport_or_variation"],
    [{...cap,source:"test_labo",isLocked:true},ctx,"laboratory_reference_separate"],
    [{...cap,source:"unknown"},ctx,"source_sport_or_variation"],
    [{...cap,variationWarning:true},ctx,"source_sport_or_variation"],
    [{...cap,effective:NaN},ctx,"invalid_or_missing_range"],
    [{...cap,range:{low:0.8,high:0.6}},ctx,"invalid_or_missing_range"],
    [{...cap,range:null},ctx,"invalid_or_missing_range"],
    [cap,{...ctx,objective:"unknown"},"no_direct_historical_cell"],
    [cap,{...ctx,ambition:"world_class"},"no_direct_historical_cell"],
    [cap,{...ctx,ambition:null},"missing_or_incompatible_context"],
    [cap,{...ctx,sport:"velo"},"missing_or_incompatible_context"],
    [cap,{...ctx,objective:"703"},"no_direct_historical_cell"],
    [cap,{...ctx,objective:"Trail"},"no_direct_historical_cell"],
    [cap,null,"missing_or_incompatible_context"],
  ])check(()=>{const r=review(v,c);assert.equal(r.reason,reason);assert.equal(r.comparison,null);assert.equal(r.diagnosticPermission,false);});
  check(()=>assert.equal(review(native.computeVLamaxV2({sport:"cap",source:"estimation",rawValue:0.45}),ctx).profile.category,"Indéterminé"));
  // Boundary inclusive, sign, range ambiguity and no artificial point target.
  check(()=>assert.deepEqual(position(0.55,0.55,0.55,band(0.55,0.8)),{range:{min:0.55,max:0.8},relation:"entirely_inside",pointGap:0,gapRange:[0,0]}));
  check(()=>assert.equal(position(0.55,0.54,0.56,band(0.55,0.8)).relation,"boundary_ambiguous"));
  check(()=>assert.deepEqual(position(0.45,0.39,0.51,band(0.25,0.38)).gapRange,[0.01,0.13]));
  check(()=>assert.deepEqual(position(0.25,0.2,0.3,band(0.4,0.6)).gapRange,[-0.2,-0.1]));
  return {...LOCK,version:"legacy-ambition-translation-v1",pinned:PINS,
    testAssertions:tests,structure:{n:rows.length,total:countBy(rows,"structure"),
      bySport:Object.fromEntries(["cap","velo"].map(s=>[s,countBy(rows.filter(r=>r.sport===s),"structure")])),
      byAmbition:Object.fromEntries(Object.keys(AMBITIONS).map(a=>[a,countBy(rows.filter(r=>r.ambition===a),"structure")])),
      distinctHistoricalRanges:new Set(rows.map(r=>r.historical.min+":"+r.historical.max)).size,
      adjacency},
    rows,examples,individualEvidenceN:0};
}
if(process.argv[1] && import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const result=await run(resolve(process.argv[2]??"."));
  console.log(JSON.stringify(result,null,2));
}
