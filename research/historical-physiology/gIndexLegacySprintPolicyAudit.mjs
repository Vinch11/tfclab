/**
 * Research-only audit of existing native source; no product imports, network, or personal data.
 * Node 24. Run with path to exact base checkout (or exact extracted source files).
 * Frozen protocol: g_index_legacy_sprint_policy_protocol.md.
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { stripTypeScriptTypes } from 'node:module';
import assert from 'node:assert/strict';

const root = process.argv[2];
if (!root) throw new Error('Provide source directory for base 6921987fd14c43aa63943d45745623b30e43af8e');
const hashes = {
  'src/engines/plan/planConfigBuilder.ts': 'bb5e868921cf7249dfb5d4441e2912f80d0192dc',
  'src/lib/aiBrief/aiBrief.ts': 'a44f9fc00819df368aad59a651d47c2daf033f95',
  'src/lib/v2/vlamaxTargets.ts': '12004f17098bf8187d3e90c1c39cbe3d7f03a4c3',
  'src/lib/aiBrief/briefLimiters.ts': 'a4e150d7290a82ef61e12917bec98a58561c6ec2',
};
const source = {};
for (const [path, expected] of Object.entries(hashes)) {
  const b = readFileSync(join(root, path));
  const actual = createHash('sha1').update('blob ' + b.length + '\0').update(b).digest('hex');
  assert.equal(actual, expected, 'Unexpected Git blob: ' + path);
  source[path] = b.toString('utf8');
}
const plan = source['src/engines/plan/planConfigBuilder.ts'];
const brief = source['src/lib/aiBrief/aiBrief.ts'];
const lines = (s, first, last) => s.split('\n').slice(first - 1, last).join('\n');
const code = [
  source['src/lib/v2/vlamaxTargets.ts'],
  'const getVlamaxTargetCanonical = getVlamaxTarget;',
  lines(plan, 528, 550), lines(plan, 609, 609), lines(plan, 619, 639),
  lines(brief, 178, 178), lines(brief, 180, 180), lines(brief, 516, 531),
].join('\n');
const js = stripTypeScriptTypes(code, {mode: 'strip'});
const { resolveSprintPolicy, vlamaxProfileLines } = await import('data:text/javascript;base64,' + Buffer.from(js).toString('base64'));

const values = Array.from({length: 71}, (_, i) => (20 + i) / 100);
const objectives = ['10km', 'IM70.3', 'IM'];
const ambitions = ['finisher', 'age_group', 'competitor', 'elite', 'world_class'];
const policyMatrix = gaps => {
  const rows = [];
  for (const objective of objectives) for (const ambition of ambitions) {
    const control = resolveSprintPolicy(gaps, objective, ambition, null);
    const changed = [], resultChanged = [], policies = {};
    for (const value of values) {
      const out = resolveSprintPolicy(gaps, objective, ambition, value);
      policies[out.policy] = (policies[out.policy] ?? 0) + 1;
      if (out.policy !== control.policy) changed.push(value);
      if (JSON.stringify(out) !== JSON.stringify(control)) resultChanged.push(value);
    }
    rows.push({objective, ambition, control, policies, policyChanges: changed.length,
      resultChanges: resultChanged.length, firstChange: changed[0] ?? null, lastChange: changed.at(-1) ?? null});
  }
  return {contexts: rows.length, nonNullCalls: rows.length * values.length, controls: rows.length,
    changedContexts: rows.filter(r => r.policyChanges > 0).length,
    changedPolicies: rows.reduce((a,r) => a+r.policyChanges,0),
    changedResults: rows.reduce((a,r) => a+r.resultChanges,0), rows};
};
const context = [['10km','run'], ['IM70.3','run'], ['IM70.3','bike'], ['IM','run'], ['IM','bike']];
const profile = context.map(([objective,sport]) => {
  const key = sport === 'run' ? 'vlamaxRun' : 'vlamaxBike';
  const empty = vlamaxProfileLines({},objective,[sport]);
  assert.equal(empty.length,0);
  let emitted=0, above=0, below=0, other=0, labelOnly=0, equal=0, substantiveDifferent=0;
  for (const value of values) {
    const estimated = vlamaxProfileLines({[key]:{value,measured:false}},objective,[sport]);
    const measured = vlamaxProfileLines({[key]:{value,measured:true}},objective,[sport]);
    assert.ok(estimated.length <= 1 && measured.length <= 1);
    if (estimated.length) {
      emitted++;
      if (estimated[0].includes('au-dessus du repère TFCL')) above++;
      else if (estimated[0].includes('sous le minimum TFCL')) below++;
      else other++;
    }
    if (JSON.stringify(estimated) === JSON.stringify(measured)) equal++;
    else if (JSON.stringify(estimated).replaceAll('estimation sans test lactate','mesurée') === JSON.stringify(measured)) labelOnly++;
    else substantiveDifferent++;
  }
  return {objective,sport,points:values.length,emptyControl:empty.length,emitted,above,below,other,labelOnly,equal,substantiveDifferent};
});
const out = {sourceBase:'6921987fd14c43aa63943d45745623b30e43af8e', hashes,
  humanParticipants:0, noGap:policyMatrix([]),
  oneFixedGap:policyMatrix([{metric:'VLamax', status:'limiting'}]),
  profile:{contexts:profile.length, controls:profile.length, nonNullEstimates:profile.length*values.length,
    nonNullMeasuredLabelContrasts:profile.length*values.length, rows:profile,
    totals:Object.fromEntries(['emitted','above','below','other','labelOnly','equal','substantiveDifferent'].map(k=>[k,profile.reduce((a,r)=>a+r[k],0)]))}};
console.log(JSON.stringify(out,null,2));
