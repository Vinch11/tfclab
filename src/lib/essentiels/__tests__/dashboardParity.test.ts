import { describe, expect, it } from "vitest";
import type { DbSnapshot } from "@/hooks/useCloudData";
import { completeProfile } from "@/lib/coachingCompass/completeProfile";
import { dashboardCoverage } from "@/lib/coachingCompass/dashboardConsistency";
import { buildDashboardAnalysis, type DashboardSources } from "@/lib/diagnostic/dashboardAnalysis";
import { diagnosticMetricPresentation } from "@/lib/diagnosticMetricPresentation";
import { getTTETargetByAmbition } from "@/lib/physiologicalTargets";
import { estimateProfileFatMaxPctFTP } from "@/lib/v2/fatmaxTFCL";
import { buildEssentielsHTML } from "../buildEssentielsHTML";
import { computeEssentielsData, formatPillarValue } from "../computeEssentielsData";

const snapshot: DbSnapshot = {
  id: "ref", date: "2026-03-20", athlete_id: "a", coach_id: "c", source: "manual", sport_main: "run",
  weight_kg: 73, vma: 17, vo2max: 54, run_economy_score: 64, ftp: 260,
  tte_mode: "OBSERVED", tte_observed_min: 32, vlamax_source: "test_labo", vlamax_run: 0.42,
};
function sources(): DashboardSources {
  return {
    athlete: { id: "a", name: "Test <A>", goal: "Semi", refs: { ambition: "competitor" },
      active_snapshot_id: snapshot.id, is_hidden: false, sex: "F", vo2max: null,
      created_at: "", birth_date: "1981-03-01", coach_id: "c" },
    snapshots: [{ ...snapshot }], tests: [], checkins: [], isRunningOnly: true,
    raceRecordsForVlamax: null, runDurabilityProxy: null,
  };
}
function project(data: DashboardSources) {
  const analysis = buildDashboardAnalysis(data);
  const untouched = structuredClone(analysis.dashDiagnostic);
  const bundle = computeEssentielsData(analysis)!;
  expect(analysis.dashDiagnostic).toEqual(untouched);
  const metric = (label: string) => bundle.pillars.flatMap(p => p.metrics).find(m => m.label === label)!;
  return { analysis, bundle, metric, html: buildEssentielsHTML(bundle) };
}

describe("Essentiels et PDF · mêmes données que la section Analyse", () => {
  it.each([
    ["confirmed", "vma_test", 80], ["estimate", "vma_test", null], ["confirmed", "estimated_1500", null],
    ["confirmed", "watch", null], ["confirmed", "calculator", null],
  ] as const)("transmet la CS / VMA au classement du dashboard selon les deux tests (%s, %s)", (status, origin, expected) => {
    const data = sources();
    const today = new Date().toISOString().slice(0, 10);
    Object.assign(data.snapshots[0], { date: today, vma: 16, field_sources: { vma: { source: origin, testDate: today } },
      critical_metrics: { running: { critical: 12.8 / 3.6, reserve: 200, latestEffortDate: today, status } } });
    const diagnostic = buildDashboardAnalysis(data).dashDiagnostic!;
    const gap = diagnostic.limiter.gapAnalysis.find(g => g.metric === "Vitesse critique");
    expect(gap?.value ?? null).toBe(expected);
    if (expected) expect(diagnostic.limiter.categoryRanking.flatMap(g => g.metrics.map(m => m.metric))).toContain("Vitesse critique");
  });

  it("semi avec un ancien TTE vélo, sans seuil course et avec une économie sur 100", () => {
    const { analysis, bundle, metric, html } = project(sources());
    const diagnostic = analysis.dashDiagnostic!;
    const view = diagnosticMetricPresentation(diagnostic);
    expect(metric("Score physiologique").value).toBe(diagnostic.synthesis.globalScore);
    for (const [label, name] of [["VO₂max", "VO2max"], ["VMA course", "VMA"]]) {
      const gap = view.scored.find(g => g.metric === name)!;
      expect(metric(label)).toMatchObject({ value: gap.value, reference: gap.target });
    }
    const target = getTTETargetByAmbition("Semi", "competitor", analysis.age);
    expect(metric("TTE course")).toMatchObject({ value: null, reference: target });
    expect(metric("Allure au seuil du bilan").value).toBeNull();
    expect(metric("Économie de course")).toMatchObject({ value: 64, unit: "/100" });
    expect(metric("FatMax vélo")).toBeUndefined();
    expect(bundle.completeness).toEqual(dashboardCoverage(analysis.profileInput!));
    expect(bundle.completeness).toEqual({ score: 67, total: 6, filled: 4, manquants: ["Seuil course", "TTE course"] });
    expect(html).toContain("64/100");
    expect(html).toContain("67 %");
    expect(html).toContain("Repère TFCL " + target + " min");
    expect(html).not.toContain("% FTP");
    expect(html).not.toContain("Test <A>");
  });

  it("ne compte pas la charge globale comme un TTE de course mesuré ou déduit des chronos", () => {
    const data = sources();
    data.snapshots[0].tss_7d = 420;
    const { metric, bundle } = project(data);
    expect(metric("TTE course").value).toBeNull();
    expect(bundle.completeness.manquants).toContain("TTE course");
    expect(bundle.completeness.score).toBe(67);
  });

  it("résout le bilan actif, les dates identiques, les clés périmées et les autres athlètes", () => {
    const data = sources();
    const later = { ...snapshot, id: "new", vo2max: 66, created_at: "2026-03-20T14:00:00Z" };
    data.snapshots = [later, { ...snapshot, created_at: "2026-03-20T09:00:00Z" },
      { ...later, athlete_id: "b", id: "other", date: "2026-04-01", vo2max: 70 }];
    expect(project(data).metric("VO₂max").value).toBe(54);
    data.athlete!.active_snapshot_id = "other";
    expect(project(data).metric("VO₂max").value).toBe(66);
    data.snapshots.reverse();
    expect(project(data).metric("VO₂max").value).toBe(66);
    data.snapshots = [];
    expect(computeEssentielsData(buildDashboardAnalysis(data))).toBeNull();
  });

  it("honore la priorité du test course sur l’estimation par records et la sépare du TTE vélo", () => {
    const data = sources();
    data.runDurabilityProxy = { tteMin: 37, label: "Chronos", confidence: 0.68 };
    const proxy = project(data);
    expect(proxy.metric("TTE course")).toMatchObject({ value: 37, source: "Estimation par records" });
    expect(proxy.html).toContain("Estimation par records");
    data.snapshots[0].tte_observed_min_run = 43;
    data.snapshots[0].pace_threshold_sec_per_km = 268;
    const observed = project(data);
    expect(observed.metric("TTE course")).toMatchObject({ value: 43, source: "Test terrain déclaré" });
    expect(observed.html).toContain("4:28 /km");
    expect(observed.bundle.completeness.score).toBe(100);
  });

  it.each([["IM", "tri"], ["703", "tri"], ["703", "run"], ["IM", "bike"]])(
    "sépare les deux sports et emploie la FTP et le poids effectifs pour %s avec un bilan %s", (goal, sport) => {
    const data = sources();
    data.isRunningOnly = false;
    data.athlete!.goal = goal;
    data.athlete!.refs = { ambition: "elite", ftp: 287, weightKg: 77 };
    Object.assign(data.snapshots[0], { sport_main: sport, source: "staff", ftp: null, weight_kg: null,
      vlamax: 0.31, vlamax_run: 0.49, vlamax_protocol: "Sprint lactate course", tte_observed_min_run: 55 });
    const { analysis, metric, bundle } = project(data);
    expect(metric("VLamax vélo").value).toBe(0.31);
    expect(metric("VLamax course").value).toBe(0.49);
    expect(metric("TTE vélo").value).toBe(32);
    expect(metric("TTE course").value).toBe(55);
    expect(metric("FTP de référence").value).toBe(287);
    const expectedFatMax = estimateProfileFatMaxPctFTP(0.31, 54, 77, 287);
    expect(metric("FatMax vélo").value).toBe(expectedFatMax);
    const profile = completeProfile(analysis.profileInput!);
    expect(metric("FatMax vélo").value).toBe(profile[0].indicators.find(i => i.key === "fatmax")?.value);
    expect(bundle.profiles.map(p => p.sport)).toEqual(["bike", "run"]);
    expect(bundle.completeness.total).toBe(9);
    data.athlete!.refs = { ambition: "elite" };
    expect(project(data).metric("FatMax vélo").value).toBeNull();
  });

  it("ne donne aucun score factice quand les mesures font défaut", () => {
    const data = sources();
    data.snapshots = [{ id: "empty", date: "2026-01-01", athlete_id: "a", coach_id: "c", source: "manual" }];
    const { metric, html } = project(data);
    expect(metric("Score physiologique").value).toBeNull();
    expect(metric("TTE course").value).toBeNull();
    expect(metric("Données renseignées").value).toBe(0);
    expect(formatPillarValue(metric("Données renseignées"))).toBe("0 %");
    expect(html).not.toMatch(/NaN|undefined|Infinity/);
  });
});
