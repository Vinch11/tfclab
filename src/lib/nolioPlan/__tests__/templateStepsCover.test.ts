import { describe, expect, it, vi } from "vitest";
import { STEPS_HEADING, templateCover, templateToParsedPlan, type TemplateContent } from "@/lib/nolioPlan/templateToPlan";
import { buildPlanTimeline, classifySession, prescriptionText } from "@/lib/plan/timeline/planTimeline";
import { buildPlanHTML } from "@/lib/aiPlanPDFExport";

vi.mock("@/lib/openPrintableHTML", () => ({ openPrintableHTML: vi.fn() }));

const template: TemplateContent = {
  id: "pfr_semi", name: "Semi de Namur · 2 semaines", description: "", nbWeeks: 2,
  cycles: [{ name: "Développement", description: "", week: 1, day: 1, endWeek: 1, endDay: 7 }, { name: "Affûtage", description: "", week: 2, day: 1, endWeek: 2, endDay: 7 }],
  notes: [],
  sessions: [
    { week: 1, day: 2, kind: "training", name: "Footing 26′ + 6 lignes droites", sport: "run", sportName: "Course à pied",
      description: "Footing en Z2, puis 6 lignes droites relâchées.\nCette semaine · Reprise. Tout en aisance.", durationSec: 1560, distanceKm: null, rpe: 3, goalType: null,
      steps: "18' à 62–72 % VMA Z2\n6 × :\n– 20\" à 88–100 % VMA Ligne droite\n– Repos : 40\" à 55–62 % VMA — Trot" },
    { week: 1, day: 4, kind: "training", name: "Force", sport: "strength", sportName: "Renforcement musculaire",
      description: "Adaptation.", durationSec: 1800, distanceKm: null, rpe: 5, goalType: null, steps: "" },
    { week: 2, day: 7, kind: "competition", name: "Semi de Namur", sport: "run", sportName: "Course à pied",
      description: "Objectif.", durationSec: null, distanceKm: 21.1, rpe: null, goalType: "a" },
  ],
};

describe("Plan Nolio importé : séances détaillées", () => {
  const plan = templateToParsedPlan(template);
  const footing = plan.weeks[0].sessions[0];

  it("ajoute le déroulé Nolio après la prescription, sans la consigne de semaine", () => {
    expect(footing.details).toBe(`Footing en Z2, puis 6 lignes droites relâchées.\n\n${STEPS_HEADING}\n18' à 62–72 % VMA Z2\n6 × :\n– 20" à 88–100 % VMA Ligne droite\n– Repos : 40" à 55–62 % VMA — Trot`);
    expect(plan.weeks[0].theme).toBe("Reprise");
    expect(plan.weeks[0].sessions[1].details).toBe("Adaptation.");
  });

  it("la ligne du temps lit la prescription, pas les % VMA du déroulé", () => {
    expect(prescriptionText(footing.details)).toBe("Footing en Z2, puis 6 lignes droites relâchées.");
    expect(classifySession(footing)).toBe("moderate");
    expect(buildPlanTimeline(plan)[0].domains.severe).toBe(0);
  });
});

describe("Plan Nolio imprimé : page de garde", () => {
  const cover = templateCover(template, { athleteName: "Vince", start: "2027-02-22", edition: "09/12/2026" });

  it("reprend le plan, l'athlète, la course A et ses dates sans rien inventer", () => {
    expect(cover.name).toBe("Vince");
    expect(cover.title).toBe("Semi de Namur · 2 semaines");
    expect(cover.sport).toBe("run");
    expect(cover.intro).toContain("2 semaines de préparation vers Semi de Namur, en 2 phases : Développement, Affûtage");
    expect(cover.meta).toEqual([
      ["Course A", "Semi de Namur"], ["Jour de course", "07/03/2027"], ["Début du plan", "22/02/2027"],
      ["Durée", "2 semaines"], ["Séances", "2"], ["Édition du", "09/12/2026"],
    ]);
    expect(templateCover(template, { start: null, edition: "x" }).meta[1]).toEqual(["Jour de course", ""]);
  });

  it("ouvre le PDF sur la page de garde des rapports, en gardant l'orientation du plan", () => {
    const html = buildPlanHTML(templateToParsedPlan(template), "Vince", new Date("2027-02-22T00:00:00"), "landscape", "full", undefined, { ...cover, logo: null });
    expect(html).toContain('class="folio-cover athlete-cover"');
    expect(html).toContain("<span>Plan d'entraînement</span>");
    expect(html.indexOf("folio-cover athlete-cover")).toBeLessThan(html.indexOf("Plan Détaillé"));
    expect(html).not.toContain("Athlète : Vince");
    expect(html).toContain("Ligne droite");
    // Le @page du plan (paysage) vient après celui des rapports (A4 portrait) et l'emporte.
    expect(html.lastIndexOf("size: A4 landscape")).toBeGreaterThan(html.indexOf("size:A4;margin:13mm"));
  });

  it("sans page de garde, le PDF garde son en-tête habituel", () => {
    const html = buildPlanHTML(templateToParsedPlan(template), "Vince", undefined, "portrait", "full");
    expect(html).not.toContain("folio-cover");
    expect(html).toContain("Athlète : Vince");
  });
});
