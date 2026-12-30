import unittest
from vlamax_reference_audit import assess, summarize

ROW = {"Subj #":"example", "Session":"1","HLa-1":"1", "Pk BLC":"7", "Talac":"5", "VLamax":".6"}


class ReferenceAuditTests(unittest.TestCase):
    def test_exact_and_rounded(self):
        self.assertEqual(assess(ROW), (True,True,0))
        self.assertEqual(assess(ROW | {"VLamax":".625"})[:2], (True,False))

    def test_closed_bounds(self):
        self.assertTrue(assess(ROW | {"VLamax":".6105"})[1])
        self.assertFalse(assess(ROW | {"VLamax":".6106"})[1])

    def test_incompatible_and_invalid(self):
        self.assertFalse(assess(ROW | {"VLamax":"1.0"})[0])
        for bad in ({"Talac":"14.5"},{"Talac":"-1"},{"Pk BLC":"0"},{"VLamax":"NaN"},{"HLa-1":""}):
            self.assertIsNone(assess(ROW | bad))

    def test_pairing(self):
        self.assertEqual(summarize([ROW,ROW | {"Session":"2"}])["both_compatible"],1)
        self.assertEqual(summarize([ROW])["both_compatible"],0)
        with self.assertRaises(ValueError):
            summarize([ROW,ROW])
