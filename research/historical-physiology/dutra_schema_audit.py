#!/usr/bin/env python3
"""Local-only schema gate for the frozen Dutra transfer protocol (no fit).
Usage: python dutra_schema_audit.py /path/to/Table_1.xlsx
Requires openpyxl. No workbook values/identifiers written, only aggregate counts.
"""
import argparse
import hashlib
import json
from pathlib import Path
import math
import openpyxl

EXPECTED = '768b613fba6bcba79377084bed57bec8e42349ab7e75fef5241bda975885f651'

def finite(v):
    return isinstance(v, (int,float)) and not isinstance(v, bool) and math.isfinite(v)

def keyed(sheet):
    result = {}
    for row in sheet.values:
        k = row[0]
        if type(k) is int:
            if k in result:
                raise ValueError('Nonunique keys within block')
            result[k] = row
    return result

def audit(path):
    digest = hashlib.sha256(path.read_bytes()).hexdigest()
    if digest != EXPECTED:
        raise ValueError('Unrecognized workbook SHA256; stop without evaluating')
    w = openpyxl.load_workbook(path, read_only=True, data_only=True)
    gas = w['Cardiorrespiratory responses']
    r1, r2, r3 = list(gas.iter_rows(min_row=1, max_row=3, values_only=True))
    assert r1[54] == 'RER' and r2[64] == 'PLACEBO 30 min'
    assert tuple(r3[64:71]) == ('repouso', .2, .4, .6, .8, 1, 'Exaustão')
    # The source article defines these fractions by minimum TTE across four trials.
    # Only the published PLA30 block is used, not subsequent condition/summary rows.
    source = {}
    for row in gas.iter_rows(min_row=4, max_row=16, values_only=True):
        k = row[0]
        if type(k) is not int or k in source:
            raise ValueError('Invalid source keys')
        source[k] = row
    target = keyed(w['blood lactate 6h'])
    assert w['blood lactate 6h']['L1'].value == 'PLACEBO 6h'
    assert [w['blood lactate 6h'][f'{c}2'].value for c in ('L','S','T')] == ['rest','after 5min','after 7min']
    common = source.keys() & target.keys()
    count = sum(finite(source[k][67]) and all(finite(target[k][j]) for j in (11,18,19)) for k in common)
    # Source RER block has rest, 5 isotime fractions, and exhaustion only.
    # No time-independent fixed-120s RER is available in this publication.
    return {'sha256': digest, 'sheet_count': len(w.worksheets),
            'source_key_count': len(source), 'target_key_count': len(target),
            'matching_integer_keys': len(common), 'numeric_rer60_rest_post5_post7_on_common_keys': count,
            'source_rer_isotime_fraction_columns': 5,
            'source_rer_fixed_120s_columns': 0,
            'admissible_pairs_for_frozen_model': 0,
            'fit_executed': False,
            'stop_reason': 'source-isotime-depends-on-target-TTE; no fixed-time RER alternative'}

if __name__ == '__main__':
    p = argparse.ArgumentParser()
    p.add_argument('workbook', type=Path)
    print(json.dumps(audit(p.parse_args().workbook), indent=2, sort_keys=True))
