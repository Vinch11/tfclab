"""Research-only aggregate analysis of DOI 10.1371/journal.pone.0325611.s003."""
import sys
import hashlib
import json
from pathlib import Path
import numpy as np
from openpyxl import load_workbook

SHA = "8055e8ecd4b13078c1fb3ea97843abb09b8e52e69c9e5b24634d0f265f204755"
HEADER = ['Participant', 'F0 app sprint 1', 'F0 radar sprint 1',
          'F0 GPS sprint 1', 'V0 app sprint 1', 'V0 radar sprint 1',
          'V0 GPS sprint 1', 'F0 app sprint 2', 'F0 radar sprint 2',
          'F0 GPS sprint 2', 'V0 app sprint 2', 'V0 radar sprint 2',
          'V0 GPS sprint 2']

def interval(x):
    return [float(v) for v in np.quantile(x, [.025, .975])]

def describe(x):
    return dict(bias=float(np.mean(x)), mae=float(np.mean(np.abs(x))),
                rmse=float(np.sqrt(np.mean(x*x))))

def run(path):
    if hashlib.sha256(path.read_bytes()).hexdigest()!=SHA:
        raise ValueError("unapproved source hash")
    w=load_workbook(path,read_only=True,data_only=True)
    s=w["Inter-trial reliability"]
    rows=list(s.values)
    if list(rows[0])!=HEADER or len(rows)!=12:
        raise ValueError("unexpected source structure")
    ids=[row[0] for row in rows[1:]]
    if any(v is None for v in ids) or len(set(ids))!=11:
        raise ValueError("unexpected participants")
    cols=(4,5,6,10,11,12)
    values=np.asarray([[row[c] for c in cols] for row in rows[1:]],dtype=float)
    if values.shape!=(11,6):
        raise ValueError("unexpected measurement layout")
    valid=np.isfinite(values)&(values>0)
    if np.any(np.isfinite(values)&(values<=0)):
        raise ValueError("nonpositive measurement")
    complete=np.all(valid,axis=1)
    if int(complete.sum())!=4 or valid.sum(axis=0).tolist()!=[11,11,11,6,8,10]:
        raise ValueError("unexpected source completeness")
    if not np.all(valid[:,:3]):
        raise ValueError("incomplete first sprint")
    # Primary stopped as preregistered. The new, separately frozen question:
    # contemporary agreement on first sprint only, no second-sprint estimates.
    r=values[:,1]
    ix=np.random.default_rng(20261220).integers(0,11,size=(10000,11))
    def first(m):
        e=m-r
        ii,jj=np.triu_indices(11,k=1)
        rd=r[ii]-r[jj]
        md=m[ii]-m[jj]
        non_ties=(rd!=0)&(md!=0)
        return dict(paired=describe(e),
                    bias_ci=interval(np.mean(e[ix],axis=1)),
                    mae_ci=interval(np.mean(np.abs(e[ix]),axis=1)),
                    agreement=[dict(threshold=t,
                                    count=int((np.abs(e)<=t).sum()),
                                    ci=interval(np.mean((np.abs(e)<=t)[ix],axis=1)))
                               for t in (.30,.15)],
                    strict_rank_pairs=int(non_ties.sum()),
                    strict_rank_inversions=int((non_ties&(np.sign(rd)!=np.sign(md))).sum()))
    return dict(version="stockdale-v0-change-v1", n=11,
                source_sha256=SHA, units="m/s",
                primary_stopped=True, complete_six=int(complete.sum()),
                available_by_col=valid.sum(axis=0).tolist(),
                gps_first=first(values[:,2]), app_first=first(values[:,0]),
                promotion=False, reason="non-endurance, includes minors, V0 not MSS, incomplete repeats")
if __name__=="__main__":
    print(json.dumps(run(Path(sys.argv[1])),indent=2,sort_keys=True,allow_nan=False))
