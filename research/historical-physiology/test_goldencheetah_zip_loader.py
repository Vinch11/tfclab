from datetime import datetime,timedelta
from tempfile import TemporaryDirectory
from pathlib import Path
from zipfile import ZipFile
import json
import unittest
from goldencheetah_zip_loader import matches,load_archive,run


class LoaderTest(unittest.TestCase):
    def test_constant_offset(self):
        dates=[datetime(2020,1,1),datetime(2020,1,4,10,5)]
        files=[x+timedelta(hours=1) for x in dates]
        m,why=matches(files,dates)
        self.assertEqual(why,"constant_offset")
        self.assertEqual(m,dict(zip(files,dates)))

    def test_ambiguity_abstention(self):
        start=datetime(2020,1,1)
        dates=[start,start+timedelta(hours=1)]
        m,why=matches([start+timedelta(minutes=30)],dates)
        self.assertEqual(why,"ambiguous_offset")
        self.assertFalse(m)

    def test_duplicate_metadata_abstention(self):
        start=datetime(2020,1,1)
        self.assertEqual(matches([start],[start,start])[0],{})

    def test_unflagged_missing_power_and_hr(self):
        base=datetime(2020,1,1)
        with TemporaryDirectory() as d:
            z=Path(d)/"synthetic.zip"
            with ZipFile(z,"w") as a:
                rides=[]
                for i,(sport,flags) in enumerate([("Bike","TPH"),("Bike","TP"),("Bike","TH"),("Run","TPH")]):
                    dt=base+timedelta(days=i)
                    rides.append({"date":dt.strftime("%Y/%m/%d %H:%M:%S UTC"),"sport":sport,"data":flags})
                    a.writestr(dt.strftime("%Y_%m_%d_%H_%M_%S.csv"),"secs,power,hr\n0,0,120\n1,200,120\n")
                a.writestr("synthetic.json",json.dumps({"RIDES":rides}))
            sessions,c=load_archive(z)
            self.assertEqual(len(sessions),2)
            self.assertEqual(c["no_power_flag"],1)
            self.assertEqual(c["sport_unverified_or_noncycling"],1)
            self.assertIsNone(sessions[1].bpm)
            self.assertEqual(sessions[0].watts[0],0)
            out=run([z,None])
            self.assertEqual(out["accessible_archives"],1)
            self.assertEqual(out["matched_cycling_sessions"],2)
            self.assertEqual(out["loader_admission"]["linked_csv"],4)
            self.assertFalse(out["deployment_allowed"])


if __name__=="__main__":
    unittest.main()
