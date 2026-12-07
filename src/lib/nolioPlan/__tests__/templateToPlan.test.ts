import { describe, expect, it } from "vitest";
import { bikeZoneFromText, readExternalPlanRef, templateStartDate, templateToParsedPlan, withExternalPlanRef, type TemplateContent } from "@/lib/nolioPlan/templateToPlan";
import { buildPlanTimeline } from "@/lib/plan/timeline/planTimeline";

const template: TemplateContent = {
  id: "pfr_test", name: "70.3 Tours · 3 semaines", description: "Plan de test", nbWeeks: 3,
  cycles: [
    { name: "Reprise", description: "Retrouver le volume", week: 1, day: 1, endWeek: 2, endDay: 7 },
    { name: "Affûtage", description: "", week: 3, day: 1, endWeek: 3, endDay: 7 },
  ],
  notes: [{ week: 2, day: 1, text: "Stage à Majorque" }],
  sessions: [
    { week: 1, day: 2, kind: "training", name: "Appuis et économie de nage", sport: "swim", sportName: "Natation", description: "10 × 100 m à 1:32/100 m.\n\nCette semaine · Reprendre le vélo. Garde une conversation facile.", durationSec: 2100, distanceKm: 1.65, rpe: 3, goalType: null },
    { week: 1, day: 2, kind: "training", name: "Reprise et cadence", sport: "bike", sportName: "Vélo - Home Trainer", description: "Endurance souple à 58–69 % FTP.", durationSec: 2100, distanceKm: null, rpe: 3, goalType: null },
    { week: 2, day: 6, kind: "training", name: "Répétition de Tours", sport: "bike", sportName: "Vélo - Route", description: "2 × 35 min à 78–80 % FTP, puis 4 × 3 min à 102–108 % FTP.", durationSec: 12000, distanceKm: null, rpe: 7, goalType: null },
    { week: 2, day: 3, kind: "training", name: "Force et stabilité", sport: "strength", sportName: "Renforcement musculaire", description: "Fente arrière 6/jambe.", durationSec: 1200, distanceKm: null, rpe: 4, goalType: null },
    { week: 3, day: 7, kind: "competition", name: "IRONMAN 70.3 Tours", sport: "other", sportName: "Triathlon", description: "Objectif qualification.", durationSec: null, distanceKm: 113, rpe: null, goalType: "a" },
  ],
};

describe("Modèle de plan Nolio → plan TFCL", () => {
  const plan = templateToParsedPlan(template);

  it("reprend les phases (cycles Nolio), les semaines et le titre", () => {
    expect(plan.title).toBe("70.3 Tours · 3 semaines");
    expect(plan.totalWeeks).toBe(3);
    expect(plan.phases).toEqual([{ name: "Reprise", weeks: "1-2", objective: "Retrouver le volume" }, { name: "Affûtage", weeks: "3" }]);
    expect(plan.weeks.map(w => w.phase)).toEqual(["Reprise", "Reprise", "Affûtage"]);
  });

  it("extrait le thème et la consigne de la semaine sans les laisser dans la séance", () => {
    const w1 = plan.weeks[0];
    expect(w1.theme).toBe("Reprendre le vélo");
    expect(w1.coachNotes).toBe("Garde une conversation facile.");
    expect(w1.sessions[0]).toMatchObject({ dayName: "Mardi", dayIndex: 1, sport: "Natation", title: "Appuis et économie de nage", details: "10 × 100 m à 1:32/100 m.", durationMin: 35 });
    expect(plan.weeks[1].coachNotes).toBe("Stage à Majorque");
  });

  it("garde le texte des séances, sans inventer de durée pour la course", () => {
    const race = plan.weeks[2].sessions[0];
    expect(race.title).toBe("🏁 IRONMAN 70.3 Tours");
    expect(race.durationMin).toBeUndefined();
    expect(race.details).toContain("Distance : 113 km");
    expect(plan.weeks[0].computedVolumeStr).toBe("1h10");
  });

  it("place les séances vélo sur la grille TFCL depuis leur % FTP, pour la ligne du temps", () => {
    expect(bikeZoneFromText("Endurance souple à 58–69 % FTP.")).toBe("Z2");
    expect(bikeZoneFromText("2 × 35 min à 78–80 % FTP")).toBe("Z3");
    expect(bikeZoneFromText("4 × 3 min à 102–108 % FTP")).toBe("Z6");
    expect(bikeZoneFromText("Sortie facile")).toBeNull();
    const timeline = buildPlanTimeline(plan);
    expect(timeline[1].domains.severe).toBe(200);
    expect(timeline[2].isRace).toBe(true);
  });

  it("cale la semaine 1 sur la date de la course A", () => {
    expect(templateStartDate(template, "2027-06-06")).toEqual({ start: "2027-05-17", consistent: true });
    expect(templateStartDate(template, "2027-06-05")?.consistent).toBe(false);
    expect(templateStartDate(template, null)).toBeNull();
  });

  it("range le choix du coach dans la fiche sans toucher au reste", () => {
    const refs = withExternalPlanRef({ ambition: "competitor" }, { template: "pfr_abc", startDate: "2026-12-21", name: "Plan" });
    expect(refs.ambition).toBe("competitor");
    expect(readExternalPlanRef(refs)).toEqual({ template: "pfr_abc", startDate: "2026-12-21", name: "Plan" });
    expect(readExternalPlanRef({ externalPlan: { template: "x" } })).toBeNull();
    expect(withExternalPlanRef(refs, null).externalPlan).toBeUndefined();
  });
});
