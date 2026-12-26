"""Research-only, loopback read-only Brief and blinded reviewer separation.
No database, production modules, file server, prompts or model access.
Local capabilities are not production authentication or OS isolation.
"""
import argparse
import base64
from collections import Counter
import hmac
from html import escape
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import re
import secrets

from directCoachReview import VERSION, QUESTIONS, LABELS, digest, html_packet

FACTS = {"source","sport","jours","bande_w","objectif","reference_lactate","critere_arret",
         "fichiers_examines","fichiers_ecartes","continuite","passage_s"}
SOURCE = {"source_rattachee","source_indisponible","periode_indeterminee"}

def load_packet(path, expected):
    path = Path(path)
    if path.name != "packet.json" or path.parent.name != "reviewer" or path.parent.is_symlink():
        raise ValueError("Only the explicit reviewer packet is admissible")
    with os.fdopen(os.open(path, os.O_RDONLY | os.O_NOFOLLOW), "r") as f:
        p = json.load(f)
    if digest(p) != expected: raise ValueError("Frozen packet digest differs")
    if set(p)!={"version","cases","questions","actions"} or p["version"]!=VERSION or p["questions"]!=QUESTIONS or p["actions"]!=LABELS:
        raise ValueError("Unexpected packet schema")
    ids=set()
    for c in p["cases"]:
        if set(c)!={"case_id","facts"} or not re.fullmatch(r"[a-f0-9]{20}",c["case_id"]) or c["case_id"] in ids:
            raise ValueError("Unexpected case schema")
        ids.add(c["case_id"])
        f=c["facts"]
        if set(f)!=FACTS or f["source"] not in SOURCE or f["sport"]!="velo" or f["jours"]!=7 or f["bande_w"]!=[190,210]:
            raise ValueError("Unexpected scope")
        if any(f[k] is not None for k in ("objectif","reference_lactate","critere_arret")):
            raise ValueError("Out-of-scope physiological inputs")
        if f["source"]=="source_rattachee":
            if type(f["continuite"]) is not bool or any(type(f[k]) is not int or f[k]<0 for k in ("fichiers_examines","fichiers_ecartes")):
                raise ValueError("Missing signal facts")
            if f["passage_s"] is not None and (type(f["passage_s"]) is not int or f["passage_s"]<30):
                raise ValueError("Invalid observed duration")
        elif any(f[k] is not None for k in ("fichiers_examines","fichiers_ecartes","continuite","passage_s")):
            raise ValueError("Unattached source must remain unknown")
    if len(ids)!=10: raise ValueError("Frozen case count differs")
    return p

def summary(p):
    totals=Counter()
    for c in p["cases"]:
        f=c["facts"]
        if f["source"]!="source_rattachee": totals["unattached"]+=1
        elif f["passage_s"] is not None: totals["recorded_passage"]+=1
        elif f["continuite"]: totals["absence_supported"]+=1
        else: totals["absence_unknown"]+=1
    return dict(cases=len(p["cases"]),questions=len(p["cases"])*len(QUESTIONS),
        **{k:totals[k] for k in ("unattached","recorded_passage","absence_supported","absence_unknown")})

def coach_html(s):
    cards=[("Dossiers historiques",s["cases"]),("Questions de revue préparées",s["questions"]),
           ("Passage documenté",s["recorded_passage"]),("Absence étayée dans les fichiers admis",s["absence_supported"]),
           ("Absence indéterminée",s["absence_unknown"]),("Source non rattachée",s["unattached"])]
    # Only aggregate counts rendered; no case identifier, individual duration or model action.
    counts="".join(f"<section><h2>{escape(k)}</h2><strong>{v}</strong></section>" for k,v in cards)
    return f"""<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>TFCLab — Brief coach, recherche</title>
<style>body{{margin:0;background:#f1f5f9;color:#152f45;font:16px/1.5 system-ui,sans-serif}}main{{max-width:880px;margin:auto;padding:24px 16px}}header{{border-top:5px solid #166077;padding-top:12px}}h1{{line-height:1.15}}h2{{font-size:1rem;margin:.2rem 0}}.grid{{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:10px}}section{{padding:16px;border:1px solid #ccdbe6;border-radius:12px;background:white}}strong{{font-size:1.65rem}}dt{{font-weight:650;margin-top:12px}}dd{{margin:0}}</style></head>
<body><main><header><p>Recherche locale · Lecture seule · Vélo</p><h1>Brief coach — état réel des preuves</h1>
<p>5 archives réservées, 2 semaines chacune. Bande descriptive 190–210 W, passage continu ≥30 s. Aucun diagnostic prescriptif.</p></header>
<div class="grid">{counts}</div>
<h2>Hiérarchie et paramètres</h2><dl><dt>Hiérarchie actuelle confirmée</dt><dd>Non fournie dans ce corpus ; aucun rang affirmé ni recalculé.</dd>
<dt>Objectif et hypothèses de limiteurs</dt><dd>Objectif non documenté ; aucun classement.</dd>
<dt>VLamax</dt><dd>Référence lactate non fournie ; estimation individuelle non validée.</dd>
<dt>TTE</dt><dd>Critère d’arrêt et intensité de référence physiologique absents ; durée observée distincte du TTE.</dd>
<dt>Durabilité</dt><dd>Aucune mesure pré/post comparable fournie ; axe distinct.</dd>
<dt>CP/PMA, VO₂peak, LT1/LT2/MLSS</dt><dd>Ancrages physiologiques admissibles non fournis dans ce paquet.</dd></dl>
<h2>Revue et limites</h2><p>Avis indépendants non chargés. Résultats modèle scellés séparément. Ni avis coach, ni nouveau test imposé, ni modification de zones ou de plan. Aucun contenu pour IA externe.</p></main></body></html>"""

class LocalServer(ThreadingHTTPServer):
    daemon_threads=True
    allow_reuse_address=False

def make_server(packet, port=0):
    # Pre-render both views before serving; the handler has no filesystem interface.
    tokens={role:secrets.token_urlsafe(32) for role in ("coach","reviewer")}
    pages={"/coach":coach_html(summary(packet)).encode(),"/reviewer":html_packet(packet).encode()}
    roles={"/coach":"coach","/reviewer":"reviewer"}
    class Handler(BaseHTTPRequestHandler):
        def log_message(self,*a): pass
        def reply(self,status,body=b"",realm=None):
            self.send_response(status)
            self.send_header("Content-Type","text/html; charset=utf-8" if status==200 else "text/plain; charset=utf-8")
            self.send_header("Cache-Control","no-store, private")
            self.send_header("X-Content-Type-Options","nosniff")
            self.send_header("Referrer-Policy","no-referrer")
            self.send_header("X-Frame-Options","DENY")
            self.send_header("Content-Security-Policy","default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'; frame-ancestors 'none'")
            if realm: self.send_header("WWW-Authenticate",f'Basic realm="TFCLab-{realm}", charset="UTF-8"')
            self.send_header("Content-Length",str(len(body)));self.end_headers()
            if self.command!="HEAD": self.wfile.write(body)
        def allowed_host(self):
            return self.headers.get_all("Host")==[f"127.0.0.1:{self.server.server_port}"]
        def do_GET(self):
            if not self.allowed_host(): return self.reply(403)
            if self.path not in pages: return self.reply(404)
            role=roles[self.path]
            auth=self.headers.get_all("Authorization") or []
            expected="Basic "+base64.b64encode(f"{role}:{tokens[role]}".encode()).decode()
            if len(auth)!=1 or not hmac.compare_digest(auth[0],expected):
                return self.reply(401,realm=role)
            return self.reply(200,pages[self.path])
        def reject(self): return self.reply(405)
        do_HEAD=do_POST=do_PUT=do_PATCH=do_DELETE=do_OPTIONS=do_TRACE=do_CONNECT=reject
    return LocalServer(("127.0.0.1",port),Handler),tokens

def main():
    a=argparse.ArgumentParser(description=__doc__)
    a.add_argument("packet",type=Path);a.add_argument("sha256");a.add_argument("--port",type=int,default=0)
    x=a.parse_args()
    p=load_packet(x.packet,x.sha256); server,tokens=make_server(p,x.port)
    # Display only to the local operator; never commit or send tokens.
    for role,token in tokens.items(): print(f"http://127.0.0.1:{server.server_port}/{role} — utilisateur {role}, mot de passe {token}",flush=True)
    try: server.serve_forever()
    except KeyboardInterrupt: pass
    finally: server.server_close()
if __name__=="__main__": main()
