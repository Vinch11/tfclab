"""Research only: classify acquisition order from a published visit schedule."""
from collections import Counter


def visit_order_counts(reference_visit, orders, analysis_visits):
    """orders contains (participant count, mapping from visit to exposure label).

    Counts are protocol opportunities, never rows of measured or paired outcomes.
    """
    if type(reference_visit) is not int or reference_visit < 1:
        raise ValueError("Invalid reference visit")
    requested = tuple(analysis_visits)
    if not requested or any(type(v) is not int or v < 1 for v in requested):
        raise ValueError("Positive visit indices required")
    if len(set(requested)) != len(requested):
        raise ValueError("Duplicate visit")
    counts = Counter()
    for participants, exposures in orders:
        if type(participants) is not int or participants < 1:
            raise ValueError("Invalid group size")
        for visit in requested:
            label = exposures.get(visit)
            if not isinstance(label, str) or not label.strip():
                raise ValueError("No documented exposure at requested visit")
            timing = "prior" if visit < reference_visit else (
                "same_visit_unresolved" if visit == reference_visit else "later"
            )
            counts[label, timing] += participants
    return counts
