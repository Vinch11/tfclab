"""Research-only two-reviewer gate for the already-sealed direct-review-v1 lot.
Phase A has no path to the model. Phase B refuses model access unless both
reviews and the agreement receipt match exactly and all items are resolvable.
Local chronology and codes cannot authenticate human identity/independence.
No individual answers, reviewer codes, packet, receipt or model belong in Git.
"""
import argparse
from datetime import datetime
import json
from pathlib import Path
from directCoachReview import (
    ACTIONS, QUESTIONS, LABELS, VERSION, digest, now, read, write_new,
    lock_review, score as original_score,
)

GATE_VERSION = "direct-review-v1-dual-v1"

def timepoint(s):
    if not isinstance(s, str):
        raise ValueError("Horodatage invalide")
    t = datetime.fromisoformat(s)
    if t.utcoffset() is None:
        raise ValueError("Horodatage sans fuseau")
    return t

def validate_packet(packet):
    if (set(packet) != {"version", "cases", "questions", "actions"}
        or packet["version"] != VERSION or packet["questions"] != QUESTIONS
        or packet["actions"] != LABELS or len(packet["cases"]) != 10
        or any(not isinstance(c["case_id"], str) or not c["case_id"] for c in packet["cases"])
        or len({c["case_id"] for c in packet["cases"]}) != 10):
        raise ValueError("Lot direct-review-v1 incompatible")

def verify_lock(packet, locked):
    if set(locked) != {"submission", "review_sha256", "sealed_at"}:
        raise ValueError("Scellé d'avis incomplet")
    s = locked["submission"]
    if digest(s) != locked["review_sha256"]:
        raise ValueError("Avis modifié après scellé")
    lock_review(packet, s)  # Existing strict schema and packet digest; ignore newly produced lock.
    timepoint(locked["sealed_at"])
    return s

def tally(pairs):
    matrix = {a: {b: 0 for b in ACTIONS} for a in ACTIONS}
    for a,b in pairs:
        matrix[a][b] += 1
    n = len(pairs)
    if not n:
        raise ValueError("Aucun avis")
    same = sum(matrix[a][a] for a in ACTIONS)
    unknown = matrix["unassessable"]["unassessable"]
    # Cohen kappa with all five labels (including unassessable).
    # Exact integer denominator avoids floating-point singularities.
    marg = sum(sum(matrix[a].values()) * sum(matrix[b][a] for b in ACTIONS)
               for a in ACTIONS)
    denom = n*n-marg
    return dict(n=n, agree=same, disagree=n-same, exact_fraction=same/n,
                concur_assessable=same-unknown, concur_unassessable=unknown,
                kappa=None if denom == 0 else (same*n-marg)/denom,
                contingency=matrix)

def aggregate(packet, first, second):
    validate_packet(packet)
    a, b = verify_lock(packet, first), verify_lock(packet, second)
    if a["reviewer_code"].casefold() == b["reviewer_code"].casefold():
        raise ValueError("Deux codes de réviseurs distincts requis")
    ra = {(r["case_id"],r["question"]):r["action"] for r in a["rows"]}
    rb = {(r["case_id"],r["question"]):r["action"] for r in b["rows"]}
    pairs = [(ra[k],rb[k]) for k in sorted(ra)]
    overall = tally(pairs)
    by_question = {q:tally([(ra[k],rb[k]) for k in sorted(ra) if k[1]==q])
                   for q in QUESTIONS}
    return dict(total=overall, by_question=by_question,
                ready_for_exploratory_score=overall["concur_assessable"] == 20,
                scientific_acceptance=False,
                note="Codes et scellés ne prouvent ni identité ni indépendance humaine.")

def receipt(packet, first, second, at=None):
    summary = aggregate(packet, first, second)
    at = now() if at is None else at
    if timepoint(at) <= max(timepoint(first["sealed_at"]),timepoint(second["sealed_at"])):
        raise ValueError("Accord doit être scellé après les deux avis")
    body = dict(version=GATE_VERSION, packet_sha256=digest(packet),
                first_lock_sha256=digest(first), second_lock_sha256=digest(second),
                sealed_at=at, summary=summary)
    return dict(body=body, receipt_sha256=digest(body))

def validate_receipt(packet, first, second, sealed_receipt):
    if set(sealed_receipt) != {"body","receipt_sha256"}:
        raise ValueError("Reçu d'accord invalide")
    body=sealed_receipt["body"]
    expected=receipt(packet,first,second,body["sealed_at"])
    if sealed_receipt != expected:
        raise ValueError("Accord ou scellés modifiés")
    if body["summary"]["ready_for_exploratory_score"] is not True:
        raise ValueError("Référence non résolue: ne pas ouvrir le modèle")
    return body["summary"]

def score_paths(packet, first, second, sealed_receipt, model_path, model_sha):
    # No read of model_path until the blind-phase gate succeeds.
    summary=validate_receipt(packet,first,second,sealed_receipt)
    model=read(model_path)
    model_at=timepoint(model["created_at"])
    if any(timepoint(v["sealed_at"]) <= model_at for v in (first,second)):
        raise ValueError("Les avis doivent être scellés après le modèle préfixé")
    # All twenty actions were identical and assessable. Use one actual locked
    # submission, not an artificial consensus or majority label.
    out=original_score(packet,model,model_sha,first)
    if out.get("scientific_acceptance") is not False:
        raise ValueError("Score scientifique inattendu")
    return dict(agreement=summary, comparison=out,
                scientific_acceptance=False,
                note="Accord exploratoire de deux avis, indépendance réelle et isolation à attester.")

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    sub=parser.add_subparsers(dest="cmd",required=True)
    for name in ("agreement","score"):
        p=sub.add_parser(name)
        p.add_argument("packet",type=Path)
        p.add_argument("first_lock",type=Path)
        p.add_argument("second_lock",type=Path)
        p.add_argument("receipt",type=Path)
        if name=="score":
            p.add_argument("model",type=Path)
            p.add_argument("--model-sha",required=True)
    x=parser.parse_args()
    packet,first,second=map(read,(x.packet,x.first_lock,x.second_lock))
    if x.cmd=="agreement":
        r=receipt(packet,first,second)
        write_new(x.receipt,r)
        print(json.dumps(r["body"]["summary"],ensure_ascii=False,allow_nan=False))
    else:
        print(json.dumps(score_paths(packet,first,second,read(x.receipt),x.model,x.model_sha),
                         ensure_ascii=False,allow_nan=False))

if __name__=="__main__":
    main()
