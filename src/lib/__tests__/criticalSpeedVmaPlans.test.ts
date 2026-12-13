import { describe, expect, it } from "vitest";
import { CS_LIMITER_METRIC, readRunningCriticalSpeed } from "@/lib/criticalSpeedVma";
import { buildCategoryRanking, detectUnifiedLimiter, type UnifiedLimiterInput } from "@/lib/v2/unifiedLimiterDetection";
import { buildAiBrief, renderAiBriefMarkdown, type AiBriefInput } from "@/lib/aiBrief/aiBrief";
import { getEffectiveRefs } from "@/lib/effectiveRefs";
import { partDomain, type OverviewRefs } from "@/lib/nolioPlan/planOverview";
import type { AnchoredGrid } from "@/lib/zones/anchoredZoneGrid";
import type { DbAthlete, DbSnapshot } from "@/hooks/useCloudData";

// Profil du coach (11/12/2026) : VC 13,9 km/h, VMA 16 km/h → 86,9 %.
const running = (kmh: number, extra: object = {}) => ({ running: { critical: kmh / 3.6, reserve: 200, status: "confirmed", latestEffortDate: "2026-12-01", efforts: [], warnings: [], ...extra } });

describe("lecture partagée de la VC face à la VMA", () => {
  it("rapport, statut, et utilisable quand VMA et VC sont récentes", () => {
    const r = readRunningCriticalSpeed(running(13.9), 16, "2026-12-01", "2026-12-13")!;
    expect(r.ratioPct).toBe(86.9);
    expect(r.usable).toBe(true);
  });
  it("une VC estimée reste visible mais ne pilote plus les allures", () => {
    expect(readRunningCriticalSpeed(running(13.9, { status: "estimate" }), 16, "2026-12-01")!.usable).toBe(false);
  });
  it("non utilisable : tests à plus de 42 jours d'écart, ou rapport implausible", () => {
    expect(readRunningCriticalSpeed(running(13.9), 16, "2026-09-01")!.usable).toBe(false);
    expect(readRunningCriticalSpeed(running(16.5), 16, "2026-12-01")!.usable).toBe(false);
  });
  it("rien sans VC, sans VMA ou quand le coach a écarté la VC", () => {
    expect(readRunningCriticalSpeed(undefined, 16)).toBeNull();
    expect(readRunningCriticalSpeed(running(13.9), null)).toBeNull();
    expect(readRunningCriticalSpeed(running(13.9, { coachReview: { verdict: "reject", text: "", date: "2026-12-02" } }), 16)).toBeNull();
  });
});

const runner = (extra: Partial<UnifiedLimiterInput> = {}): UnifiedLimiterInput => ({
  vo2max: null, ftpKg: null, vlamax: null, wprimeKj: null, cpDataQuality: null, tte: null, fatmax: null, economyScore: null,
  availabilityScore: 80, hasHealthAlerts: false, objectif: "10K", ambition: "competitor", age: 35, vma: 18, sportFocus: "run", ...extra,
});

describe("moteur de limiteurs (plans IA, Brief IA)", () => {
  it("VC en retrait de la VMA : limiteur classé, même famille que le TTE", () => {
    const res = detectUnifiedLimiter(runner({ criticalSpeedVmaPct: 80 }));
    const gap = res.gapAnalysis.find(g => g.metric === CS_LIMITER_METRIC)!;
    expect(gap.status).toBe("limiting");
    expect(gap.weightedImpact).toBeGreaterThan(0);
    expect(buildCategoryRanking(res.gapAnalysis).find(c => c.metrics.some(m => m.metric === CS_LIMITER_METRIC))!.category).toBe("metabolic_endurance");
  });
  it("fraction élevée : jamais un déficit", () => {
    const gap = detectUnifiedLimiter(runner({ criticalSpeedVmaPct: 88.6 })).gapAnalysis.find(g => g.metric === CS_LIMITER_METRIC)!;
    expect(gap.status).toBe("optimal");
    expect(gap.weightedImpact).toBe(0);
  });
  it("ignore une estimation transmise directement au moteur de classement", () => {
    const estimate = detectUnifiedLimiter(runner({ criticalSpeedVmaPct: 80, criticalSpeedStatus: "estimate" }));
    expect(estimate.gapAnalysis.some(g => g.metric === CS_LIMITER_METRIC)).toBe(false);
    expect(estimate.primaryLimiter).toBe(detectUnifiedLimiter(runner()).primaryLimiter);
  });
  it("sans VC : aucune ligne, classement inchangé", () => {
    const without = detectUnifiedLimiter(runner());
    expect(without.gapAnalysis.some(g => g.metric === CS_LIMITER_METRIC)).toBe(false);
    expect(detectUnifiedLimiter(runner({ criticalSpeedVmaPct: null })).primaryLimiter).toBe(without.primaryLimiter);
  });
});

function briefInput(criticalMetrics: unknown): AiBriefInput {
  const athlete = { id: "a1", coach_id: "c1", name: "Vince", goal: "Semi", refs: { ambition: "competitor" }, vo2max: null, sex: "M", active_snapshot_id: "s1", birth_date: "1984-05-01", is_hidden: false, created_at: "2025-01-01" } as unknown as DbAthlete;
  const snap = { id: "s1", athlete_id: "a1", coach_id: "c1", date: "2026-12-07", source: "manual", ftp: 297, css: 80, vma: 16, weight_kg: 90, fc_max: 191, field_sources: {}, critical_metrics: criticalMetrics } as unknown as DbSnapshot;
  return { athleteName: "Vince", athlete, refs: getEffectiveRefs(athlete, [snap]), snapshot: snap,
    raceGoals: [{ race_type: "Semi", race_name: "Semi de Namur", race_date: "2027-04-04" }], limiters: [], raceAthlete: null, today: "2026-12-11" };
}

describe("Brief IA : séances en % de la VC", () => {
  it("avec une VC : repère chiffré, consigne VITESSECRITIQUERUNNING, table et auto-vérification", () => {
    const b = buildAiBrief(briefInput(running(13.9)));
    const field = b.references.find(f => f.key === "cs_run")!;
    expect(field.value).toContain("13,9 km/h");
    expect(field.value).toContain("86,9 % de la VMA");
    const md = renderAiBriefMarkdown(b);
    expect(md).toContain("VITESSECRITIQUERUNNING");
    expect(md).toContain("80 % VMA = 92 % VC");
    expect(md).toContain("| % VC |");
    expect(md).toMatch(/- \[ \] Les cibles course du tempo à la VMA sont en %/);
  });
  it("VC non utilisable : affichée, mais séances gardées en % VMA", () => {
    const b = buildAiBrief(briefInput(running(13.9, { latestEffortDate: "2026-08-01" })));
    expect(b.criticalSpeed!.usable).toBe(false);
    const md = renderAiBriefMarkdown(b);
    expect(md).toContain("non utilisée pour les séances");
    expect(md).not.toContain("| % VC |");
    expect(md).not.toMatch(/- \[ \] Les cibles course du tempo/);
  });
  it("sans VC : brief inchangé", () => {
    const b = buildAiBrief(briefInput(undefined));
    expect(b.criticalSpeed).toBeNull();
    expect(renderAiBriefMarkdown(b)).not.toContain("VITESSECRITIQUERUNNING");
  });
});

describe("plan Nolio : cibles en % VC placées sur la grille", () => {
  const grid = { sport: "run", critical: 14, firstThreshold: 11.5, zones: [] } as unknown as AnchoredGrid;
  const refs: OverviewRefs = { run: grid, bike: null, vma: 16, ftp: null, fcMax: 191, cs: 13.9 };
  it("90 % VC = lourd, 105 % VC = sévère, distance convertie en minutes", () => {
    const heavy = partDomain({ sec: 0, m: 5000, metric: "VITESSECRITIQUERUNNING", lo: 88, hi: 92, rest: false }, "run", refs)!;
    expect(heavy.domain).toBe("heavy");
    expect(Math.round(heavy.minutes)).toBe(24); // 5 km à 12,5 km/h
    expect(partDomain({ sec: 180, m: 0, metric: "VITESSECRITIQUERUNNING", lo: 105, hi: 105, rest: false }, "run", refs)!.domain).toBe("severe");
    expect(partDomain({ sec: 180, m: 0, metric: "VITESSECRITIQUERUNNING", lo: 105, hi: 105, rest: false }, "run", { ...refs, cs: null })).toBeNull();
  });
});
