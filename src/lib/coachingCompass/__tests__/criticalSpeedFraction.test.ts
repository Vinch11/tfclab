import { describe, expect, it } from "vitest";
import { buildFactorStates } from "../factorStates";
import { CS_VMA_ZONE, vmaPercentToCs } from "../criticalSpeedFraction";
import { compassEvidence } from "../referenceRegistry";
import type { CoachingCompassInput, RadarAxis, TFCLCoachingCompassResult } from "../types";

const axis = (key: string, value: number | null, target: number | null, unit: string): RadarAxis =>
  ({ key, label: key, shortLabel: key, value, target, score: 0, unit, source: "snapshot", icon: "", color: "" });
const TODAY = "2026-12-11";
const running = (kmh: number, extra: object = {}) => ({ running: { critical: kmh / 3.6, reserve: 200, status: "confirmed", latestEffortDate: "2026-12-01", efforts: [], warnings: [], ...extra } });
const build = (vma: number, vmaTarget: number | null, criticalMetrics: unknown, extra: object = {}) =>
  buildFactorStates({ objectif: "10K", ambition: "competitor", snapshotDate: "2026-12-01", vma, criticalMetrics, ...extra } as unknown as CoachingCompassInput,
    { presentation: { sport: "run", axes: [axis("vma", vma, vmaTarget, "km/h")] } } as unknown as TFCLCoachingCompassResult, TODAY);
const row = (s: ReturnType<typeof build>) => s.sections[0]?.rows.find(r => r.key === "csvma");

describe("vitesse critique en % de la VMA", () => {
  it("VC 13,9 / VMA 16 = 86,9 % : dans la zone de lecture, non classé, VC et VMA affichées", () => {
    const r = row(build(16, null, running(13.9)))!;
    expect(r.value).toBe(86.9);
    expect(r).toMatchObject({ unit: "%", tier: "coaching", state: "inside", zone: { low: 85.4, high: 91 } });
    expect(r.caption).toContain("VC 13,9 km/h");
    expect(r.caption).toContain("VMA 16,0 km/h");
    expect(r.evidence.every(id => compassEvidence.some(e => e.id === id))).toBe(true);
  });

  it("équivalence individuelle : 80 % VMA ≈ 92 % VC pour un rapport de 86,9 %", () => {
    expect(vmaPercentToCs(80, 86.9)).toBe(92.1);
    const conv = row(build(16, null, running(13.9)))!.conversions!;
    expect(conv.rows.find(c => c.from === 80)!.to).toBe(92.1);
    expect(conv.rows.find(c => c.from === 100)!.to).toBeGreaterThan(100);
  });

  it("VC en retrait avec une VMA dans son repère : classé comme limiteur, piste VC", () => {
    const s = build(16, 15, running(12.8)); // 80 %
    const r = row(s)!;
    expect(r.state).toBe("below");
    expect(r.engineNote).toMatch(/vitesse critique est à développer/);
    const ranked = s.ranked.find(x => x.r.key === "csvma")!;
    expect(ranked.gap).toBeCloseTo((CS_VMA_ZONE.low - 80) / CS_VMA_ZONE.low * 100, 5);
  });

  it("fraction élevée mais VMA sous son repère : VMA à examiner en priorité, rapport non classé", () => {
    const s = build(14, 16, running(12.4)); // 88,6 %
    const r = row(s)!;
    expect(r.state).toBe("inside");
    expect(r.engineNote).toMatch(/VMA est sous son repère/);
    expect(s.ranked.some(x => x.r.key === "csvma")).toBe(false);
    expect(s.ranked.some(x => x.r.key === "vma")).toBe(true);
  });

  it("VC estimée, ancienne ou mesurée loin de la VMA : données à confirmer", () => {
    const r = row(build(16, null, running(13.9, { status: "estimate", latestEffortDate: "2026-09-01" })))!;
    expect(r.reliability!.level).toBe("review");
    const notes = r.reliability!.notes.join(" ");
    expect(notes).toMatch(/Validation du coach requise/);
    expect(notes).toMatch(/plus de 42 jours/);
    expect(notes).toMatch(/deux états de forme/);
  });

  it("rapport implausible : aucune zone, aucun classement, aucune équivalence", () => {
    const s = build(14, 16, running(14.5)); // 103,6 %
    const r = row(s)!;
    expect(r).toMatchObject({ state: "none", zone: null, conversions: undefined });
    expect(s.ranked.some(x => x.r.key === "csvma")).toBe(false);
  });

  it("sans VC, ou VC écartée par le coach : pas de rapport", () => {
    for (const [critical, reason] of [[undefined, "à renseigner"], [running(13.9, { coachReview: { verdict: "reject" } }), "écartée"]] as const) {
      const states = build(16, null, critical);
      expect(row(states)).toMatchObject({ value: null, state: "missing", caption: expect.stringContaining(reason) });
      expect(states.ranked.some(x => x.r.key === "csvma")).toBe(false);
    }
  });

  it("affiche le rapport seul quand le repère ne s’applique pas au profil", () => {
    const s = build(16, 15, running(12.8), { athleteAge: 15 });
    expect(row(s)).toMatchObject({ value: 80, state: "none", zone: null });
    expect(s.ranked.some(x => x.r.key === "csvma")).toBe(false);
  });

  it("jamais côté vélo", () => {
    const s = buildFactorStates({ objectif: "IM", ambition: "competitor", vma: 16, criticalMetrics: running(13.9) } as unknown as CoachingCompassInput,
      { presentation: { sport: "triathlon", disciplineAxes: { bike: [axis("ftpkg", 3.4, 4, "W/kg")], run: [axis("vma", 16, null, "km/h")] } } } as unknown as TFCLCoachingCompassResult, TODAY);
    expect(s.sections.find(x => x.sport === "bike")!.rows.some(r => r.key === "csvma")).toBe(false);
    expect(s.sections.find(x => x.sport === "run")!.rows.some(r => r.key === "csvma")).toBe(true);
  });
});

it("une estimation plausible, même basse, donne une lecture indicative sans classement ni conversion", () => {
  const s = build(16, 15, running(12.8, { status: "estimate" }), { vmaSource: "estimated_garmin" });
  expect(row(s)).toMatchObject({ value: 80, state: "none", zone: null, provisionalComparison: true, conversions: undefined });
  expect(row(s)?.engineNote).toMatch(/Lecture indicative/);
  expect(s.ranked.some(x => x.r.key === "csvma")).toBe(false);
});

it.each(["track_day_cs", "track_day_1500", "estimated_1500"])("une VMA dérivée du même test (%s) ne produit pas de comparaison individuelle indicative", source => {
  const s = build(16, 15, running(13.9), { vmaSource: source });
  expect(row(s)).toMatchObject({ state: "none", zone: null, provisionalComparison: false });
  expect(s.ranked.some(x => x.r.key === "csvma")).toBe(false);
});

it("affiche une VC Nolio datée sans fabriquer de D′ ni la classer",()=>{
  const declaredRunCs={value:12,date:"2026-12-01"};
  const result=build(16,null,undefined,{declaredRunCs});
  expect(row(result)).toMatchObject({value:75,state:"none",zone:null,source:"estimated"});
  expect(row(result)?.caption).toContain("déclarée dans Nolio");
  expect(result.ranked.some(x=>x.r.key==="csvma")).toBe(false);
  expect(row(build(16,null,running(13.9),{declaredRunCs}))?.value).toBe(86.9);
  expect(row(build(16,null,running(13.9,{coachReview:{verdict:"reject"}}),{declaredRunCs}))?.value).toBeNull();
});
