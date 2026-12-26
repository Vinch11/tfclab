import unittest
from math import sqrt
from lactate_history_conventions import CORRECTED, UNCORRECTED, external, route, visit


class HistoryTests(unittest.TestCase):
    def test_equal_or_different_on_same_draw(self):
        same = visit({"VLamax":".400","HLa-1":"1","Pk BLC":"7","Talac":"0"})
        self.assertFalse(same["large"])
        changed = visit({"VLamax":".500","HLa-1":"1","Pk BLC":"6","Talac":"5"})
        self.assertTrue(changed["flip_certain"])
        edge = visit({"VLamax":".475","HLa-1":"1","Pk BLC":"6.7","Talac":"3"})
        self.assertTrue(edge["flip"])
        self.assertTrue(edge["flip_possible"])
        self.assertFalse(edge["flip_certain"])

    def test_external_moments_against_pairs(self):
        est = external(.5, 2, .4, sqrt(.02), 0)
        self.assertAlmostEqual(est["rmse"], sqrt(.02))
        self.assertEqual(est["rmse_bounds"][0], est["rmse_bounds"][1])

    def test_historical_source_lacks_permission_to_infer_current_rate(self):
        record = dict(sport="bike",seconds=15,unit="mmol/L/s",convention=UNCORRECTED,
                      date="2026-01-02",value=".48",source_ref="fixture",sprint_ref="s1",
                      sampling_protocol="serial capillary peak")
        self.assertEqual(route(record,"2026-01-03","historical_observation"),"describe_dated_source")
        self.assertEqual(route(record,"2026-01-03",UNCORRECTED),"review_protocol_match")
        for request in (CORRECTED,"plan","current_rate","limiter"):
            self.assertEqual(route(record,"2026-01-03",request),"incompatible_or_unvalidated")
        for key in ("sampling_protocol","date","value","source_ref","sprint_ref","convention","unit"):
            altered = dict(record); del altered[key]
            self.assertEqual(route(altered,"2026-01-03",UNCORRECTED),"verify_existing_source")
        self.assertEqual(route(record,record["date"],UNCORRECTED),"verify_existing_source")
        self.assertEqual(route({**record,"sport":"run"},"2026-01-03",UNCORRECTED),"outside_protocol")
