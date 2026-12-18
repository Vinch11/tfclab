"""Research-only four-duration coverage and week-to-week persistence."""
import argparse
import hashlib
import json
from datetime import timedelta
from pathlib import Path
from statistics import median

import numpy as np
from goldencheetah_field_pilot import mmp
from goldencheetah_weekly_inputs import MIRROR_SHA256, check_selection
from goldencheetah_mirror_audit import audit
from goldencheetah_zip_loader import load_archive

DURATIONS = (30, 60, 300, 1200)


def weekly_records(sessions):
    weeks = [{}, {}]
    ordered = sorted((s for s in sessions if s.verified_cycling), key=lambda s: s.start)
    if len({s.start for s in ordered}) != len(ordered):
        raise ValueError("Ambiguous cycling session starts")
    anchor = next((s.start for s in ordered if mmp(s.elapsed_s, s.watts, (180,))), None)
    if anchor is None:
        return weeks
    start = anchor.replace(hour=0, minute=0, second=0, microsecond=0)
    for s in ordered:
        index = (s.start - start).days // 7
        if index not in (0, 1):
            continue
        end = start + timedelta(days=7 * (index + 1))
        t = s.elapsed_s
        if not len(t) or not np.isfinite(t[-1]) or t[-1] + 1 > (end - s.start).total_seconds():
            continue
        for d, power in mmp(t, s.watts, DURATIONS).items():
            if power > 0 and np.isfinite(power):
                weeks[index][d] = max(weeks[index].get(d, 0), power)
    return weeks


def summarize(archives):
    pairs = [(a, b) for a, b in archives if all(d in a and d in b for d in DURATIONS)]
    weeks = []
    for i in (0, 1):
        weeks.append({"counts": {d: sum(d in pair[i] for pair in archives) for d in DURATIONS},
                      "complete": sum(all(d in pair[i] for d in DURATIONS) for pair in archives)})
    errors = None
    if len(pairs) >= 5:
        errors = {}
        for d in DURATIONS:
            percent = [100 * (a[d] - b[d]) / b[d] for a, b in pairs]
            errors[d] = {"median_signed_pct": median(percent),
                         "median_absolute_pct": median(map(abs, percent))}
    return {"archives": len(archives), "weeks": weeks, "paired": len(pairs), "persistence": errors}


def run(osf_page, mirror_path, directory):
    import pyarrow.parquet as pq

    with mirror_path.open("rb") as stream:
        if hashlib.file_digest(stream, "sha256").hexdigest() != MIRROR_SHA256:
            raise ValueError("Unexpected mirror file")
    rows = json.loads(osf_page.read_text())["data"]
    check_selection(rows)
    columns = ["athlete_id", "osf_sha256", "osf_size_bytes", "osf_file_id"]
    provenance = audit(rows, pq.read_table(mirror_path, columns=columns).to_pylist(), directory)
    if provenance["bytes_verified"] != 10:
        raise ValueError("Incomplete provenance")
    archives = []
    for i in range(10):
        sessions, status = load_archive(directory / f"archive{i}.zip")
        if sessions is None:
            raise ValueError(f"Unreadable archive: {sorted(status)}")
        archives.append(weekly_records(sessions))
    return {"verified": provenance["bytes_verified"], **summarize(archives)}


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    for name in ("osf_page", "mirror_path", "directory"):
        parser.add_argument(name, type=Path)
    print(json.dumps(run(**vars(parser.parse_args())), indent=2, allow_nan=False))
