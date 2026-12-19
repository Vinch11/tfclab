import unittest
from datetime import datetime, timedelta

import numpy as np

from goldencheetah_field_pilot import DURATIONS, Session, mmp
from goldencheetah_weekly_inputs import check_selection, week_counts


BASE = datetime(2020, 1, 1)


def ride(start, power):
    watts = np.asarray(power, dtype=float)
    return Session(start, True, np.arange(len(watts)), watts)


class WeeklyInputsTests(unittest.TestCase):
    def test_existing_durations_and_no_bridging(self):
        s = ride(BASE, [100] * 1200)
        self.assertEqual(mmp(s.elapsed_s, s.watts), {d: 100 for d in DURATIONS})
        t = np.r_[np.arange(20), np.arange(21, 41)]
        self.assertEqual(mmp(t, np.ones(40), (30,)), {})

    def test_cutoff_and_unknown_finish(self):
        end = BASE + timedelta(days=7)
        anchor = ride(BASE, [100] * 180)
        bad = ride(end - timedelta(hours=1), [200] * 301)
        late = ride(end, [200] * 300)
        over = ride(end - timedelta(seconds=299), [200] * 300)
        missing_end = Session(bad.start, True, np.r_[bad.elapsed_s, np.nan], np.r_[bad.watts, 0])
        self.assertEqual(week_counts([anchor, late, over, missing_end])["complete"], 0)
        exact = ride(end - timedelta(seconds=300), [200] * 300)
        self.assertEqual(week_counts([anchor, exact])["complete"], 1)

    def test_ties_keep_earliest_session(self):
        s30 = ride(BASE, [300] * 30)
        s60 = ride(BASE + timedelta(hours=1), [300] * 30 + [100] * 30)
        s300 = ride(BASE + timedelta(hours=2), [100] * 300)
        result = week_counts([s300, s60, s30])
        self.assertEqual(result["complete"], 1)
        self.assertEqual(result["three_distinct_sessions"], 1)

    def test_no_anchor_retains_archive(self):
        for sessions in ([], [ride(BASE, [200] * 179)]):
            counts = week_counts(sessions)
            self.assertEqual(counts["archives"], 1)
            self.assertEqual(counts["anchored"], 0)

    def test_substitute_cohort_rejected(self):
        rows = [{"attributes": {"extra": {"hashes": {"sha256": "0"*64}}}}] * 10
        with self.assertRaises(ValueError):
            check_selection(rows)
