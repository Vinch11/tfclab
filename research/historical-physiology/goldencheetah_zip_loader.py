"""Research-only adapter for documented OSF raw ZIP schema. No network access.

Ref: GoldenCheetah/OpenData opendata-python/opendata/{models,utils}.py;
official conversion data card GoldenCheetah/opendata-test. CSV secs,power,hr;
JSON RIDES date (UTC), sport, data flags. This strict adapter deliberately does
not implement upstream's progressively less strict date matching.
Only synthetic ZIP fixtures tested; real archive access pending.
"""
import argparse
from collections import Counter
import csv
from datetime import datetime, timedelta
import io
import json
from pathlib import PurePosixPath
from zipfile import ZipFile, BadZipFile
import numpy as np
from goldencheetah_field_pilot import Session, aggregate

SPORT = {"bike","cycling","ride","virtualride","rennrad"}
DATE = "%Y/%m/%d %H:%M:%S UTC"
FILENAME = "%Y_%m_%d_%H_%M_%S.csv"


def matches(files, rides):
    """Return one-to-one mapping or abstain, after testing fixed quarter-hours.
    An offset needs >=2 unique pairs and a unique maximum except when an
    unambiguous exact 1:1 match is the only possible match. Use no signal values.
    A DST/offset change may lower retention; no per-ride heuristic fallback.
    """
    fc = Counter(files)
    rc = Counter(rides)
    valid = {t for t,n in rc.items() if n==1}
    candidates = []
    for minutes in range(-14*60,14*60+1,15):
        delta = timedelta(minutes=minutes)
        pairs = {f:f-delta for f,n in fc.items() if n==1 and f-delta in valid}
        if pairs:
            candidates.append((len(pairs),minutes,pairs))
    if not candidates:
        return {}, "no_match"
    strongest = max(x[0] for x in candidates)
    best = [x for x in candidates if x[0]==strongest]
    if len(best)!=1:
        return {}, "ambiguous_offset"
    n,offset,pairs = best[0]
    if n<2 and not (offset==0 and len(candidates)==1):
        return {}, "insufficient_offset_support"
    return pairs, "exact" if offset==0 else "constant_offset"


def _number(x):
    try:
        return float(x)
    except (ValueError,TypeError):
        return float("nan")


def load_archive(path):
    if path is None:
        return None, {"unavailable":1}
    c = Counter()
    try:
        with ZipFile(path) as z:
            jsons = [x for x in z.namelist() if x.endswith(".json")]
            if len(jsons)!=1:
                return None,{"metadata_missing_or_ambiguous":1}
            try:
                meta = json.loads(z.read(jsons[0]))
                rides = meta["RIDES"]
                if not isinstance(rides,list):
                    raise ValueError
            except (ValueError,KeyError,TypeError,UnicodeError):
                return None,{"invalid_metadata":1}
            filenames, byfile, bydate = [], {}, {}
            for name in z.namelist():
                if not name.endswith(".csv"):
                    continue
                c["csv_total"]+=1
                try:
                    d=datetime.strptime(PurePosixPath(name).name,FILENAME)
                except ValueError:
                    c["invalid_csv_name"]+=1
                    continue
                filenames.append(d)
                byfile[d]=name
            dates=[]
            for ride in rides:
                try:
                    # Only exact documented UTC timestamp syntax.
                    d=datetime.strptime(ride["date"],DATE)
                except (KeyError,ValueError,TypeError):
                    c["invalid_metadata_date"]+=1
                    continue
                dates.append(d)
                bydate[d]=ride
            link, reason=matches(filenames,dates)
            c["mapping_"+reason]+=1
            c["linked_csv"]+=len(link)
            c["unlinked_csv"]+=len(filenames)-len(link)
            sessions=[]
            for f,d in sorted(link.items()):
                ride=bydate[d]
                sport=ride.get("sport")
                if not isinstance(sport,str) or sport.strip().casefold() not in SPORT:
                    c["sport_unverified_or_noncycling"]+=1
                    continue
                c["cycling_metadata"]+=1
                flags=ride.get("data")
                # Require the explicit Power availability flag; zeros are valid
                # only where power channel is reported, not padded sensor absence.
                if not isinstance(flags,str) or "P" not in flags:
                    c["no_power_flag"]+=1
                    continue
                t,p,h=[],[],[]
                try:
                    with z.open(byfile[f]) as stream:
                        reader=csv.DictReader(io.TextIOWrapper(stream,encoding="utf-8-sig"))
                        headers=reader.fieldnames or []
                        if len(set(headers))!=len(headers) or not {"secs","power"}.issubset(headers):
                            c["schema_rejected"]+=1
                            continue
                        has_hr = "H" in flags and "hr" in headers
                        for row in reader:
                            if None in row:
                                raise ValueError("unexpected CSV fields")
                            t.append(_number(row.get("secs")))
                            p.append(_number(row.get("power")))
                            if has_hr:
                                h.append(_number(row.get("hr")))
                    sessions.append(Session(f,True,np.array(t),np.array(p),
                                       np.array(h) if has_hr else None))
                except (BadZipFile,UnicodeError,csv.Error,ValueError):
                    c["csv_parse_failed"]+=1
            return sessions,dict(c)
    except (OSError,BadZipFile,RuntimeError):
        return None,{"unreadable_archive":1}


def run(paths):
    counts=Counter()
    def archives():
        for path in paths:
            sessions, counts_part=load_archive(path)
            counts.update(counts_part)
            yield sessions
    result=aggregate(archives())
    result["loader_admission"]=dict(counts)
    return result


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("archives",nargs="+",help="Local paths; '-' for unavailable preselected archive")
    args=parser.parse_args()
    print(json.dumps(run([None if x=="-" else x for x in args.archives]),indent=2,allow_nan=False))
