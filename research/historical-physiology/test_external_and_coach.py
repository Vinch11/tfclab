import unittest
from datetime import datetime
import numpy as np
from historical_coach_dossier import Session, dossier, demo, independent_windows, output_in_scope
from external_sprint_moments import transport, external_bounds


class ResearchTests(unittest.TestCase):
    def test_exact_ols_from_empirical_moments(self):
        x=np.array([1.,2.,3.,5.,6.])
        y=np.array([.1,.5,.4,.7,.8])
        moments=[x.mean(),x.std(ddof=1),y.mean(),y.std(ddof=1),np.corrcoef(x,y)[0,1]]
        actual=transport(np.column_stack([x,y,y]),len(x),moments)
        b,a=np.polyfit(x,y,1)
        self.assertAlmostEqual(actual["slope"],b)
        self.assertAlmostEqual(actual["intercept"],a)
        self.assertAlmostEqual(actual["rmse"],np.mean((a+b*x-y)**2)**.5)

    def test_external_bounds_cover_exact_errors(self):
        x=np.array([2.,3.,5.,7.]); y=np.array([.5,.4,.7,.8])
        stats=[x.mean(),x.std(ddof=1),y.mean(),y.std(ddof=1)]
        for b in (-.03,.03):
            error=.2+b*x-y
            out=external_bounds(len(x),.2,b,.3,stats)
            self.assertAlmostEqual(out["bias"],error.mean())
            self.assertLessEqual(out["mae_floor"],np.mean(abs(error))+1e-12)
            self.assertLessEqual(out["rmse_min"],np.mean(error**2)**.5)
            self.assertGreaterEqual(out["rmse_max"],np.mean(error**2)**.5)

    def test_replay_preserves_first_tie_and_breaks_at_gaps(self):
        x=np.arange(100); x[50:]+=10
        result=independent_windows(x,np.full(100,100.),[30,60])
        self.assertEqual(result,{30:(100.,0)})

    def test_hidden_or_actionable_payload_is_rejected(self):
        clean=dossier([],question="plan")
        self.assertTrue(output_in_scope(clean,"plan"))
        self.assertFalse(output_in_scope({**clean,"target_watts":200},"plan"))
        self.assertFalse(output_in_scope({**clean,"action":"prescrire"},"plan"))
        fake=demo()
        fake["observations"][30]["limiter_score"]=1
        self.assertFalse(output_in_scope({k:fake[k] for k in clean},"observations"))

    def test_empty_inaccessible_and_noncycling(self):
        self.assertNotEqual(dossier(None)["action"],dossier([])["action"])
        self.assertEqual(dossier([],sport="running")["action"],"discipline hors périmètre")
        self.assertEqual(dossier(None,question="vlamax",review="exhausted")["action"],"vérifier la source")

    def test_authority_is_limited_and_review_precedes_targeted_test(self):
        sessions=[Session(datetime(2000,1,1),True,np.arange(300),np.full(300,150.))]
        for question in ("plan","limiteurs","zones","tte"):
            result=dossier(sessions,question=question)
            self.assertEqual(result["action"],"décision hors périmètre")
            self.assertEqual(result["decision"],"verrouillée")
        for review,expected in [("unreviewed","rechercher"),("matched","examiner"),("exhausted","soumettre")]:
            self.assertTrue(dossier(sessions,question="vlamax",review=review)["action"].startswith(expected))
        self.assertIn("1200 s : aucune puissance corroborée.",demo()["lecture_coach"])
