/**
 * Entrée du moteur de diagnostic pour un athlète (limiteurs, leviers).
 *
 * Extrait tel quel de la page Plan IA (07/12/2026) pour que le Brief IA et le plan
 * partent exactement du même diagnostic : même bilan de référence, mêmes valeurs
 * effectives, même VLamax effective, même durée cible de course. Toute évolution
 * se fait ici, jamais en copie.
 */
import { fieldHoldBounds } from "@/lib/diagnostic/fieldHold";
import type { DiagnosticInput } from "@/engines/diagnostic";
import { analyzeCriticalPower } from "@/lib/v2/criticalPowerModel";
import { getEffectiveRefs, computeFtpKg } from "@/lib/effectiveRefs";
import { normalizeAmbitionLevel } from "@/types/ambitionLevel";
import { computeVLamaxEffectif } from "@/lib/vlamaxEffectif";
import { mapSnapshotToV2 } from "@/lib/mapSnapshotToV2";
import { predictRaceDurationMin, AMBITION_LEVEL_TO_PREDICTOR } from "@/lib/raceTimePredictor";
import { estimateProfileFatMaxPctFTP } from "@/lib/v2/fatmaxTFCL";
import type { DbCheckin, DbSnapshot, DbTest } from "@/hooks/useCloudData";
import { referencePace } from "@/lib/criticalMetrics";
import { readRunningCriticalSpeed } from "@/lib/criticalSpeedVma";
import { fieldTestDates } from "@/lib/diagnostic/daySnapshot";

export function calculateAthleteAge(birthDate: string): number {
  const birth = new Date(birthDate);
  const today = new Date();
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

export interface AthleteDiagnosticSources {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  athlete: any;
  snapshots: DbSnapshot[];
  tests: DbTest[];
  checkins: DbCheckin[];
  objective: string;
  ambition: string;
}

export function buildAthleteDiagnosticInput({ athlete, snapshots: athleteSnapshots, tests: athleteTests, checkins, objective: obj, ambition: amb }: AthleteDiagnosticSources): DiagnosticInput {
  const refs = getEffectiveRefs(athlete, athleteSnapshots);
  // Coach form entry point: allow a synthetic (empty) snapshot when the athlete
  // has no lab data yet. The coach form injects limiters manually downstream,
  // so the diagnostic just needs a shape to hydrate from refs (fcMax/ftp/vma/css).
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const activeSnap: any = { ...refs.snapshotUsed, pace_threshold_sec_per_km: referencePace(refs.snapshotUsed) };

  const ftpKg = computeFtpKg(refs);

  // Compute W' for diagnostic input
  const cpResult = analyzeCriticalPower({
    pmax_5s: activeSnap.pmax_5s,
    p30s_w: activeSnap.p30s_w,
    p60s_w: activeSnap.p60s_w,
    map5min_w: activeSnap.map5min_w,
    ftp: refs.ftp,
  });

  const age = calculateAthleteAge(athlete.birth_date ?? athlete.dateNaissance ?? null);

  // Determine sportFocus from objectif first (running objectives → "run"),
  // then fall back to snapshot.sport_main. This guarantees that for a runner
  // (Marathon, Semi, 10km, 5K, Trail, TrailLong, Ultra), the limiter engine
  // uses VMA instead of FTP/kg as the aerobic-expression metric, even if the
  // active snapshot still has bike data attached.
  // Running objectives use raw form values from OBJECTIVE_OPTIONS.
  // We list both raw + normalized aliases to be robust to upstream changes.
  const RUNNING_OBJECTIVES = new Set([
    "Marathon", "Semi", "10K", "10km", "5K",
    "StartToRun", "starttorun",
    "Trail", "TrailShort", "TrailMountain", "TrailLong", "TrailUltra", "Ultra",
  ]);
  const sportFocus: "run" | "bike" =
    RUNNING_OBJECTIVES.has(obj) || activeSnap.sport_main === "run"
      ? "run"
      : "bike";

  // ✅ Alignement Dashboard (Index.tsx) — précalcul des inputs partagés
  // pour garantir que le diagnostic du plan IA part exactement du même
  // état que le dashboard : VLamax effectif fusionné, FatMax canonique,
  // durée cible course (F-24) et dernier check-in.
  const vlamaxEffectifPrecomputed = computeVLamaxEffectif({
    athleteId: athlete.id,
    objectif: obj,
    activeSnapshotId: athlete.active_snapshot_id,
    tests: athleteTests,
    sportOverride: sportFocus === "run" ? "cap" : "velo",
    snapshots: athleteSnapshots.map(mapSnapshotToV2),
  });

  const raceChronos = {
    time_5k_sec: activeSnap.time_5k_sec ?? null,
    time_10k_sec: activeSnap.time_10k_sec ?? null,
    time_20k_sec: activeSnap.time_20k_sec ?? null,
    time_half_sec: activeSnap.time_half_sec ?? null,
    time_marathon_sec: activeSnap.time_marathon_sec ?? null,
    time_5k_date: activeSnap.time_5k_date ?? null,
    time_10k_date: activeSnap.time_10k_date ?? null,
    time_20k_date: activeSnap.time_20k_date ?? null,
    time_half_date: activeSnap.time_half_date ?? null,
    time_marathon_date: activeSnap.time_marathon_date ?? null,
  };
  const targetRaceDurationMin = predictRaceDurationMin({
    objective: obj,
    ambition: AMBITION_LEVEL_TO_PREDICTOR[normalizeAmbitionLevel(amb)],
    raceChronos,
    vmaKmh: refs.vma ?? null,
    thresholdPaceSecPerKm: activeSnap.pace_threshold_sec_km ?? activeSnap.pace_threshold_sec_per_km ?? null,
    ftp: refs.ftp ?? null,
    weightKg: refs.weightKg ?? null,
    vlamaxRun: sportFocus === "run" ? vlamaxEffectifPrecomputed.value : activeSnap.vlamax_run ?? null,
  })?.targetRaceDurationMin ?? null;

  const latestCheckin = (checkins ?? [])
    .slice()
    .sort((a, b) => new Date(b.date_iso).getTime() - new Date(a.date_iso).getTime())[0] ?? null;

  // VC course (test ou records Nolio, non écartée par le coach) face à la VMA retenue.
  const vmaTestDate = fieldTestDates(activeSnap).vma ?? activeSnap.date ?? null;
  const criticalSpeed = readRunningCriticalSpeed(activeSnap.critical_metrics, refs.vma, vmaTestDate, undefined,
    (activeSnap.field_sources as { vma?: { source?: string } } | null)?.vma?.source);

  const input: DiagnosticInput = {
    fieldHold: fieldHoldBounds(athleteTests, athlete.id, (sportFocus === "run") ? "run" : "bike", (sportFocus === "run") ? activeSnap.pace_threshold_sec_per_km : activeSnap.ftp, new Date().toISOString().slice(0,10)),
    athleteId: athlete.id,
    athleteName: athlete.name,
    age,
    sex: (athlete.sex === "M" || athlete.sex === "F") ? athlete.sex : null,
    weightKg: refs.weightKg,
    objectif: obj,
    ambition: normalizeAmbitionLevel(amb),
    sportFocus,
    vo2max: refs.vo2max,
    ftp: refs.ftp,
    ftpKg,
    pmax5s: activeSnap.pmax_5s,
    p30sW: activeSnap.p30s_w,
    p60sW: activeSnap.p60s_w,
    map5minW: activeSnap.map5min_w,
    vma: refs.vma,
    criticalSpeedVmaPct: criticalSpeed?.usable ? criticalSpeed.ratioPct : null,
    criticalSpeedStatus: criticalSpeed?.usable ? criticalSpeed.status : null,
    css: refs.css,
    vlamax: activeSnap.vlamax,
    vlamaxRun: activeSnap.vlamax_run,
    vlamaxSource: activeSnap.vlamax_source,
    vlamaxProtocol: activeSnap.vlamax_protocol,
    vlamaxIsReference: activeSnap.vlamax_is_reference ?? false,
    vlamaxEffectifPrecomputed,
    tteObservedMin: activeSnap.tte_observed_min,
    tteObservedMinRun: activeSnap.tte_observed_min_run ?? null,
    tteMode: activeSnap.tte_mode,
    tss7d: activeSnap.tss_7d,
    snapshotDate: activeSnap.date ?? null,
    fatigueState: activeSnap.fatigue_state,
    runEconomyScore: activeSnap.run_economy_score,
    runHrDriftPct: activeSnap.run_hr_drift_pct,
    paceThresholdSecPerKm: activeSnap.pace_threshold_sec_per_km,
    runningPower1s: activeSnap.running_power_1s,
    runningPower5s: activeSnap.running_power_5s,
    runningPower30s: activeSnap.running_power_30s,
    runningPower60s: activeSnap.running_power_60s,
    runningPower5min: activeSnap.running_power_5min,
    runningPowerThreshold: activeSnap.running_power_threshold,
    sprint15sDistance: activeSnap.sprint_15s_distance,
    bikeCadenceRpm: activeSnap.bike_cadence_rpm,
    bikeHrDriftFlag: activeSnap.bike_hr_drift_flag ?? false,
    protocolQuality: activeSnap.protocol_quality,
    wprimeKj: cpResult?.wprimeKJ ?? null,
    cpDataQuality: cpResult?.dataQuality ?? null,
    fatmax: sportFocus === "run" ? null : estimateProfileFatMaxPctFTP(vlamaxEffectifPrecomputed.value, refs.vo2max ?? null, refs.weightKg ?? null, refs.ftp ?? null),
    forceDevMode: activeSnap.force_development_mode ?? false,
    giIssuesFlag: activeSnap.gi_issues_flag ?? false,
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
  return input;
}
