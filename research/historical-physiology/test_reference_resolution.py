import unittest
import numpy as np
from reference_resolution import line_row


class AggregateLineTests(unittest.TestCase):
    def test_two_pixel_line(self):
        image = np.zeros((20, 30), dtype=bool)
        image[5:7] = True
        self.assertEqual(line_row(image, 0, 30, 0, 18, 0.8), 5.5)

    def test_missing_line(self):
        with self.assertRaisesRegex(ValueError, "not found"):
            line_row(np.zeros((20, 30), dtype=bool), 0, 30, 0, 18, 0.8)

    def test_ambiguous_line(self):
        with self.assertRaisesRegex(ValueError, "Ambiguous"):
            line_row(np.ones((20, 30), dtype=bool), 0, 30, 0, 18, 0.8)
