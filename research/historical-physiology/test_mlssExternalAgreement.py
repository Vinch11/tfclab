import unittest, math
from mlssExternalAgreement import ROWS, summarize, rmse, min_exceed, sd_range
class TestAgreement(unittest.TestCase):
    def test_exact_identity(self):
        self.assertEqual(rmse(29,0,0),0)
    def test_rmse_actual_vector(self):
        self.assertAlmostEqual(rmse(3,2,1),math.sqrt((1+4+9)/3))
    def test_both_tails_constrain(self):
        self.assertEqual(min_exceed(19,12.3763,-16,25),3)
    def test_one_tail_without_moments(self):
        self.assertEqual(min_exceed(10,0,-8,11),1)
    def test_rounding_keeps_nominal(self):
        for r in ROWS:
            lo,hi=sd_range(r["sd_model"],r["sd_ref"],r["r"])
            self.assertLessEqual(lo,summarize(r)["sd_mom"])
            self.assertGreaterEqual(hi,summarize(r)["sd_mom"])
    def test_source_disagreement_not_average(self):
        self.assertEqual([summarize(r)["sd_compatible"] for r in ROWS],[True,True,False])
    def test_criterion(self):
        self.assertGreater(min(summarize(ROWS[0])["rmse_ci_round"][0],summarize(ROWS[0])["rmse_mom_round"][0]),10)
if __name__=="__main__": unittest.main()
