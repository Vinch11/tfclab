import unittest,statistics,math
from coach_execution_moments import admission,pooled,marginals
class Tests(unittest.TestCase):
    def test_admission(self):
        r=admission(747,22)
        self.assertEqual(r["admitted"],725)
        self.assertAlmostEqual(r["admitted_fraction"]+r["excluded_fraction"],1)
        with self.assertRaises(ValueError):admission(4,5)
    def test_table_count_mismatch(self):
        r=pooled([[3,"0.0","1.0"],[4,"0.0","1.0"]],6)
        self.assertEqual(r["status"],"count_mismatch")
        self.assertIsNone(r["rmse"])
    def test_pooled_identity(self):
        groups=[[1,2,3],[-1,-3,2,0]]
        rows=[[len(x),str(round(statistics.mean(x),6)),str(round(statistics.stdev(x),6))] for x in groups]
        r=pooled(rows,7)
        true=math.sqrt(sum(v*v for x in groups for v in x)/7)
        self.assertLessEqual(r["rmse_envelope"][0],true)
        self.assertGreaterEqual(r["rmse_envelope"][1],true)
    def test_marginal_covariance(self):
        x=[1,2,3,4];y=[3,1,4,0]
        summary=lambda v:tuple(str(round(f(v),6)) for f in [statistics.mean,statistics.stdev])
        r=marginals(4,summary(x),summary(y),str(round(statistics.correlation(x,y),6)))
        truth=math.sqrt(statistics.mean((a-b)**2 for a,b in zip(x,y)))
        for key in ["rmse_no_covariance","rmse_r_envelope"]:
            self.assertLessEqual(r[key][0],truth)
            self.assertGreaterEqual(r[key][1],truth)
    def test_input_refusals(self):
        with self.assertRaises(ValueError):marginals(3,("2","-1"),("3","1"))
        with self.assertRaises(ValueError):marginals(3,("2","1"),("3","1"),"1.1")
        with self.assertRaises(ValueError):pooled([[3,"NaN","1"]],3)
if __name__=="__main__":unittest.main()
