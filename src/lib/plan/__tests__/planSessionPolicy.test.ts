import { describe, it, expect } from "vitest";
import { serializeCatalogForPrompt } from "@/lib/workoutCatalogBuilder";
import { getSystemPromptJSON } from "../../../../supabase/functions/ai-training-plan/systemPromptJSON";
import { getSystemPromptJSON as testSystemPrompt } from "../../../../supabase/functions/ai-training-plan-test/systemPromptJSON";
import { buildUserPrompt } from "../../../../supabase/functions/ai-training-plan/promptHelpers";
import { buildUserPrompt as testUserPrompt } from "../../../../supabase/functions/ai-training-plan-test/promptHelpers";
import { JSON_SESSION_POLICY, MARKDOWN_SESSION_POLICY } from "../../../../supabase/functions/_shared/planSessionPolicy";
import { repairCatalogueContractPlan, validateSessionCataloguePlan } from "../sessionCatalogueValidation";

const dump = serializeCatalogForPrompt([{
  id: "A_RUN_EASY_45_PRO", cat: "A", sport: "run", objectif: "Endurance",
  phase: ["build"], durationMin: [40, 50], canonicalDurationMin: 45, structure: "45min Z2",
}]);

describe("Brief, origine des séances et garde-fous du moteur IA", () => {
  for (const [label, system, build] of [
    ["production", getSystemPromptJSON, buildUserPrompt],
    ["test", testSystemPrompt, testUserPrompt],
  ] as const) {
    it(label + " autorise les séances clés sur mesure sous interdiction des sprints", () => {
      const config = {
        objective: "Semi-marathon", weeksAvailable: 12, weeklyHours: 6, ambition: "age_group",
        identifiedLimitersRaw: ["VMA"], prohibitions: ["Sprint Ban"],
      };
      const prompt = system(config) + build({}, config, null, true) + dump;
      expect(prompt).toContain(JSON_SESSION_POLICY);
      expect(prompt).toContain("custom=true, catalogId=null");
      expect(prompt).toContain("Sprint Ban");
      expect(prompt).toContain("Sprints, Pmax et travail neuromusculaire pur, même sur mesure");
      expect(prompt).toContain("NON-CROSS-SPORT");
      expect(prompt).toContain("RACE_SIM");
      expect(prompt).not.toMatch(/ratio catalogue|ratio cible.*catalogue|dernier recours \(cible|chaque séance clé .*doit correspondre à une entrée|séances estampillées .*Custom|uniquement les IDs du catalogue TFCL fourni/i);
    });
  }

  it("conserve l'identification des fiches et les consignes de dosage en Markdown", () => {
    expect(dump).toContain("A_RUN_EASY_45_PRO");
    expect(dump).toContain("Une occurrence = un protocole chiffré");
    expect(dump).toContain("y compris pour une séance clé");
    expect(MARKDOWN_SESSION_POLICY).toContain("[Custom]");
    expect(MARKDOWN_SESSION_POLICY).toContain("[ID: <CATALOG_ID>]");
    for (const p of [MARKDOWN_SESSION_POLICY, JSON_SESSION_POLICY]) {
      expect(p).toContain("Brief TFCL");
      expect(p).toContain("sans quota d'origine");
      expect(p).toContain("protocole TFCL validé");
      expect(p).toContain("exercices validés de la bibliothèque");
    }
  });

  it("conserve une semaine entièrement sur mesure à la réparation et au contrôle avant sauvegarde", () => {
    const plan = { weeks: [{ weekNumber: 1, phase: "build", sessions: [
      { day: "mardi", sport: "run", title: "Seuil", durationMin: 50, custom: true, catalogId: null,
        zones: ["Z2", "Z4"], details: "Warm-up: 15min Z2; Main: 3×7min Z4 r=2min; Cool-down: 10min Z1" },
      { day: "samedi", sport: "run", title: "Endurance", durationMin: 40, custom: true, catalogId: null,
        zones: ["Z2"], details: "40min Z2" },
    ] }] };
    const before = structuredClone(plan);
    expect(repairCatalogueContractPlan(plan, "Semi")).toEqual([]);
    expect(validateSessionCataloguePlan(plan, "Semi")).toEqual([]);
    expect(plan).toEqual(before);
  });
});
