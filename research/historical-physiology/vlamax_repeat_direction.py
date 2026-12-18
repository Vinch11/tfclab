"""Offline two-visit stress test. Bundles are made from the pinned stable TS."""
import json
from pathlib import Path
import subprocess
import sys
import numpy as np
from scipy.stats import binomtest
from vlamax_transport import read_test, metrics

# Pass only visit 1 to the actual production function, in a local child process.
NODE = r"""
const fs = require('node:fs');
const { computeVLamaxEffectif, getVLamaxRange } = require(process.argv[1]);
const targets = require(process.argv[2]);
const ceiling = targets.getVLamaxRange('703','age_group','bike').max;
const results = JSON.parse(fs.readFileSync(0,'utf8')).map(value => {
  const snapshot = { id:'visit1', athlete_id:'study', date:'2000-01-01', sport_main:'bike',
    vlamax:value, vlamax_source:'test_labo', vlamax_protocol:'Cycling sprint lactate 15 s' };
  return ['2000-01-01','2000-01-08'].map(asOf => {
    const x = computeVLamaxEffectif({ athleteId:'study', sportOverride:'velo', objectif:'703',
      activeSnapshotId:'visit1', tests:[], snapshots:[snapshot], asOf });
    if (!x.isLocked || x.v2?.source !== 'test_labo') throw Error('Wrong source path');
    const {low, high} = getVLamaxRange(x);
    if (![x.value,low,high].every(Number.isFinite)) throw Error('Missing output');
    return [x.value,low,high];
  });
});
process.stdout.write(JSON.stringify({ceiling,results}));
"""


def comparison(call, truth, admitted):
    tp = int(np.sum(admitted & call & truth))
    tn = int(np.sum(admitted & ~call & ~truth))
    fp = int(np.sum(admitted & call & ~truth))
    fn = int(np.sum(admitted & ~call & truth))
    total = tp + tn + fp + fn
    return dict(n=total, tp=tp, fp=fp, tn=tn, fn=fn, abstained=len(truth)-total,
                sensitivity=tp/(tp+fn) if tp+fn else None,
                specificity=tn/(tn+fp) if tn+fp else None,
                agreement_ci=list(binomtest(tp+tn,total).proportion_ci()) if total else None)


def evaluate(outputs, prior, reference, ceiling):
    point, low, high = outputs.T
    valid = (low <= high)
    hits = int(np.sum(valid & (low <= reference) & (reference <= high)))
    above = reference > ceiling
    all_cases = np.ones(len(prior), dtype=bool)
    return dict(n=len(prior), invalid_ranges=int(sum(~valid)),
                mean_width=float(np.mean((high-low)[valid])) if valid.any() else None,
                covered=hits, coverage_ci=list(binomtest(hits,len(prior)).proportion_ci()),
                altered_prior=int(sum(abs(point-prior)>1e-10)),
                max_alteration=float(max(abs(point-prior))), model=metrics(point-reference),
                persistence=metrics(prior-reference),
                rounding_border=int(sum((reference-.0005 <= ceiling) & (reference+.0005 >= ceiling))),
                point=comparison(point>ceiling,above,all_cases),
                cautious=comparison(low>ceiling,above,valid & ((low>ceiling) | (high<=ceiling))),
                always_above=comparison(all_cases,above,all_cases))


def main(xml, resolver, thresholds):
    pairs, excluded = read_test(xml)
    if pairs.shape != (30,3) or excluded:
        raise ValueError('Expected 30 complete pairs from the frozen source')
    prior, reference = pairs[:,1], pairs[:,2]
    node = subprocess.run(['node','-e',NODE,str(Path(resolver).resolve()),str(Path(thresholds).resolve())],
                          input=json.dumps(prior.tolist()), text=True, capture_output=True, check=True)
    data = json.loads(node.stdout)
    results = np.array(data['results'])
    if results.shape != (30,2,3) or not np.isfinite(results).all():
        raise ValueError('Incomplete replay')
    print(json.dumps(dict(ceiling=data['ceiling'],
          changed_at_day7=int(sum(np.any(abs(results[:,0]-results[:,1])>1e-10,axis=1))),
          days=[evaluate(results[:,i],prior,reference,data['ceiling']) for i in [0,1]]),
          allow_nan=False,indent=2))


if __name__ == '__main__':
    main(*sys.argv[1:])
