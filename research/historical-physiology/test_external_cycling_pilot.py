import unittest
import numpy as np
from external_cycling_pilot import leave_one_out, number


class CyclingPilotTests(unittest.TestCase):
    def test_linear_recovers_held_out_targets(self):
        x=np.array([[i,i*i] for i in range(1,9)],dtype=float)
        y=.1*x[:,0]+.2
        out=leave_one_out(x,y)
        self.assertAlmostEqual(out["linear"]["mae"],0,places=12)
        self.assertGreater(out["mean"]["mae"],0)

    def test_invalid_missing_values_are_not_zero(self):
        for value in ("", "NA", "inf", "0", "-1", None):
            self.assertIsNone(number({"val":value},"val"))
        self.assertEqual(number({"val":"0.5"},"val"),.5)

    def test_constant_features_rejected(self):
        with self.assertRaises(ValueError):
            leave_one_out(np.ones((8,2)),np.arange(8))


if __name__ == "__main__":
    unittest.main()
