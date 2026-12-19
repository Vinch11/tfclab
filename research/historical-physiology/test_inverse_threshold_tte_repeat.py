import unittest
import numpy as np
from inverse_threshold_tte_repeat import partial, inverse_one, repeat_tte, ROWS

class Tests(unittest.TestCase):
    def test_partial_identity(self):
        r=partial(-2,1,104,.2,.2+.8*4/104)
        self.assertAlmostEqual(r["r2_partial_t"],r["r2_partial_r2"])
        self.assertLess(r["r_partial"],0)
    def test_all_published_rows_coherent(self):
        for _,_,b,se,beta,sd,r,f in ROWS:
            result=inverse_one(b,se,beta,sd,182,r,f)
            self.assertTrue(result["coherent"])
            self.assertLess(result["inverse_rmse"],result["baseline_rmse"])
    def test_fwl_against_direct_fit(self):
        rng=np.random.default_rng(42)
        n=200
        z=rng.normal(size=(n,2))
        x=.4*z[:,0]+rng.normal(size=n)
        y=z[:,0]+.6*z[:,1]-.7*x+rng.normal(size=n)
        base=np.column_stack([np.ones(n),z])
        def fit(a,d):
            b=np.linalg.lstsq(d,a,rcond=None)[0]
            return b,a-d@b
        bm,res0=fit(y,base)
        design=np.column_stack([base,x])
        bf,res=fit(y,design)
        sst=np.sum((y-y.mean())**2)
        r0=1-np.sum(res0**2)/sst
        r1=1-np.sum(res**2)/sst
        se=np.sqrt(np.sum(res**2)/(n-4)*np.linalg.inv(design.T@design)[-1,-1])
        beta=bf[-1]*x.std(ddof=1)/y.std(ddof=1)
        result=inverse_one(bf[-1],se,beta,x.std(ddof=1),n,r0,r1)
        _,rx=fit(x,np.column_stack([base,y]))
        _,rbase=fit(x,base)
        self.assertAlmostEqual(result["inverse_rmse"],np.sqrt(np.mean(rx**2)))
        self.assertAlmostEqual(result["baseline_rmse"],np.sqrt(np.mean(rbase**2)))
    def test_invalid_or_incoherent(self):
        with self.assertRaises(ValueError): partial(1,0,10,.2,.3)
        r=inverse_one(-3,1,-.01,.2,104,.2,.2+.8*9/109)
        self.assertIsNone(r["inverse_rmse"])
        with self.assertRaises(ValueError):repeat_tte(21,50,45,20,-9,4)
    def test_repeat_identity(self):
        q=repeat_tte(21,50,50,10,-4,4)
        self.assertAlmostEqual(q["agreement_lo"],-q["agreement_hi"])
        self.assertAlmostEqual(q["rmse_persistence"],np.sqrt(20/21)*q["sd_diff"])
        self.assertAlmostEqual(q["rmse_constant"],np.sqrt(20/21)*10)
    def test_repeat_zero_bias_equal_mean(self):
        self.assertEqual(repeat_tte(21,50,50,0,-1,1)["rmse_constant"],0)

if __name__=="__main__":
    unittest.main()
