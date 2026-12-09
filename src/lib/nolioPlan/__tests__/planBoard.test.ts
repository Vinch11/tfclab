import { describe, expect, it, vi } from "vitest";
import { buildPlanOverview, type OverviewRefs } from "@/lib/nolioPlan/planOverview";
import { chantierLabel, keySessions, renderPlanBoardPrintHTML, renderPlanBoardSVG } from "@/lib/nolioPlan/planBoard";
import { templateToParsedPlan, type TemplateContent } from "@/lib/nolioPlan/templateToPlan";
import { buildPlanHTML } from "@/lib/aiPlanPDFExport";
import type { AnchoredGrid } from "@/lib/zones/anchoredZoneGrid";

vi.mock("@/lib/openPrintableHTML", () => ({ openPrintableHTML: vi.fn() }));

const run = { sport: "run", critical: 14, mlss: 13.2, firstThreshold: 11.5, top: 16, source: "vma_estimate", measured: false, alerts: [], zones: [] } as unknown as AnchoredGrid;
const refs: OverviewRefs = { run, bike: null, vma: 16, ftp: null, fcMax: null };
const template: TemplateContent = {
  id: "p", name: "Semi", description: "", nbWeeks: 2,
  notes: [{ week: 2, day: 7, text: "Test VMA 6 min : saisir la distance." }],
  cycles: [{ name: "Bloc VMA", description: "Limiteur dominant VMA (16 → 16,6 km/h) : formats courts.", week: 1, day: 1, endWeek: 2, endDay: 7 }],
  sessions: [
    { week: 1, day: 2, kind: "training", name: "30/15", sport: "run", sportName: null, description: "", durationSec: 2400, distanceKm: null, rpe: 8, goalType: null,
      parts: [{ sec: 900, m: 0, metric: "VMA", lo: 62, hi: 72, rest: false }, { sec: 600, m: 0, metric: "VMA", lo: 95, hi: 100, rest: false }, { sec: 900, m: 0, metric: "VMA", lo: 50, hi: 60, rest: true }] },
    { week: 1, day: 4, kind: "training", name: "Force", sport: "strength", sportName: null, description: "", durationSec: 1800, distanceKm: null, rpe: 5, goalType: null },
    { week: 2, day: 3, kind: "training", name: "Footing 60′", sport: "run", sportName: null, description: "Footing Z2", durationSec: 3600, distanceKm: null, rpe: 3, goalType: null },
    { week: 2, day: 7, kind: "competition", name: "Semi de Namur", sport: "run", sportName: null, description: "", durationSec: null, distanceKm: 21.1, rpe: null, goalType: "a" },
  ],
};
const overview = buildPlanOverview(template, refs, [{ metric: "VMA", status: "limiting" }, { metric: "Durabilité (découplage)", status: "acceptable" }]);

describe("Planification en un coup d'œil", () => {
  it("garde la première proposition du texte de phase comme chantier", () => {
    expect(chantierLabel("Limiteur dominant VMA (16 → 16,6 km/h) : formats courts.")).toBe("Limiteur dominant VMA");
    expect(chantierLabel("Pic de volume, allure semi. Aucun travail au-dessus du seuil.")).toBe("Pic de volume, allure semi");
  });

  it("repère les séances clés par leur temps en lourd ou en sévère", () => {
    expect(keySessions(overview.weeks[0])).toEqual([{ name: "30/15", domain: "severe" }]);
    expect(keySessions(overview.weeks[1])).toEqual([]);
  });

  it("aligne phases, charge, séances clés, repères et limiteurs sur les mêmes semaines", () => {
    const svg = renderPlanBoardSVG(overview, { start: "2027-02-22", today: "2027-03-03" });
    for (const t of ["PHASES", "CHARGE", "SÉANCES CLÉS", "REPÈRES", "LIMITEURS TRAVAILLÉS", "Bloc VMA", "Limiteur dominant VMA", "22/02", "01/03", "en cours", "🏁", "test", "non travaillé"]) expect(svg).toContain(t);
    expect(svg).toContain("VMA · S1 : 30/15");
    expect(svg).toContain("Durabilit");
  });

  it("remplace la ligne du temps du PDF par la page « en un coup d'œil »", () => {
    const html = buildPlanHTML(templateToParsedPlan(template), "Vince", undefined, "landscape", "full", undefined,
      { name: "Vince", title: "Semi", intro: "x", meta: [], overviewHTML: renderPlanBoardPrintHTML(overview, { start: "2027-02-22", gridNote: "Grille TFCL." }) });
    expect(html).toContain("Planification en un coup d'œil");
    expect(html).toContain('class="plan-overview"');
    expect(html).not.toContain("Chantiers et volumes hebdomadaires");
  });

  it("imprime la frise sur une page paysage, même dans un PDF portrait", () => {
    const html = buildPlanHTML(templateToParsedPlan(template), "Vince", undefined, "portrait", "full", undefined,
      { name: "Vince", title: "Semi", intro: "x", meta: [], overviewHTML: renderPlanBoardPrintHTML(overview, { start: null, gridNote: "" }) });
    expect(html).toContain("size: A4 portrait");
    // Rotation CSS (Safari ignore les pages nommées en paysage) ; pas de saut avant la frise : pas de page blanche.
    expect(html).toContain('class="plan-overview turned"');
    expect(html).toContain("rotate(-90deg)");
    expect(html).toContain("height: 240mm");
    expect(html).not.toContain("@page plan-board");
    const land = buildPlanHTML(templateToParsedPlan(template), "Vince", undefined, "landscape", "full", undefined,
      { name: "Vince", title: "Semi", intro: "x", meta: [], overviewHTML: "<p>frise</p>" });
    expect(land).toContain('class="plan-overview"');
    expect(land).not.toContain('class="plan-overview turned"');
  });
});
