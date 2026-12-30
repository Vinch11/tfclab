import hashlib
from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from goldencheetah_mirror_audit import audit


class MirrorAdmission(unittest.TestCase):
    def setUp(self):
        temp = TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.rows, self.mirror = [], []
        for i in range(10):
            data = bytes([i])
            name = f'{i:02}'
            digest = hashlib.sha256(data).hexdigest()
            (self.root / f'archive{i}.zip').write_bytes(data)
            self.rows.append(dict(id=name, attributes=dict(name=name+'.zip', size=1,
                                  extra=dict(hashes=dict(sha256=digest)))))
            self.mirror.append(dict(athlete_id=name, osf_sha256=digest,
                                    osf_size_bytes=1, osf_file_id=name))

    def test_exact(self):
        self.assertEqual(audit(self.rows, self.mirror, self.root)['bytes_verified'], 10)

    def test_no_replacement(self):
        with self.assertRaises(ValueError):
            audit(self.rows[::-1], self.mirror, self.root)
        self.mirror.pop()
        self.mirror.append(self.mirror[0])
        self.assertEqual(audit(self.rows, self.mirror, self.root)['unique'], 8)

    def test_missing_size_hash(self):
        (self.root/'archive0.zip').unlink()
        self.mirror[1]['osf_size_bytes'] += 1
        (self.root/'archive2.zip').write_bytes(b'x')
        self.assertEqual(audit(self.rows,self.mirror,self.root)['bytes_verified'],7)
