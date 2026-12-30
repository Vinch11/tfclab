#!/usr/bin/env python3
"""Stage 91b: independent question, same source and frozen splits, no individual export."""
import math, json, sys
from pathlib import Path
from datetime import timedelta
from collections import Counter
import numpy as np
from nrcd_goal_fit import load, team_split, WINDOWS, NAMES, proportion

def select(sexes,teams,meets,records):
    cohorts={s:[[],[],[]] for s in ('F','M')}
    denominators={s:[Counter(),Counter(),Counter()] for s in cohorts}
    for athlete,groups in records.items():
        team,=teams[athlete]; split=team_split(team); sex=sexes[athlete]
        start,end=WINDOWS[split]; co=denominators[sex][split]
        candidates=sorted((meets[mid][0],mid) for mid,eid in groups if eid==9 and start<=meets[mid][0] and meets[mid][1]<end)
        if not candidates:continue
        co['with_800_in_window']+=1
        for d,mid in candidates:
            cutoff=d-timedelta(days=365)
            priors={eid:[] for eid in (9,11)}
            for (p,eid),times in groups.items():
                if eid in priors and cutoff<=meets[p][1]<d:
                    priors[eid].append((meets[p][1],p,min(times)))
            if not priors[9]:continue
            co['with_prior_800']+=1
            recent=max(priors[9],key=lambda t:(t[0],t[1]))
            best=min(x[2] for x in priors[9])
            v1500=np.nan
            if priors[11]:
                co['with_prior_1500']+=1
                best1500=min(priors[11],key=lambda t:(t[2],t[0],t[1]))
                if best1500[1]==recent[1]:co['same_meet_anchors']+=1
                v1500=1500/best1500[2]
            targets=groups[(mid,9)]
            if len(targets)>1:co['multiple_target_rows']+=1
            if len(set(targets))>1:co['discordant_target_rows']+=1
            cohorts[sex][split].append((team,recent[2],best,v1500,max(targets)))
            break
    return cohorts,denominators

def evaluate(parts,secondary=False):
    a=[np.asarray(p,dtype=float).reshape(-1,5) for p in parts]
    if secondary:a=[p[np.isfinite(p[:,3])] for p in a]
    sizes=dict(zip(NAMES,[len(p) for p in a]))
    teams=dict(zip(NAMES,[len(set(p[:,0])) for p in a]))
    for i in range(3):
        for j in range(i):
            if set(a[i][:,0])&set(a[j][:,0]):raise ValueError('team split leakage')
    output={'sizes':sizes,'team_counts':teams}
    if sizes['train']<10 or sizes['test']<5:
        return {**output,'status':'insufficient_for_exploratory_fit'}
    specs={'mean':[], 'B_recent_identity':1, 'A_best_identity':2, 'M_recent_affine':[1]}
    if secondary:specs={'mean':[],'I_recent_identity':1,'B_recent_affine':[1],'M_recent_1500':[1,3]}
    errors={};reports={}
    for label,cols in specs.items():
        if isinstance(cols,int):
            pc=a[1][:,cols];pt=a[2][:,cols]
        else:
            def design(p):return np.column_stack((np.ones(len(p)),p[:,cols]))
            X=design(a[0])
            coef,_,rank,_=np.linalg.lstsq(X,a[0][:,4],rcond=None)
            if rank!=X.shape[1]:reports[label]={'status':'rank_deficient'};continue
            pc=design(a[1])@coef;pt=design(a[2])@coef
        err=pt-a[2][:,4]
        if not np.isfinite(err).all():raise ValueError('nonfinite predictions')
        errors[label]=err
        result=dict(mae=float(np.mean(abs(err))),rmse=float(np.sqrt(np.mean(err**2))),
            bias=float(err.mean()),max_abs=float(abs(err).max()),within_10=proportion(abs(err)<=10))
        if sizes['cal']>=9:
            k=math.ceil((sizes['cal']+1)*.9)
            if k<=sizes['cal']:
                radius=float(np.sort(abs(pc-a[1][:,4]))[k-1])
                result['interval']={'radius':radius,'median_width':2*radius,'coverage':proportion(abs(err)<=radius)}
        reports[label]=result
    output['models']=reports
    b,m=('B_recent_affine','M_recent_1500') if secondary else ('B_recent_identity','M_recent_affine')
    if b in errors and m in errors:
        delta=abs(errors[b])-abs(errors[m])
        gain=reports[b]['mae']-reports[m]['mae']
        relative=gain/reports[b]['mae'] if reports[b]['mae'] else None
        output['increment']={'gain_s':gain,'relative_gain':relative,
            'median_paired_gain_s':float(np.median(delta)),
            'improved':int((delta>0).sum()),'worse':int((delta<0).sum()),'equal':int((delta==0).sum())}
        q=reports[m];z=q.get('interval')
        output['screen']={'minimum_train':sizes['train']>=50,'minimum_cal':sizes['cal']>=20,
            'minimum_test':sizes['test']>=30,'minimum_teams':min(teams.values())>=5,
            'mae_le_5':q['mae']<=5,'gain_ge_1':gain>=1,'relative_ge_10pct':relative is not None and relative>=.1,
            'beats_train_mean':q['mae']<reports['mean']['mae'],'within_10_ge_90pct':q['within_10']['fraction']>=.9,
            'coverage_ge_90pct':z is not None and z['coverage']['fraction']>=.9,
            'median_width_le_20':z is not None and z['median_width']<=20}
    return output

def main(root):
    sexes,teams,meets,records,counts=load(root)
    chosen,d=select(sexes,teams,meets,records)
    output={'source_revision':'d275327dba49d9f0afd5a614515b74ae949bbcd6','counts':dict(counts),
        'source_age_verified':False,'scientific_candidate':False,'deployment_allowed':False,'by_sex':{}}
    for s,parts in chosen.items():
        output['by_sex'][s]={'admission':{k:dict(v) for k,v in zip(NAMES,d[s])},
            'primary':evaluate(parts),'with_1500_secondary':evaluate(parts,True)}
    return output

if __name__=='__main__':
    print(json.dumps(main(Path(sys.argv[1])),indent=2,sort_keys=True,allow_nan=False))
