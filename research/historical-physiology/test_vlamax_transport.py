import unittest
import numpy as np
from vlamax_transport import evaluate, pair_sessions, screen_source


class TransportTests(unittest.TestCase):
    def test_triage(self):
        base = dict(licensed=True, independent=True, linked=True, protocol_documented=True,
                    predictor_sport='cycling', reference_sport='cycling', order='strictly_prior',
                    input_kind='standardized_test')
        self.assertEqual(screen_source(**base), 'prior_test_screen_only')
        for change in (dict(order='same_session'),dict(predictor_sport='running'),
                       dict(linked=None),dict(licensed=False),dict(independent=False)):
            self.assertEqual(screen_source(**(base|change)), 'blocked')
        self.assertEqual(screen_source(**(base|dict(input_kind='free_history'))),'history_screen_only')

    def test_direction_and_leakage(self):
        row = {'Subj #':'a','Session':'1','Avg W/kg':'7','VLamax':'.5'}
        rows = [row,row|{'Session':'2','Avg W/kg':'99','VLamax':'.6'}]
        pairs, missing = pair_sessions(rows+[r|{'Subj #':'b'} for r in rows]+[row|{'Subj #':'c'}])
        self.assertEqual(missing,1)
        self.assertEqual(pairs[:,0].tolist(),[7,7])
        self.assertAlmostEqual(evaluate(pairs)['persistence']['bias'],-.1)
        with self.assertRaises(ValueError):
            pair_sessions(rows+[row])

    def test_external_fit(self):
        fit = np.array([[1.,1.],[2.,2.],[3.,3.],[4.,4.]])
        test = np.array([[2.,1.,2.],[5.,1.,5.]])
        result = evaluate(test,fit)
        self.assertEqual(result['interval_hits'],2)
        self.assertEqual(result['outside_training_range'],1)
        self.assertEqual(result['ols']['mae'],0.)
