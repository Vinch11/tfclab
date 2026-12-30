import unittest
import numpy as np
from sprint_watts_transfer import evaluate, transfer


class TransferTests(unittest.TestCase):
    def test_explicit_external_pairs_both_slope_signs(self):
        work=np.array([9.,10.,11.,12.]); y=np.array([.3,.5,.4,.6])
        for b in (-.001,0,.001):
            mean=lambda x:float(np.mean(x))
            c=.45; a=-.1
            r=transfer(a,b,c,mean(work),float(np.std(work,ddof=1)),mean(y),float(np.std(y,ddof=1)),4,0,0)
            pred=a+b*work*(1000/15)
            rmse=np.sqrt(mean((pred-y)**2))
            self.assertLessEqual(r["rmse_bounds"][0],rmse+1e-10)
            self.assertGreaterEqual(r["rmse_bounds"][1],rmse-1e-10)
            if b:
                corr=np.corrcoef(work,y)[0,1]
                improves=(corr>r["r_break_even"]) if b>0 else (corr<r["r_break_even"])
                self.assertEqual(improves,rmse<np.sqrt(mean((c-y)**2)))

    def test_separation_and_calibration_rank(self):
        x=np.arange(10,dtype=float); train=np.column_stack([x,1+x/10])
        cal=train.copy(); cal[-1,1]+=3
        first=evaluate(train,cal,train)
        future=train.copy(); future[:,1]+=10
        second=evaluate(train,cal,future)
        self.assertAlmostEqual(first["line"]["width"],6)
        self.assertEqual(first["slope"],second["slope"])
        self.assertEqual(second["line"]["hits"],0)
        with self.assertRaises(ValueError): evaluate(train,cal[:2],train)
