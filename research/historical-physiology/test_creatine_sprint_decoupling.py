import unittest
from math import sqrt
from creatine_sprint_decoupling import change,proxy,rms_bounds,run
class Test(unittest.TestCase):
    def test_exact_rmse(self):
        self.assertAlmostEqual(rms_bounds([2,2],[3,3],4)[0],sqrt(4+3/4*9))
    def test_cauchy_and_scale(self):
        r=change((4,2,6,3,0,.5),2)
        self.assertEqual(r['bias_bounds'],[1,1])
        self.assertEqual(r['sd_diff_bounds'],[.5,2.5])
    def test_proxy_jensen(self):
        r=proxy()
        self.assertGreater(r['minimum_mae'],.02)
        self.assertGreater(r['proxy_rmse_bounds'][0],r['minimum_mae'])
        self.assertLess(r['proxy_rmse_bounds'][0],r['constant_rmse_bounds'][0])
        self.assertGreater(r['proxy_rmse_bounds'][1],r['constant_rmse_bounds'][1])
    def test_reported_counts(self):
        r=run()
        self.assertEqual(r['reported_union']+r['reported_neither'],25)
        self.assertGreater(r['conditional_opposite_change_error'],.02)
    def test_bad_bounds(self):
        with self.assertRaises(ValueError): rms_bounds([0,1],[-1,2])
if __name__=='__main__': unittest.main()
