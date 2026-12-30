import unittest

import numpy as np

from goldencheetah_field_pilot import mmp, mmp_windows
from goldencheetah_weekly_inputs import overlap_counts


class WindowTests(unittest.TestCase):
    def test_tie_across_gap_selects_earliest_valid_window(self):
        time = np.r_[np.arange(3), np.arange(10, 13)]
        power = [1, 5, 5, 5, 5, 1]
        self.assertEqual(mmp_windows(time, power, (2, 4)), {2: (5, 1)})
        self.assertEqual(mmp(time, power, (2, 4)), {2: 5})

    def test_touching_and_distinct_recordings(self):
        best = {30:(1, "a", 0), 60:(1, "a", 30), 300:(1, "b", 0)}
        result = overlap_counts(best)
        self.assertEqual((result["disjoint"], result["reused"], result["nested"]), (1, 0, 0))

    def test_single_sample_intersection(self):
        best = {30:(1, "a", 0), 60:(1, "a", 29), 300:(1, "b", 0)}
        result = overlap_counts(best)
        self.assertEqual((result["overlap_30_60"], result["overlap_30_300"],
                          result["overlap_60_300"], result["nested"]), (1, 0, 0, 0))

    def test_all_three_nested(self):
        best = {30:(1, "a", 40), 60:(1, "a", 20), 300:(1, "a", 0)}
        result = overlap_counts(best)
        self.assertEqual((result["nested"], result["reused"], result["disjoint"]), (1, 1, 0))
