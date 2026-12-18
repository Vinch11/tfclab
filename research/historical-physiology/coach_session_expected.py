"""Reference expected values for the browser checks. Use only in a local pipe."""
import json
import math
from datetime import timedelta
from pathlib import Path
import sys
from historical_coach_dossier import first_week
from coach_session_console import verified_archive
from coach_session_console_audit import scalar_reference


def reference_complete(sessions,start,end):
    enough=False
    for session in sessions:
        if not session.verified_cycling or not start<=session.start<end:
            continue
        t,w=session.elapsed_s,session.watts
        if not len(t) or len(t)!=len(w) or not any(abs(t[0]-origin)<=1e-6 for origin in (0,1)):
            return False
        for i,(stamp,power) in enumerate(zip(t,w)):
            if (not math.isfinite(stamp) or stamp<0 or not math.isfinite(power) or not 0<=power<=2500 or
                (i and abs(stamp-t[i-1]-1)>1e-6)):
                return False
        if t[-1]+1>(end-session.start).total_seconds():
            return False
        enough |= len(t)>=30
    return bool(enough)


def expected(manifest,directory,position):
    try:
        sessions=verified_archive(manifest,directory,position)
        first_end,_=first_week(sessions)
    except (OSError,ValueError,TypeError,KeyError,IndexError):
        return [{"state":"unavailable"}]*2
    if first_end is None: return [{"state":"no_period"}]*2
    results=[]
    for week in (0,1):
        end=first_end+timedelta(days=7*week)
        start=end-timedelta(days=7)
        hit,_,_=scalar_reference(sessions,start,end,190,210)
        complete=reference_complete(sessions,start,end)
        state="observed" if hit else ("no_segment" if complete else "insufficient_signal")
        r=dict(state=state,coverage="complete" if complete else "partial",start=str(start.date()),end=str(end.date()))
        if hit:
            r.update(headline=f"{hit.seconds//60} min {hit.seconds%60:02d} s",
                     session=hit.session.isoformat(),offset=f"{hit.offset:g} s")
        results.append(r)
    return results

if __name__=="__main__":
    print(json.dumps(expected(Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3]))))
