import { describe, it, expect } from "vitest";
import type { ParsedPlan, ParsedSession } from "@/lib/aiPlanParser";
import type { TemplateContent, TemplateSession } from "@/lib/nolioPlan/templateToPlan";
import { makeSheet, monday, readSheetSource, when } from "../model";
import { coachPdf, sheetFilename } from "../pdf";

const options = { name: "Élise Test", from: 1, to: 52, focus: "run", start: "2026-12-28", note: "" };
const session = (patch: Partial<TemplateSession> = {}): TemplateSession => ({
  week: 1,
  day: 7,
  name: "Endurance",
  sport: "run",
  kind: "training",
  sportName: null,
  description: "Rester en aisance.",
  durationSec: 3600,
  distanceKm: null,
  rpe: null,
  goalType: null,
  ...patch,
});
const template = (sessions: TemplateSession[], nbWeeks = 1): TemplateContent => ({
  id: "pfr_fixture",
  name: "Cycle de préparation",
  description: "",
  nbWeeks,
  sessions,
  cycles: [],
  notes: [],
});
const read = (t: TemplateContent) => readSheetSource({ template: t, stepsMissing: 0 });
const ai = (partial: Partial<ParsedSession>): ParsedPlan => ({
  title: "Bloc",
  phases: [],
  totalWeeks: 1,
  weeks: [
    {
      weekNumber: 1,
      theme: "Base",
      phase: "Base",
      sessions: [
        {
          weekNumber: 1,
          dayName: "Mardi",
          dayIndex: 1,
          weekTheme: "Base",
          phase: "Base",
          sport: "Course",
          durationMin: 45,
          isRest: false,
          title: "Endurance",
          details: "Rester en aisance.",
          ...partial,
        },
      ],
    },
  ],
});

describe("Fiche coach", () => {
  it("uses the week-one Monday even for a shorter period, across years and DST", () => {
    expect(monday("2027-01-03")).toBe(false);
    expect(monday("2027-02-29")).toBe(false);
    const t = template([session(), session({ week: 13, day: 7 }), session({ week: 14, day: 1 })]);
    const s = makeSheet(read(t), { ...options, from: 13 });
    expect(s.training.map((e) => e.date)).toEqual(["2027-03-28", "2027-03-29"]);
    expect(s.weeks[0].start).toBe("2027-03-22");
    expect(s.weeks).toHaveLength(2);
  });
  it("counts transitions and strength in the total, keeps races out, never adds time from prose", () => {
    const s = makeSheet(
      read(
        template([
          session({ name: "Vélo", sport: "bike", durationSec: 14400 }),
          session({ name: "Transition", durationSec: 1800 }),
          session({ sport: "strength", durationSec: 1200 }),
          session({ day: 3, durationSec: null, description: "Après les 90 min du dimanche…" }),
          session({ day: 1, kind: "competition", durationSec: 12000, goalType: "b" }),
        ]),
      ),
      options,
    );
    expect(s.weeks[0]).toMatchObject({ total: 290, volume: 30, longest: 30, partial: true, missing: 1 });
    expect(s.races).toHaveLength(1);
    expect(s.highlights.map((e) => e.title)).toEqual(["Endurance", "Vélo", "Transition"]);
  });
  it("retains each target's actual metric, skips rests and does not invent a second speed grid", () => {
    const part = { metric: "VITESSECRITIQUERUNNING", lo: 77, hi: 81, sec: 1200, m: 0, rest: false };
    const t = template([session({ parts: [part, { ...part, rest: true, metric: "VMA" }] })]);
    const s = makeSheet(read(t), options);
    expect(s.targets[0].targets).toEqual(["77–81 % VC"]);
    expect(t.sessions[0].parts).toHaveLength(2);
  });
  it.each([
    ["Trail", "trail"],
    ["Vélo", "bike"],
    ["Course à pied", "run"],
    ["Natation", "swim"],
    ["PPG", "strength"],
  ])("respects %s without needing a template or date", (sport, focus) => {
    const plan = ai({ sport, zones: ["Z2"] });
    const s = makeSheet(readSheetSource({ plan, origin: "Plan IA" }), { ...options, start: "", focus });
    expect(when(s.long)).toBe("S1 mar");
    expect(s.peak.volume).toBe(45);
    expect(s.targets[0].targets).toEqual(["Z2"]);
    const doc = coachPdf(s);
    expect(doc.getNumberOfPages()).toBe(3);
    expect(doc.output("arraybuffer").byteLength).toBeGreaterThan(3000);
  });
  it("does not reassign conflicting archived days or hide review warnings", () => {
    const s = makeSheet(readSheetSource({ plan: ai({ dayName: "Jeudi" }), origin: "DET" }), options);
    expect(s.long.date).toBe("");
    expect(s.review).toBe(true);
    expect(sheetFilename(s)).toMatch(/^TFCL_Fiche_coach_Elise_Test_/);
  });
  it("does not change volume or remove races when the coach changes the printed sessions", () => {
    const s = makeSheet(read(template([session(), session({ day: 2, kind: "competition" })])), {
      ...options,
      selectedKeys: new Set(),
    });
    expect(s.highlights).toHaveLength(1);
    expect(s.highlights[0].race).toBe(true);
    expect(s.peak.volume).toBe(60);
  });
  it("paginates long plans, preserves the last week and refuses a blank PDF", () => {
    const s = makeSheet(
      read(template(Array.from({ length: 34 }, (_, i) => session({ week: i + 1, name: "Séance " + (i + 1) })))),
      options,
    );
    expect(s.highlights.at(-1)?.title).toBe("Séance 34");
    expect(coachPdf(s).getNumberOfPages()).toBe(7);
    expect(() => coachPdf(makeSheet(read(template([])), options))).toThrow(/Aucune séance/);
  });
});
