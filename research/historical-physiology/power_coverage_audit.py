"""Stress-test missing cycling power channels in the frozen cycling archives."""
import argparse
from collections import Counter
from datetime import timedelta
import json
from pathlib import Path
import numpy as np
from goldencheetah_field_pilot import Session
from historical_coach_dossier import first_week
from coach_session_console import inspect_period, verified_archive
from coach_session_expected import reference_complete
from coach_session_console_audit import scalar_reference
from coach_session_view import page


def audit(manifest, directory):
    totals=Counter()
    for pos in (2,4,6,8,10):
        try:
            sessions=verified_archive(manifest,directory,pos)
        except (OSError,ValueError,TypeError,KeyError,IndexError):
            totals["source_unavailable"]+=2
            continue
        first_end,_=first_week(sessions)
        if first_end is None:
            totals["no_anchor"]+=2
            continue
        for week in (0,1):
            end=first_end+timedelta(days=7*week)
            start=end-timedelta(days=7)
            scope=[s for s in sessions if start<=s.start<end and s.verified_cycling]
            result,complete=inspect_period(scope,start,end,190,210)
            expected=scalar_reference(scope,start,end,190,210)
            if result!=expected or complete!=reference_complete(scope,start,end):
                raise ValueError("Independent replay differs")
            if result[0]:
                totals["positive_complete" if complete else "positive_partial"]+=1
            else:
                totals["negative_supported" if complete else "absence_indeterminate"]+=1
            # Keep the original anchor, metadata and times even when every watt is missing.
            masked=[Session(s.start,True,s.elapsed_s,np.full(len(s.watts),np.nan)) for s in scope]
            missing,coverage=inspect_period(masked,start,end,190,210)
            html=page("archive",(190,210),start,end,missing,coverage)
            if missing[0] is not None or coverage or 'data-state="insufficient_signal"' not in html:
                raise ValueError("Missing signal yielded a claim")
            totals["masked_abstained"]+=1
    return dict(totals)


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("manifest",type=Path)
    cli.add_argument("directory",type=Path)
    args=cli.parse_args()
    print(json.dumps(audit(args.manifest,args.directory),indent=2))
