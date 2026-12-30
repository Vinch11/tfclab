import unittest,statistics,math
from decimal import Decimal as D
from cycle_reference_convention import summarize,exceedance_lower,analyze
class TestReference(unittest.TestCase):
    def test_identity_containment(self):
        a=[1.,2.,3.,4.];b=[2.,0.,6.,3.]
        d=[y-x for x,y in zip(a,b)]
        m=statistics.mean(d);s=statistics.stdev(d)
        row=tuple(f"{v:.6f}" for v in [statistics.mean(a),statistics.mean(b),m,m-1.96*s,m+1.96*s,s/math.sqrt(2),100*s/math.sqrt(2)/((statistics.mean(a)+statistics.mean(b))/2)])
        x,_=summarize(row,4,D(".02"));truth=math.sqrt(statistics.mean(v*v for v in d))
        self.assertLessEqual(x["rmse_interval"][0],truth)
        self.assertGreaterEqual(x["rmse_interval"][1],truth)
        self.assertTrue(x["sem_loa_compatible"])
        self.assertLessEqual(max(abs(v) for v in d),x["max_abs_upper"])
        self.assertLessEqual(x["minimum_exceedances"],sum(abs(v)>.02 for v in d))
    def test_minimum_count(self):
        self.assertEqual(exceedance_lower(10,D("0.02"),D("0.2"),D(".02")),0)
        self.assertEqual(exceedance_lower(10,D("0.1"),D("0.2"),D(".02")),3)
    def test_source_rows(self):
        r=analyze()
        self.assertEqual(r["n"],50)
        self.assertTrue(all(r["fixed_delta_loa_compatible"].values()))
        self.assertEqual(r["historical_pairs"],0)
    def test_refusals(self):
        with self.assertRaises(ValueError):summarize(("0.5","0.5","0.2","-0.1","0.1","0.1","10"))
        with self.assertRaises(ValueError):summarize(("0.5","0.5","0.0","0.1","-0.1","0.1","10"))
        with self.assertRaises(ValueError):exceedance_lower(2,D(".3"),D(".1"),D(".02"))
if __name__=="__main__":unittest.main()
