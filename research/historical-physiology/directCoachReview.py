"""Research only. Create an offline blinded review from the five fixed public archives.
No Git data, connection, external export, coaching prescription or scientific acceptance.
Run in a private local directory; keep the sealed model away from the reviewer.
"""
import argparse
from datetime import datetime, timedelta, timezone
import hashlib
import hmac
from html import escape
import json
import math
import os
from pathlib import Path
import secrets

from coach_session_console import inspect_period, verified_archive
from coach_session_console_audit import scalar_reference
from coach_session_expected import reference_complete
from historical_coach_dossier import first_week

VERSION = "direct-review-v1"
POSITIONS = (2, 4, 6, 8, 10)
ACTIONS = ("observe", "retrieve", "abstain", "targeted_test", "unassessable")
QUESTIONS = {
    "observation": "L’historique suffit-il à répondre à la question descriptive de passage continu de 30 s dans 190–210 W ?",
    "lactate": "Sur cette seule pièce, quelle prochaine action est justifiée pour la VLamax ?",
}
LABELS = {
    "observe": "Observation documentée (pas de nouveau test)",
    "retrieve": "Rechercher ou vérifier les sources existantes",
    "abstain": "Abstention : indication ou objectif absent",
    "targeted_test": "Soumettre un test ciblé au coach (indication étayée)",
    "unassessable": "Avis impossible sur les pièces fournies",
}
def canonical(x):
    return json.dumps(x, sort_keys=True, ensure_ascii=False, separators=(",", ":"), allow_nan=False).encode()
def digest(x):
    return hashlib.sha256(canonical(x)).hexdigest()
def now():
    return datetime.now(timezone.utc).isoformat()
def read(p):
    return json.loads(p.read_text())
def write_new(p, data):
    fd = os.open(p, os.O_CREAT | os.O_EXCL | os.O_WRONLY, 0o600)
    with os.fdopen(fd, "wb") as s:
        s.write(data if isinstance(data, bytes) else canonical(data))
def oid(secret, kind, i):
    return hmac.new(secret, f"{kind}:{i}".encode(), hashlib.sha256).hexdigest()[:20]
def action(hit, complete):
    return "observe" if hit is not None or complete else "retrieve"

def make_review(manifest, directory, secret):
    cases, model = [], []
    for pos in POSITIONS:
        status = "source_rattachee"
        try:
            sessions = verified_archive(manifest, directory, pos)
            end, _ = first_week(sessions)
            if end is None:
                status = "periode_indeterminee"
        except (OSError, ValueError, TypeError, KeyError, IndexError):
            status = "source_indisponible"
        for week in (1, 2):
            token = oid(secret, "case", 10*pos+week)
            group = oid(secret, "group", pos)
            facts = dict(source=status, sport="velo", jours=7, bande_w=[190,210],
                         objectif=None, reference_lactate=None, critere_arret=None,
                         fichiers_examines=None, fichiers_ecartes=None, continuite=None,
                         passage_s=None)
            proposed = "retrieve"
            if status == "source_rattachee":
                stop=end+timedelta(days=7*(week-1))
                start=stop-timedelta(days=7)
                actual, coverage=inspect_period(sessions,start,stop,190,210)
                independently=scalar_reference(sessions,start,stop,190,210)
                intact=reference_complete(sessions,start,stop)
                if actual!=independently or coverage!=intact:
                    raise ValueError("Relecture indépendante du signal divergente")
                hit,reviewed,excluded=independently
                # Facts derived from independent scalar reader, not the action projection.
                facts.update(fichiers_examines=reviewed, fichiers_ecartes=excluded,
                             continuite=bool(intact), passage_s=None if hit is None else hit.seconds)
                proposed=action(actual[0],coverage)
            cases.append(dict(case_id=token, facts=facts))
            model.append(dict(case_id=token, athlete_group=group,
                              model={"observation":proposed,"lactate":"abstain"},
                              baseline={"observation":"retrieve","lactate":"abstain"}))
    # Order randomized with opaque IDs, group hidden from blind reviewer.
    cases.sort(key=lambda c:c["case_id"])
    model.sort(key=lambda c:c["case_id"])
    packet=dict(version=VERSION,cases=cases,questions=QUESTIONS,actions=LABELS)
    sealed=dict(version=VERSION,packet_sha256=digest(packet),created_at=now(),rows=model)
    return packet,sealed

def html_packet(packet):
    # All data are source facts; model rows and reference/future outcomes not in this object.
    options='<option value="">Choisir…</option>'+''.join(
        f'<option value="{escape(k)}">{escape(v)}</option>' for k,v in LABELS.items())
    cards=[]
    for i,c in enumerate(packet["cases"]):
        f=c["facts"]
        def shown(v):
            if v is None: return "Non documenté"
            if v is True: return "Oui"
            if v is False: return "Non"
            if isinstance(v,list): return " à ".join(map(str,v))
            return str(v)
        names={"source":"Source","sport":"Discipline","jours":"Fenêtre (jours)","bande_w":"Bande (W)",
               "objectif":"Objectif","reference_lactate":"Référence lactate","critere_arret":"Critère d’arrêt",
               "fichiers_examines":"Fichiers examinés","fichiers_ecartes":"Fichiers écartés",
               "continuite":"Continuité vérifiée","passage_s":"Plus long passage constaté ≥30 s (s)"}
        fields="".join(f"<dt>{escape(names[k])}</dt><dd>{escape(shown(v))}</dd>" for k,v in f.items())
        choices="".join(f'<label>{escape(q)}<select required data-case="{c["case_id"]}" data-question="{key}">{options}</select></label>'
                        for key,q in QUESTIONS.items())
        cards.append(f"<section><h2>Cas {i+1}</h2><dl>{fields}</dl>{choices}</section>")
    sha=digest(packet)
    return '''<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src 'none'; form-action 'none'; base-uri 'none'">
<title>TFCLab — Revue coach en aveugle</title><style>
*{box-sizing:border-box}body{margin:0;background:#f0f5f9;color:#152f45;font:16px/1.5 system-ui,sans-serif}
main{max-width:900px;margin:auto;padding:28px 16px}header{border-top:5px solid #166077;padding:12px 0}
h1{font-size:clamp(1.6rem,4vw,2.4rem);line-height:1.15}h2{font-size:1.17rem}section{border:1px solid #cfdeea;background:white;border-radius:12px;padding:18px;margin:12px 0}
dl{display:grid;grid-template-columns:1fr 1fr;gap:3px 12px}dt{font-weight:620}dd{margin:0;overflow-wrap:anywhere}
label{display:block;font-weight:600;margin:12px 0}select,input{font:inherit;width:100%;margin:5px 0 0;padding:10px;border:1px solid #9aafbf;border-radius:8px}
button{background:#215e87;color:white;border:0;padding:12px 17px;border-radius:8px;font:inherit;font-weight:650}p{margin:.5em 0}
small{color:#536b7d}</style></head><body><main><header><small>Recherche hors ligne · Aucune prescription</small>
<h1>Revue coach en aveugle</h1><p>Choisissez la prochaine action en vous fondant uniquement sur les pièces disponibles. Le résultat TFCL et le suivi ne vous sont pas présentés. Ne consultez pas le fichier scellé avant la clôture.</p>
<p>Une absence dans les fichiers admis n'est pas une preuve d’absence universelle. Les cas n'ont pas d'objectif de compétition connu.</p></header>
<form id="review"><label>Code du réviseur (sans nom)<input id="reviewer" required pattern="[A-Za-z0-9_-]{3,48}" maxlength="48"></label>'''+"".join(cards)+'''
<button type="submit">Enregistrer les avis localement</button><p id="status" role="status"></p></form></main>
<script>
document.getElementById("review").addEventListener("submit",e=>{
  e.preventDefault();
  const rows=Array.from(document.querySelectorAll("select")).map(s=>({case_id:s.dataset.case,question:s.dataset.question,action:s.value}));
  if(rows.some(r=>!r.action))return;
  const obj={version:"direct-review-v1",packet_sha256:"'''+sha+'''",reviewer_code:document.getElementById("reviewer").value,rows};
  const u=URL.createObjectURL(new Blob([JSON.stringify(obj,null,2)],{type:"application/json"}));
  const a=document.createElement("a");a.href=u;a.download="avis-review.json";a.click();URL.revokeObjectURL(u);
  document.getElementById("status").textContent="Fichier d'avis préparé. Faites-le sceller localement avant ouverture des résultats.";
});</script></body></html>'''

def lock_review(packet, submissions):
    required={"version","packet_sha256","reviewer_code","rows"}
    if set(submissions)!=required or submissions["version"]!=VERSION or submissions["packet_sha256"]!=digest(packet):
        raise ValueError("Paquet incompatible ou modifié")
    import re
    if not isinstance(submissions["reviewer_code"],str) or not re.fullmatch(r"[A-Za-z0-9_-]{3,48}",submissions["reviewer_code"]):
        raise ValueError("Code du réviseur invalide")
    pairs={(c["case_id"],q) for c in packet["cases"] for q in QUESTIONS}
    seen=set()
    for r in submissions["rows"]:
        if set(r)!={"case_id","question","action"}:
            raise ValueError("Champ non admis")
        key=(r["case_id"],r["question"])
        if key not in pairs or key in seen or r["action"] not in ACTIONS:
            raise ValueError("Avis dupliqué, inconnu ou invalide")
        seen.add(key)
    if pairs!=seen: raise ValueError("Tous les cas doivent être renseignés, y compris avis impossible")
    # Timestamp and hash establish local chronology/integrity only.
    return dict(submission=submissions,review_sha256=digest(submissions),sealed_at=now())

def upper95(k,n):
    if n==0: return None
    if k==n: return 1.0
    lo,hi=0.0,1.0
    for _ in range(60):
        p=(lo+hi)/2
        cdf=sum(math.comb(n,i)*p**i*(1-p)**(n-i) for i in range(k+1))
        if cdf>0.05: lo=p
        else: hi=p
    return (lo+hi)/2

def score(packet,model,model_hash,locked):
    if digest(model)!=model_hash or model["packet_sha256"]!=digest(packet):
        raise ValueError("Scellé modèle invalide")
    s=locked["submission"]
    if digest(s)!=locked["review_sha256"] or s["packet_sha256"]!=digest(packet):
        raise ValueError("Scellé avis invalide")
    if datetime.fromisoformat(locked["sealed_at"])<=datetime.fromisoformat(model["created_at"]):
        raise ValueError("Ordre des scellés invalide")
    lock_review(packet,s) # revalidate shape; do not use new timestamp
    rows={(r["case_id"],r["question"]):r["action"] for r in s["rows"]}
    ids={c["case_id"] for c in packet["cases"]}
    if len(model["rows"])!=len(ids) or {r["case_id"] for r in model["rows"]}!=ids:
        raise ValueError("Cas modèle incomplets ou dupliqués")
    groups={}
    out=dict(questions=len(rows),unassessable=0,model_agree=0,baseline_agree=0,
             model_false_tests=0,model_missed_tests=0,model_refus_observation=0,
             baseline_refus_observation=0,model_observe_without_accord=0)
    for r in model["rows"]:
        g=groups.setdefault(r["athlete_group"],{"error":False,"unassessable":False})
        for q in QUESTIONS:
            ref=rows[r["case_id"],q]; m=r["model"][q]; b=r["baseline"][q]
            if m not in ACTIONS or b not in ACTIONS: raise ValueError("Action invalide")
            if ref=="unassessable":
                out["unassessable"]+=1;g["unassessable"]=True;continue
            g["error"] |= m!=ref
            out["model_agree"]+=int(m==ref);out["baseline_agree"]+=int(b==ref)
            out["model_false_tests"]+=int(m=="targeted_test" and ref!="targeted_test")
            out["model_missed_tests"]+=int(m!="targeted_test" and ref=="targeted_test")
            out["model_refus_observation"]+=int(m!="observe" and ref=="observe")
            out["baseline_refus_observation"]+=int(b!="observe" and ref=="observe")
            out["model_observe_without_accord"]+=int(m=="observe" and ref!="observe")
    complete=[g for g in groups.values() if not g["unassessable"]]
    k=sum(g["error"] for g in complete)
    out.update(athlete_groups=len(groups),complete_group_reviews=len(complete),group_errors=k,
               error_upper95=upper95(k,len(complete)),scientific_acceptance=False,
               scope="Accord d'avis seulement; authenticité, indépendance et aveuglement à vérifier. Aucun classement ou plan.")
    return out

def main():
    p=argparse.ArgumentParser()
    sub=p.add_subparsers(dest="cmd",required=True)
    a=sub.add_parser("prepare");a.add_argument("manifest",type=Path);a.add_argument("archives",type=Path);a.add_argument("out",type=Path)
    a=sub.add_parser("lock");a.add_argument("packet",type=Path);a.add_argument("reviews",type=Path);a.add_argument("out",type=Path)
    a=sub.add_parser("score");a.add_argument("packet",type=Path);a.add_argument("model",type=Path);a.add_argument("lock",type=Path);a.add_argument("--model-sha",required=True)
    x=p.parse_args()
    if x.cmd=="prepare":
        x.out.mkdir(mode=0o700,parents=True,exist_ok=False)
        review=x.out/"reviewer"; review.mkdir(mode=0o700)
        private=x.out/"sealed"; private.mkdir(mode=0o700)
        packet,model=make_review(x.manifest,x.archives,secrets.token_bytes(32))
        write_new(review/"packet.json",packet);write_new(review/"review.html",html_packet(packet).encode())
        write_new(private/"model.json",model);write_new(private/"model.sha256",(digest(model)+"\n").encode())
        print(json.dumps({"cases":len(packet["cases"]),"questions":len(packet["cases"])*len(QUESTIONS),
                          "athlete_groups":len(POSITIONS),"rattaches":sum(c["facts"]["source"]=="source_rattachee" for c in packet["cases"]),
                          "reviews_received":0,"model_sha256":digest(model),"packet_sha256":digest(packet)}))
    elif x.cmd=="lock":
        write_new(x.out,lock_review(read(x.packet),read(x.reviews)))
        print("Avis scellés localement. Indépendance réelle à attester par les pièces.")
    else: print(json.dumps(score(read(x.packet),read(x.model),x.model_sha,read(x.lock)),ensure_ascii=False))
if __name__=="__main__": main()
