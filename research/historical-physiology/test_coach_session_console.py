from datetime import datetime,timedelta
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
import numpy as np
from coach_session_console import Segment, inspect_period, longest, verified_archive, render, demo_sessions
from coach_session_console_audit import scalar_reference
from goldencheetah_field_pilot import Session

class ConsoleTests(unittest.TestCase):
    def setUp(self):
        self.start=datetime(2020,1,1);self.end=self.start+timedelta(days=7)
    def session(self,w,t=None,start=None,bike=True):
        return Session(start or self.start,bike,np.arange(len(w)) if t is None else np.array(t),np.array(w))
    def check(self,sessions):
        args=(sessions,self.start,self.end,190,210)
        got=longest(*args)
        self.assertEqual(got,scalar_reference(*args))
        return got
    def test_exact_bounds_and_earliest_tie(self):
        w=[190]*30+[211]+[210]*30
        first=self.session(w);second=self.session(w,start=self.start+timedelta(hours=1))
        self.assertEqual(self.check([second,first]),(Segment(self.start,0,30),2,0))
    def test_gaps_and_absence_do_not_bridge(self):
        t=np.r_[np.arange(20),np.arange(22,42)]
        cases=[self.session([200]*40,t),
               self.session([200]*20+[np.nan]+[200]*20,start=self.start+timedelta(hours=1)),
               self.session([200]*20,start=self.start+timedelta(hours=2))]
        self.assertEqual(self.check(cases),(None,3,0))
    def test_corrupted_time_wrong_sport_and_cutoff(self):
        for bad in (np.nan,-1,4):
            t=np.arange(40,dtype=float);t[10]=bad
            self.assertEqual(self.check([self.session([200]*40,t)]),(None,0,1))
        end_ok=self.session([200]*30,start=self.end-timedelta(seconds=30))
        late=self.session([200]*31,start=self.end-timedelta(seconds=29))
        nonbike=self.session([200]*80,bike=False)
        self.assertEqual(self.check([nonbike,end_ok,late]),(Segment(end_ok.start,0,30),1,1))
    def test_closed_paths(self):
        with self.assertRaises(ValueError):longest(demo_sessions(),self.start,self.end,210,190)
        s=self.session([200]*30)
        with self.assertRaises(ValueError):self.check([s,s])
        with TemporaryDirectory() as td:
            p=Path(td)/"manifest";p.write_text('{"data":[]}')
            with self.assertRaises(ValueError):verified_archive(p,Path(td),1)
        self.assertIn("Absence indéterminée",render("plan",self.start,self.end,190,210,(None,0,0),True))

    def test_partial_coverage_preserves_positive_only(self):
        for w, expected in [([180]*60,True),([180]*20,False),([180]*30+[np.nan],False)]:
            (hit,_,_),complete=inspect_period([self.session(w)],self.start,self.end,190,210)
            self.assertIsNone(hit)
            self.assertEqual(complete,expected)
        result,complete=inspect_period([self.session([200]*32+[np.nan])],self.start,self.end,190,210)
        self.assertEqual(result[0].seconds,32)
        self.assertFalse(complete)
        self.assertIn("Couverture partielle",render("effort",self.start,self.end,190,210,result,True,complete))
