import unittest
import numpy as np
from vlamax_repeat_direction import evaluate

class RepeatTest(unittest.TestCase):
    def test_selectivity_and_invalid_or_straddling_ranges(self):
        prior=np.array([.5,.4,.3,.2]); y=np.array([.3,.5,.5,.2])
        out=np.array([[.5,.45,.55],[.4,.35,.45],[.3,.28,.32],[.2,.3,.1]])
        result=evaluate(out,prior,y,.4)
        self.assertEqual(result['invalid_ranges'],1)
        self.assertEqual(result['cautious']['abstained'],2)
        self.assertEqual((result['cautious']['fp'],result['cautious']['fn']),(1,1))
        self.assertEqual(result['point']['tn'],1)
    def test_inclusive_coverage_and_no_estimated_dates(self):
        prior=np.array([.4,.6]); y=np.array([.41,.59])
        r=evaluate(np.array([[.4,.39,.41],[.6,.59,.61]]),prior,y,.41)
        self.assertEqual(r['covered'],2)
        self.assertEqual(r['rounding_border'],1)
        self.assertEqual(r['altered_prior'],0)
        self.assertEqual(r['always_above']['specificity'],0)
