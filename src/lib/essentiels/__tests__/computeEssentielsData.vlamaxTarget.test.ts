import { describe, it, expect } from "vitest";
import { computeCoachingCompass } from "@/lib/coachingCompass";
import { buildProfileComparisons } from "@/lib/coachingCompass/profileComparison";
import { buildDashboardAnalysis, type DashboardSources } from "@/lib/diagnostic/dashboardAnalysis";
import { getVLamaxRange } from "@/lib/physiologicalTargets";
import { isRunningFocusModeActive } from "@/lib/runningFocusMode";
import { computeEssentielsData } from "../computeEssentielsData";

function inputs(goal: string): DashboardSources {
  const running = isRunningFocusModeActive(goal);
  return {
    athlete: { id: "a1", name: "Test", goal, active_snapshot_id: "s1", birth_date: "1990-01-01",
      coach_id: "c", sex: "F", is_hidden: false, refs: { ambition: "age_group" }, vo2max: null, created_at: "" },
    snapshots: [{ id: "s1", athlete_id: "a1", coach_id: "c", date: "2026-01-01", source: "manual",
      vlamax: running ? null : 0.35, vlamax_run: running ? 0.45 : null, sport_main: running ? "run" : "tri",
      vlamax_source: "test_labo", vma: 17, pace_threshold_sec_per_km: 245, weight_kg: 70, vo2max: 55 }],
    tests: [], checkins: [], isRunningOnly: running, raceRecordsForVlamax: null, runDurabilityProxy: null,
  };
}

describe("Essentiels · la VLamax est rapportée au sport et à la distance", () => {
  it.each(["5K", "10K", "Semi", "Marathon", "Trail", "703", "IM"])("plage et repère du diagnostic %s", goal => {
    const data = inputs(goal);
    const analysis = buildDashboardAnalysis(data);
    const bundle = computeEssentielsData(analysis)!;
    const metric = bundle.pillars[0].metrics[1];
    const sport = data.isRunningOnly ? "run" : "bike";
    const range = getVLamaxRange(goal, "age_group", sport);
    expect(metric.value).toBe(analysis.dashDiagnostic!.effectifs.vlamax.value);
    expect(metric.value).toBeGreaterThan(0);
    expect(metric.range).toEqual({ min: range.min, max: range.max });
    expect(metric.reference).toBe(range.optimal);
    expect(metric.range).toEqual(expect.objectContaining({
      min: analysis.dashDiagnostic!.targets.vlamaxRange.min, max: analysis.dashDiagnostic!.targets.vlamaxRange.max,
    }));
    const input = analysis.profileInput!;
    expect(bundle.profiles).toEqual(buildProfileComparisons(input, computeCoachingCompass(input)));
    expect(bundle.profiles.find(p => p.sport === sport)!.metrics.find(m => m.key === "vlamax")!.engineTarget)
      .toBe(range.optimal);
  });

  it("compare une même valeur course aux plages de chaque distance, sans score local", () => {
    const [short, long] = ["5K", "Marathon"].map(goal => {
      const bundle = computeEssentielsData(buildDashboardAnalysis(inputs(goal)))!;
      return bundle.profiles[0].metrics.find(m => m.key === "vlamax")!;
    });
    expect(short.value).toBe(long.value);
    expect(short.engineTarget).toBeGreaterThan(long.engineTarget!);
    expect(short.status).toBe("inside");
    expect(long.status).toBe("above");
  });
});
