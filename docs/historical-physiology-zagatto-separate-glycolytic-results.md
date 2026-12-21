# Zagatto 2017 — separate-effort glycolytic equivalent, CAP: negative incremental result

2026-12-21. Protocol locked before accessing the raw workbook (6921b76c4e6a7ca4818aa02193011975b2f0a5fe); mapping addendum before target evaluation (402dfecb1e667e6d9a901e63e3c3502240aae27c). Runner [zagatto_glycolytic_increment.py](../research/historical-physiology/zagatto_glycolytic_increment.py) at 54d4d84882654820908fef8e1a62984cf11f9524. Official PMC Cloud Service S1 CC BY, source DOI 10.1371/journal.pone.0172032; 14/14 adult men with verified participant-level ages, unique matched codes, all complete, no exclusions. Only local source input, aggregate output. Distinct from Sousa 2022 and Redkva. Tethered 30s maximal run on nonmotorized treadmill, independent 115% iVO2max supramaximal effort on motorized treadmill (randomized order), GXT VO2max on distinct visit. Target estimated oxygen-equivalent of blood lactate E[La] (mL/kg) in separate effort, not direct glycolytic flux, VLamax, or glycolytic fraction in 30s run. Source formula checked.

## Individual held-out evaluation
Leave-one-athlete-out, no test subject in training; nested LOAO training residuals for internal interval. Mean power from six 5s bins, highest 5s peak, decrement 100*(1-mean/peak), all normalized as preregistered. Errors in mL O2-equivalent/kg, positive bias means overprediction. Intervals are internal screening ranges, not independently calibrated.

| Model | MAE | RMSE | Bias | Within ±6 | Covered by internal range | Median full width |
|---|---:|---:|---:|---:|---:|---:|
| M0 mean | 4.86 | 5.93 | 0.00 | 9/14 | 13/14 | 22.32 |
| M1 mean30 W/kg | 5.04 | 5.99 | +0.10 | 9/14 | 12/14 | 22.35 |
| M2 + peak5 W/kg | 5.16 | 6.17 | +0.40 | 8/14 | 13/14 | 21.45 |
| M3 + power decrement | 5.92 | 7.20 | +1.20 | 7/14 | 13/14 | 29.47 |
| A VO2max only | 4.40 | 5.43 | -0.11 | 10/14 | 13/14 | 22.90 |
| M4 M3 + VO2max | 6.46 | 8.11 | +1.82 | 8/14 | 13/14 | 38.46 |

All predictions nonnegative. M3 error increases 14.91% vs M2 (8/14 individuals better, but larger pooled error), M4 increases 25.30% vs M2 (7/14 better); neither beats M0 or the simplest A comparator. Both meet **2/7** preregistered criteria (nonnegative, internal coverage ≥80%) but fail MAE ≤3, ≥75% within ±6, ≥10% improvement, best simpler comparator, median width ≤12. Broad ranges mean high apparent coverage does not demonstrate useful precision. VO2max alone has lowest observed MAE, but still misses absolute precision and interval width thresholds; it does NOT measure E[La] and no post-hoc admission. Source published absolute correlation does not imply individual estimation of mass-relative target. Source size, narrow endurance population, cross-sectional randomized order, different treadmill mechanics and indirect lactate equivalent limit inference. Not evidence of predictive transport on Nolio or future performance, no metabolic classification, no reference measurement of VLamax. Do not retune.

## Reproduction
`python research/historical-physiology/zagatto_glycolytic_increment.py --selftest /private/source.xlsx` completed exit 0, synthetic checks for injected aerobic increment, no admission, insufficient N, singular model. Re-run local data unchanged; no identifiable rows in output or committed. No change to stable, ranking, zones, engine, Nolio or plans. Scientific/prescription flags false. 
Next: find independent adult cohort with temporally ordered historical sport-specific performance, a distinct metabolic reference with measured aerobic anchor, uncertainty and out-of-cohort tests; continue descriptive pathway with known ASR/APR and profile observation without labeling it glycolytic. Explicitly document where mechanical evidence is present but G-index not calibrated.
