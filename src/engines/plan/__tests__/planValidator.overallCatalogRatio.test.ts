import { describe, it, expect } from "vitest";
import { validatePlan, formatValidationReport } from "../planValidator";
import type { ParsedPlan, ParsedSession } from "@/lib/aiPlanParser";
import { computePlanDiversity } from "@/lib/plan/diversityMetrics";

function plan(weeks: Partial<ParsedSession>[][]): ParsedPlan {
  return {
    title: "Plan TFCL™ — préparation", phases: [], totalWeeks: weeks.length,
    weeks: weeks.map((sessions, i) => ({
      weekNumber: i + 1, theme: "Chantier", phase: "build",
      sessions: sessions.map((s, j) => ({
        weekNumber: i + 1, phase: "build", weekTheme: "Chantier",
        dayName: ["Mardi", "Jeudi", "Samedi", "Dimanche"][j], dayIndex: [1, 3, 5, 6][j],
        sport: "Course", title: "Seuil", details: "4×6min Z4 r=2min", durationMin: 55,
        isRest: false, isKeySession: true, custom: true, catalogId: null, ...s,
      })),
    })),
  };
}

describe("Précision des séances sans quota de catalogue", () => {
  it.each([
    ["5K", "Course", "8×400m à 100% VMA r=1min"],
    ["10K", "Course", "6×1000m à 95% CS récup 90s"],
    ["Semi", "Course", "3×10min allure semi r=2min"],
    ["Marathon", "Course", "2×20min allure marathon récup 3min"],
    ["TrailMountain", "Trail", "5×4min RPE 7 en montée, récup 3min"],
    ["703", "Vélo", "3×12min à 90% FTP, repos 4min"],
    ["IM", "Natation", "8×200m CSS+5s/100m r=20s"],
  ])("%s — à contenu égal, remplacer toutes les fiches par du sur mesure conserve la note", (objective, sport, details) => {
    function run(custom: boolean) {
      const weeks = Array.from({ length: 4 }, (_, i) => [
        { sport, title: "Seuil", details, zones: ["Z4"], custom, catalogId: custom ? null : "B_WORK_" + i },
        ...[35, 40, 50].map((n, j) => ({
          sport, title: "Endurance", durationMin: n + i, details: "Z2", zones: ["Z2"],
          isKeySession: false, custom, catalogId: custom ? null : "A_EASY_" + i + "_" + j,
        })),
      ]);
      return validatePlan(plan(weeks), objective);
    }
    const a = run(false);
    const b = run(true);
    expect(b.catalogStats.customSessions).toBe(4);
    expect(a.catalogStats.catalogSessions).toBe(4);
    expect(b.summary.sessionQualityScore).toBe(100);
    expect(b.summary.lorangCategoriesScore).toBe(a.summary.lorangCategoriesScore);
    expect(b.score).toBe(a.score);
    expect(b.issues.some(i => i.rule.includes("catalog_ratio"))).toBe(false);
    expect(formatValidationReport(b)).toContain("Précision des séances");
  });

  it.each([true, false])("signale le même fractionné incomplet sans bloquer la sauvegarde, custom=%s", custom => {
    const result = validatePlan(plan([[{ custom, catalogId: custom ? null : "B_RUN_WORK", details: "5×3min" }, {}]]));
    const issue = result.issues.find(i => i.rule === "session_prescription");
    expect(issue).toMatchObject({ severity: "warning", week: 1 });
    expect(issue?.detail).toContain("Mardi");
    expect(issue?.detail).toContain("intensité cible");
    expect(issue?.detail).toContain("récupération entre les répétitions");
    expect(result.summary.sessionQualityScore).toBe(50);
  });

  it("exclut repos et compétition, conserve la simulation et contrôle la somme des étapes", () => {
    const result = validatePlan(plan([[
      { title: "Repos", isRest: true, details: "" },
      { title: "COURSE : Semi de Namur", details: "" },
      { title: "Simulation allure semi", details: "Warm-up: 10min Z2; Main: 25min Z3; Cool-down: 10min Z1", durationMin: 70 },
    ]]));
    expect(result.summary.sessionsChecked).toBe(1);
    expect(result.catalogStats.totalKeySessions).toBe(1);
    expect(result.issues.find(i => i.rule === "session_prescription")?.detail).toContain("durée totale");
  });

  it("accepte les intensités structurées, le 30/30, un test, le renforcement et les distances en natation", () => {
    const result = validatePlan(plan([[
      { title: "VO2max", details: "8x30/30", zones: ["Z5"] },
      { title: "Test TFCL", details: "1500m chrono" },
      { sport: "Renforcement", title: "Renfo", details: "Gainage 3×30s" },
      { sport: "Natation", title: "Technique", details: "8×100m Z2 départ 2min", durationMin: undefined },
    ]]));
    expect(result.summary.sessionQualityScore).toBe(100);
  });

  it("une allure de natation ou le retour au calme ne remplacent pas la récupération entre les répétitions", () => {
    const result = validatePlan(plan([[
      { sport: "Natation", title: "CSS", details: "Warm-up: 300m Z1; Main: 8×200m CSS+5s/100m; Cool-down: 100m facile" },
      { title: "Seuil", details: "Warm-up: 10min Z1; Main: 4×5min Z4; Cool-down: 10min Z1" },
    ]]));
    expect(result.summary.sessionQualityScore).toBe(0);
    expect(result.issues.find(i => i.rule === "session_prescription")?.detail?.match(/récupération/g)).toHaveLength(2);
  });

  it("une durée totale et une zone seules ne décrivent pas la dose au seuil", () => {
    const result = validatePlan(plan([[{ details: "Z4" }]]));
    expect(result.issues.find(i => i.rule === "session_prescription")?.detail).toContain("bloc principal");
  });

  it("la progression du corps de séance compte, changer uniquement sa provenance ne suffit pas", () => {
    const result = validatePlan(plan([[{}], [{ details: "4×8min Z4 r=2min" }], [
      { title: "[Custom] Seuil", details: "4x8min Z4 r=2min" },
    ]]));
    expect(result.issues.filter(i => i.rule === "anti_repetition").map(i => i.week)).toEqual([3]);
  });

  it("maintient les exclusions de sprints sur les séances sur mesure", () => {
    const result = validatePlan(plan([[{ title: "Sprint", details: "8×10s all-out" }]]), "Semi", ["Sprint Ban"]);
    expect(result.issues.some(i => i.rule === "prohibition_compliance" && i.severity === "error")).toBe(true);
  });

  it("mesure la diversité entre fiches sans pénaliser une séance sur mesure", () => {
    const card = { custom: false, catalogId: "B_RUN_SEUIL" };
    expect(computePlanDiversity(plan([[card, {}]])).distinctRatio).toBe(1);
    expect(computePlanDiversity(plan([[{}]])).grade).toBe("unknown");
  });
});
