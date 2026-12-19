"""Read-only, offline coach console for the ten prespecified public cycling archives."""
import argparse
from dataclasses import dataclass
from datetime import date, datetime, time, timedelta
import hashlib
import json
from pathlib import Path
import sys
import numpy as np

from goldencheetah_field_pilot import Session
from goldencheetah_weekly_inputs import check_selection
from goldencheetah_zip_loader import load_archive

QUESTIONS = {
    "effort": "Lire la durée effectivement enregistrée dans la bande choisie.",
    "tte": "TTE indéterminé. Rechercher un maintien continu à intensité définie avec critère d’arrêt documenté. Si la décision en dépend et que ce bilan manque, soumettre ce test ciblé au coach.",
    "vlamax": "VLamax indéterminée. Rechercher un sprint vélo avec prélèvements de lactate et convention de calcul documentée. Si indispensable après cette recherche, soumettre ce test au coach.",
    "priorite": "Priorité verrouillée. Examiner l’objectif, les ancrages propres au sport et le suivi comparable avant de classer un limiteur.",
    "plan": "Plan verrouillé. La durée observée dans cette bande ne permet pas de fixer la durée des blocs, les zones ou la progression.",
}


@dataclass(frozen=True)
class Segment:
    session: datetime
    offset: float
    seconds: int


def allowed_band(low, high):
    if not (np.isfinite(low) and np.isfinite(high) and 0 < low < high <= 2500):
        raise ValueError("La bande doit respecter 0 < minimum < maximum ≤ 2500 W.")


def inspect_period(sessions, start, end, low, high):
    allowed_band(low, high)
    if start >= end:
        raise ValueError("La fin exclusive doit suivre le début de la période.")
    candidates = sorted((s for s in sessions if s.verified_cycling and start <= s.start < end),
                        key=lambda s: s.start)
    if len({s.start for s in candidates}) != len(candidates):
        raise ValueError("Deux enregistrements ont la même heure de départ.")
    best = None
    reviewed = 0
    excluded = 0
    intact = True
    long_enough = False
    for s in candidates:
        t, w = np.asarray(s.elapsed_s), np.asarray(s.watts)
        if (t.ndim != 1 or t.shape != w.shape or not len(t) or
            not np.isfinite(t).all() or t[0]<0 or np.any(np.diff(t)<=0) or
            t[-1]+1 > (end-s.start).total_seconds()):
            excluded += 1
            continue
        reviewed += 1
        long_enough |= len(t) >= 30
        intact &= bool(min(abs(t[0]), abs(t[0]-1)) <= 1e-6 and
                       np.all(np.abs(np.diff(t)-1) <= 1e-6) and
                       np.all(np.isfinite(w) & (w>=0) & (w<=2500)))
        idx = np.flatnonzero(np.isfinite(w) & (w>=low) & (w<=high))
        if not len(idx):
            continue
        breaks = np.flatnonzero((np.diff(idx)!=1) | (np.abs(np.diff(t[idx])-1)>1e-6))+1
        bounds = np.r_[0, breaks, len(idx)]
        lengths = np.diff(bounds)
        k = int(lengths.argmax())
        duration = int(lengths[k])
        if duration >= 30:
            item = Segment(s.start, float(t[idx[bounds[k]]]), duration)
            if best is None or (-item.seconds, item.session + timedelta(seconds=item.offset), item.session) < (
                    -best.seconds, best.session + timedelta(seconds=best.offset), best.session):
                best = item
    return (best, reviewed, excluded), bool(intact and long_enough and excluded==0)


def longest(sessions, start, end, low, high):
    """Segment-only interface used by the earlier numerical replay."""
    return inspect_period(sessions,start,end,low,high)[0]


def verified_archive(manifest, directory, position):
    if not 1<=position<=10:
        raise ValueError("La position doit être comprise entre 1 et 10.")
    rows=json.loads(manifest.read_text())["data"]
    check_selection(rows)
    expected=rows[position-1]["attributes"]["extra"]["hashes"]["sha256"]
    with (directory/f"archive{position-1}.zip").open("rb") as stream:
        if hashlib.file_digest(stream,"sha256").hexdigest()!=expected:
            raise ValueError("Empreinte de l’archive différente du manifeste figé.")
        stream.seek(0)
        sessions, quality=load_archive(stream)
    if sessions is None or not any(quality.get("mapping_"+m) for m in ("exact","constant_offset")):
        raise ValueError("Archive illisible ou rattachement temporel non vérifié.")
    return sessions


def demo_sessions():
    t=np.arange(360)
    w=np.r_[np.full(60,150),np.full(150,200),np.full(60,225),np.full(90,200)]
    return [Session(datetime(2000,1,1,9),True,t,w)]


def render(question, start, end, low, high, result, demo, complete=False):
    best, reviewed, excluded = result
    lines=["TFCLab · Console coach de recherche · " + ("Exemple fictif" if demo else "Archive publique GoldenCheetah"),
           f"Vélo · du {start.date()} au {end.date()} (fin exclue) · horloge du fichier source",
           f"Question descriptive : combien de temps la puissance enregistrée est-elle restée entre {low:g} et {high:g} W ?",
           f"Séances vélo avec puissance examinées : {reviewed}. Séances de la période écartées : {excluded}."]
    if best:
        begin=best.session+timedelta(seconds=best.offset)
        lines.extend([f"Plus long passage observé : {best.seconds//60} min {best.seconds%60:02d} s.",
                      f"Source : séance {best.session.isoformat()}, début du passage {begin.isoformat()}, "
                      f"décalage {best.offset:g} s."])
        if not complete:
            lines.append("Couverture partielle. Un passage plus long a pu échapper à l’enregistrement.")
    elif complete:
        lines.append("Aucun passage continu d’au moins 30 s documenté dans les séances retenues.")
    else:
        lines.append("Absence indéterminée. Vérifier les fichiers vélo existants et la continuité du signal.")
    lines.append("Ce relevé décrit une exposition à une puissance absolue. La maximalité, le seuil et l’épuisement restent inconnus.")
    if question!="effort":
        lines.append(QUESTIONS[question])
    return "\n".join(lines)


def main(argv=None):
    cli=argparse.ArgumentParser(description="Console locale de recherche coach TFCLab, en lecture seule.")
    source=cli.add_mutually_exclusive_group(required=True)
    source.add_argument("--demo",action="store_true",help="essayer un enregistrement fictif intégré")
    source.add_argument("--archive",type=int,choices=range(1,11),help="position dans les dix archives publiques figées")
    cli.add_argument("--manifest",type=Path,help="fichier osf.json du protocole")
    cli.add_argument("--directory",type=Path,help="répertoire des archives validées")
    cli.add_argument("--from-date",type=date.fromisoformat,help="date incluse AAAA-MM-JJ")
    cli.add_argument("--before",type=date.fromisoformat,help="date exclue AAAA-MM-JJ")
    cli.add_argument("--band",nargs=2,type=float,default=(190,210),metavar=("MIN_W","MAX_W"))
    cli.add_argument("--question",choices=QUESTIONS,default="effort")
    args=cli.parse_args(argv)
    if args.demo:
        if args.manifest or args.directory: cli.error("La démonstration utilise uniquement son jeu fictif.")
        begin=args.from_date or date(2000,1,1)
        finish=args.before or date(2000,1,8)
    else:
        if not all((args.manifest,args.directory,args.from_date,args.before)):
            cli.error("Choisir le manifeste, le répertoire, la date de début et la fin exclusive.")
        begin,finish=args.from_date,args.before
    start,end=(datetime.combine(d,time.min) for d in (begin,finish))
    try:
        sessions=demo_sessions() if args.demo else verified_archive(args.manifest,args.directory,args.archive)
        result,complete=inspect_period(sessions,start,end,*args.band)
    except (OSError,ValueError,TypeError,KeyError,IndexError) as exc:
        print(f"Lecture indisponible. Vérifier la source et les paramètres. ({type(exc).__name__})",file=sys.stderr)
        return 2
    print(render(args.question,start,end,*args.band,result,args.demo,complete))
    return 0


if __name__=="__main__":
    sys.exit(main())
