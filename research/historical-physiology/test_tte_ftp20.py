import math
from statistics import mean, stdev
import unittest

from tte_ftp20 import from_sample_moments, median_evidence


class TteSummaryTests(unittest.TestCase):
    def test_summary_reproduces_individual_rmse(self):
        times = [36, 49, 61, 71, 73]
        errors = [60 - t for t in times]
        result = from_sample_moments(len(times), mean(times), stdev(times))
        self.assertAlmostEqual(result["rmse"], math.sqrt(mean(e ** 2 for e in errors)))
        self.assertAlmostEqual(result["bias"], mean(errors))
        lower, upper = result["mae_bounds"]
        self.assertLessEqual(lower, mean(map(abs, errors)))
        self.assertGreaterEqual(upper, mean(map(abs, errors)))

    def test_median_preserves_closed_band_and_rounding(self):
        for minutes in (50, 70, 49.5, 70.5):
            self.assertEqual(median_evidence(11, minutes, 0.5)["minimum_misses"], 0)
        self.assertEqual(median_evidence(11, 49, 0.5)["minimum_misses"], 6)
        self.assertEqual(median_evidence(10, 71, 0.5)["minimum_misses"], 5)

    def test_constant_and_invalid_inputs(self):
        self.assertEqual(from_sample_moments(4, 60, 0)["rmse"], 0)
        for args in ((1, 50, 10), (4, 50, -1), (4, math.nan, 1)):
            with self.assertRaises(ValueError):
                from_sample_moments(*args)
        with self.assertRaises(ValueError):
            median_evidence(3, 60, -1)
