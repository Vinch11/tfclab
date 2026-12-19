import unittest
from cp_repeatability import summarize


class AgreementTests(unittest.TestCase):
    def test_joules_sign_and_inclusive_boundary(self):
        for delta in (-2000, 2000):
            result = summarize([(10000, 10000 + delta)] * 8, 1000, 2)
            self.assertEqual(result["bias"], delta / 1000)
            self.assertEqual(result["within"], 8)
            self.assertTrue(result["resolves"])

    def test_missing_and_small_sample(self):
        result = summarize([(100, 100)] * 7 + [(None, 100)], 1, 10)
        self.assertEqual(result["excluded"], 1)
        self.assertFalse(result["resolves"])

    def test_agreement_not_just_average(self):
        result = summarize([(100, 90), (100, 110)] * 4, 1, 10)
        self.assertEqual(result["bias"], 0)
        self.assertEqual(result["mae"], 10)
        self.assertFalse(result["resolves"])

    def test_invalid(self):
        for pairs, divisor in [([(100, float("nan"))] * 8, 1),
                               ([(100, 0)] * 8, 1), ([(100, 100)], 1),
                               ([(100, 100)] * 8, 0)]:
            with self.assertRaises(ValueError):
                summarize(pairs, divisor, 10)
