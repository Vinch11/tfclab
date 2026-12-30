"""Metadata-only incremental acquisition watch (not an admission procedure).

Operational protocol frozen before replay: only the explicit UTC window and fixed
public terms; use the existing DOI/cohort metadata classifier. Do not lose a
known DataCite DOI if created/updated in the window (a new file can retain its DOI).
Emit changed-known DOI as review_required, never as new file/admission. Check
date provenance and pagination; an unavailable/incomplete provider is NOT a
negative search. No downloads, no participant files, no external private data.
Success checks: prior real metadata record with known DOI and update in window
is emitted; unchanged out-of-window record is not; same replay deterministic;
new and related DOI flags retained. No physiological acceptance criteria changed.
"""
import argparse
import collections
import datetime as dt
import json
import pathlib
import concurrent.futures
import public_pair_discovery as discovery


def utc(s):
    v = dt.datetime.fromisoformat(s.replace("Z", "+00:00"))
    if v.tzinfo is None or v.utcoffset() != dt.timedelta(0):
        raise ValueError("explicit UTC required")
    return v


def stamp(v):
    return v.isoformat(timespec="seconds").replace("+00:00", "Z")


def queries(start, end):
    lo, hi = stamp(start), stamp(end)
    days = f"[{start.date()} TO {end.date()}]"
    return {
        "datacite": discovery.make_url("https://api.datacite.org/dois", {
            "query": f"(created:[{lo} TO {hi}] OR updated:[{lo} TO {hi}]) AND types.resourceTypeGeneral:Dataset AND (titles.title:(sprint OR wingate OR cyclist OR cycling OR runners OR swimming OR lactate OR glycolytic OR anaerobic) OR descriptions.description:((sprint OR wingate) AND (lactate OR glycolytic OR anaerobic)))",
            "page[size]": 100}),
        "epmc": discovery.make_url("https://www.ebi.ac.uk/europepmc/webservices/rest/search", {
            "query": f'(FIRST_PDATE:{days} OR FIRST_IDATE:{days}) AND (TITLE_ABS:sprint OR TITLE_ABS:wingate OR TITLE_ABS:"anaerobic capacity" OR TITLE_ABS:"glycolytic power") AND (TITLE_ABS:lactate OR TITLE_ABS:glycolytic) AND OPEN_ACCESS:Y AND HAS_SUPPL:Y',
            "format": "json", "resultType": "core", "pageSize": 100}),
    }


def changed_in_window(record, start, end):
    times = []
    for field in ("created", "updated"):
        try:
            times.append(utc(record[field]))
        except (KeyError, TypeError, AttributeError, ValueError):
            continue
    return any(start <= t <= end for t in times) if times else None


def review_rows(payloads, known, start, end):
    """Pure metadata replay. Dates are verified independently of server filter."""
    batches = []
    date_checks = {}
    providers = {}
    for source, payload in payloads.items():
        records = list(discovery.metadata_records(source, payload))
        total = (int(payload["meta"]["total"]) if source == "datacite"
                 else int(payload["hitCount"]))
        providers[source] = {"returned": len(records), "reported_total": total,
                             "complete_page_observed": len(records) == total}
        if source == "datacite":
            for entry in payload["data"]:
                a = entry["attributes"]
                doi = discovery.norm(a.get("doi"))
                check = changed_in_window(a, start, end)
                # Several notices for one DOI cannot cancel a verified change.
                old = date_checks.get(doi)
                date_checks[doi] = True if (old is True or check is True) else (
                    False if old is False and check is False else (
                        check if doi not in date_checks else None))
        batches.append((source, records))
    rows = []
    seen = set()
    for row in discovery.classify_batches(batches, known):
        status, doi = row["status"], row["doi"]
        if row["source"] == "datacite" and doi:
            if date_checks.get(doi) is False:
                continue
            if (row["source"], doi) in seen:
                continue
            seen.add((row["source"], doi))
            if status == "known":
                if date_checks.get(doi) is True:
                    row["status"] = "known_doi_changed_metadata_review"
                else:
                    row["status"] = "known_doi_date_unverified_review"
            row["date_verified_in_window"] = date_checks.get(doi)
        if row["status"] not in ("known", "duplicate", "no_doi"):
            rows.append(row)
    return rows, providers


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--registry", type=pathlib.Path, required=True)
    parser.add_argument("--cache-dir", type=pathlib.Path, required=True)
    parser.add_argument("--since-utc", type=utc, required=True)
    parser.add_argument("--until-utc", type=utc, required=True)
    parser.add_argument("--offline", action="store_true")
    args = parser.parse_args()
    if args.until_utc < args.since_utc:
        parser.error("reversed window")
    args.cache_dir.mkdir(mode=0o700, parents=True, exist_ok=True)
    payloads, errors = {}, {}
    with concurrent.futures.ThreadPoolExecutor(max_workers=2) as pool:
        futures = {k: pool.submit(discovery.fetch, k, v, args.cache_dir, args.offline)
                   for k, v in queries(args.since_utc, args.until_utc).items()}
        for name, f in futures.items():
            try:
                payloads[name] = f.result()
            except Exception as e:
                errors[name] = type(e).__name__
    rows, providers = review_rows(payloads, discovery.known_dois(args.registry),
                                  args.since_utc, args.until_utc)
    print(json.dumps({"window_utc": [stamp(args.since_utc), stamp(args.until_utc)],
                      "providers": providers, "unavailable": errors,
                      "all_requested_pages_observed": not errors and all(
                          p["complete_page_observed"] for p in providers.values()),
                      "review_counts": dict(collections.Counter(r["status"] for r in rows)),
                      "review": rows, "admitted_pairs": None}, sort_keys=True, ensure_ascii=False))


if __name__ == "__main__":
    main()
