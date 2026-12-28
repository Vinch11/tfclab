/** Research-only: fixed synthetic cases, no network/DB or real athlete. Node 24+. */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';

const root = resolve(process.argv[2] ?? '.');
function verified(path, sha) {
  const b = readFileSync(resolve(root,path));
  const blob = createHash('sha1').update('blob '+b.length+'\0').update(b).digest('hex');
  assert.equal(blob,sha,'Unexpected stable source blob: '+path);
  return b.toString('utf8');
}
const ref = verified('src/lib/referenceSnapshot.ts','06fa8d02afcdc2329056b6ee8ac756c7153db0cc');
const source = verified('src/lib/effectiveRefs.ts','d0b3f32932c47c60d2d991d250377205c8cf1500');
const boundary = 'import { supabase } from "@/integrations/supabase/client";';
assert.equal(source.split(boundary).length,2);
const prefix = source.split(boundary)[0];
const toURL = ts => 'data:text/javascript;base64,' + Buffer.from(stripTypeScriptTypes(ts,{mode:'transform'})).toString('base64');
const refURL = toURL(ref);
function moduleURL(ts) {
  assert.equal(ts.split('@/lib/referenceSnapshot').length,2);
  return toURL(ts.replace('@/lib/referenceSnapshot',refURL));
}
const native = await import(moduleURL(prefix));
const line = 'if (profileVal != null && typeof profileVal === "number") {';
assert.equal(prefix.split(line).length,2,'candidate must be a single local replacement');
const candidate = await import(moduleURL(prefix.replace(line,
  'if (profileVal != null && typeof profileVal === "number" && Number.isFinite(profileVal) && (minValid === undefined || profileVal >= minValid) && (maxValid === undefined || profileVal <= maxValid)) {')));
const fields = [
  ['weightKg','weight_kg',30,200],['fatPct','fat_pct',3,50],['fcMax','fc_max',100,250],
  ['vma','vma',8,30],['ftp','ftp',50,500],['css','css',50,200],['vo2max','vo2max',20,100]
];
const athlete = (refs={},active_snapshot_id=null) => ({id:'SYNTH',refs,active_snapshot_id});
const snap = (fields={},id='new',date='2026-12-01',athlete_id='SYNTH') => ({id,date,athlete_id,...fields});
function audit(m) {
  const result = {};
  const record = (group,pass) => {
    const g = result[group] ??= {passed:0,failed:0};
    g[pass?'passed':'failed']++;
  };
  function check(group,key,refs,snapshots,value,source,active=null) {
    const r=m.getEffectiveRefs(athlete(refs,active),snapshots);
    record(group,Object.is(r[key],value) && r.sources[key]===source);
  }
  for(const [key,db,min,max] of fields) {
    const mid=(min+max)/2;
    const cases=[
      ['profile_median',mid,undefined,mid,'profile'],
      ['profile_min',min,undefined,min,'profile'],
      ['profile_max',max,undefined,max,'profile'],
      ['profile_below',min-1,undefined,null,'none'],
      ['profile_above',max+1,undefined,null,'none'],
      ['profile_nan',NaN,undefined,null,'none'],
      ['profile_infinity',Infinity,undefined,null,'none'],
      ['profile_string',String(mid),undefined,null,'none'],
      ['invalid_snapshot_valid_profile',mid,min-1,mid,'profile'],
      ['valid_snapshot_invalid_profile',max+1,mid,mid,'snapshot'],
      ['both_invalid',min-1,min-1,null,'none'],
      ['both_missing',undefined,undefined,null,'none'],
      ['invalid_snapshot_only',undefined,max+1,null,'none']
    ];
    for (const [group,profile,stored,value,src] of cases) {
      check(group,key,profile===undefined?{}:{[key]:profile},stored===undefined?[]:[snap({[db]:stored})],value,src);
    }
  }
  check('body_carry','weightKg',{},[snap(),snap({weight_kg:75},'older','2026-08-01')],75,'snapshot');
  check('body_carry','weightKg',{},[snap(),snap({weight_kg:75},'older','2025-08-01')],null,'none');
  check('body_carry','weightKg',{},[snap(),snap({weight_kg:75},'older','2026-08-01','OTHER')],null,'none');
  check('reference_selection','ftp',{},[snap({ftp:250}),snap({ftp:200},'older','2026-08-01')],200,'snapshot','older');
  check('reference_selection','ftp',{},[snap({ftp:250},'other','2026-12-01','OTHER')],null,'none','other');
  for(const [refs,expected] of [
    [{ftp:250,weightKg:75},250/75],[{weightKg:75},null],
    [{ftp:501,weightKg:75},null],[{ftp:250,weightKg:1},null]
  ]) record('derived_ftp_per_kg',Object.is(m.computeFtpKg(m.getEffectiveRefs(athlete(refs),[])),expected));
  const total=Object.values(result).reduce((a,c)=>({passed:a.passed+c.passed,failed:a.failed+c.failed}),{passed:0,failed:0});
  assert.equal(total.passed+total.failed,100);
  return {total,groups:result};
}
const output={baseline:audit(native),isolatedCandidate:audit(candidate)};
console.log(JSON.stringify(output,null,2));
if(output.isolatedCandidate.total.failed!==0)process.exitCode=1;
