#!/usr/bin/env python3
"""Frozen two-source acquisition/LOAO audit. Aggregate output only."""
import argparse
import hashlib
import json
import math
from collections import Counter
from pathlib import Path

import numpy as np
from openpyxl import load_workbook
from scipy.stats import beta

HOPPE = '5551d3d38a599eda3fc330835c64054264904b1f958f850d25f813e8216bf5bc'
MAROCOLO = 'cfc08dabf1b3ec6c07f4ed2022f8e3c35b6b211c96c83f73c11e48c54046a93c'


def workbook(path, expected):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest() != expected:
        raise ValueError('source hash mismatch')
    return load_workbook(path, read_only=True, data_only=True)


def positive(v):
    return type(v) in (int, float) and math.isfinite(v) and v > 0


def hoppe_qc(path):
    w = workbook(path, HOPPE)
    if w.sheetnames != ['10 Hz GPS', '18 Hz GPS', '20 Hz LPS']:
        raise ValueError('unexpected Hoppe schema')
    out = {}
    for s in w:
        rows = list(s.values)
        if rows[0][0] != 'Device' or rows[1][13] != 'Vmax (6-9)' or s.max_column != 16:
            raise ValueError('unexpected Hoppe columns')
        records = [r for r in rows[2:] if type(r[0]) is int]
        counts = Counter(r[0] for r in records)
        out[s.title] = {
            'device_records': len(records),
            'device_id_count': len(counts),
            'records_per_device_sorted': sorted(counts.values()),
            'reference_pairs_identifiable': 0
        }
    return {'sheets': out, 'admissible_pairs': 0,
            'reason': 'Device only; no subject/attempt key or timing-gate reference column. No numeric evaluation.'}


def marocolo_rows(path):
    w = workbook(path, MAROCOLO)
    if w.sheetnames != ['Plan1', 'Plan2', 'Plan3']:
        raise ValueError('unexpected Marocolo sheets')
    rows = list(w['Plan1'].values)
    expected = {0:'subjects',1:'IPC ',2:'SHAM',3:'CONT',7:'Age (yrs)',
                12:'PCI lac',13:'SHAM lac',14:'CON lac'}
    if any(rows[1][i] != v for i, v in expected.items()):
        raise ValueError('unexpected Marocolo headers')
    data = {}
    for r in rows[2:]:
        if type(r[0]) is not int:
            continue
        if r[0] in data:
            raise ValueError('duplicate subject')
        data[r[0]] = r
    if len(data) != 13:
        raise ValueError('unexpected subject count')
    return data


def pred(name, X, y, tr, te):
    if name == 'B0':
        return np.full(len(te), y[tr].mean())
    if name == 'B1':
        return X[te, 2]
    cols = [0] if name == 'B2' else [0, 1, 2]
    xx = X[:, cols]
    mu, sd = xx[tr].mean(axis=0), xx[tr].std(axis=0)
    sd = np.where(sd == 0, 1, sd)
    z = (xx[tr]-mu)/sd
    b = np.linalg.solve(z.T@z+np.eye(len(cols)), z.T@(y[tr]-y[tr].mean()))
    return y[tr].mean()+(xx[te]-mu)/sd@b


def evaluate(data, dc, lc):
    excluded = Counter()
    usable = []
    for k in sorted(data):
        r = data[k]
        if not positive(r[7]) or r[7] < 18:
            excluded['adult_age'] += 1
        elif not all(positive(r[j]) for j in (dc,3,14,lc)):
            excluded['incomplete'] += 1
        else:
            usable.append([r[dc], r[3], r[14], r[lc]])
    n = len(usable)
    qc = {'n': n, 'excluded': dict(excluded)}
    if n < 8:
        return {**qc, 'reason': 'fewer than eight admissible pairs'}
    a = np.array(usable, dtype=float)
    X, y = a[:, :3], a[:, 3]
    indices = np.arange(n)
    predictions, radii, stats = {}, {}, {}
    for name in ('B0', 'B1', 'B2', 'M1'):
        p, q = [], []
        for i in indices:
            train = indices[indices != i]
            p.append(pred(name, X, y, train, np.array([i]))[0])
            errors = sorted(abs(pred(name, X, y, train[train != j], np.array([j]))[0]-y[j]) for j in train)
            rank = min(len(errors), math.ceil(.90*(len(errors)+1)))
            q.append(errors[rank-1])
        predictions[name] = np.asarray(p)
        radii[name] = np.asarray(q)
        e = predictions[name]-y
        ae = abs(e)
        c = int(sum(ae <= radii[name]))
        stats[name] = {
            'mae': float(ae.mean()), 'bias': float(e.mean()),
            'rmse': float(np.sqrt(np.mean(e**2))),
            'within_1': int(sum(ae <= 1)), 'covered': c,
            'coverage_ci95': [float(beta.ppf(.025,c,n-c+1)) if c else 0.,
                              float(beta.ppf(.975,c+1,n-c)) if c<n else 1.],
            'median_width': float(np.median(2*radii[name]))
        }
    best = min(('B0','B1','B2'), key=lambda m: (stats[m]['mae'],m))
    m, b = stats['M1'], stats[best]
    gain = (b['mae']-m['mae'])/b['mae'] if b['mae'] > 0 else None
    improved = int(sum(abs(predictions['M1']-y)<abs(predictions[best]-y)))
    return {**qc,'models':stats,'best_baseline':best,'gain':gain,
            'strictly_improved':improved,
            'gates':{'mae':m['mae']<=1,'bias':abs(m['bias'])<=.5,
                     'within_1':m['within_1']/n>=.8,
                     'gain':gain is not None and gain>=.15,'improvement':improved/n>=2/3,
                     'coverage':m['covered']/n>=.8,'width':m['median_width']<=4}}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--hoppe', required=True)
    parser.add_argument('--marocolo', required=True)
    args = parser.parse_args()
    h = hoppe_qc(args.hoppe)
    m = marocolo_rows(args.marocolo)
    # Condition columns follow the same subject row; PCI = IPC in the source.
    # No individual output (including IDs, ages, predictions or residuals).
    print(json.dumps({'hoppe':h,'marocolo':{
        'subject_rows':len(m), 'control_to_sham':evaluate(m,2,13),
        'control_to_ipc':evaluate(m,1,12)}},sort_keys=True, indent=2, allow_nan=False))


if __name__ == '__main__':
    main()
