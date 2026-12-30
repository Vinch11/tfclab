import unittest

import numpy as np

from vlamax_prior_power import evaluate, split_pairs


def fixture():
    return [{"Subj #": str(i), "Session": str(v), "Avg W/kg": str(i + v),
             "VLamax": str((i + v + 1) / 10)} for i in range(30) for v in (1, 2)]


class PriorPowerTests(unittest.TestCase):
    def test_disjoint_people_stable_to_order(self):
        rows = fixture()
        groups = split_pairs(rows)
        self.assertEqual([len(g) for g in groups], [10, 10, 10])
        self.assertEqual(len(set(np.concatenate(groups)[:, 0])), 30)
        for group, reverse in zip(groups, split_pairs(reversed(rows))):
            np.testing.assert_array_equal(group, reverse)

    def test_required_pairs(self):
        rows = fixture()
        for bad in (rows[:-1], rows + rows[:1], rows + [dict(rows[0], Session="3")],
                    [dict(rows[0], **{"Avg W/kg": "nan"})] + rows[1:]):
            with self.assertRaises(ValueError):
                split_pairs(bad)

    def test_no_future_power_or_lactate_as_predictors(self):
        rows = fixture()
        before = evaluate(*split_pairs(rows))
        for row in rows:
            if row["Session"] == "2":
                row["Avg W/kg"] = "99999"
            else:
                row["VLamax"] = "99999"
        after = evaluate(*split_pairs(rows))
        self.assertNotEqual(before.pop("persistence"), after.pop("persistence"))
        self.assertEqual(before, after)

    def test_calibration_rank_and_inclusive_endpoint(self):
        x = np.arange(1., 11.)
        train = np.column_stack((x, x, x))
        cal = train.copy()
        cal[:, 2] += x
        test = train.copy()
        test[:, 2] += 10
        result = evaluate(train, cal, test)
        self.assertEqual((result["width"], result["hits"]), (20, 10))
        test[:, 2] += 1
        updated = evaluate(train, cal, test)
        self.assertEqual(updated["hits"], 0)
        for key in ("slope", "intercept", "width"):
            self.assertEqual(updated[key], result[key])
