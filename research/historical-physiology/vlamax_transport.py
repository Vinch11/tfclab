"""Research only. Aggregate the published Harnish A1 pairs, optionally with Porter development data."""
import argparse
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
import numpy as np
from scipy.stats import t

XML_SHA = 'c3f281618ab0da75f068965a1f92b52638b4413c301f6f4e3e597c577bc2ae27'


def screen_source(*, licensed, independent, linked, protocol_documented,
                  predictor_sport, reference_sport, order, input_kind):
    """Triage only. All attestations require documented provenance and human review."""
    if not all(v is True for v in (licensed, independent, linked, protocol_documented)):
        return 'blocked'
    if reference_sport not in ('cycling', 'running') or predictor_sport != reference_sport:
        return 'blocked'
    if order != 'strictly_prior':
        return 'blocked'
    return {'free_history': 'history_screen_only',
            'standardized_test': 'prior_test_screen_only'}.get(input_kind, 'blocked')


def positive(value):
    try:
        x = float(value)
    except (TypeError, ValueError):
        return None
    return x if np.isfinite(x) and x > 0 else None


def pair_sessions(rows):
    groups = {}
    for row in rows:
        key, visit = row['Subj #'], row['Session']
        if not key or visit not in ('1', '2'):
            raise ValueError('Missing subject or unexpected visit')
        visits = groups.setdefault(key, {})
        if visit in visits:
            raise ValueError('Ambiguous repeated visit')
        visits[visit] = row
    pairs = []
    for visits in groups.values():
        prior, future = visits.get('1', {}), visits.get('2', {})
        triple = [positive(prior.get('Avg W/kg')), positive(prior.get('VLamax')),
                  positive(future.get('VLamax'))]
        if all(x is not None for x in triple):
            pairs.append(triple)
    if len(pairs) < 2:
        raise ValueError('Insufficient paired cases')
    return np.asarray(pairs), len(groups) - len(pairs)


def read_test(path):
    data = Path(path).read_bytes()
    if hashlib.sha256(data).hexdigest() != XML_SHA:
        raise ValueError('Unexpected article revision')
    tables = [w for w in ET.fromstring(data).iter('table-wrap') if w.findtext('label') == 'Table A1']
    table, = tables
    header = [''.join(c.itertext()).strip() for c in table.findall('.//thead/tr/*')]
    if len(set(header)) != len(header):
        raise ValueError('Ambiguous source columns')
    return pair_sessions(dict(zip(header, [''.join(c.itertext()).strip() for c in row],
                                  strict=True)) for row in table.findall('.//tbody/tr'))


def metrics(error):
    bias = float(np.mean(error))
    half = 1.96 * float(np.std(error, ddof=1))
    return dict(mae=float(np.mean(abs(error))), rmse=float(np.sqrt(np.mean(error**2))),
                bias=bias, loa=[bias-half, bias+half])


def evaluate(pairs, train=None):
    x, previous, reference = pairs.T
    result = dict(n=len(x), persistence=metrics(previous-reference))
    if train is None:
        return result
    tx, ty = train.T
    n = len(tx)
    xx = sum((tx-tx.mean())**2)
    if n < 3 or xx <= 0:
        raise ValueError('Unusable development design')
    slope = sum((tx-tx.mean())*(ty-ty.mean())) / xx
    predicted = ty.mean() + slope*(x-tx.mean())
    residual = ty - ty.mean() - slope*(tx-tx.mean())
    sigma = np.sqrt(sum(residual**2)/(n-2))
    half = t.ppf(.95, n-2)*sigma*np.sqrt(1+1/n+(x-tx.mean())**2/xx)
    result.update(n_development=n, ols=metrics(predicted-reference),
                  mean_baseline=metrics(ty.mean()-reference),
                  interval_hits=int(sum(abs(predicted-reference)<=half)),
                  interval_width_median=float(np.median(2*half)),
                  outside_training_range=int(sum((x<min(tx)) | (x>max(tx)))))
    return result


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('article_xml')
    parser.add_argument('--porter-csv')
    args = parser.parse_args()
    pairs, exclusions = read_test(args.article_xml)
    train = None
    if args.porter_csv:
        from external_cycling_pilot import load_csv, number
        rows = [[number(row, c) for c in ('15s. MP (W.kg)', '15s. PP (W.kg)', '15s. V̇Lamax')]
                for row in load_csv(args.porter_csv)]
        train = np.array([[mp,y] for mp,pp,y in rows if None not in (mp,pp,y)])
    print(json.dumps(dict(excluded=exclusions, **evaluate(pairs, train)), allow_nan=False))
