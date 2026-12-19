"""Offline audit of a coach's documentary question on the frozen CC0 archives."""
import argparse
from collections import Counter
from datetime import timedelta
import json
from pathlib import Path

from coach_session_console import inspect_period, verified_archive
from coach_session_console_audit import scalar_reference
from coach_session_expected import reference_complete
from goldencheetah_field_pilot import Session
from historical_coach_dossier import first_week

LOW, HIGH = 190, 210
PREFIX_LIMIT = 1200


def document_action(hit, complete, end_of_file):
    """The question is existence of a passage, never its maximum possible duration."""
    if hit is not None:
        return "observed"
    if end_of_file is not True:
        return "read_existing_file"
    return "absent_in_file" if complete else "indeterminate"


def review(session, start, end):
    """Return only action states; use the complete recording for blinded-prefix scoring."""
    time, watts = session.elapsed_s, session.watts
    if len(time) and time[-1] + 1 > (end - session.start).total_seconds():
        return "cutoff", "cutoff"
    prefix = Session(session.start, session.verified_cycling, time[:PREFIX_LIMIT], watts[:PREFIX_LIMIT])
    (prefix_hit, _, _), coverage = inspect_period([prefix], start, end, LOW, HIGH)
    reached_end = len(time) <= PREFIX_LIMIT and len(watts) <= PREFIX_LIMIT
    first = document_action(prefix_hit, coverage, reached_end)

    # Rejoin the prefix and its existing suffix so a run crossing their boundary counts.
    (full_hit, reviewed, excluded), coverage = inspect_period([session], start, end, LOW, HIGH)
    reference = scalar_reference([session], start, end, LOW, HIGH)
    if (full_hit, reviewed, excluded) != reference or coverage != reference_complete([session], start, end):
        raise ValueError("Full-file replay disagreement")
    final = document_action(full_hit, coverage, True)
    if first == "absent_in_file" and not reached_end:
        raise ValueError("Premature negative")
    if first == "observed" and final != "observed":
        raise ValueError("Positive prefix not corroborated")
    return first, final


def audit(manifest, directory):
    weeks, sessions, transitions = Counter(), Counter(), Counter()
    recovered_archives = set()
    contributing_archives = set()
    for position in (2, 4, 6, 8, 10):
        try:
            records = verified_archive(manifest, directory, position)
            anchor, _ = first_week(records)
        except (OSError, ValueError, TypeError, KeyError, IndexError):
            weeks["unavailable"] += 2
            continue
        if anchor is None:
            weeks["no_anchor"] += 2
            continue
        for offset in (2, 3):
            end = anchor + timedelta(weeks=offset)
            start = end - timedelta(weeks=1)
            selected = [s for s in records if s.verified_cycling and start <= s.start < end]
            weeks["with_sessions" if selected else "empty"] += 1
            if selected:
                contributing_archives.add(position)
            for record in selected:
                first, final = review(record, start, end)
                sessions["selected"] += 1
                transitions[first + " -> " + final] += 1
                if first == "read_existing_file" and final == "observed":
                    recovered_archives.add(position)
    if sum(weeks.values()) != 10 or sum(transitions.values()) != sessions["selected"]:
        raise ValueError("Accounting disagreement")
    return dict(weeks=dict(weeks), sessions=sessions["selected"], transitions=dict(transitions),
                archives_with_sessions=len(contributing_archives), archives_with_new_passage=len(recovered_archives))


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("manifest", type=Path)
    cli.add_argument("directory", type=Path)
    args = cli.parse_args()
    print(json.dumps(audit(args.manifest, args.directory), indent=2, sort_keys=True))
