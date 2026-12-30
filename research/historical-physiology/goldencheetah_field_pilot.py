"""Research-only GoldenCheetah field pilot computational core, no production use.

Inputs must already have been matched unambiguously to cycling metadata by an
independent loader. Archive identifiers and per-session records stay in memory;
only aggregate() output leaves this process. No raw-schema guesses, no re-ID.
See docs/historical-physiology-goldencheetah-protocol.md.
"""
from dataclasses import dataclass
from datetime import datetime, timedelta
from collections import Counter
import numpy as np

DURATIONS = (180, 300, 420, 720, 1200)
FIT = (180, 420, 720)
TOL = 1e-6


@dataclass(frozen=True)
class Session:
    start: datetime
    # True only after explicit sport + unique CSV/metadata matching.
    verified_cycling: bool
    elapsed_s: np.ndarray
    watts: np.ndarray
    bpm: np.ndarray | None = None


def _arrays(time, watts):
    t = np.asarray(time, dtype=float)
    p = np.asarray(watts, dtype=float)
    if t.ndim != 1 or p.shape != t.shape:
        raise ValueError("elapsed/power length mismatch")
    return t, p


def mmp_windows(time, watts, durations=DURATIONS):
    """No sorting, interpolation, or zero removal. Break at invalid samples/gaps."""
    t, p = _arrays(time, watts)
    # A reset/duplicate timestamp is ambiguous, not a second recording.
    if len(t) == 0 or np.any(np.diff(t[np.isfinite(t)]) <= 0):
        return {}
    valid = np.isfinite(t) & np.isfinite(p) & (t >= 0) & (p >= 0) & (p <= 2500)
    # Prefix sums across each contiguous run, not across pauses or missing rows.
    cut = np.flatnonzero(~(valid[1:] & valid[:-1] &
                          (np.abs(np.diff(t) - 1) <= TOL))) + 1
    best = {}
    starts = np.r_[0, cut]
    ends = np.r_[cut, len(t)]
    for a, b in zip(starts, ends):
        if not valid[a]:
            continue
        cs = np.r_[0., np.cumsum(p[a:b])]
        for d in durations:
            if b - a >= d:
                sums = cs[d:] - cs[:-d]
                offset = int(np.argmax(sums))
                val = float(sums[offset] / d)
                if val > 0 and (d not in best or val > best[d][0]):
                    best[d] = (val, int(a) + offset)
    return best


def mmp(time, watts, durations=DURATIONS):
    """Preserve the power-only interface for the historical pilots."""
    return {d: power for d, (power, _) in mmp_windows(time, watts, durations).items()}


def decoupling(time, watts, bpm):
    """Return admission reason, relaxed proxy and strict proxy, never VT1 loss."""
    t, p = _arrays(time, watts)
    if len(t) == 0 or not np.isfinite(t[-1]):
        return "missing_time", None, None
    if np.any(np.diff(t[np.isfinite(t)]) <= 0):
        return "ambiguous_time", None, None
    if t[0] < -TOL or not np.isfinite(t[0]):
        return "missing_time", None, None
    # Half-open recording end is one sample interval beyond last timestamp.
    # Require >=3600 s in the elapsed clock, not 3600 samples of moving time.
    end = t[-1] + 1
    if end < 3600 - TOL:
        return "short", None, None
    if bpm is None:
        return "missing_hr", None, None
    h = np.asarray(bpm, dtype=float)
    if h.shape != t.shape:
        raise ValueError("elapsed/HR length mismatch")
    means, cvs = [], []
    for lo in (600., end-1200):
        mask = (t >= lo-TOL) & (t < lo+1200-TOL)
        tt, pp, hh = t[mask], p[mask], h[mask]
        if len(tt) != 1200 or not np.all(np.abs(tt - (lo+np.arange(1200))) <= TOL):
            return "gap_or_sampling_window", None, None
        if not (np.all(np.isfinite(pp) & (pp >= 0) & (pp <= 2500)) and
                np.all(np.isfinite(hh) & (hh >= 35) & (hh <= 230))):
            return "invalid_hr_power", None, None
        pm, hm = float(pp.mean()), float(hh.mean())
        if pm < 50:
            return "low_power", None, None
        means.append((pm, hm))
        cvs.append(float(pp.std() / pm))
    (p0,h0),(p1,h1) = means
    value = 100*((h1/p1)/(h0/p0)-1)
    if max(cvs) > .15:
        return "variable_power", value, None
    if abs(p1-p0)/p0 > .05:
        return "unequal_power", value, None
    return "strict", value, value


def block_summary(rows):
    """Rows are (time, MMP dict), one per uniquely matched activity."""
    if sum(180 in peaks for _, peaks in rows) < 5:
        return None, "fewer_than_five"
    peaks = {}
    for key in DURATIONS:
        # Deterministic tie breaking: prefer earliest session, then stable index.
        choices = [(s[key], -i) for i, (_, s) in enumerate(rows) if key in s]
        if choices:
            value, i = max(choices)
            peaks[key] = (value, -i)
    if not {300,1200}.issubset(peaks):
        return None, "missing_targets"
    return peaks, None


def fit(peaks):
    if peaks is None or not set(FIT).issubset(peaks):
        return None, "missing_fit_durations"
    if len({peaks[t][1] for t in FIT}) != 3:
        return None, "not_distinct_sessions"
    y = np.array([peaks[t][0] for t in FIT])
    design = np.array([[1.,1./t] for t in FIT])
    cp, wp = np.linalg.lstsq(design, y, rcond=None)[0]
    if not np.isfinite(cp+wp) or not (cp>0 and wp>0 and cp<min(y)):
        return None, "nonphysical_fit"
    return (float(cp),float(wp)), None


def temporal(rows):
    """Freeze D0 without later records; held-out future target is observed MMP."""
    rows = sorted(rows, key=lambda x:x[0])
    if len({t for t,_ in rows}) != len(rows):
        return "ambiguous_session_start", None
    starts = [d for d,s in rows if 180 in s]
    if not starts:
        return "no_valid_180", None
    d0 = starts[0].replace(hour=0,minute=0,second=0,microsecond=0)
    split = d0+timedelta(days=90)
    end = split+timedelta(days=90)
    past, reason = block_summary([(d,s) for d,s in rows if d0<=d<split])
    if reason:
        return "past_"+reason, None
    model, reason = fit(past)
    if reason:
        return "past_"+reason, None
    future, reason = block_summary([(d,s) for d,s in rows if split<=d<end])
    if reason:
        return "future_"+reason, None
    cp, wp = model
    ffit, freason = fit(future)
    return "paired", {
        "e300":cp+wp/300-future[300][0],
        "p300":past[300][0]-future[300][0],
        "e1200":cp+wp/1200-future[1200][0],
        "p1200":past[1200][0]-future[1200][0],
        "delta_cp":None if ffit is None else ffit[0]-cp,
        "delta_wp":None if ffit is None else ffit[1]-wp,
        "future_fit_reason":freason or "accepted",
    }


def describe(values):
    if not len(values):
        return None
    q1,med,q3 = np.quantile(values,[.25,.5,.75])
    return {"n":len(values),"median":float(med),"q1":float(q1),"q3":float(q3)}


def errors(values):
    if not len(values):
        return None
    v = np.asarray(values)
    return {"n":len(v),"mae":float(np.abs(v).mean()),"bias":float(v.mean()),
            "max_abs":float(np.abs(v).max())}


def aggregate(archives):
    """archives: iterable of parsed archive session lists, or None if unavailable.
    Returns only counts and aggregate stats; no individual date, identifiers,
    traces or errors. Suppresses error/distribution values for <5 observations
    (conservative privacy reporting); rejects duplicate archive starts per CP fit.
    """
    ac, dc = Counter(), Counter()
    pairs, relaxed, strict = [], [], []
    attempted = accessible = matched = invalid_sessions = 0
    for sessions in archives:
        attempted += 1
        if sessions is None:
            ac["unavailable"] += 1
            continue
        accessible += 1
        rows = []
        for s in sessions:
            if not s.verified_cycling:
                continue
            matched += 1
            try:
                peaks = mmp(s.elapsed_s,s.watts)
                why, r, v = decoupling(s.elapsed_s,s.watts,s.bpm)
            except (TypeError,ValueError):
                invalid_sessions += 1
                continue
            rows.append((s.start,peaks))
            dc[why] += 1
            if r is not None:
                relaxed.append(r)
            if v is not None:
                strict.append(v)
        status, pair = temporal(rows)
        ac[status] += 1
        if pair is not None:
            pairs.append(pair)
    n = len(pairs)
    # Strict and relaxed values are algebraically identical on the strict subset;
    # selection changes the distribution, not the paired formula.
    dcp = [p["delta_cp"] for p in pairs if p["delta_cp"] is not None]
    dwp = [p["delta_wp"] for p in pairs if p["delta_wp"] is not None]
    return {
        "attempted_archives":attempted,"accessible_archives":accessible,
        "matched_cycling_sessions":matched,"malformed_sessions":invalid_sessions,
        "temporal_admission":dict(ac),"paired_archives":n,
        "feasibility_met":n>=5,
        "performance_errors":{k:errors([p[k] for p in pairs]) for k in
            ("e300","p300","e1200","p1200")} if n>=5 else None,
        "future_fit_status":dict(Counter(p["future_fit_reason"] for p in pairs)),
        "stability_cp":describe(dcp) if len(dcp)>=5 else None,
        "stability_wp":describe(dwp) if len(dwp)>=5 else None,
        "decoupling_admission":dict(dc),
        "relaxed_n":len(relaxed),"strict_n":len(strict),
        "strict_fraction_of_matched":len(strict)/matched if matched else None,
        "strict_fraction_of_relaxed":len(strict)/len(relaxed) if relaxed else None,
        "relaxed_distribution":describe(relaxed) if len(relaxed)>=5 else None,
        "strict_distribution":describe(strict) if len(strict)>=5 else None,
        "strict_subset_paired_difference":0.0 if len(strict)>=5 else None,
        "reference_physiology_validated":False,
        "deployment_allowed":False,
    }
