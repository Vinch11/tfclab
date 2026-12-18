"""Reference expected values for the browser checks. Use only in a local pipe."""
import json
from datetime import timedelta
from pathlib import Path
import sys
from historical_coach_dossier import first_week
from coach_session_console import verified_archive
from coach_session_console_audit import scalar_reference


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
        r=dict(state="observed" if hit else "no_segment",start=str(start.date()),end=str(end.date()))
        if hit:
            r.update(headline=f"{hit.seconds//60} min {hit.seconds%60:02d} s",
                     session=hit.session.isoformat(),offset=f"{hit.offset:g} s")
        results.append(r)
    return results

if __name__=="__main__":
    print(json.dumps(expected(Path(sys.argv[1]),Path(sys.argv[2]),int(sys.argv[3]))))
