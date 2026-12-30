"""Offline v1/v2 metadata audit, not a physiological study.
Only pass bibliographic cache JSON, no participant files.
python public_pair_discovery_replay.py --registry docs --batch datacite=/private/D2.json   --batch epmc=/private/E1.json --history-cache /private/earlier.json
"""
import argparse
import collections
import json
import pathlib

import public_pair_discovery as discovery


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", type=pathlib.Path, required=True)
    parser.add_argument("--batch", action="append", required=True, help="provider=path")
    parser.add_argument("--history-cache", action="append", type=pathlib.Path, default=[])
    args = parser.parse_args()
    known = discovery.known_dois(args.registry)
    history = list(discovery.history_records(args.history_cache))
    batches = []
    baseline = collections.Counter()
    seen = set()
    for i, spec in enumerate(args.batch):
        source, path = spec.split("=", 1)
        payload = json.loads(pathlib.Path(path).read_text(encoding="utf-8"))
        records = list(discovery.metadata_records(source, payload))
        batches.append((f"{source}:{i}", records))
        for doi, _, _ in discovery.normalize_records(source, payload):
            status = ("no_doi" if not doi else "known" if doi in known else
                      "duplicate" if doi in seen else "unreviewed_metadata")
            baseline[status] += 1
            if status == "unreviewed_metadata":
                seen.add(doi)
    rows = list(discovery.classify_batches(batches, known, history))
    actual = collections.Counter(row["status"] for row in rows)
    # Frozen operational criteria: preserve all notices; emit all distinct non-known DOIs;
    # flags are not exclusions; exact matches unchanged; deterministic offline replay.
    assert len(rows) == sum(baseline.values()) == sum(actual.values())
    for status in ("no_doi", "known", "duplicate"):
        assert actual[status] == baseline[status], status
    assert actual["unreviewed_metadata"] + actual["review_related_metadata"] == baseline["unreviewed_metadata"]
    assert rows == list(discovery.classify_batches(batches, known, history))
    assert all(r["doi"] and r["review_matches"] for r in rows if r["status"] == "review_related_metadata")
    assert discovery.doi_family("10.1234/abc.v2") == "10.1234/abc.v2"
    print(json.dumps({
        "history_files": len(args.history_cache),
        "history_metadata_notices": len(history),
        "history_reviewed_exact": sum(r["doi"] in known for r in history),
        "v1": baseline, "v2": actual,
        "flag_reasons": collections.Counter(k for r in rows for k in r["review_matches"]),
        "flagged": [{"doi": r["doi"], "matches": r["review_matches"]} for r in rows if r["review_matches"]],
        "admitted_pairs": None,
    }, sort_keys=True, indent=2))


if __name__ == "__main__":
    main()
