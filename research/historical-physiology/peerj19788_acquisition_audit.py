"""Phase A only; run with directory of the two official xlsm files. Never export cells."""
import collections
import hashlib
import pathlib
import sys
import openpyxl

HASHES = (
    "f8a71506497738f2c27956bd0ef1dfe39f15df1fc3c928372a44652d726c163d",
    "2f52fdc78bbceda7402a5f37748069a914ab93f24cd05b2624fbaa00281d6068",
)
def digest(sheet):
    h = hashlib.sha256()
    for row in sheet.iter_rows(values_only=True):
        h.update(repr(row).encode())
    return h.digest()

def main(directory):
    workbooks = []
    for i, expected in enumerate(HASHES, 1):
        p = pathlib.Path(directory) / f"peerj-13-19788-s00{i}.xlsm"
        if hashlib.sha256(p.read_bytes()).hexdigest() != expected:
            raise SystemExit("Source hash mismatch")
        workbooks.append(openpyxl.load_workbook(p, read_only=True, data_only=True, keep_vba=False))
    a,b = workbooks
    print("sheet_counts", len(a.worksheets), len(b.worksheets))
    print("identical_first_23", sum(digest(x)==digest(y) for x,y in zip(a.worksheets[:23],b.worksheets[:23])))
    s1,s2 = [list(w.worksheets[-1].iter_rows(values_only=True)) for w in workbooks]
    grouped = [r for r in s1 if isinstance(r[0],str) and "group" in r[0].lower() and all(isinstance(z,(int,float)) for z in r[1:17])]
    paired = [r for r in s2 if isinstance(r[0],int) and isinstance(r[2],(int,float)) and isinstance(r[3],(int,float))]
    print("energy_group_rows", len(grouped), "distinct_group_labels", len({r[0] for r in grouped}))
    counts = collections.Counter(r[0] for r in paired)
    print("vo2_pre_post_rows", len(paired), "distinct_numeric_codes", len(counts), "multiplicities", dict(collections.Counter(counts.values())))
    print("direct_name_header_detected", any(isinstance(v,str) and v=="姓名" for w in workbooks for s in w.worksheets[3:5] for row in s.iter_rows(values_only=True) for v in row))
    # No linking by row order or name; no individual values or associations.
    for w in workbooks: w.close()
if __name__ == "__main__":
    main(sys.argv[1])
