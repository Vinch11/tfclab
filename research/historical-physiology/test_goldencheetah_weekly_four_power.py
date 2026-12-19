import unittest
from datetime import datetime, timedelta
import numpy as np
from goldencheetah_field_pilot import Session
from goldencheetah_weekly_four_power import DURATIONS, weekly_records, summarize

DAY = datetime(2026, 1, 1)

def ride(start, duration, watts):
    return Session(start, True, np.arange(duration), np.full(duration, watts))

class FourPowerTests(unittest.TestCase):
    def test_straddling_excluded_exact_boundary_accepted(self):
        boundary = DAY + timedelta(days=7)
        weeks = weekly_records([ride(DAY, 1200, 100), ride(boundary-timedelta(seconds=300),300,200),
                                ride(boundary-timedelta(seconds=40),60,500), ride(boundary,1200,150)])
        self.assertEqual(weeks, [{30:200,60:200,300:200,1200:100}, dict.fromkeys(DURATIONS,150)])

    def test_gaps_and_unanchored_remain_in_denominator(self):
        broken = ride(DAY, 1200, 200)
        broken.elapsed_s[600:] += 1
        weeks = weekly_records([broken])
        self.assertNotIn(1200, weeks[0])
        x = summarize([weeks, weekly_records([])])
        self.assertEqual((x["archives"],x["paired"],x["persistence"]), (2,0,None))

    def test_precision_gate_and_signed_denominator(self):
        pair = [dict.fromkeys(DURATIONS,150), dict.fromkeys(DURATIONS,200)]
        self.assertIsNone(summarize([pair]*4)["persistence"])
        self.assertEqual(summarize([pair]*5)["persistence"][30],
                         {"median_signed_pct":-25,"median_absolute_pct":25})
