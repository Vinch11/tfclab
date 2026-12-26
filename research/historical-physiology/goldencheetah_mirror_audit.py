"""Audit the fixed OSF page against official mirror metadata and numbered ZIPs locally."""
import hashlib
import json
from pathlib import Path
import re
import sys


def audit(rows, mirror, directory):
    names = [row['attributes']['name'] for row in rows]
    if len(names) != 10 or len(set(names)) != 10 or names != sorted(names):
        raise ValueError('Expected the ten ordered unique OSF archives')
    if not all(name.endswith('.zip') for name in names):
        raise ValueError('Unexpected archive name')
    matches = {}
    for item in mirror:
        name = item['athlete_id'] + '.zip'
        if name in names:
            matches.setdefault(name, []).append(item)
    counts = dict(selected=10, unique=0, metadata_agree=0, bytes_verified=0)
    for index, row in enumerate(rows):
        attrs = row['attributes']
        entries = matches.get(attrs['name'], [])
        if len(entries) != 1:
            continue
        counts['unique'] += 1
        item = entries[0]
        digest = attrs['extra']['hashes']['sha256']
        if not re.fullmatch('[a-f0-9]{64}', digest):
            continue
        if (item['osf_sha256'], item['osf_size_bytes'], item['osf_file_id']) != (
                digest, attrs['size'], row['id']):
            continue
        counts['metadata_agree'] += 1
        path = directory / f'archive{index}.zip'
        if path.is_file() and path.stat().st_size == attrs['size']:
            with path.open('rb') as stream:
                calculated = hashlib.file_digest(stream, 'sha256').hexdigest()
            counts['bytes_verified'] += int(calculated == digest)
    return counts


if __name__ == '__main__':
    import pyarrow.parquet as pq
    page, parquet, archives = map(Path, sys.argv[1:])
    columns = ['athlete_id', 'osf_sha256', 'osf_size_bytes', 'osf_file_id']
    result = audit(json.loads(page.read_text())['data'],
                   pq.read_table(parquet, columns=columns).to_pylist(), archives)
    print(json.dumps(result))
    sys.exit(0 if result['bytes_verified'] == 10 else 1)
