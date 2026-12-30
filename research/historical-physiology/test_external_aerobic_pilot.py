import datetime
import unittest
import numpy as np
from external_aerobic_pilot import num, agree, group_split, radius, benchmark


class AerobicTests(unittest.TestCase):
    def test_numeric_fields(self):
        for v in ("",None,True,float("nan"),float("inf"),"NA"):
            self.assertIsNone(num(v))
        self.assertEqual(num("42.2"),42.2)
        self.assertTrue(agree(45,45.1))
        self.assertFalse(agree(45,45.2))

    def test_groups_never_split_across_partitions(self):
        a=datetime.date(1999,1,1)
        self.assertEqual(group_split(a),group_split(a))
        self.assertIn(group_split(a)[1],{"train","calibration","test"})

    def test_conformal_calibration_counts_groups_not_records(self):
        e=list(range(1,11))+[100]
        g=[str(i) for i in range(10)]+["0"]
        r,n=radius(e,g)
        self.assertEqual(n,10)
        self.assertEqual(r,100)
        self.assertEqual(radius([1,2],["a","b"]),(None,2))

    def test_model_does_not_fit_holdout(self):
        def row(x,y,split,g):
            return {"x":x,"vo2":y,"tlac":None,"split":split,"group":g,
                    "sex":"F","age_band":"18-39"}
        tr=[row(i,10+3*i,"train",str(i)) for i in range(1,11)]
        cal=[row(i,10+3*i+1,"calibration","c"+str(i)) for i in range(1,12)]
        test=[row(10,100,"test","a"),row(11,100,"test","b")]
        result=benchmark(tr+cal+test,"vo2","Running")
        np.testing.assert_allclose(result["coefficients"],[10,3])
        self.assertGreater(result["errors"]["linear"]["mae"],50)
        self.assertAlmostEqual(result["interval_90"]["radius"],1)
        self.assertEqual(result["interval_90"]["test_coverage"],0)
        self.assertEqual(result["counts"]["test"]["groups"],2)

if __name__=="__main__":
    unittest.main()
