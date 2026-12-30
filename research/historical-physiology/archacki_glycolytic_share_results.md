# Archacki 2024: glycolytic-share prediction — restricted screen negative

21 December 2026. Registered protocol `archacki_glycolytic_share_protocol.md` before reading individual workbook values (commit f7a296c5bafd5116bddef2f8a18669c764c5b48e); outcome-blind source mapping and exclusions locked in e4e46c2b3fa91c66fad4df332b2814276470b316. Executed using `archacki_glycolytic_share.py` (60ce10ed40ad39be0fc8fb4d4b0818b4d1b1a05d). Data retrieved from the official public PMC Cloud Service (CC BY); no participant rows or raw values saved to Git, source fingerprint in protocol. Reference: https://doi.org/10.7717/peerj.17863.

N=42 matched adult male athletes, EN 11, S 12, MIX 19. Excluded six minors and both entries with an ambiguous repeated within-group athlete identifier. No missing/invalid numeric rows among remaining verified pairs. Individual treadmill VO2max absent from the source workbook, so preregistered M4 is unavailable; no substitutes. Train on two sport groups, predict phase II estimated glycolytic energy fraction for third, repeat for each group. This is a conservative sport-group transfer screen, not independently replicated data or Nolio real-world validation.

| Locked model | MAE (percentage points) | RMSE (pp) | Bias (pp) | Within ±10 pp | Outside 0–100 |
|---|---:|---:|---:|---:|---:|
| M0 training group mean | 11.98 | 15.72 | -1.15 | 25/42 | 0 |
| M1 mean 15s relative power | 12.41 | 16.80 | -2.41 | 24/42 | 0 |
| M2 M1 + peak 5s relative power | 14.06 | 18.81 | +0.08 | 22/42 | 1 |
| M3 M2 + fatigue index | 14.01 | 18.89 | +0.18 | 22/42 | 1 |
| Phase I lab estimate carried forward | 12.68 | 16.79 | -2.44 | 21/42 | 0 |

M3 vs M2 improvement **0.39% (0.054 pp)**, far below the preregistered ≥10% threshold. Only 52.38% within ±10 pp; M3 worse than constant, M1, and laboratory-estimate persistence. Group-level MAE M2→M3: EN 14.22→14.46; S 6.29→6.29; MIX 18.89→18.62 pp. M3 passes **1/6** exploratory gates (no group worsens by >5%), fails absolute error, coverage within ±10 pp, incremental gain, beating simplest models, physiological range. One linear prediction outside 0–100 is explicitly counted, not clipped. Not evidence of added value; does not disprove all possible sport-specific signatures. Estimated glycolytic fraction is derived from phase II lactate and O2/energy models; cannot be equated to glycolytic capacity, flux, VLamax, or actual race performance. Groups selected to balance relative sprint power per paper, small male sample and cross-group transport; can't generalize to women, running or Nolio. Do not reuse this cohort for threshold tuning. The prior lab persistence result is also too variable for confident individual decision-making in this setting.

## Verified
Local invocation `python research/historical-physiology/archacki_glycolytic_share.py --selftest /private/path/raw.xlsx` completed exit 0. Synthetic checks: detectable injected increment, no admission, missing lab comparator omitted, insufficient N rejected, rank-deficient fold rejected. Repeated adult-only source-screen achieved 42 complete observations, no participant-level outputs. All science and prescription flags remain false. No production, Compass ranks, Brief, Goal Fit score, engine, Nolio or plans changed.

## Consequence for beta
G-Index R&D remains highest priority; adding a fatigue decline to short-power measures is not justified as an inferred metabolic index by this cohort. Preserve standard mechanical observations and data quality; avoid misleading glyco labels. Next: seek a separate eligible adult cohort with truly independent glycolytic reference and sport-specific aerobic capacity/CP/CS or PMA/VMA, real short trial replicates, harmonized measurements and independent performance/coaching relevance. Do not let this block descriptive beta or force unnecessary tests when standard history answers the question. Same metric contracts across app/testing/Brief, faithful TFCL 2.1 design; clinical/scientific admission and prescription remain locked.
