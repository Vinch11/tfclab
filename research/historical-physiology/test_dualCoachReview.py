"""Only synthetic contract tests of the new two-judge gate; no scientific labels."""
import copy
import tempfile
from pathlib import Path
import unittest
from directCoachReview import VERSION, QUESTIONS, LABELS, canonical, digest, score
from dualCoachReview import receipt, score_paths, aggregate, tally, validate_receipt

MODEL_AT="2026-01-01T08:00:00+00:00"
FIRST_AT="2026-01-01T08:01:00+00:00"
SECOND_AT="2026-01-01T08:02:00+00:00"
RECEIPT_AT="2026-01-01T08:03:00+00:00"

class DualReviewTests(unittest.TestCase):
    def setUp(self):
        self.packet=dict(version=VERSION,cases=[dict(case_id=f"dummy-{i}",facts={}) for i in range(10)],
                         questions=QUESTIONS,actions=LABELS)
        self.model=dict(version=VERSION,packet_sha256=digest(self.packet),created_at=MODEL_AT,
                        rows=[dict(case_id=c["case_id"],athlete_group=f"fixture-{i//2}",
                                   model={"observation":"observe","lactate":"abstain"},
                                   baseline={"observation":"retrieve","lactate":"abstain"})
                              for i,c in enumerate(self.packet["cases"])])
        self.a=self.lock("fixture-A",FIRST_AT)
        self.b=self.lock("fixture-B",SECOND_AT)

    def lock(self,code,at):
        sub=dict(version=VERSION,packet_sha256=digest(self.packet),reviewer_code=code,
                 rows=[dict(case_id=c["case_id"],question=q,
                            action="observe" if q=="observation" else "abstain")
                       for c in self.packet["cases"] for q in QUESTIONS])
        return dict(submission=sub,review_sha256=digest(sub),sealed_at=at)

    def modify(self,lock,action):
        lock["submission"]["rows"][0]["action"]=action
        lock["review_sha256"]=digest(lock["submission"])

    def seal(self):
        return receipt(self.packet,self.a,self.b,at=RECEIPT_AT)

    def test_agreement_exact_matches_original_score_no_candidate(self):
        r=self.seal(); s=r["body"]["summary"]
        self.assertEqual(s["total"]["concur_assessable"],20)
        self.assertEqual(s["total"]["kappa"],1)
        self.assertIsNone(s["by_question"]["observation"]["kappa"])
        self.assertTrue(s["ready_for_exploratory_score"])
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"model.json"; original=canonical(self.model);p.write_bytes(original)
            got=score_paths(self.packet,self.a,self.b,r,p,digest(self.model))
            self.assertEqual(got["comparison"],score(self.packet,self.model,digest(self.model),self.a))
            self.assertFalse(got["scientific_acceptance"])
            self.assertEqual(p.read_bytes(),original)

    def test_disagree_refuses_even_nonexistent_model(self):
        self.modify(self.b,"retrieve");r=self.seal()
        self.assertEqual(r["body"]["summary"]["total"]["disagree"],1)
        self.assertFalse(r["body"]["summary"]["ready_for_exploratory_score"])
        with self.assertRaisesRegex(ValueError,"ne pas ouvrir le modèle"):
            score_paths(self.packet,self.a,self.b,r,Path("/no-such-fixture-model"),"invalid")

    def test_unanimous_unassessable_not_reference(self):
        self.modify(self.a,"unassessable");self.modify(self.b,"unassessable")
        r=self.seal()
        self.assertEqual(r["body"]["summary"]["total"]["agree"],20)
        self.assertEqual(r["body"]["summary"]["total"]["concur_unassessable"],1)
        with self.assertRaisesRegex(ValueError,"ne pas ouvrir le modèle"):
            validate_receipt(self.packet,self.a,self.b,r)

    def test_kappa_known_and_undefined(self):
        r=tally([("observe","observe"),("observe","retrieve"),
                 ("retrieve","observe"),("retrieve","retrieve")])
        self.assertEqual(r["kappa"],0)
        self.assertIsNone(tally([("abstain","abstain")]*3)["kappa"])

    def test_duplicate_reviewer_code(self):
        b=self.lock("FIXTURE-a",SECOND_AT)
        with self.assertRaisesRegex(ValueError,"distincts"):
            aggregate(self.packet,self.a,b)

    def test_changed_lock_and_packet(self):
        r=self.seal()
        changed=copy.deepcopy(self.b);changed["sealed_at"]="2026-01-01T08:02:30+00:00"
        with self.assertRaisesRegex(ValueError,"modifiés"):
            validate_receipt(self.packet,self.a,changed,r)
        changed=copy.deepcopy(self.packet);changed["cases"][0]["facts"]={"changed":True}
        with self.assertRaises(ValueError):
            validate_receipt(changed,self.a,self.b,r)

    def test_forged_receipt_and_missing_vote(self):
        r=self.seal();r["body"]["summary"]["total"]["agree"]=19
        r["receipt_sha256"]=digest(r["body"])
        with self.assertRaisesRegex(ValueError,"modifiés"):
            validate_receipt(self.packet,self.a,self.b,r)
        self.b["submission"]["rows"].pop()
        self.b["review_sha256"]=digest(self.b["submission"])
        with self.assertRaises(ValueError): self.seal()

    def test_invalid_times(self):
        with self.assertRaisesRegex(ValueError,"après les deux avis"):
            receipt(self.packet,self.a,self.b,at=FIRST_AT)
        self.b["sealed_at"]="2026-01-01T08:02:00"
        with self.assertRaisesRegex(ValueError,"sans fuseau"): self.seal()

    def test_model_not_prefixed_refused(self):
        r=self.seal()
        with tempfile.TemporaryDirectory() as d:
            p=Path(d)/"model.json"; self.model["created_at"]=SECOND_AT
            p.write_bytes(canonical(self.model))
            with self.assertRaisesRegex(ValueError,"modèle préfixé"):
                score_paths(self.packet,self.a,self.b,r,p,digest(self.model))

if __name__=="__main__":
    unittest.main()
