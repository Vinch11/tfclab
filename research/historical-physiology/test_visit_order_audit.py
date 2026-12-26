import unittest
from itertools import permutations
from visit_order_audit import visit_order_counts


class VisitOrderTests(unittest.TestCase):
    def test_published_wang_schedule(self):
        groups = [(3, dict(zip((3, 4, 5), order))) for order in permutations(("10s", "30s", "75s"))]
        counts = visit_order_counts(2, groups, (3, 4, 5))
        self.assertEqual(counts, {(duration, "later"): 18 for duration in ("10s", "30s", "75s")})

    def test_same_visit_cannot_certify_precedence(self):
        counts = visit_order_counts(2, [(2, {1:"practice", 2:"warmup"})], (1, 2))
        self.assertEqual(counts, {("practice","prior"):2, ("warmup","same_visit_unresolved"):2})

    def test_unusable_schedules(self):
        for visits in ((3, 3), (0,), (4,)):
            with self.assertRaises(ValueError):
                visit_order_counts(2, [(3, {3:"10s"})], visits)
