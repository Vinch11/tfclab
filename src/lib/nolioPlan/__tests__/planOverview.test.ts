import { describe, expect, it } from "vitest";
import { buildPlanOverview, partDomain, weekRanges, type OverviewRefs } from "@/lib/nolioPlan/planOverview";
import type { TemplateContent } from "@/lib/nolioPlan/templateToPlan";
import type { AnchoredGrid } from "@/lib/zones/anchoredZoneGrid";

// Grille course simplifiée : 1er seuil 11,5 km/h, seuil critique 14 km/h, VMA 16 km/h.
const run = {
  sport: "run", critical: 14, mlss: 13.2, firstThreshold: 11.5, top: 16, source: "vma_estimate", measured: false, alerts: [],
  zones: [
    { id: "Z1", min: 0, max: 9.8, hr: [100, 140] }, { id: "Z2", min: 9.8, max: 11.5, hr: [140, 155] },
    { id: "Z3", min: 11.5, max: 12, hr: [155, 160] }, { id: "Z4a", min: 12, max: 12.6, hr: [160, 167] },
    { id: "Z5", min: 13, max: 14, hr: [170, 178] }, { id: "Z6", min: 14, max: 16, hr: [178, 191] },
  ],
} as unknown as AnchoredGrid;
const refs: OverviewRefs = { run, bike: null, vma: 16, ftp: null, fcMax: 191 };

const template: TemplateContent = {
  id: "p", name: "Plan", description: "", nbWeeks: 2,
  notes: [{ week: 1, day: 7, text: "Test seuil 20 min" }],
  cycles: [{ name: "Bloc VMA", description: "Limiteur dominant VMA.", week: 1, day: 1, endWeek: 2, endDay: 7 }],
  sessions: [
    { week: 1, day: 2, kind: "training", name: "Piste · 7 × 1 000 m", sport: "run", sportName: null, description: "Sous-seuil", durationSec: 3120, distanceKm: 7, rpe: 7, goalType: null,
      parts: [{ sec: 600, m: 0, metric: "VMA", lo: 62, hi: 72, rest: false }, { sec: 0, m: 7000, metric: "VMA", lo: 76, hi: 79, rest: false }, { sec: 435, m: 0, metric: "VMA", lo: 55, hi: 62, rest: true }] },
    { week: 1, day: 4, kind: "training", name: "Footing 60′", sport: "run", sportName: null, description: "Footing Z2", durationSec: 3600, distanceKm: null, rpe: 3, goalType: null },
    { week: 2, day: 2, kind: "training", name: "30/15", sport: "run", sportName: null, description: "", durationSec: 2400, distanceKm: null, rpe: 8, goalType: null,
      parts: [{ sec: 900, m: 0, metric: "VMA", lo: 62, hi: 72, rest: false }, { sec: 600, m: 0, metric: "VMA", lo: 95, hi: 100, rest: false }, { sec: 900, m: 0, metric: "VMA", lo: 50, hi: 60, rest: true }] },
    { week: 2, day: 3, kind: "training", name: "Force", sport: "strength", sportName: null, description: "", durationSec: 1800, distanceKm: null, rpe: 5, goalType: null },
  ],
};

describe("Vue d'ensemble d'un plan Nolio", () => {
  it("place chaque cible du déroulé sur la grille TFCL de l'athlète", () => {
    expect(partDomain({ sec: 600, m: 0, metric: "VMA", lo: 62, hi: 72, rest: false }, "run", refs)).toEqual({ domain: "moderate", minutes: 10 });
    const piste = partDomain({ sec: 0, m: 7000, metric: "VMA", lo: 76, hi: 79, rest: false }, "run", refs)!;
    expect(piste.domain).toBe("heavy");
    expect(Math.round(piste.minutes)).toBe(34); // 7 km à 12,4 km/h
    expect(partDomain({ sec: 120, m: 0, metric: "FCMAX", lo: 94, hi: 97, rest: false }, "run", refs)?.domain).toBe("severe");
    expect(partDomain({ sec: 120, m: 0, metric: "VMA", lo: 88, hi: 100, rest: false }, "run", { ...refs, run: null })).toBeNull();
  });

  it("additionne domaines, force et charge RPE × min par semaine", () => {
    const o = buildPlanOverview(template, refs);
    const [w1, w2] = o.weeks;
    expect(w1.enduranceMin).toBe(112);
    expect(Math.round(w1.domains.moderate)).toBe(77); // échauffement, retour au calme et footing (texte)
    expect(Math.round(w1.domains.heavy)).toBe(34);
    expect(w1.foster).toBe(7 * 52 + 3 * 60);
    expect(w2.domains.severe).toBe(10);
    expect(w2.strengthMin).toBe(30);
    expect(w1.notes).toEqual(["Test seuil 20 min"]);
    expect(o.structuredShare).toBeCloseTo(92 / 152, 3);
  });

  it("décrit chaque bloc : chantier, répartition, séances de qualité et tests", () => {
    const [b] = buildPlanOverview(template, refs).blocks;
    expect(b.description).toBe("Limiteur dominant VMA.");
    expect(b.quality.map(q => q.name)).toEqual(["Piste · 7 × 1 000 m", "30/15"]);
    expect(b.strengthSessions).toBe(1);
    expect(b.severeShare).toBeGreaterThan(0);
  });

  it("dit quand chaque limiteur est travaillé, selon une règle affichée", () => {
    const o = buildPlanOverview(template, refs, [{ metric: "VLamax", status: "limiting" }, { metric: "VMA", status: "acceptable" }, { metric: "Durabilité (découplage)", status: "unknown" }]);
    const [vlamax, vma, durability] = o.limiters;
    expect(vlamax.perWeek).toEqual([2, 0]);
    expect(vma.perWeek).toEqual([0, 1]);
    expect(vma.namedIn).toEqual(["Bloc VMA"]);
    expect(durability.sessions).toEqual([]);
    expect(durability.rule).toContain("90 min");
    expect(weekRanges([0, 1, 1, 0, 2])).toBe("S2–S3, S5");
  });
});
