from datetime import datetime, timedelta
import unittest
import numpy as np
from goldencheetah_field_pilot import mmp, decoupling, temporal, fit, aggregate, Session


class CoreTest(unittest.TestCase):
    def test_mmp_exact_contiguous_and_zeros(self):
        p = np.r_[np.zeros(90), np.full(90,200)]
        self.assertAlmostEqual(mmp(np.arange(180),p)[180],100)
        t = np.arange(180,dtype=float); t[90:] += 1
        self.assertEqual(mmp(t,p),{})
        t = np.arange(180,dtype=float); p[90]=np.nan
        self.assertEqual(mmp(t,p),{})

    def test_duplicate_clock_rejected(self):
        t = np.arange(400,dtype=float); t[200] = t[199]
        self.assertEqual(mmp(t,np.ones(400)*200),{})

    def test_bad_power_breaks_window(self):
        for bad in (-1,2501,np.inf):
            p=np.full(180,200.); p[90]=bad
            self.assertEqual(mmp(np.arange(180),p),{})

    def test_decoupling_sign_and_constant_power(self):
        t=np.arange(3600); p=np.full(3600,200.)
        h=np.full(3600,120.); h[2400:]=132
        status,r,s=decoupling(t,p,h)
        self.assertEqual(status,"strict")
        self.assertAlmostEqual(s,10)
        self.assertAlmostEqual(r,s)

    def test_relaxed_kept_but_strict_rejects_power_change(self):
        t=np.arange(3600); p=np.full(3600,200.); p[2400:]=100
        h=np.full(3600,120.)
        status,r,s=decoupling(t,p,h)
        self.assertEqual(status,"unequal_power")
        self.assertAlmostEqual(r,100)
        self.assertIsNone(s)

    def test_decoupling_rejects_missing_hr_and_gaps(self):
        t=np.arange(3600); p=np.full(3600,200.); h=np.full(3600,130.)
        self.assertEqual(decoupling(t,p,None)[0],"missing_hr")
        mask=t!=1000
        self.assertEqual(decoupling(t[mask],p[mask],h[mask])[0],"gap_or_sampling_window")
        h[1000]=0
        self.assertEqual(decoupling(t,p,h)[0],"invalid_hr_power")

    def test_decoupling_rejects_variable_power(self):
        t=np.arange(3600); p=np.tile([100.,300.],1800)
        self.assertEqual(decoupling(t,p,np.full(3600,120.))[0],"variable_power")

    def test_fit_requires_distinct_sessions(self):
        self.assertEqual(fit({180:(350,0),420:(300,0),720:(280,1)})[1],
                         "not_distinct_sessions")
        self.assertEqual(fit({180:(300,0),420:(300,1),720:(300,2)})[1],
                         "nonphysical_fit")

    def test_holdout_and_persistence(self):
        start=datetime(2020,1,1)
        def block(offset,cp,wp):
            return [(start+timedelta(days=offset+i),
                {180:cp+wp/180 if i==0 else cp,300:cp+wp/300 if i==0 else cp,
                 420:cp+wp/420 if i==1 else cp,720:cp+wp/720 if i==2 else cp,
                 1200:cp+wp/1200 if i==3 else cp}) for i in range(5)]
        past=block(0,250,18000); fut=block(90,260,18000)
        status,result=temporal(past+fut)
        self.assertEqual(status,"paired")
        self.assertAlmostEqual(result["e300"],-10)
        self.assertAlmostEqual(result["p300"],-10)
        self.assertAlmostEqual(result["delta_cp"],10)
        self.assertAlmostEqual(temporal(past+fut+block(180,900,9000))[1]["e300"],-10)

    def test_missing_data_abstention(self):
        result=aggregate([None]*10)
        self.assertEqual(result["attempted_archives"],10)
        self.assertEqual(result["accessible_archives"],0)
        self.assertEqual(result["temporal_admission"],{"unavailable":10})
        self.assertFalse(result["feasibility_met"])
        self.assertIsNone(result["performance_errors"])
        self.assertFalse(result["deployment_allowed"])

    def test_unverified_sport_exclusion(self):
        s=Session(datetime(2020,1,1),False,np.arange(3600),
                  np.full(3600,250.),np.full(3600,130.))
        r=aggregate([[s]])
        self.assertEqual(r["matched_cycling_sessions"],0)
        self.assertEqual(r["relaxed_n"],0)
        self.assertEqual(r["temporal_admission"],{"no_valid_180":1})


if __name__=="__main__":
    unittest.main()
