"""Research-only availability of observed 30/60/300 s power in the first week."""
from collections import Counter
from datetime import timedelta
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np

from goldencheetah_field_pilot import mmp, mmp_windows
from goldencheetah_mirror_audit import audit
from goldencheetah_zip_loader import load_archive

POWER_DURATIONS = (30, 60, 300)
MIRROR_SHA256 = "18a420675a3f692068d41d6ed25ce5334f9742758f2be6f8a14da61d0b6cd53f"

COHORT_SHA256 = "fc8196d3ccb09b5d234bcbd0effb0b4367de2d132c3ee8bb96629e2ac6b194ca"


def check_selection(rows):
    digests = [row["attributes"]["extra"]["hashes"]["sha256"] for row in rows]
    if hashlib.sha256("\n".join(digests).encode("ascii")).hexdigest() != COHORT_SHA256:
        raise ValueError("Unexpected archive selection or order")


def overlap_counts(best):
    """Compare half-open sample intervals within a single recording only."""
    counts = Counter()
    nested = True
    reused = False
    for shorter, longer in ((30, 60), (30, 300), (60, 300)):
        _, recording_a, a = best[shorter]
        _, recording_b, b = best[longer]
        same = recording_a == recording_b
        overlap = same and max(a, b) < min(a + shorter, b + longer)
        counts[f"overlap_{shorter}_{longer}"] = int(overlap)
        reused |= overlap
        nested &= same and b <= a and a + shorter <= b + longer
    counts.update(reused=int(reused), disjoint=int(not reused), nested=int(nested))
    return counts


def week_counts(sessions, *, include_overlap=False):
    counts = Counter(archives=1)
    if sessions is None:
        return counts
    ordered = sorted((s for s in sessions if s.verified_cycling), key=lambda s: s.start)
    if len({s.start for s in ordered}) != len(ordered):
        raise ValueError("Ambiguous cycling session starts")
    anchor = next((s.start for s in ordered if mmp(s.elapsed_s, s.watts, (180,))), None)
    if anchor is None:
        return counts
    counts["anchored"] = 1
    start = anchor.replace(hour=0, minute=0, second=0, microsecond=0)
    cutoff = start + timedelta(days=7)
    best = {}
    for session in ordered:
        if not start <= session.start < cutoff:
            continue
        t = session.elapsed_s
        if not len(t) or not np.isfinite(t[-1]) or t[-1] + 1 > (cutoff - session.start).total_seconds():
            continue
        for duration, (power, offset) in mmp_windows(t, session.watts, POWER_DURATIONS).items():
            if duration not in best or power > best[duration][0]:
                best[duration] = power, session.start, offset
    counts.update({f"available_{d}s": 1 for d in best})
    if len(best) == len(POWER_DURATIONS):
        counts["complete"] = 1
        counts["three_distinct_sessions"] = int(len({start for _, start, _ in best.values()}) == 3)
        if include_overlap:
            counts.update(overlap_counts(best))
    return counts


def run(osf_page, mirror_path, directory, *, include_overlap=False):
    import pyarrow.parquet as pq

    with mirror_path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != MIRROR_SHA256:
            raise ValueError("Unexpected official mirror revision")
    rows = json.loads(osf_page.read_text())["data"]
    check_selection(rows)
    columns = ["athlete_id", "osf_sha256", "osf_size_bytes", "osf_file_id"]
    provenance = audit(rows, pq.read_table(mirror_path, columns=columns).to_pylist(), directory)
    if provenance["bytes_verified"] != 10:
        raise ValueError("Incomplete verification of the ten source archives")
    counts = Counter(archives=0, anchored=0, complete=0, three_distinct_sessions=0)
    counts.update({f"available_{d}s": 0 for d in POWER_DURATIONS})
    for i in range(10):
        sessions, status = load_archive(directory / f"archive{i}.zip")
        if sessions is None:
            raise ValueError(f"Unable to read a verified archive: {sorted(status)}")
        counts.update(week_counts(sessions, include_overlap=include_overlap))
    return dict(provenance=provenance, availability=dict(counts))


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("osf_page", type=Path)
    parser.add_argument("mirror_path", type=Path)
    parser.add_argument("directory", type=Path)
    parser.add_argument("--include-overlap", action="store_true")
    print(json.dumps(run(**vars(parser.parse_args())), indent=2))
