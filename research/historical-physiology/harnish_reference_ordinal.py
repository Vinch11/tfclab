#!/usr/bin/env python3
"""Aggregate-only audit of public Harnish Table A1, two visits. No individual outputs."""
import argparse
import hashlib
import json
import math
import re
from collections import defaultdict
from decimal import Decimal
from pathlib import Path

CUTS = tuple(map(Decimal, ("0.35", "0.55", "0.75")))
MARGIN = Decimal("0.06")

def category(rate):
    return sum(rate >= cut for cut in CUTS)

def wilson(k, n):
    if not n:
        return None
    z = 1.959963984540054
    p = k / n
    den = 1 + z*z/n
    mid = (p+z*z/(2*n))/den
    half = z*math.sqrt(p*(1-p)/n+z*z/(4*n*n))/den
    return [max(0.,mid-half),min(1.,mid+half)]

def parse(rows):
    pairs = defaultdict(dict)
    for line in rows.splitlines():
        # Accept the indexed official HTML line format or bare pipe-separated table rows.
        line = re.sub(r"^L\d+:\s*", "", line).strip()
        fields = [v.strip() for v in line.split("|")]
        if len(fields) != 14:
            raise ValueError("unexpected A1 column count")
        key, visit, measurement = int(fields[0]), int(fields[3]), Decimal(fields[7])
        if visit not in (1, 2) or not measurement.is_finite() or measurement < 0:
            raise ValueError("invalid visit or measurement")
        if visit in pairs[key]:
            raise ValueError("duplicate participant-visit")
        pairs[key][visit] = measurement
    if len(pairs) != 30 or any(set(p) != {1,2} for p in pairs.values()):
        raise ValueError("expected exactly 30 complete published pairs")
    return pairs

def evaluate(pairs):
    matrix = [[0]*4 for _ in range(4)]
    retained = []
    changes = []
    interval_hit = 0
    for p in pairs.values():
        a,b = p[1],p[2]
        i,j = category(a), category(b)
        matrix[i][j] += 1
        delta = j-i
        changes.append(delta)
        if min(abs(a-cut) for cut in CUTS) > MARGIN:
            retained.append(delta)
        interval_hit += abs(b-a) <= MARGIN
    n = len(changes)
    def summary(ds):
        m = len(ds)
        exact = sum(d==0 for d in ds)
        adjacent = sum(abs(d)==1 for d in ds)
        nonadjacent = sum(abs(d)>=2 for d in ds)
        return dict(n=m, exact=exact, adjacent=adjacent, nonadjacent=nonadjacent,
                    ordinal_mae=sum(map(abs,ds))/m if m else None,
                    up=sum(d>0 for d in ds), down=sum(d<0 for d in ds),
                    exact_wilson95=wilson(exact,m),
                    nonadjacent_wilson95=wilson(nonadjacent,m))
    primary=summary(changes)
    return dict(matrix=matrix, visit1_distribution=[sum(row) for row in matrix],
        visit2_distribution=[sum(row[j] for row in matrix) for j in range(4)],
        primary=primary, exploratory_gate=bool(n and primary["exact"]/n>=.80 and primary["nonadjacent"]/n<=.05),
        sensitivity=dict(retained=summary(retained), abstained=n-len(retained),
            retained_fraction=len(retained)/n, interval_hit=interval_hit,
            interval_wilson95=wilson(interval_hit,n)))

def self_test():
    assert [category(Decimal(x)) for x in ("0.34","0.35","0.55","0.75")] == [0,1,2,3]
    assert wilson(0,30)[0] < 1e-10
    assert wilson(30,30)[1] > 1-1e-10
    p={i:{1:Decimal("0.35"),2:Decimal("0.75")} for i in range(30)}
    r=evaluate(p)
    assert r["primary"]["nonadjacent"] == 30 and r["matrix"][1][3] == 30
    assert r["sensitivity"]["abstained"] == 30 and not r["exploratory_gate"]
    try:
        parse("bad")
    except ValueError:
        pass
    else:
        raise AssertionError("malformed input admitted")
    print("6 technical checks OK (synthetic only)")

if __name__ == "__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("rows", nargs="?", type=Path)
    parser.add_argument("--self-test", action="store_true")
    args=parser.parse_args()
    if args.self_test:
        self_test()
    else:
        raw=args.rows.read_bytes()
        out=evaluate(parse(raw.decode("utf-8")))
        out["input_sha256"]=hashlib.sha256(raw).hexdigest()
        print(json.dumps(out, indent=2))
