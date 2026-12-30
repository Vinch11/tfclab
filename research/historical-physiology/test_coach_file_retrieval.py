from datetime import datetime, timedelta
import unittest

import numpy as np

from coach_file_retrieval import document_action, review
from goldencheetah_field_pilot import Session


class RetrievalTests(unittest.TestCase):
    start = datetime(2000, 1, 1)
    end = start + timedelta(days=7)

    def evaluate(self, watts, session_start=None):
        trace = Session(session_start or self.start, True, np.arange(len(watts)), np.asarray(watts))
        return review(trace, self.start, self.end)

    def test_short_complete_and_insufficient(self):
        self.assertEqual(self.evaluate([180] * 40), ("absent_in_file", "absent_in_file"))
        self.assertEqual(self.evaluate([180] * 10), ("indeterminate", "indeterminate"))
        self.assertEqual(document_action(None, True, None), "read_existing_file")

    def test_segment_crossing_extraction_boundary(self):
        self.assertEqual(self.evaluate([180] * 1180 + [200] * 30), ("read_existing_file", "observed"))

    def test_positive_prefix_needs_no_more_for_existence(self):
        self.assertEqual(self.evaluate([200] * 30 + [220] * 1200), ("observed", "observed"))

    def test_signal_gap_cannot_be_a_negative(self):
        self.assertEqual(self.evaluate([180] * 1200 + [np.nan]), ("read_existing_file", "indeterminate"))

    def test_file_beyond_cutoff_never_resolves_question(self):
        self.assertEqual(self.evaluate([200] * 1205, self.end - timedelta(seconds=1201)), ("cutoff", "cutoff"))


if __name__ == "__main__":
    unittest.main()
