# TFCL research — evidence quality, isolated beta and cycling pilot
17 December 2026. **Research only. No scientific release, coach activation, production app change or Nolio write.** Owner approval and independent validation remain mandatory. No individual athlete or participant rows committed.

## Evidence contract — TFCL DQI shadow v1
The UI should eventually show an ordinal evidence grade per metric, discipline, target, time and model version, never a global athlete score or an accuracy probability. Do not equate any source with accuracy. Replace the prominent generic "Lab" quality label (the joint inverse-fit solver can currently report lab quality without reference lactate) with the evidence grade, but retain source and method explicitly.

| Grade | Meaning |
|---|---|
| Q0 | No admissible numerical result |
| Q1 | Fragile, unverified or contradictory evidence |
| Q2 | Traceable, but contextual/protocol/recency/sensor limitations |
| Q3 | Well documented, not independently corroborated |
| Q4 | Documented independent comparable corroboration |

Assess provenance, device, protocol, recency, conditions and reproducibility individually using metric-specific acceptance criteria. These criteria and grade thresholds still require agreement, empirical calibration and evaluation of inter-rater agreement. Corroboration is not just two summaries of the same session. Separate **origin** (observed variable, protocol calculation, model estimate, indirect indicator) and **scientific validation** for the exact target, population, sport and model version; include individual prediction interval, reference uncertainty, age of evidence, supporting session IDs, exclusions, and next recommended test. Under research policy all results are ineligible for automatic prescription, including Q4. A protocol-derived lactate accumulation rate is not direct measurement of intracellular glycolytic flux. An unvalidated high-grade VLamax estimate must still be labeled experimental and never be a decisive limiter. No interval should be fabricated from a correlation, range of point estimates, or technical quality grade. The classifier accepts trusted upstream evidence assertions only; real reference admission and provenance verification are still required.

## Beta architecture and activation gate
The desired coach dashboard entry is "Accéder à TFCL Beta", with conspicuous beta header and return-to-stable control. It does not exist in the active app yet. Existing App and CoachOnlyGate use a server-fetched STAFF_COACH role; previewAuthStorage intentionally brokers some preview sessions. A preview or feature flag alone is **not** an isolated beta.

1. Provision distinct HTTPS app origin, separately configured Supabase project and auth issuer/credentials/storage; never broker stable tokens into beta. Explicit allowlist (initially owner only), independent login and server authorization for every route/edge operation and RLS on each tenant/table. Verify invalid/expired/noncoach/cross-tenant and cross-environment tokens with integration tests, not only UI checks.
2. Start with synthetic and public consent/licensed test data, no production database connection or secrets, no live Nolio tokens, no real plan publication or sync. Sandbox simulations only, visibly watermarked, no operational exports. Any later athlete data import needs independently approved, minimized pseudonymized dataset, documented lawful access/consent where required and retention/deletion controls. Never log raw HR or identity in shared research artifacts.
3. Fixed allowlisted destination; no user-controlled redirect, JWT, session bridge or production identifiers in the link. Entry disabled by default; server-side kill switch and allowlist. Sandbox must remain isolated even if user manually types its URL. Verify rollback and no production writes; test effective policy on deployed isolated environment.
4. Only after these checks and explicit owner approval, implement and publish the minimal dashboard button in stable; separately approve provisioning, cost, data transfer and any beta deployment. Research branch remains draft. No existing athlete plans or zones change.
5. The supplied pure policy and tests classify a mock manifest and trusted server assertions; they cannot establish real network or authorization isolation themselves.

## Frozen public cycling pilot
Porter & Langley (2025), Eur J Sport Sci, doi:10.1002/ejsc.12242. Public CC BY source doi:10.24339/4bd8b419-8a64-4975-b394-6dc17b990255. The protocol was committed before model evaluation (f5114039c30922267514e0d31865208d8eb173d4). Participant CSV SHA-256 39c8030fa1c218bd8f7f4242df7f9f5c8016625ed13efb743bf739f10574c603. NIRS CSV SHA-256 8084305952b2896aa778289d69cb97a5428314706e7421d313c3a10135d38863 (not analysed). No participant files committed. Reproduce with `python research/historical-physiology/external_cycling_pilot.py <participant_csv>` (NumPy). Features: same-sprint published mean or peak W/kg; target: protocol's reported VLamax for that duration. Leave-one-athlete-out, fit only on remaining subjects including normalization; no model selection on held-out data. The mean-only baseline is computed within each fold. One participant incomplete for 30 s; no imputation.

| Duration | n | Baseline MAE | Mean-power linear MAE | Ridge MP+PP MAE | Linear residual descriptive limits of agreement |
|---|---:|---:|---:|---:|---:|
| 10 s primary | 13 | .134762 | .126932 | .132709 | [-.295109, .287999] |
| 15 s secondary | 13 | .141500 | .149932 | .157528 | [-.400303, .380262] |
| 30 s secondary | 12 | .058716 | .030857 | .031582 | [-.079588, .077781] |

All values in mmol/L/s. 10 s linear RMSE .142961, mean residual -0.003555, max absolute error .309770. Improvement versus baseline ~5.8%; not meaningful evidence of individual decision reliability. 15 s performs worse than baseline. 30 s is a different target; ~47% reduction versus baseline for 30 s does not establish 10 s VLamax prediction. Negative paired differences in all available subjects: reported 15 s minus 10 s mean -.186008 (n=13, descriptive limits [-.482484,.110468]); 30 s minus 10 s mean -.422755 (n=12, limits [-.631498,-.214012]). Protocol dependence is not repeatability. Descriptive mean ±1.96 SD bounds are neither calibrated individual prediction intervals nor independently validated limits. Same-sprint features and references may be coupled; thirteen men, small overlapping folds, no female subjects, no habitual workouts or combined VO2/HR, not an external validation of the TFCL model. No quantitative adoption.

### Source integrity
Use columns as published, not retrospectively edited. Reported W/kg and W/body mass sometimes differ (maximum absolute differences across durations ~1.168 mean power and ~1.405 peak power W/kg). CSV 15 s reference mean .647, SD .177 versus article .67, SD .13; one missing 30 s row. Seek source clarification before any confirmatory use. NIRS is not a feature in the frozen protocol. This public dataset is useful as a methodological stress test, not a basis for a production formula.

## Scientific exit criteria and next staged research
- First characterize availability/quality/recency per sport and metric from Nolio; record evidence of maximal effort and no silent substitution of race performances for protocols. Missing history requires testing, not demographic imputation.
- Collect paired, protocol-specific reference and Nolio inputs (same sport and time window): sprint/lactate serial samples and recovery, VO2 gas exchange if available, multiple maximal efforts for CS/CP, sustained controlled work with HR/pace or power for durability, repeated trials to estimate within-athlete repeatability. Confirm sensor calibration and context, standardized safety screening, no new maximal test without coach approval.
- Freeze admissible protocol, cohorts, outcome definition and decision-relevant error tolerances before model fitting. Evaluate by held-out athlete and by future time block; prevent subject/session leakage. Compare null and simple baselines against more complex mechanistic/regularized models. Robustness and uncertainty: individual prediction interval calibration and width, bias, MAE/RMSE, agreement, repeatability, out-of-domain failures and subgroup results, reference uncertainty, independent external cohort. Derive prospective protocols with scientific collaborator; sample size depends on precision and prediction targets, not a fixed arbitrary athlete count.
- CP/CS model fit is not MLSS measurement; VMA test is not VO2max; decoupling is a conditional efficiency/durability indicator, affected by intensity, thermal state, hydration, terrain and signal quality. Use objective-specific limiter confidence and test recommendations; avoid ranking a speculative metabolic parameter above supported observations.
- Prospective shadow comparison of limiter ranking and plans against blinded expert review plus observed follow-up, safety/feasibility checks, and pre-specified decision agreement; keep the testing gate when evidence is inadequate. No automatic prescribing until independent scientific review and explicit owner acceptance. Beta access does not relax these gates.

## Local checks
25 Node research tests plus 7 Python tests passed on 17 Dec 2026 (including existing research tests). No deployed auth test, clinical or physiological validation, beta infrastructure or production update. 
