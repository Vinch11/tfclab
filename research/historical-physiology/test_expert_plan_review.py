import unittest
from expert_plan_review import possible,per_row,assess,metrics,compositions
from math import comb
from itertools import product
from statistics import median

class Test(unittest.TestCase):
    def test_histograms(self):
        self.assertEqual(len(list(compositions(10,6))),comb(15,5))
        self.assertEqual(possible(4,4,0),((0,0,0,0,4,0),))
    def test_na_is_not_negative(self):
        r=per_row(10,0,0)
        self.assertEqual(r['na'],[10,10])
        self.assertEqual(r['negative'],[0,0])
        self.assertEqual(r['unanimous_positive'],[0,0])
    def test_consensus(self):
        r=per_row(10,4,2)
        self.assertEqual(r['unanimous_positive'],[0,0])
        self.assertEqual(per_row(10,5,0)['unanimous_positive'],[1,1])
    def test_raw_enumeration(self):
        # Independent brute force of small sequences, not external observations.
        for m,w in ((2,4),(3,2),(4,1)):
            hs=[tuple(x.count(i) for i in range(6)) for x in product(range(6),repeat=4)
                if median(x)==m and max(x)-min(x)==w]
            self.assertEqual(set(hs),set(possible(4,m,w)))
            self.assertEqual(per_row(4,m,w)['polar_pairs'],
                [min(metrics(h)['polar_pairs'] for h in hs),max(metrics(h)['polar_pairs'] for h in hs)])
    def test_rounded_encloses(self):
        a=per_row(10,3,3); b=per_row(10,3,3,.5)
        for k in a:
            self.assertLessEqual(b[k][0],a[k][0])
            self.assertGreaterEqual(b[k][1],a[k][1])
    def test_inconsistent(self):
        with self.assertRaises(ValueError): per_row(10,0,1.5)
        with self.assertRaises(ValueError): per_row(10,0.5,0)
        with self.assertRaises(ValueError): assess(dict(n=10,plans=[[(3,2)],[]]))
    def test_aggregate(self):
        r=assess(dict(n=4,plans=[[(0,0),(2,0)],[(5,0),(4,0)]]))
        self.assertEqual(r['comparisons'][0]['positive_count_change_bounds'],[8,8])
        self.assertEqual(r['comparisons'][0]['criteria_guaranteed_more_positive'],2)
        self.assertEqual(r['pair_slots'],12)
if __name__=='__main__': unittest.main()
