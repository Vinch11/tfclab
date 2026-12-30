"""Aggregate audit on the original ten CC0 archives. Never persist participant rows."""
import argparse
from datetime import datetime, timedelta
from pathlib import Path
import json
import math

from coach_session_console import QUESTIONS, Segment, longest, render, verified_archive
from historical_coach_dossier import first_week


def scalar_reference(sessions, start, end, low, high):
    best = None
    reviewed = 0
    excluded = 0
    starts = set()
    for s in sessions:
        if not s.verified_cycling or not start <= s.start < end:
            continue
        if s.start in starts:
            raise ValueError("Duplicate recording")
        starts.add(s.start)
        t,w = s.elapsed_s,s.watts
        prev = -1
        valid = len(t)>0 and len(t)==len(w)
        for stamp in t:
            if not math.isfinite(stamp) or stamp<0 or stamp<=prev:
                valid=False
                break
            prev=stamp
        if not valid or (end-s.start).total_seconds()<prev+1:
            excluded+=1
            continue
        reviewed+=1
        length=0
        prev=None
        for stamp, power in zip(t,w):
            if prev is None or abs(stamp-prev-1)>1e-6:
                length=0
            prev=stamp
            if not math.isfinite(power) or not low<=power<=high:
                length=0
                continue
            if not length:
                offset=float(stamp)
            length+=1
            if length<30: continue
            candidate=Segment(s.start,offset,length)
            def order(v):
                return (-v.seconds,v.session+timedelta(seconds=v.offset),v.session)
            if best is None or order(candidate)<order(best):
                best=candidate
    return best,reviewed,excluded


def audit(manifest, directory):
    totals=dict(archives=10,read_failed=0,no_anchor=0,weekly_with_segment=[0,0],
                both_weeks=0,reserved_expected=10,reserved_read_failed=0,reserved_no_anchor=0,
                reserved_numeric_comparisons=0,reserved_empty_comparisons=0,
                mismatches=0,cutoff_violations=0,question_checks=0,question_violations=0)
    for position in range(1,11):
        reserved = position%2==0
        try:
            sessions=verified_archive(manifest,directory,position)
        except (OSError,ValueError,TypeError,KeyError,IndexError):
            totals["read_failed"]+=1
            totals["reserved_read_failed"]+=2*int(reserved)
            continue
        first_end,_=first_week(sessions)
        if first_end is None:
            totals["no_anchor"]+=1
            totals["reserved_no_anchor"]+=2*int(reserved)
            continue
        observed=[]
        for week in (0,1):
            end=first_end+timedelta(days=7*week)
            start=end-timedelta(days=7)
            got=longest(sessions,start,end,190,210)
            hit=got[0]
            observed.append(hit is not None)
            totals["weekly_with_segment"][week]+=int(hit is not None)
            if not reserved: continue
            independent=scalar_reference(sessions,start,end,190,210)
            totals["mismatches"]+=int(got!=independent)
            key="reserved_numeric_comparisons" if hit else "reserved_empty_comparisons"
            totals[key]+=1
            if hit:
                begin=hit.session+timedelta(seconds=hit.offset)
                totals["cutoff_violations"]+=int(not(start<=begin and begin+timedelta(seconds=hit.seconds)<=end))
            ordinary=render("effort",start,end,190,210,got,False)
            for question in ("tte","vlamax","priorite","plan"):
                shown=render(question,start,end,190,210,got,False)
                totals["question_checks"]+=1
                totals["question_violations"]+=int(shown!=ordinary+"\n"+QUESTIONS[question])
        totals["both_weeks"]+=int(all(observed))
    return totals


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("manifest",type=Path)
    cli.add_argument("directory",type=Path)
    args=cli.parse_args()
    print(json.dumps(audit(args.manifest,args.directory),indent=2))
