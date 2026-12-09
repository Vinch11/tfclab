import { describe, expect, it } from "vitest";
import { buildAiBrief, renderAiBriefMarkdown, vlamaxProfileLines, type AiBriefInput } from "@/lib/aiBrief/aiBrief";
import { getEffectiveRefs } from "@/lib/effectiveRefs";
import type { RaceCardAthlete } from "@/lib/raceSimulation/raceCard";
import type { DbAthlete, DbSnapshot } from "@/hooks/useCloudData";

// Cas réel (brief de Vince, semi de Namur) : VLamax course estimée 0,47, pas de VO₂max,
// piste le mardi absente du brief, glucides 15–30 g/h sans explication.
const TODAY = "2026-12-09";

function semiRunner(opts: { vlamaxRun?: number; vo2max?: number | null } = {}): AiBriefInput {
  const athlete = { id: "a1", coach_id: "c1", name: "Vince", goal: "Semi", refs: { ambition: "competitor" }, vo2max: null, sex: "M", active_snapshot_id: "s1", birth_date: "1984-05-01", is_hidden: false, created_at: "2025-01-01" } as unknown as DbAthlete;
  const snap = { id: "s1", athlete_id: "a1", coach_id: "c1", date: "2026-12-07", source: "manual", ftp: 297, css: 80, vma: 16, weight_kg: 90, fc_max: 191, field_sources: {} } as unknown as DbSnapshot;
  const raceAthlete: RaceCardAthlete = {
    ambition: "competitor", weightKg: 90, ftpW: 297, cssSecPer100: 80, vo2max: opts.vo2max ?? null, tteBikeMin: null,
    vlamaxRun: { value: opts.vlamaxRun ?? 0.47, measured: false }, vlamaxBike: { value: 0.6, measured: false },
    carbToleranceGH: null, sweatRateMlH: null, saltySweater: null, products: null,
    snapshot: snap as unknown as RaceCardAthlete["snapshot"], fcMax: 191,
  };
  return {
    athleteName: "Vince", athlete, refs: getEffectiveRefs(athlete, [snap]), snapshot: snap,
    raceGoals: [{ race_type: "Semi", race_name: "Semi de Namur", race_date: "2027-04-04" }],
    limiters: [{ metric: "VMA", status: "acceptable", value: 16, target: 16.63 }],
    raceAthlete, today: TODAY,
  };
}

describe("Brief IA — séances par semaine et créneaux fixes", () => {
  it("demande le nombre de séances par sport et les créneaux fixes, et les impose à l'IA", () => {
    const b = buildAiBrief(semiRunner());
    expect(b.frame.find(f => f.key === "sessions")?.required).toBe(true);
    expect(b.frame.find(f => f.key === "fixed_slots")).toBeTruthy();
    expect(b.completeness.missing).toContain("Séances par semaine");
    const md = renderAiBriefMarkdown(buildAiBrief(semiRunner(), { fields: { sessions: "course 4, force 2", fixed_slots: "mardi 18:30 piste" } }));
    expect(md).toContain("| Créneaux fixes | mardi 18:30 piste |");
    expect(md).toContain("Une séance prévue sur piste s'écrit en mètres");
    expect(md).toContain("- [ ] Chaque semaine respecte le nombre de séances par sport et les créneaux fixes");
  });
});

describe("Brief IA — profil VLamax", () => {
  it("VLamax au-dessus de l'idéal de l'objectif, non classée limitante : leviers pour la baisser", () => {
    const lim = buildAiBrief(semiRunner()).limiters.value!;
    expect(lim).toContain("Profil métabolique — VLamax course 0,47 mmol/L/s (estimation sans test lactate)");
    expect(lim).toContain("idéal 0,40, maximum 0,48");
    expect(lim).toContain("plus de volume sous LT1");
    expect(lim).toContain("seulement si le coach le valide");
    expect(lim).not.toContain("VLamax vélo"); // course seule pour un semi
  });

  it("rien dans la zone idéale, et pas de doublon quand la VLamax est déjà classée ou interdite de sprint", () => {
    expect(buildAiBrief(semiRunner({ vlamaxRun: 0.41 })).limiters.value).not.toContain("Profil métabolique");
    const ranked = semiRunner();
    ranked.limiters = [{ metric: "VLamax course", status: "limiting", value: 0.47, target: 0.4 }];
    expect(buildAiBrief(ranked).limiters.value).not.toContain("Profil métabolique");
    expect(buildAiBrief({ ...semiRunner(), sprintPolicy: "ban" }).limiters.value).not.toContain("Profil métabolique");
  });

  it("triathlon : course et vélo comparés chacun à leur repère", () => {
    const lines = vlamaxProfileLines(semiRunner().raceAthlete, "IM70.3", ["run", "bike"]);
    expect(lines.some(l => l.includes("VLamax course"))).toBe(true);
    expect(lines.some(l => l.includes("VLamax vélo"))).toBe(true);
  });
});

describe("Brief IA — glucides de course", () => {
  it("sans VO₂max : repère général expliqué, et rappel qu'une VLamax élevée brûle plus", () => {
    const b = buildAiBrief(semiRunner());
    expect(b.fuel?.method).toBe("guideline");
    const md = renderAiBriefMarkdown(b);
    expect(md).toContain("repère général (dépense non calculable)");
    expect(md).toContain("avec une VLamax élevée, la dépense réelle est plus haute à allure égale");
  });

  it("semi : ravitaillement testé en répétition et charge glucidique avant une épreuve de plus de 90 min, sans % VMA dans les règles", () => {
    const rules = buildAiBrief(semiRunner()).rules.value!;
    expect(rules).toContain("Ravitaillement : l'apport de course (section 2) se teste");
    expect(rules).toContain("charge glucidique les 36 à 48 h avant (10 à 12 g/kg par 24 h, ACSM 2016)");
    expect(rules).not.toMatch(/% ?VMA/);
  });

  it("10 km : pas de règle de ravitaillement", () => {
    const input = semiRunner();
    input.athlete.goal = "10K";
    input.raceGoals = [{ race_type: "10K", race_name: "10 km de Namur", race_date: "2027-03-07" }];
    expect(buildAiBrief(input).rules.value).not.toContain("Ravitaillement");
  });
});
