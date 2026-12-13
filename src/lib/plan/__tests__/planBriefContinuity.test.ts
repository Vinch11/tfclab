import { describe, expect, it } from "vitest";
import { readPlanBrief, planBriefPrompt, withPlanBrief } from "@/lib/aiBrief/planBrief";
import type { BriefCriticalSpeed } from "@/lib/aiBrief/aiBrief";
import { buildWindowRegenConfig } from "@/engines/plan/planWindowRegen";
import { buildWeeklySlotLayout } from "@/engines/plan/weeklySlotLayout";
import { computeWeeklySessionQuota } from "@/engines/plan/sessionSizingMatrix";
import type { PlanConfig } from "@/hooks/useAITrainingPlan";
import { parseAthleteConstraints } from "../constraintRules";
import { prepareGenerationContracts } from "../prepareGenerationContracts";
import { coachReviewIssues } from "../coachReviewChecks";
import { repairTracesToValidationIssues, windowRepairIssues } from "../qa/finalValidation";
import { plannedWeekHistory, windowCalendarPrompt } from "../../../../supabase/functions/_shared/planWindowContext";
import { raceProtectionForDay, raceProtectionPrompt, protectedRaceWeekType } from "../../../../supabase/functions/_shared/raceCalendarProtection";
import { buildUserPrompt } from "../../../../supabase/functions/ai-training-plan/promptHelpers";
import { buildUserPrompt as buildTestPrompt } from "../../../../supabase/functions/ai-training-plan-test/promptHelpers";

const start = "2027-01-04";
const base: PlanConfig = {
  objective: "Semi-marathon", weeksAvailable: 12, weeklyHours: 6, planStartDate: start,
  ambition: "age_group", maxSessionsPerDay: 1, identifiedLimitersRaw: ["VMA", "TTE"],
  raceGoals: [
    { objective: "10 km", raceDate: "2027-02-21", priority: "B", targetTimeMinutes: 42 },
    { objective: "Semi-marathon", raceDate: "2027-03-28", priority: "A", targetTimeMinutes: 90 },
  ],
};
const currentPlan = { title: "Test", totalWeeks: 12, phases: [], weeks: [] };
const nolio = { athlete: "usr_example", text: "Trois semaines de reprise", from: "2026-10-01", to: "2026-12-10", readAt: "2026-12-11" };
const refs = { aiBrief: { nolio, fields: { fixed_slots: "mardi 18:30 piste (séances en mètres)", rest_days: "lundi et jeudi",
  vma: "champ libre non validé", unknown: "hors périmètre" }, notes: "Renforcement au studio" } };

describe("Brief du coach dans la génération IA", () => {
  it("utilise la situation choisie, sans identifiant Nolio ni surcharge des tests", () => {
    expect(readPlanBrief(null)).toBeNull();
    expect(readPlanBrief({ aiBrief: { nolio: { ...nolio, athlete: "" } } })).toBeNull();
    const b = readPlanBrief(refs)!;
    const prompt = planBriefPrompt(withPlanBrief(base, b, null));
    expect(prompt).toContain("2026-10-01 → 2026-12-10");
    expect(prompt).toContain(nolio.text);
    expect(prompt).not.toMatch(/usr_example|champ libre non validé|hors périmètre/);
    const coach = readPlanBrief({ aiBrief: { ...refs.aiBrief, texts: { situation: "Reprise après coupure" } } });
    const text = planBriefPrompt(withPlanBrief(base, coach, null));
    expect(text).toContain("Reprise après coupure");
    expect(text).not.toContain(nolio.text);
    expect(planBriefPrompt(withPlanBrief(base, null, null))).not.toContain("studio");
    expect(base.constraints).toBeUndefined();
  });

  it("utilise la dernière hiérarchie, signale une estimation et respecte le mode express", () => {
    const cs: BriefCriticalSpeed = { ratioPct: 82.4, status: "estimate", usable: true, kmh: 13, date: null, pace: "", blocking: [], equivalences: [] };
    const config = withPlanBrief(base, null, cs);
    const prompt = planBriefPrompt({ ...config, identifiedLimitersRaw: ["TTE", "VMA"] });
    expect(prompt).toMatch(/1\. TTE .*2\. VMA/);
    expect(prompt).toContain("82.4 % (estimation)");
    expect(planBriefPrompt({ ...config, _expressFinisher: true })).not.toContain("82.4");
    expect(planBriefPrompt(withPlanBrief(base, null, { ...cs, usable: false }))).not.toContain("82.4");
  });

  it("réserve le repos, privilégie la piste et conserve les interdictions du formulaire", () => {
    const config = withPlanBrief({ ...base, constraints: "Pas de vélo mercredi" }, readPlanBrief(refs), null);
    expect(config.preferredRunDay).toBe("mardi");
    const { dayBans } = parseAthleteConstraints(config.constraints);
    expect(dayBans.map(b => b.day).sort()).toEqual(["jeudi", "lundi", "mercredi"]);
    const quota = computeWeeklySessionQuota("Semi-marathon", "age_group", 6, "load")!;
    const tuesday = (ban: boolean) => buildWeeklySlotLayout(quota.quota, quota.floors, "load", {
      preferredRunDay: config.preferredRunDay, dayBans: ban ? [...dayBans, { day: "mardi", sport: "any" }] : dayBans,
    }).days.find(d => d.dayName === "mardi")!;
    expect(tuesday(false).slots.some(s => s.sport === "run" && s.isKeySession)).toBe(true);
    expect(tuesday(true).slots).toHaveLength(0);
    expect(readPlanBrief({ aiBrief: { fields: { rest_days: "sauf lundi", fixed_slots: "pas de piste mardi" } } })).toMatchObject({ restDays: [], preferredRunDay: undefined });
  });

  it("préserve le Brief et la fréquence du formulaire sur un trail sans matrice de quotas", () => {
    const config = withPlanBrief({
      objective: "TRAIL MONTAGNE 60KM", weeksAvailable: 4, weeklyHours: 10,
      ambition: "elite", sessionsPerWeek: 6, strengthSessionsPerWeek: 1,
    }, readPlanBrief(refs), null);
    const prepared = prepareGenerationContracts({ vma: 16 }, config);
    expect(Object.keys(prepared.weeklyQuotas)).toHaveLength(0);
    expect(prepared.quotasByChunkText[0]).toContain(nolio.text);
    for (const build of [buildUserPrompt, buildTestPrompt]) {
      const prompt = build({}, { ...config, _weeklyQuotas: prepared.weeklyQuotas }, null, true);
      expect(prompt).toContain("EXACTEMENT 6 séances/semaine");
      expect(prompt).toContain("1 séance(s)/sem");
    }
  }, 30000);

  it("transmet le Brief dans chaque bloc du contrat réellement envoyé au serveur", () => {
    const config = withPlanBrief({ ...base, weeksAvailable: 8, maxSessionsPerDay: 2 }, readPlanBrief(refs), null);
    const contracts = prepareGenerationContracts({ vma: 16 }, config);
    expect(contracts.quotasByChunkText).toHaveLength(2);
    for (const prompt of contracts.quotasByChunkText) {
      expect(prompt).toContain(nolio.text);
      expect(prompt).toContain("un seul levier à la fois");
      expect(prompt).toContain("jamais deux semaines de suite");
    }
  }, 30000);
});

describe("Calendrier et charge des blocs", () => {
  it.each(["5 km", "10 km", "Semi-marathon", "Marathon", "Trail Mountain", "IRONMAN 70.3", "Ironman"])("%s · le bloc S5–S8 garde ses dates et la course B", objective => {
    const { config } = buildWindowRegenConfig({ fromWeek: 5, toWeek: 8, currentPlan, athleteData: {}, baseConfig: { ...base, objective } });
    const calendar = windowCalendarPrompt(config);
    expect(calendar).toContain("S1 locale · 2027-02-01 → 2027-02-07");
    expect(calendar).toContain("S4 locale · 2027-02-22 → 2027-02-28");
    expect(calendar).toContain("Course S3 locale · dimanche 2027-02-21 · B · 10 km · cible coach 42 min");
    expect(calendar).toContain("Hors bloc (après) · 2027-03-28");
    expect(calendar).not.toContain(start);
    expect(raceProtectionForDay(config, 3, "dimanche")?.stage).toBe("race");
  });

  it("garde une course C à sa date sans mini-affûtage et protège la récupération après", () => {
    const goal = { objective: "10 km", raceDate: "2027-02-21", priority: "C" as const };
    const cfg = { ...base, raceGoals: [goal] };
    expect(protectedRaceWeekType(cfg, 7, "load")).toBe("load");
    expect(raceProtectionForDay(cfg, 7, "samedi")).toBeUndefined();
    expect(raceProtectionForDay(cfg, 7, "dimanche")?.stage).toBe("race");
    expect(raceProtectionPrompt(cfg, 7)).toContain("sans affûtage");
    expect(raceProtectionForDay(cfg, 8, "lundi")?.restOnly).toBe(true);
    expect(protectedRaceWeekType(base, 7, "load")).toBe("race");
    expect(raceProtectionForDay(base, 7, "samedi")?.stage).toBe("taper");
  });

  it("ancre aussi les protections du second cycle et ne modifie pas le départ initial", () => {
    const { config } = buildWindowRegenConfig({ fromWeek: 7, toWeek: 10, currentPlan, athleteData: {}, baseConfig: base,
      cycle: { startWeek: 5, endWeek: 12, objective: "Semi-marathon" } });
    expect(config.globalWeekOffset).toBe(2);
    expect(windowCalendarPrompt(config)).toContain("Course S1 locale · dimanche 2027-02-21");
    expect(raceProtectionForDay(config, 1, "dimanche")?.stage).toBe("race");
    expect(base.planStartDate).toBe(start);
    expect(windowCalendarPrompt({ ...base, planStartDate: "2027-02-30" })).not.toContain("Course S");
  });

  it.each([buildUserPrompt, buildTestPrompt])("évite le double calendrier, les quotas concurrents et le tableau Markdown en JSON · %#", build => {
    const config = { ...base, _weeklyQuotas: { 1: {} }, weeksAvailable: 4, objective: "Ironman", ambition: "elite", globalWeekOffset: 4 };
    const json = build({}, config, null, true);
    expect(json).toContain("Maximum journalier, jamais un minimum");
    expect(json).not.toMatch(/Génère le plan COMPLET|DOUBLES\/TRIPLES SÉANCES|Ce tableau DOIT apparaître|Le plan commence le|14-20 lignes|UNE SEULE séance est une ERREUR GRAVE/);
    expect(build({}, config)).toContain("Génère le plan COMPLET");
  });

  it("compte les minutes d’endurance, le maximum par sport et la dose des séances clés, sans recopier les notes", () => {
    const key = { sport: "run", title: "Seuil", durationMin: 70, details: "Main: 4 × 8 min Z4a. Note privée.", isKeySession: true, dayName: "Mardi", zones: ["Z4a"], catalogId: "RUN_THR" };
    const sessions = [key, { sport: "Vélo", title: "Endurance", durationMin: 90 }, { sport: "strength", title: "Force", durationMin: 30 }];
    const history = plannedWeekHistory([{ weekNumber: 4, sessions }]);
    expect(history).toContain("S4 · endurance 160 min");
    expect(history).toContain("vélo 90 min");
    expect(history).toContain("mardi course RUN_THR 70 min 4 × 8 min Z4a");
    expect(history).not.toContain("privée");
    expect(plannedWeekHistory([{ weekNumber: 2, sessions: [{ ...key, durationMin: undefined }] }])).toContain("inconnue");
  });

  it("signale deux qualités dimanche/lundi même si une nage s'intercale et respecte les semaines manquantes", () => {
    const run = { sport: "run", title: "Seuil", durationMin: 65, details: "Main: 4x8 min seuil" };
    const weeks = [
      { weekNumber: 4, sessions: [{ ...run, dayIndex: 6 }, { ...run, sport: "swim", dayIndex: 6 }] },
      { weekNumber: 5, sessions: [{ ...run, dayIndex: 0 }] },
    ];
    const findings = () => coachReviewIssues({ weeks }).filter(i => i.rule === "review_back_to_back_intensity");
    expect(findings()[0]?.message).toContain("S4 dimanche et S5 lundi");
    weeks[1].weekNumber = 6;
    expect(findings()).toHaveLength(0);
  });

  it("conserve les conflits non recalculables du second bloc, sans dupliquer les contrôles structurels", () => {
    const issues = repairTracesToValidationIssues(["[warning] reconcile_conflict W2 floor"]);
    const saved = windowRepairIssues([...issues, { rule: "week_duplicate_unresolved", severity: "warning", message: "à recalculer" }], 5, 8);
    expect(saved).toHaveLength(1);
    expect(saved[0].message).toContain("Bloc S5–S8");
  });
});
