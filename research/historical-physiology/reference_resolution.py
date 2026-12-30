"""Read aggregate agreement lines only from Röhrs et al. (2026), official figure 1."""
import argparse
from hashlib import sha256
import json
from pathlib import Path
import numpy as np
from PIL import Image

FIGURE_SHA = "a298472ba34a6c1c6c62f5e29ad0cdb7d1365d2bc402c8cf114de440a4bbac6d"
DISPLAY_STEP = 0.02


def line_row(mask, left, right, top, bottom, minimum_fraction):
    counts = mask[top:bottom, left:right].sum(axis=1)
    peak = counts.max()
    if peak < (right - left) * minimum_fraction:
        raise ValueError("Aggregate line not found")
    rows = np.flatnonzero(counts == peak)
    if rows[-1] - rows[0] > 2:
        raise ValueError("Ambiguous line")
    return top + float(rows.mean())


def extract(path):
    if sha256(path.read_bytes()).hexdigest() != FIGURE_SHA:
        raise ValueError("Figure differs from published revision")
    with Image.open(path) as image:
        pixels = np.asarray(image.convert("L"))
    if pixels.shape != (429, 1064):
        raise ValueError("Unexpected coordinate system")
    ink = pixels < 96
    zero = line_row(ink, 74, 82, 170, 185, 0.4)
    plus = line_row(ink, 74, 82, 80, 90, 0.4)
    minus = line_row(ink, 74, 82, 265, 275, 0.4)
    scale = 0.4 / (minus - plus)
    if abs((plus + minus) / 2 - zero) > 1:
        raise ValueError("Nonlinear axis")
    result = {}
    for pair, left, right in [("T2-T1", 83, 351), ("T3-T2", 680, 943)]:
        def value(top, bottom, fraction):
            return (zero - line_row(ink, left, right, top, bottom, fraction)) * scale
        upper = value(65, 110, 0.40)
        bias = value(160, 195, 0.90)
        lower = value(245, 285, 0.40)
        if abs(bias - (upper + lower) / 2) > 2 * scale:
            raise ValueError("Agreement limits are not symmetric about bias")
        result[pair] = dict(lower=lower, bias=bias, upper=upper, half_width=(upper-lower)/2)
    return dict(graphical=result, units_per_pixel=scale,
                table4_mdc_multiple={device: dict(ratio=mdc/DISPLAY_STEP,
                rounding_bounds=[(mdc-0.005)/DISPLAY_STEP,(mdc+0.005)/DISPLAY_STEP])
                for device, mdc in (("Lode",0.20),("SRM",0.19))})


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("figure", type=Path)
    args = cli.parse_args()
    print(json.dumps(extract(args.figure), indent=2))
