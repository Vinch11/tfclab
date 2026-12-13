import { describe, it, expect } from "vitest";
import { validatePlan } from "../planValidator";
import type { ParsedPlan, ParsedWeek, ParsedSession } from "@/lib/aiPlanParser";

function makeSession(overrides: Partial<ParsedSession> = {}): ParsedSession {
  return {
    weekNumber: 1,
    weekTheme: "Chantier",
    phase: "build",
    dayName: "Lundi",
    dayIndex: 0,
    sport: "Course",
    title: "Séance",
    details: "",
    isRest: false,
    ...overrides,
  };
}

function makeWeek(weekNumber: number, sessions: Partial<ParsedSession>[]): ParsedWeek {
  return {
    weekNumber,
    theme: `Semaine ${weekNumber}`,
    phase: "build",
    sessions: sessions.map((s, i) => makeSession({
      weekNumber,
      dayIndex: i,
      dayName: ["Lundi", "Mardi", "Mercredi", "Jeudi", "Vendredi"][i % 5],
      ...s,
    })),
  };
}

function makePlan(weeks: ParsedWeek[]): ParsedPlan {
  return { title: "Plan TFCL™ — Marathon — 5 semaines", phases: [], weeks, totalWeeks: weeks.length };
}

describe("Origine des séances clés en Markdown", () => {
  it("reconnaît les préfixes autonomes sans catalogId structuré", () => {
    const sessions = [
      { title: "BILLAT_30_30", details: "6x(30/30 VMA)" },
      { title: "NORWEGIAN_4x13", details: "Double seuil norvégien" },
      { title: "HEAT_ACCLIMATION_60", details: "Séance chaleur" },
      { title: "FATMAX_Z1_90", details: "Endurance fondamentale lipidique" },
    ].map(s => ({ ...s, isKeySession: true }));
    const result = validatePlan(makePlan([makeWeek(1, sessions)]));
    expect(result.catalogStats).toMatchObject({ uniqueCatalogIds: 4, catalogSessions: 4, untaggedSessions: 0 });
  });

  it("distingue sur mesure, fiche et origine inconnue, même pour deux balises consécutives", () => {
    const sessions = [
      { title: "BILLAT_30_30", details: "6x(30/30 VMA)" },
      { title: "Fractionné maison", details: "8x400m allure 10K, récup 1min" },
      { title: "[Custom] Seuil", details: "3×10min Z4 r=2min" },
      { title: "[Custom] VMA", details: "8x400m Z5 r=90s" },
    ];
    const result = validatePlan(makePlan([makeWeek(1, sessions)]));
    expect(result.catalogStats).toEqual({ uniqueCatalogIds: 1, catalogSessions: 1, untaggedSessions: 1, customSessions: 2, totalKeySessions: 4 });
    expect(result.issues.some(i => i.rule.includes("catalog_ratio"))).toBe(false);
  });
});
