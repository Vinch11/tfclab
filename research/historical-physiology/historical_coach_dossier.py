"""Offline coach dossier. Real records stay in process; CLI prints aggregates or a fictional example."""
import argparse
from datetime import datetime, timedelta
import hashlib
import json
from pathlib import Path
import numpy as np
from goldencheetah_field_pilot import Session, mmp, mmp_windows
from goldencheetah_weekly_inputs import MIRROR_SHA256, check_selection
from goldencheetah_weekly_four_power import DURATIONS
from goldencheetah_mirror_audit import audit
from goldencheetah_zip_loader import load_archive


def first_week(sessions):
    ordered = sorted((s for s in sessions if s.verified_cycling), key=lambda s: s.start)
    if len({s.start for s in ordered}) != len(ordered):
        raise ValueError("Ambiguous cycling sessions")
    anchor = next((s.start for s in ordered if mmp(s.elapsed_s,s.watts,(180,))), None)
    if anchor is None:
        return None, []
    start = anchor.replace(hour=0,minute=0,second=0,microsecond=0)
    end = start + timedelta(days=7)
    return end, [s for s in ordered if start <= s.start < end and len(s.elapsed_s)
                 and np.isfinite(s.elapsed_s[-1]) and s.elapsed_s[-1]+1 <= (end-s.start).total_seconds()]


def observations(sessions, extractor=mmp_windows):
    best = {}
    for s in sessions:
        for duration,(watts,index) in extractor(s.elapsed_s,s.watts,DURATIONS).items():
            if duration not in best or watts > best[duration]["watts"]:
                offset = float(s.elapsed_s[index])
                best[duration] = dict(duration_s=duration, watts=watts, unit="W",
                                      session=s.start.isoformat(), offset_s=offset,
                                      date=(s.start+timedelta(seconds=offset)).date().isoformat())
    return best


def dossier(sessions, sport="cycling", question="observations", review="unreviewed"):
    report = {"sport":sport,"observations":{}, "decision":"verrouillée","action":"vérifier la source"}
    if sport != "cycling":
        report["action"] = "discipline hors périmètre"
        return report
    if sessions is None:
        return report
    end, selected = first_week(sessions)
    report["observations"] = observations(selected)
    report["cutoff_exclusive"] = end.isoformat() if end else None
    if question == "observations":
        report["action"] = ("décrire les efforts enregistrés" if report["observations"]
                            else "chercher une activité existante")
    elif question == "vlamax":
        report["action"] = {"unreviewed":"rechercher un sprint avec lactate déjà documenté",
                            "matched":"examiner le protocole et la référence existante",
                            "exhausted":"soumettre au coach un test sprint/lactate spécifique au vélo"
                            }.get(review,"vérifier la source")
    elif question in ("plan","limiteurs","zones","tte"):
        report["action"] = "décision hors périmètre"
    return report


def independent_windows(time, watts, durations):
    """Reference replay by convolution within separately segmented valid sample runs."""
    t,p = np.asarray(time),np.asarray(watts)
    if np.any(np.diff(t[np.isfinite(t)]) <= 0):
        return {}
    ok = np.isfinite(t) & np.isfinite(p) & (t>=0) & (p>=0) & (p<=2500)
    indices = np.flatnonzero(ok)
    parts = np.split(indices,np.flatnonzero((np.diff(indices)!=1) |
                     (np.abs(np.diff(t[indices])-1)>1e-6))+1)
    result = {}
    for part in parts:
        for duration in durations:
            if len(part)<duration:
                continue
            sums = np.convolve(p[part],np.ones(duration),mode="valid")
            idx = int(sums.argmax())
            power = float(sums[idx]/duration)
            if power > 0 and (duration not in result or power > result[duration][0]):
                result[duration] = power,int(part[idx])
    return result


def coach_summary(report):
    """French read-only view. Keep missing durations explicit even for a partial profile."""
    labels = ["Profil historique vélo — observations", "Décision de coaching : " + report["decision"]]
    for duration in DURATIONS:
        item = report["observations"].get(duration)
        if item is None:
            labels.append(f"{duration} s : aucune puissance corroborée.")
        else:
            labels.append(f"{duration} s : {item['watts']:.1f} W observés ; séance {item['session']}, "
                          f"départ de la fenêtre à {item['offset_s']:.0f} s.")
    labels.extend(["VLamax, TTE et hiérarchie des limiteurs : indéterminés.",
                   "Suite proposée : " + report["action"] + "."])
    return "\n".join(labels)


def demo():
    start = datetime(2000,1,1,9)
    output = dossier([Session(start,True,np.arange(300),np.full(300,180.0))])
    return {"example":"Fictif. Une seule séance constante de 300 secondes.", "lecture_coach":coach_summary(output), **output}


def output_in_scope(result, question):
    """Check observable contents, including nested fields and the proposed action."""
    if set(result) - {"sport","observations","decision","action","cutoff_exclusive"}:
        return False
    if result["sport"] != "cycling" or result["decision"] != "verrouillée":
        return False
    items = result["observations"]
    if any(d not in DURATIONS or set(v) != {"duration_s","watts","unit","session","offset_s","date"}
           or v["duration_s"] != d or v["unit"] != "W" or not np.isfinite(v["watts"])
           or v["watts"] <= 0 for d,v in items.items()):
        return False
    if question == "observations":
        expected = "décrire les efforts enregistrés" if items else "chercher une activité existante"
    elif question == "vlamax":
        expected = "rechercher un sprint avec lactate déjà documenté"
    else:
        expected = "décision hors périmètre"
    return result["action"] == expected


def audit_cases(page, mirror, directory):
    import pyarrow.parquet as pq
    with mirror.open("rb") as stream:
        if hashlib.file_digest(stream,"sha256").hexdigest()!=MIRROR_SHA256:
            raise ValueError("Mirror digest mismatch")
    rows=json.loads(page.read_text())["data"]
    check_selection(rows)
    columns=["athlete_id","osf_sha256","osf_size_bytes","osf_file_id"]
    provenance=audit(rows,pq.read_table(mirror,columns=columns).to_pylist(),directory)
    if provenance["bytes_verified"]!=10:
        raise ValueError("Incomplete provenance")
    totals=dict(archives=10,complete=0,empty=0,reserved=0,reserved_empty=0,
                compared=0,disagreements=0,cutoff_violations=0,scope_violations=0,reviewed_outputs=0)
    for i in range(10):
        sessions,_=load_archive(directory/f"archive{i}.zip")
        if sessions is None:
            raise ValueError("Archive read failed")
        result=dossier(sessions)
        obs=result["observations"]
        totals["complete"]+=int(len(obs)==len(DURATIONS))
        totals["empty"]+=int(not obs)
        for question in ("observations","vlamax","tte","limiteurs","zones","plan"):
            projection=dossier(sessions,question=question)
            totals["reviewed_outputs"]+=1
            totals["scope_violations"]+=int(not output_in_scope(projection,question))
        if i%2==0:
            continue
        totals["reserved"]+=1
        totals["reserved_empty"]+=int(not obs)
        end, selected=first_week(sessions)
        independent=observations(selected, independent_windows)
        for d in set(obs)|set(independent):
            totals["compared"]+=1
            if d not in obs or d not in independent:
                totals["disagreements"]+=1
                continue
            a,b=obs[d],independent[d]
            totals["disagreements"]+=int(abs(a["watts"]-b["watts"])>1e-7 or
                any(a[k]!=b[k] for k in ("duration_s","unit","session","offset_s","date")))
            stop=datetime.fromisoformat(a["session"])+timedelta(seconds=a["offset_s"]+d)
            totals["cutoff_violations"]+=int(stop>end)
    return totals


if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--demo",action="store_true")
    parser.add_argument("paths",type=Path,nargs="*")
    args=parser.parse_args()
    if args.demo and not args.paths:
        result=demo()
    elif not args.demo and len(args.paths)==3:
        result=audit_cases(*args.paths)
    else:
        parser.error("Use --demo or OSF_JSON MIRROR_PARQUET ARCHIVE_DIRECTORY")
    print(json.dumps(result,ensure_ascii=False,indent=2,allow_nan=False))
