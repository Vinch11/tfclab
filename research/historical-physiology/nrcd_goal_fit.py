#!/usr/bin/env python3
"""Stage 91, offline research-only. Output aggregates, never IDs or race records."""
import csv, hashlib, json, math, re, sys
from pathlib import Path
from datetime import date, timedelta
from collections import Counter, defaultdict
import numpy as np
from scipy.stats import binomtest

DIGESTS = {
'athlete.csv':'2a5ddbc6df5c806a3836641069165208935c50ae25d62c66470b5a488192a779',
'athlete_team_association.csv':'37ec9c1f5872b06e88deabc055e441bbef0bce2523e052a0174831c5f166baef',
'meet.csv':'1d537c4b49cef6b2798fa2d78feba6ed05ca7f7bc0182dd7d2ec886975aab38e',
'result.csv':'c70d2289b359562f5255237129d9235c20793f46a3338950fc1721204b8fb8b4',
'running_event.csv':'4113ea4b1ce012cfea1663481c53df316ec4b5a7f60e021c81249ba3540776e9',
'sport.csv':'f8280949b24536760ce6c8c0e6f25a8be63272da833d4a43fd55ef5014330069'}
WINDOWS = tuple((date.fromisoformat(x),date.fromisoformat(y)) for x,y in [
('2003-01-01','2023-08-01'),('2023-08-01','2024-08-01'),('2024-08-01','2026-08-01')])
NAMES=('train','cal','test')
DISTS={6:400,9:800,11:1500}
RANGES={6:(40,240),9:(90,480),11:(200,1200)}
KINDS={'','Finals','Open','Unseeded','Seeded','Invitational','Collegiate','Invite'}

def rows(root, file):
    with (root/file).open(newline='',encoding='utf-8-sig') as f:
        yield from csv.DictReader(f)

def integer(s):
    if not re.fullmatch(r'[0-9]+',s or ''): raise ValueError('invalid integer')
    return int(s)

def seconds(s):
    s=s.strip()
    if not re.fullmatch(r'(?:(?:\d+):){0,2}\d+(?:\.\d+)?',s):
        raise ValueError('invalid time string')
    v=[float(x) for x in s.split(':')]
    if len(v)>1 and v[-1]>=60 or len(v)>2 and v[-2]>=60:
        raise ValueError('invalid time component')
    t=sum(x*60**i for i,x in enumerate(reversed(v)))
    if not math.isfinite(t): raise ValueError('nonfinite time')
    return t

def team_split(team):
    d=hashlib.sha256(('TFCL-stage91-NRCD-team-v1:'+str(team)).encode('ascii')).digest()
    q=int.from_bytes(d[:8],'big')/2**64
    return 0 if q<.4 else 1 if q<.65 else 2

def unique_table(root,file,key,value):
    out={}
    for r in rows(root,file):
        k=integer(r[key])
        if k in out: raise ValueError('nonunique table key')
        out[k]=r[value]
    return out

def load(root):
    for f,h in DIGESTS.items():
        if hashlib.sha256((root/f).read_bytes()).hexdigest()!=h: raise ValueError('source digest mismatch: '+f)
    events=unique_table(root,'running_event.csv','running_event_id','event_name')
    sport=unique_table(root,'sport.csv','sport_id','sport_name')
    if any(events[k]!=str(v)+'m' for k,v in DISTS.items()) or sport[3]!='Outdoor Track':
        raise ValueError('taxonomy mismatch')
    sexes=unique_table(root,'athlete.csv','athlete_id','gender')
    teams=defaultdict(set)
    for r in rows(root,'athlete_team_association.csv'):
        teams[integer(r['athlete_id'])].add(integer(r['team_id']))
    meets={}
    for r in rows(root,'meet.csv'):
        if r['sport_id']!='3': continue
        k=integer(r['meet_id'])
        if k in meets: raise ValueError('duplicate meet')
        try: d,e=date.fromisoformat(r['start_date']),date.fromisoformat(r['end_date'])
        except ValueError: continue
        if d<=e: meets[k]=(d,e)
    counts=Counter()
    records=defaultdict(lambda:defaultdict(list))
    for r in rows(root,'result.csv'):
        if r['running_event_id'] not in ('6','9','11'): continue
        counts['three_events_all_sports']+=1
        if not r['meet_id'].isdigit() or int(r['meet_id']) not in meets:
            counts['not_valid_outdoor_meet']+=1; continue
        counts['three_events_valid_outdoor_meet']+=1
        if r['event_type'] not in KINDS or any(r[k] for k in ('athlete_id_2','athlete_id_3','athlete_id_4')):
            counts['nonstandard_or_relay']+=1; continue
        try: athlete=integer(r['athlete_id']);team=integer(r['team_id'])
        except ValueError: counts['invalid_link']+=1;continue
        if teams.get(athlete,set())!={team} or sexes.get(athlete) not in ('F','M'):
            counts['team_or_sex_not_admitted']+=1;continue
        eid=int(r['running_event_id']);meet=int(r['meet_id'])
        try:t=seconds(r['result_time'])
        except ValueError:counts['invalid_time']+=1;continue
        if not RANGES[eid][0]<=t<=RANGES[eid][1]:
            counts['time_outside_qc']+=1;continue
        counts['admitted_race_rows']+=1
        records[athlete][(meet,eid)].append(t)
    return sexes,teams,meets,records,counts

def select(sexes,teams,meets,records):
    cohorts={s:[[],[],[]] for s in ('F','M')}
    denominators={s:[Counter(),Counter(),Counter()] for s in cohorts}
    for athlete,groups in records.items():
        team,=teams[athlete]; split=team_split(team); sex=sexes[athlete]
        start,end=WINDOWS[split]; co=denominators[sex][split]
        candidates=sorted((meets[mid][0],mid) for mid,eid in groups if eid==9 and start<=meets[mid][0] and meets[mid][1]<end)
        if not candidates:continue
        co['with_800_in_window']+=1
        prior_by_event=defaultdict(list)
        for (mid,eid),times in groups.items():
            prior_by_event[eid].append((meets[mid][1],min(times)))
        for d,mid in candidates:
            cutoff=d-timedelta(days=365)
            best={}
            for eid in (6,9,11):
                times=[t for when,t in prior_by_event[eid] if cutoff<=when<d]
                if times:best[eid]=min(times)
            if 6 not in best or 11 not in best:continue
            co['with_both_anchors']+=1
            targets=groups[(mid,9)]
            if len(targets)>1:co['multiple_target_rows']+=1
            if len(set(targets))>1:co['discordant_target_rows']+=1
            if 9 in best:co['with_prior_800']+=1
            v400=400/best[6];v1500=1500/best[11]
            # No IDs leave this process; team only used for aggregate cluster count.
            cohorts[sex][split].append((team, v1500,v400,v400-v1500,best.get(9,np.nan),max(targets)))
            break
    return cohorts,denominators

def proportion(flags):
    hits=int(np.sum(flags)); n=len(flags)
    ci=binomtest(hits,n).proportion_ci(method='exact')
    return dict(hits=hits,n=n,fraction=hits/n,exact95_descriptive=[ci.low,ci.high])

def evaluate(parts,secondary=False):
    a=[np.asarray(p,dtype=float).reshape(-1,6) for p in parts]
    if secondary:a=[p[np.isfinite(p[:,4])] for p in a]
    sizes=dict(zip(NAMES,[len(p) for p in a]))
    teams=dict(zip(NAMES,[len(set(p[:,0])) for p in a]))
    if set(a[0][:,0])&set(a[1][:,0]) or set(a[0][:,0])&set(a[2][:,0]) or set(a[1][:,0])&set(a[2][:,0]):
        raise ValueError('team split leakage')
    output={'sizes':sizes,'team_counts':teams}
    if sizes['train']<10 or sizes['test']<5:
        return {**output,'status':'insufficient_for_exploratory_fit'}
    specs={'mean':[], 'B_1500':[1], 'S_400':[2], 'R_gap':[3], 'M_1500_gap':[1,3]}
    if secondary:specs={'identity_800':None,'B_prior_800':[4],'M_prior_800_1500_gap':[4,1,3]}
    predictions={};reports={}
    for label,cols in specs.items():
        if cols is None:
            pc=a[1][:,4];pt=a[2][:,4]
        else:
            def design(p):return np.column_stack((np.ones(len(p)),p[:,cols]))
            X=design(a[0])
            coef,_,rank,_=np.linalg.lstsq(X,a[0][:,5],rcond=None)
            if rank!=X.shape[1]:
                reports[label]={'status':'rank_deficient'};continue
            pc=design(a[1])@coef;pt=design(a[2])@coef
        err=pt-a[2][:,5]
        if not np.isfinite(err).all():raise ValueError('nonfinite predictions')
        predictions[label]=err
        result=dict(mae=float(np.mean(abs(err))),rmse=float(np.sqrt(np.mean(err**2))),
            bias=float(err.mean()),max_abs=float(abs(err).max()),within_10=proportion(abs(err)<=10))
        if sizes['cal']>=9:
            k=math.ceil((sizes['cal']+1)*.9)
            if k<=sizes['cal']:
                radius=float(np.sort(abs(pc-a[1][:,5]))[k-1])
                result['interval']={'radius':radius,'median_width':2*radius,'coverage':proportion(abs(err)<=radius)}
        reports[label]=result
    output['models']=reports
    b,m=('B_prior_800','M_prior_800_1500_gap') if secondary else ('B_1500','M_1500_gap')
    if b in predictions and m in predictions:
        delta=abs(predictions[b])-abs(predictions[m])
        gain=reports[b]['mae']-reports[m]['mae']
        relative=gain/reports[b]['mae'] if reports[b]['mae'] else None
        output['increment']={'gain_s':gain,'relative_gain':relative,
            'median_paired_gain_s':float(np.median(delta)),
            'improved':int((delta>0).sum()),'worse':int((delta<0).sum()),'equal':int((delta==0).sum())}
        if not secondary:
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
            'primary':evaluate(parts),'prior_800_secondary':evaluate(parts,True)}
    return output

if __name__=='__main__':
    print(json.dumps(main(Path(sys.argv[1])),indent=2,sort_keys=True,allow_nan=False))
