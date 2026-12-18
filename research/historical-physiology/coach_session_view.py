"""Standalone French research view. Prints HTML locally. Only the fictional demo is tracked."""
import argparse
from datetime import datetime, timedelta
from html import escape
from pathlib import Path
import sys

from coach_session_console import QUESTIONS, allowed_band, demo_sessions, inspect_period, verified_archive
from historical_coach_dossier import first_week

STYLE = """
:root{color-scheme:light;font:17px/1.5 system-ui,sans-serif;color:#142c45;background:#eff4f7}
*{box-sizing:border-box}body{margin:0}main{max-width:860px;margin:0 auto;padding:32px 18px 56px}
header{border-top:5px solid #166077;padding:16px 0 12px}.tag{font-weight:650;color:#275c6a}
h1{font-size:clamp(1.65rem,5vw,2.4rem);line-height:1.13;margin:.3em 0}
h2{font-size:1.16rem;margin:0 0 .45rem}p{margin:.5rem 0}.meta{color:#40566a}
section{padding:20px;margin-top:14px;background:white;border-radius:12px;border:1px solid #d5e0e6}
output{display:block;color:#164e64;font-weight:720;font-size:clamp(1.45rem,6vw,2.3rem)}
dl{display:grid;grid-template-columns:max-content 1fr;gap:4px 16px}dt{font-weight:620}dd{margin:0;overflow-wrap:anywhere}
details{border-top:1px solid #d5e0e6;padding:8px 0}summary{cursor:pointer;color:#164e64;font-weight:650}
summary:focus-visible{outline:3px solid #166077;outline-offset:3px}
@media(max-width:480px){main{padding:16px 12px}section{padding:15px}dl{display:block}dd{margin-bottom:6px}}
"""
TITLES={"vlamax":"VLamax","tte":"Temps au seuil","priorite":"Priorité d’entraînement","plan":"Plan et zones"}


def page(kind, band, start=None, end=None, result=None, complete=False, unavailable=None):
    lo,hi=band
    allowed_band(lo,hi)
    source="Démonstration fictive" if kind=="demo" else "Archive publique GoldenCheetah"
    intro=f"Vélo · {source} · Recherche hors ligne"
    provenance=""
    coverage="unknown"
    if unavailable:
        state="unavailable"
        headline="Lecture indisponible"
        detail="Vérifier la source et son rattachement avant de conclure sur les efforts."
    elif start is None or end is None or result is None:
        state="no_period"
        headline="Période indéterminée"
        detail="L’historique ne fournit pas l’ancrage requis pour choisir ces semaines."
    else:
        hit,reviewed,excluded=result
        coverage="complete" if complete else "partial"
        if hit:
            state="observed"
            headline=f"{hit.seconds//60} min {hit.seconds%60:02d} s"
            detail="Plus long passage continu documenté dans la bande."
            if not complete:
                detail+=" Couverture partielle : un passage plus long a pu échapper à l’enregistrement."
            when=(hit.session+timedelta(seconds=hit.offset)).isoformat()
            provenance=(f"<dl><dt>Séance</dt><dd id='session'>{hit.session.isoformat()}</dd>"
                        f"<dt>Début du passage</dt><dd>{when}</dd>"
                        f"<dt>Décalage</dt><dd id='offset'>{hit.offset:g} s</dd></dl>")
        elif complete:
            state="no_segment"
            headline="Aucun passage documenté"
            detail="Aucun passage continu d’au moins 30 s dans les séances retenues."
        else:
            state="insufficient_signal"
            headline="Absence indéterminée"
            detail="Vérifier les enregistrements vélo existants et la continuité de la puissance avant de conclure."
        provenance+=f"<p>{reviewed} séance(s) vélo avec puissance examinée(s) · {excluded} écartée(s) dans la période.</p>"
    period=(f"<p class='meta' id='period'>Du {start.date()} au {end.date()} (fin exclue), "
            "selon l’horloge du fichier source.</p>") if start and end else ""
    reviews="".join(f"<details><summary>{escape(title)}</summary><p>{escape(QUESTIONS[key])}</p></details>"
                    for key,title in TITLES.items())
    return f"""<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; form-action 'none'; base-uri 'none'">
<title>TFCLab · Lecture des efforts vélo</title><style>{STYLE}</style></head>
<body><main><header><p class="tag">{intro}</p><h1>Lecture des efforts vélo</h1>{period}</header>
<section aria-labelledby="band"><h2 id="band">Puissance enregistrée entre {lo:g} et {hi:g} W</h2>
<output data-state="{state}" data-coverage="{coverage}">{headline}</output><p>{detail}</p>{provenance}
<p class="meta">La bande est une question posée en watts. Seuil individuel, maximalité et épuisement restent indéterminés.</p></section>
<section aria-labelledby="review"><h2 id="review">Décisions à examiner</h2>{reviews}</section></main></body></html>"""


def archive_page(manifest,directory,position,week,band):
    allowed_band(*band)
    if week not in (1,2): raise ValueError("Semaine hors périmètre")
    try:
        sessions=verified_archive(manifest,directory,position)
        first_end,_=first_week(sessions)
        if first_end is None: return page("archive",band),2
        end=first_end+timedelta(days=(week-1)*7)
        start=end-timedelta(days=7)
        return page("archive",band,start,end,*inspect_period(sessions,start,end,*band)),0
    except (OSError,ValueError,TypeError,KeyError,IndexError):
        return page("archive",band,unavailable=True),2


def main():
    cli=argparse.ArgumentParser(description="Lecture locale hors ligne de la durée observée.")
    src=cli.add_mutually_exclusive_group(required=True)
    src.add_argument("--demo",action="store_true");src.add_argument("--archive",type=int,choices=range(1,11))
    cli.add_argument("--manifest",type=Path);cli.add_argument("--directory",type=Path)
    cli.add_argument("--week",type=int,choices=(1,2),default=1)
    cli.add_argument("--band",type=float,nargs=2,default=(190,210))
    args=cli.parse_args()
    try: allowed_band(*args.band)
    except ValueError as exc: cli.error(str(exc))
    if args.demo:
        if args.manifest or args.directory: cli.error("La démonstration utilise uniquement son jeu fictif.")
        start=datetime(2000,1,1)+timedelta(days=7*(args.week-1));end=start+timedelta(days=7)
        print(page("demo",args.band,start,end,*inspect_period(demo_sessions(),start,end,*args.band)))
        return 0
    if not args.manifest or not args.directory: cli.error("Indiquer le manifeste et le répertoire des archives.")
    html,code=archive_page(args.manifest,args.directory,args.archive,args.week,args.band)
    print(html)
    return code


if __name__=="__main__":
    sys.exit(main())
