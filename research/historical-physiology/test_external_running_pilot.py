import unittest
import numpy as np
from external_running_pilot import analyze, loo, stats


class ExternalPilotTests(unittest.TestCase):
    def test_exact_linear_recovers_held_out_targets(self):
        x = np.array([[i, 2*i, i*i] for i in range(1, 9)], dtype=float)
        y = 0.1*x[:, 0] + 0.3
        out = loo(x, y)
        self.assertAlmostEqual(out["linear"]["mae"], 0, places=12)
        self.assertGreater(out["mean"]["mae"], 0)

    def test_reject_constant_feature(self):
        with self.assertRaises(ValueError):
            loo(np.ones((8, 3)), np.arange(8))

    def test_reject_duplicate_participant(self):
        with self.assertRaises(ValueError):
            analyze([{"ID": 1}, {"ID": 1}])

    def test_reference_error_statistics(self):
        s = stats([-0.1, 0.1])
        self.assertAlmostEqual(s["bias"], 0)
        self.assertAlmostEqual(s["mae"], 0.1)
        self.assertAlmostEqual(s["sd"], np.sqrt(0.02))


if __name__ == "__main__":
    unittest.main()
