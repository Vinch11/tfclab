import { declaredObjective } from "@/lib/declaredObjective";
import { computeDiagnostic, type DiagnosticInput } from "@/engines/diagnostic";
import type { DbAthlete, DbCheckin, DbSnapshot, DbTest } from "@/hooks/useCloudData";
import { calculateAge } from "@/lib/ageAdjustment";
import type { CoachingCompassInput } from "@/lib/coachingCompass";
import { dashboardCoverage } from "@/lib/coachingCompass/dashboardConsistency";
import { comparisonGoals, performanceGoalKey, readPerformanceGoal, storedPerformance } from "@/lib/coachingCompass/performanceComparison";
import type { RunDurabilityProxy } from "@/lib/durability/runDurabilityFromRecords";
import { computeFtpKg, getEffectiveRefs } from "@/lib/effectiveRefs";
import { mapSnapshotToV2 } from "@/lib/mapSnapshotToV2";
import { AMBITION_LEVEL_TO_PREDICTOR, predictRaceDurationMin } from "@/lib/raceTimePredictor";
import { declaredRunningCs } from "@/lib/nolioTerrainProfile";
import { readVo2max } from "@/lib/snapshotTestDays";
import { deduceSportMainFromGoal, resolveCompassSportFocus } from "@/lib/sportMainDeduction";
import { computeTTEEffectif, type TTEEffectif } from "@/lib/tteEffectif";
import { analyzeCriticalPower } from "@/lib/v2/criticalPowerModel";
import { estimateProfileFatMaxPctFTP } from "@/lib/v2/fatmaxTFCL";
import type { RaceRecordsInput } from "@/lib/v2/vlamaxRunV2Enhanced";
import { computeVLamaxEffectif, latestSportVlamaxTest, type VLamaxEffectif } from "@/lib/vlamaxEffectif";
import { criticalSpeedDiagnosticFields } from "@/lib/criticalSpeedVma";
import { referencePace } from "@/lib/criticalMetrics";
import { originDisplaySource, readThresholdOrigin } from "@/lib/zones/thresholdOrigin";
import { getAthleteAmbition } from "@/types/ambitionLevel";
import { fieldTestDates } from "./daySnapshot";
import { latestPairs } from "./durabilityDay";
import { fieldHoldBounds } from "./fieldHold";

export interface DashboardSources {
  athlete: DbAthlete | null;
  snapshots: DbSnapshot[];
  tests: DbTest[];
  checkins: DbCheckin[];
  isRunningOnly: boolean;
  raceRecordsForVlamax: RaceRecordsInput | null;
  runDurabilityProxy: Pick<RunDurabilityProxy, "tteMin" | "confidence" | "label"> | null;
}

/** Lecture commune à Analyse, Essentiels et son PDF. Aucune écriture ni prescription. */
export function buildDashboardAnalysis({
  athlete, snapshots, tests, checkins, isRunningOnly, raceRecordsForVlamax, runDurabilityProxy,
}: DashboardSources) {
  const effectiveRefs = getEffectiveRefs(athlete, snapshots);
  const raw = effectiveRefs.snapshotUsed;
  const snapshot = raw && raw.pace_threshold_sec_per_km && !referencePace(raw)
    ? { ...raw, pace_threshold_sec_per_km: null } : raw;
  const ftpKg = computeFtpKg(effectiveRefs);
  const age = calculateAge(athlete?.birth_date);
  const ambition = getAthleteAmbition(athlete);
  const goal = declaredObjective(athlete?.goal);
  const vlamaxEffectif: VLamaxEffectif = athlete && goal ? computeVLamaxEffectif({
    athleteId: athlete.id,
    objectif: goal,
    activeSnapshotId: snapshot?.id,
    tests,
    sportOverride: isRunningOnly ? "cap" : "velo",
    snapshots: snapshots.map(mapSnapshotToV2),
    raceRecords: raceRecordsForVlamax,
  }) : { value: null, source: "unknown", confidence: 0, label: "VLamax (non disponible)" };
  const base = {
    currentAthlete: athlete, effectiveCloudSnapshot: snapshot, effectiveRefs, currentAmbition: ambition,
    ftpKg, vlamaxEffectif, age,
  };
  if (!athlete || !snapshot || !goal) {
    const tteEffectif: TTEEffectif = { tte_min: 0, source: "unknown", confidence: 0, label: "TTE (non disponible)" };
    return {
      ...base, dashDiagnostic: null, profileInput: null, dashboardCompleteness: null,
      tteEffectif, tteEffectifRun: null, cpResultForLimiter: null,
      wprimeKjForLimiter: null, targetRaceDurationMin: null,
    };
  }

  const cpResultForLimiter = analyzeCriticalPower({
    pmax_5s: snapshot.pmax_5s, p30s_w: snapshot.p30s_w, p60s_w: snapshot.p60s_w,
    map5min_w: snapshot.map5min_w, ftp: snapshot.ftp,
  });
  // Un W′ issu d’une régression bornée sur la FTP n’est pas exploitable.
  const wprimeKjForLimiter = cpResultForLimiter && !cpResultForLimiter.cpBounded
    ? cpResultForLimiter.wprimeKJ ?? null : null;
  const raceChronos = {
    time_5k_sec: snapshot.time_5k_sec ?? null,
    time_10k_sec: snapshot.time_10k_sec ?? null,
    time_20k_sec: snapshot.time_20k_sec ?? null,
    time_half_sec: snapshot.time_half_sec ?? null,
    time_marathon_sec: snapshot.time_marathon_sec ?? null,
    time_5k_date: snapshot.time_5k_date ?? null,
    time_10k_date: snapshot.time_10k_date ?? null,
    time_20k_date: snapshot.time_20k_date ?? null,
    time_half_date: snapshot.time_half_date ?? null,
    time_marathon_date: snapshot.time_marathon_date ?? null,
  };
  const targetRacePrediction = predictRaceDurationMin({
    objective: athlete.goal || null,
    ambition: AMBITION_LEVEL_TO_PREDICTOR[ambition],
    raceChronos,
    vmaKmh: effectiveRefs.vma,
    thresholdPaceSecPerKm: snapshot.pace_threshold_sec_per_km ?? null,
    ftp: effectiveRefs.ftp,
    weightKg: effectiveRefs.weightKg,
    vlamaxRun: snapshot.vlamax_run ?? null,
  });
  const targetRaceDurationMin = targetRacePrediction?.targetRaceDurationMin ?? null;
  const latestCheckin = checkins.filter(c => c.athlete_id === athlete.id)
    .sort((a, b) => Date.parse(b.date_iso) - Date.parse(a.date_iso))[0];

  const diagnosticInput: DiagnosticInput = {
    fieldHold: fieldHoldBounds(tests, athlete.id, isRunningOnly ? "run" : "bike", isRunningOnly ? snapshot.pace_threshold_sec_per_km : snapshot.ftp, new Date().toISOString().slice(0,10)),
    athleteId: athlete.id,
    athleteName: athlete.name,
    age,
    sex: (athlete.sex === "M" || athlete.sex === "F") ? athlete.sex : null,
    weightKg: snapshot.weight_kg ?? null,
    objectif: goal,
    ambition,
    sportFocus: isRunningOnly ? "run" : "bike",
    vo2max: snapshot.vo2max ?? null,
    ftp: snapshot.ftp ?? null,
    ftpKg,
    pmax5s: snapshot.pmax_5s ?? null,
    p30sW: snapshot.p30s_w ?? null,
    p60sW: snapshot.p60s_w ?? null,
    map5minW: snapshot.map5min_w ?? null,
    vma: snapshot.vma ?? null,
    ...criticalSpeedDiagnosticFields(snapshot, effectiveRefs.vma),
    css: snapshot.css ?? null,
    vlamax: snapshot.vlamax ?? null,
    vlamaxRun: snapshot.vlamax_run ?? null,
    vlamaxSource: snapshot.vlamax_source ?? null,
    vlamaxProtocol: snapshot.vlamax_protocol ?? null,
    vlamaxIsReference: snapshot.vlamax_is_reference ?? false,
    vlamaxEffectifPrecomputed: vlamaxEffectif,
    tteObservedMin: snapshot.tte_observed_min ?? null,
    tteObservedMinRun: snapshot.tte_observed_min_run ?? null,
    tteProxyMinRun: runDurabilityProxy?.tteMin ?? null,
    tteProxyConfidence: runDurabilityProxy?.confidence ?? null,
    tteProxyLabel: runDurabilityProxy?.label ?? null,
    tteMode: snapshot.tte_mode ?? null,
    tss7d: snapshot.tss_7d ?? null,
    fatigueState: snapshot.fatigue_state ?? null,
    runEconomyScore: snapshot.run_economy_score ?? null,
    runHrDriftPct: snapshot.run_hr_drift_pct ?? null,
    paceThresholdSecPerKm: snapshot.pace_threshold_sec_per_km ?? null,
    runningPower1s: snapshot.running_power_1s ?? null,
    runningPower5s: snapshot.running_power_5s ?? null,
    runningPower30s: snapshot.running_power_30s ?? null,
    runningPower60s: snapshot.running_power_60s ?? null,
    runningPower5min: snapshot.running_power_5min ?? null,
    runningPowerThreshold: snapshot.running_power_threshold ?? null,
    sprint15sDistance: snapshot.sprint_15s_distance ?? null,
    bikeCadenceRpm: snapshot.bike_cadence_rpm ?? null,
    bikeHrDriftFlag: snapshot.bike_hr_drift_flag ?? false,
    protocolQuality: snapshot.protocol_quality ?? null,
    wprimeKj: wprimeKjForLimiter,
    cpDataQuality: cpResultForLimiter?.dataQuality ?? null,
    fatmax: isRunningOnly ? null : estimateProfileFatMaxPctFTP(vlamaxEffectif.value, snapshot.vo2max, snapshot.weight_kg, snapshot.ftp),
    forceDevMode: snapshot.force_development_mode ?? false,
    giIssuesFlag: snapshot.gi_issues_flag ?? false,
    checkinData: latestCheckin ? {
      sleep: latestCheckin.sleep,
      fatigue: latestCheckin.fatigue,
      soreness: latestCheckin.soreness,
      stress: latestCheckin.stress,
      motivation: latestCheckin.motivation,
      painFlag: latestCheckin.pain_flag ?? false,
    } : undefined,
    raceChronos,
    targetRaceDurationMin,
  };
  const dashDiagnostic = computeDiagnostic(diagnosticInput);
  const { tte: tteEffectif, vlamax, fatigue } = dashDiagnostic.effectifs;
  // Le TSS global et la FTP ne renseignent pas la durée tenue en course.
  const tteEffectifRun = computeTTEEffectif({
    sport: "run", objectif: goal, age,
    tte_observed_min_run: diagnosticInput.tteObservedMinRun,
    tte_proxy_min_run: diagnosticInput.tteProxyMinRun,
    tte_proxy_confidence: diagnosticInput.tteProxyConfidence,
    tte_proxy_label: diagnosticInput.tteProxyLabel,
  });

  const profileTte = isRunningOnly ? tteEffectifRun : tteEffectif;
  // Le dashboard complète cette projection avec la stratégie et les seuils vélo.
  const profileInput: CoachingCompassInput = {
    durabilityPairs: latestPairs(tests, athlete.id),
    ftp: effectiveRefs.ftp,
    poids: effectiveRefs.weightKg,
    vo2max: snapshot.vo2max ?? athlete.vo2max ?? null,
    vo2maxOrigin: snapshot.vo2max ? readVo2max(snapshot).origin : null,
    vmaSource: snapshot.vma ? originDisplaySource(readThresholdOrigin(snapshot.field_sources, "vma")) : null,
    ftpSource: snapshot.ftp ? originDisplaySource(readThresholdOrigin(snapshot.field_sources, "ftp")) : null,
    tss7d: snapshot.tss_7d ?? null,
    snapshotDate: snapshot.date ?? null,
    fieldTestDates: fieldTestDates(snapshot),
    snapshotUpdatedAt: snapshot.updated_at ?? null,
    pmax5s: snapshot.pmax_5s ?? null,
    p30sW: snapshot.p30s_w ?? null,
    p60sW: snapshot.p60s_w ?? null,
    map5minW: snapshot.map5min_w ?? null,
    runEconomyScore: snapshot.run_economy_score ?? null,
    hrDriftPct: snapshot.run_hr_drift_pct ?? null,
    vma: effectiveRefs.vma,
    paceThresholdSecPerKm: snapshot.pace_threshold_sec_per_km ?? null,
    fatmax: null,
    vlamaxEffectif: {
      value: vlamax.value, confidence: vlamax.confidence, source: vlamax.source,
      range: vlamax.range, date: vlamax.details?.date,
    },
    latestVlamaxTest: latestSportVlamaxTest(tests, athlete.id, isRunningOnly ? "run" : "bike"),
    vlamaxRunReference: isRunningOnly ? vlamax : computeVLamaxEffectif({
      athleteId: athlete.id, objectif: goal, sportOverride: "cap",
      activeSnapshotId: snapshot.id, snapshots: [snapshot], tests, raceRecords: raceRecordsForVlamax,
    }),
    tteEffectif: { tte_min: profileTte.tte_min, confidence: profileTte.confidence, source: profileTte.source },
    tteEffectifRun,
    fatigueEffectif: { score: fatigue.score, level: String(fatigue.level), confidence: fatigue.confidence },
    limiterResult: dashDiagnostic.limiter,
    potentielPhysiologique: null,
    strategyResult: null,
    lactateThresholds: null,
    wprimeKj: wprimeKjForLimiter ?? null,
    criticalMetrics: snapshot.critical_metrics,
    declaredRunCs: declaredRunningCs(snapshot.field_sources),
    objectif: goal,
    ambition,
    // Comme compassDisplaySport, conserver les deux disciplines pour un objectif triathlon.
    sportFocus: isRunningOnly ? "run" : deduceSportMainFromGoal(athlete.goal) === "tri"
      ? "triathlon" : resolveCompassSportFocus(snapshot, athlete, "triathlon"),
    athleteAge: age,
    athleteId: athlete.id,
    athleteSex: athlete.sex,
    css: effectiveRefs.css,
    performanceObservation: storedPerformance(goal, snapshot),
    performanceGoal: readPerformanceGoal(comparisonGoals(athlete.refs)[performanceGoalKey(goal, ambition)]),
    targetRacePrediction,
  };
  return {
    ...base, dashDiagnostic, profileInput, dashboardCompleteness: dashboardCoverage(profileInput),
    tteEffectif, tteEffectifRun, cpResultForLimiter, wprimeKjForLimiter, targetRaceDurationMin,
  };
}

export type DashboardAnalysis = ReturnType<typeof buildDashboardAnalysis>;
