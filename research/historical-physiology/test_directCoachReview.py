import copy
from datetime import datetime, timedelta, timezone
import json
from pathlib import Path
import tempfile
import unittest
from directCoachReview import VERSION, QUESTIONS, LABELS, digest, html_packet, lock_review, score, upper95, write_new

def fixture():
    facts=dict(source="source_indisponible",sport="velo",jours=7,bande_w=[190,210],
               objectif=None,reference_lactate=None,critere_arret=None,fichiers_examines=None,
               fichiers_ecartes=None,continuite=None,passage_s=None)
    packet=dict(version=VERSION,cases=[dict(case_id="opaque",facts=facts)],questions=QUESTIONS,actions=LABELS)
    model=dict(version=VERSION,packet_sha256=digest(packet),created_at="2000-01-01T00:00:00+00:00",
               rows=[dict(case_id="opaque",athlete_group="hidden-group",model={"observation":"retrieve","lactate":"abstain"},
                          baseline={"observation":"retrieve","lactate":"abstain"})])
    review=dict(version=VERSION,packet_sha256=digest(packet),reviewer_code="test-only",
                rows=[dict(case_id="opaque",question="observation",action="observe"),
                      dict(case_id="opaque",question="lactate",action="unassessable")])
    return packet,model,review

class TestReview(unittest.TestCase):
    def test_blind(self):
        p,m,_=fixture()
        html=html_packet(p)
        self.assertNotIn("hidden-group",html)
        self.assertNotIn(m["created_at"],html)
        self.assertNotIn("selected=",html)
        self.assertIn("connect-src 'none'",html)
    def test_complete_locked_and_counted(self):
        p,m,r=fixture()
        locked=lock_review(p,r)
        got=score(p,m,digest(m),locked)
        self.assertEqual((got["questions"],got["model_refus_observation"],got["unassessable"],got["complete_group_reviews"]),(2,1,1,0))
        self.assertFalse(got["scientific_acceptance"])
    def test_duplicate_and_omission(self):
        p,m,r=fixture()
        r["rows"][1]=copy.deepcopy(r["rows"][0])
        with self.assertRaises(ValueError):lock_review(p,r)
        r["rows"].pop()
        with self.assertRaises(ValueError):lock_review(p,r)
    def test_tampering(self):
        p,m,r=fixture()
        s=lock_review(p,r)
        with self.assertRaises(ValueError):score(p,m,"0"*64,s)
        s["submission"]["rows"][0]["action"]="retrieve"
        with self.assertRaises(ValueError):score(p,m,digest(m),s)
    def test_chronology(self):
        p,m,r=fixture()
        s=lock_review(p,r);s["sealed_at"]="1999-01-01T00:00:00+00:00"
        with self.assertRaises(ValueError):score(p,m,digest(m),s)
    def test_upper(self):
        self.assertGreater(upper95(0,5),.10)
        self.assertGreater(upper95(0,28),.10)
        self.assertLessEqual(upper95(0,29),.10)
        self.assertEqual(upper95(3,3),1)
    def test_no_overwrite(self):
        with tempfile.TemporaryDirectory() as td:
            a=Path(td)/"test"
            write_new(a,{"v":1})
            with self.assertRaises(FileExistsError):write_new(a,{"v":2})
if __name__=="__main__": unittest.main()
