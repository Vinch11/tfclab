import math
from statistics import mean, stdev
import unittest

from vlamax_repeat_change import moment_bound, upper_from_observed_count


class RetestBoundsTests(unittest.TestCase):
    def test_rounding_encloses_individual_differences(self):
        for differences in ([0.05, 0.03, -0.04, 0.42], [-0.5, 0.45, 0.01, 0.04]):
            bias, sd = mean(differences), stdev(differences)
            result = moment_bound(len(differences), round(bias, 3), round(bias-1.96*sd, 2),
                                  round(bias+1.96*sd, 2), bias_round=0.0005,
                                  limit_round=0.005, multiplier=1.96, threshold=0.4)
            self.assertGreaterEqual(result["sum_squares_upper"], sum(x*x for x in differences))
            self.assertGreaterEqual(result["exceedance_count_upper"],
                                    sum(abs(x) > 0.4 for x in differences))
            self.assertNotIn("observed_count", result)

    def test_missing_information_fails_closed(self):
        for limits in ((0.4, -0.1, 0.1), (0, 0.1, -0.1), (math.nan, -0.1, 0.1)):
            with self.assertRaises(ValueError):
                moment_bound(20, *limits, bias_round=0.0005, limit_round=0.005,
                             multiplier=1.96, threshold=0.4)

    def test_precision_requires_29_independent_pairs_even_at_zero(self):
        self.assertGreater(upper_from_observed_count(0, 28), 0.1)
        self.assertLessEqual(upper_from_observed_count(0, 29), 0.1)
        self.assertEqual(upper_from_observed_count(2, 2), 1)
        with self.assertRaises(ValueError):
            upper_from_observed_count(3, 2)
