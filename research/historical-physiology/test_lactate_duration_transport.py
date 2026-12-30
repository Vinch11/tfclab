import unittest,statistics,math
from decimal import Decimal as D
from lactate_duration_transport import Interval,rounded,paired_bounds,constant_bounds,analyze

def exact(x):
    q=D(str(x));return Interval(q,q)
def stats(a):
    return exact(statistics.mean(a)),exact(statistics.stdev(a))

class TestBounds(unittest.TestCase):
    def test_paired_examples(self):
        a=[1.,2.,3.,4.]
        for b in [[1.,2.,3.,4.],[4.,3.,2.,1.],[2.,4.,3.,8.]]:
            result=paired_bounds(stats(a),stats(b),len(a))
            errs=[x-y for x,y in zip(a,b)]
            rmse=math.sqrt(statistics.mean(x*x for x in errs))
            self.assertLessEqual(result["rmse_envelope"][0]-1e-12,rmse)
            self.assertGreaterEqual(result["rmse_envelope"][1]+1e-12,rmse)
            self.assertLessEqual(result["mae_lower"],statistics.mean(abs(x) for x in errs)+1e-12)
    def test_constant_identity(self):
        a=[.1,.2,.3,.4]
        r=constant_bounds(D('.25'),stats(a),len(a))
        rmse=math.sqrt(statistics.mean((.25-x)**2 for x in a))
        self.assertAlmostEqual(r["rmse_envelope"][0],rmse)
        self.assertAlmostEqual(r["rmse_envelope"][1],rmse)
    def test_strict_margin_and_rounding(self):
        r=paired_bounds((rounded('.45'),rounded('.06',True)),(rounded('.48'),rounded('.10',True)),12)
        self.assertEqual(r["mae_lower"],.02)
        self.assertFalse(r["numeric_exchange_refuted"])
        self.assertTrue(paired_bounds((rounded('.41'),rounded('.04',True)),(rounded('.48'),rounded('.10',True)),12)["numeric_exchange_refuted"])
    def test_refusals(self):
        for v in ['NaN','Infinity','-.01']:
            with self.assertRaises(ValueError):rounded(v,True)
        with self.assertRaises(ValueError):exact(1).divided(0)
        with self.assertRaises(ValueError):paired_bounds(stats([1,2]),stats([1,2]),1)
    def test_complete_table_and_secondary_consistency(self):
        r=analyze()
        self.assertEqual(set(r["comparisons"]),{'5','10','20','25','30'})
        self.assertTrue(all(r["rate_moments_consistent"].values()))
        self.assertEqual(r["historical_pairs"],0)
        self.assertFalse(r["absolute_power_slope_evaluated"])
if __name__=="__main__":unittest.main()
