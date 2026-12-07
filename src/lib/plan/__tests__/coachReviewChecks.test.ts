import { describe, expect, it } from "vitest";
import { coachReviewIssues, contentMinutes, isQualitySession, type ReviewPlanLike, type ReviewSessionLike } from "@/lib/plan/coachReviewChecks";

const S = (dayIndex: number, sport: string, title: string, durationMin: number, details = "", zones?: string[]): ReviewSessionLike =>
  ({ dayIndex, sport, title, durationMin, details, zones, isRest: false });
const rest = (dayIndex: number): ReviewSessionLike => ({ dayIndex, sport: "Repos", title: "Repos", durationMin: 0, isRest: true });
const easy = (d: number, min = 45) => S(d, "run", "Footing endurance", min, `Warm-up: 10 min Z1 | Main: ${min - 15} min Z2 | Cool-down: 5 min marche`);

/** Reprise des défauts du plan semi 1h37 (07/12/2026). */
function semiPlan(): ReviewPlanLike {
  const weeks = [
    { weekNumber: 1, sessions: [rest(0), easy(1, 30), easy(2), rest(3), easy(4), rest(5),
      S(6, "run", "Sortie medium Lydiard", 120, "Warm-up: 5 min marche | Main: 40 min Z2 continu, volontairement courte | Cool-down: 5 min marche")] },
    { weekNumber: 8, sessions: [easy(1, 60), S(2, "run", "Côtes courtes", 55, "Warm-up: 15 min Z1 | Main: 8x30s côte Z5 r=descente | Cool-down: 10 min"), easy(4), S(6, "run", "Sortie longue", 120, "Main: 2h Z2")] },
    { weekNumber: 9, sessions: [rest(0),
      S(1, "run", "Allure semi-marathon", 70, "Warm-up: 15 min Z1 | Main: 4x8 min à allure semi Z4b R:2 min trot | Cool-down: 10 min"),
      S(2, "run", "Cruise Intervals au Seuil", 65, "Warm-up: 15 min | Main: 5x6min Z4a r=1min | Cool-down: 10 min"),
      rest(3), easy(4), rest(5), S(6, "run", "Sortie longue", 135, "Main: 2h15 Z2")] },
    { weekNumber: 11, sessions: [S(1, "run", "Norvégien double seuil", 75, "Main: 6x5 min seuil haut"), easy(3), S(6, "run", "Sortie longue", 145, "Main: 2h25 Z2")] },
    { weekNumber: 12, sessions: [easy(1), easy(3), S(6, "run", "Sortie longue", 140, "Main: 2h20 Z2")] },
    { weekNumber: 15, sessions: [easy(0, 45),
      S(1, "run", "Juge de paix", 90, "Main: 2 × 5000m à Z4b (Allure Semi) R:3'"), easy(3, 50),
      S(4, "run", "Simulation semi", 80, "Main: 12km allure semi Z4a"),
      S(6, "run", "Sortie longue structurée", 50, "Warm-up: 10' Z1 | Main: 1h30 Z2 avec 4-6 inserts 5' Z3 | Cool-down: 10'")] },
    { weekNumber: 16, sessions: [easy(1, 35), easy(2, 35), easy(3, 35), S(4, "run", "Footing + lignes droites", 30, "Main: 25 min Z2 + 4x30s allure course")] },
    { weekNumber: 17, sessions: [easy(1, 30), S(3, "run", "Ouverture", 25, "Main: 15 min Z2 + 4x30s allure course"), S(6, "run", "Semi-marathon — jour de course", 97, "Objectif 1h37 (@ allure course)")] },
  ];
  const weekType: Record<number, string> = { 1: "load", 8: "load", 9: "load", 11: "load", 12: "recovery", 15: "load", 16: "taper", 17: "race" };
  return { weeks, weeklyQuotas: Object.fromEntries(weeks.map(w => [w.weekNumber, { weekType: weekType[w.weekNumber] }])) };
}

describe("revue coach : points de structure du plan semi 1h37", () => {
  const issues = coachReviewIssues(semiPlan(), "Semi-marathon");
  const rules = (r: string) => issues.filter(i => i.rule === r);

  it("S9 mardi + mercredi : deux séances course intenses d'affilée", () => {
    const b = rules("review_back_to_back_intensity");
    expect(b.map(i => i.weekNumber)).toEqual([9]);
    expect(b[0].message).toContain("mardi et mercredi");
  });
  it("S12 décharge avec une sortie longue de 2h20 (contre 2h25)", () => {
    const r = rules("review_recovery_long_session");
    expect(r).toHaveLength(1);
    expect(r[0].weekNumber).toBe(12);
    expect(r[0].message).toMatch(/2h20.*2h25/);
  });
  it("durées affichées sans rapport avec le contenu (S1 : 2h00 pour 50 min ; S15 : 0h50 pour 1h50)", () => {
    const d = rules("review_duration_content_mismatch");
    expect(d.map(i => i.weekNumber)).toEqual([1, 15]);
  });
  it("affûtage brutal et sans rappel d'allure course", () => {
    expect(rules("review_taper_abrupt_drop")).toHaveLength(1);
    expect(rules("review_taper_no_race_pace")).toHaveLength(1);
  });
  it("triés par semaine", () => {
    const w = issues.map(i => i.weekNumber);
    expect([...w].sort((a, b) => a - b)).toEqual(w);
  });
});

describe("revue coach : pas de fausse alerte", () => {
  it("footing avec lignes droites ≠ séance intense", () => {
    expect(isQualitySession(S(2, "run", "Footing + lignes droites", 45, "Main: 35 min Z2 + 6 lignes droites Z6"))).toBe(false);
  });
  it("course intense puis vélo intense le lendemain : sports différents, pas d'alerte", () => {
    const plan: ReviewPlanLike = { weeks: [{ weekNumber: 3, sessions: [
      S(1, "run", "Seuil", 60, "Main: 3x10 min au seuil Z4b"), S(2, "bike", "Sweet spot", 75, "Main: 3x12 min Z4a")] }] };
    expect(coachReviewIssues(plan, "IM")).toEqual([]);
  });
  it("décharge avec sortie longue réduite : rien à signaler", () => {
    const plan: ReviewPlanLike = {
      weeks: [{ weekNumber: 3, sessions: [S(6, "run", "SL", 120, "Main: 2h Z2")] }, { weekNumber: 4, sessions: [S(6, "run", "SL", 80, "Main: 1h20 Z2")] }],
      weeklyQuotas: { 3: { weekType: "load" }, 4: { weekType: "recovery" } },
    };
    expect(coachReviewIssues(plan, "Marathon")).toEqual([]);
  });
  it("répétitions et distances ne sont pas lues comme une durée de contenu", () => {
    expect(contentMinutes("Warm-up: 15 min | Main: 6x1000m Z5 r=2' | Cool-down: 10 min")).toBeNull();
    expect(contentMinutes("Warm-up: 15' Z1 | Main: 40-50 min Z2 | Cool-down: 5'")).toBe(65);
  });
  it("affûtage avec 3 × 8 min à allure course : pas d'alerte allure", () => {
    const plan = semiPlan();
    plan.weeks[plan.weeks.length - 2].sessions.push(S(5, "run", "Rappel allure", 50, "Main: 3 x 8 min allure semi R:2'"));
    expect(coachReviewIssues(plan, "Semi-marathon").some(i => i.rule === "review_taper_no_race_pace")).toBe(false);
  });
  it("triathlon : pas de contrôle d'allure course sur route", () => {
    expect(coachReviewIssues(semiPlan(), "IM").some(i => i.rule === "review_taper_no_race_pace")).toBe(false);
  });
});
