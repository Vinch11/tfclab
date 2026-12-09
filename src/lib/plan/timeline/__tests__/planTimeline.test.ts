import { describe, it, expect } from "vitest";
import { buildPlanTimeline, classifySession } from "../planTimeline";
import type { ParsedPlan, ParsedSession } from "@/lib/aiPlanParser";

const s = (p: Partial<ParsedSession>): ParsedSession => ({ weekNumber: 1, weekTheme: "", phase: "Base", dayName: "Lundi", dayIndex: 0, sport: "run", title: "", details: "", isRest: false, ...p });

describe("planTimeline", () => {
  it("classe par zones avant le texte", () => {
    expect(classifySession(s({ zones: ["Z5"], title: "Footing" }))).toBe("severe");
    expect(classifySession(s({ title: "Seuil 3x10" }))).toBe("heavy");
    expect(classifySession(s({ title: "???" }))).toBe("unclassified");
    // Notations courantes des plans de course : EF, AS42, AS21.
    expect(classifySession(s({ title: "EF 60 min" }))).toBe("moderate");
    expect(classifySession(s({ title: "3x10min AS42 70min" }))).toBe("heavy");
    expect(classifySession(s({ title: "2x15min AS21" }))).toBe("heavy");
    expect(classifySession(s({ title: "Reef run" }))).toBe("unclassified");
  });
  it("n'invente pas de durée et détecte une semaine allégée de -25 %", () => {
    const wk = (n: number, d: number) => ({ weekNumber: n, theme: "", phase: "Build", sessions: [s({ title: "Endurance", durationMin: d })] });
    const plan = { title: "t", phases: [], totalWeeks: 4, weeks: [wk(1, 600), wk(2, 600), wk(3, 600), wk(4, 400)] } as unknown as ParsedPlan;
    const t = buildPlanTimeline(plan);
    expect(t[3].isRecovery).toBe(true);
    expect(t[0].isRecovery).toBe(false);
    const empty = buildPlanTimeline({ ...plan, weeks: [{ weekNumber: 1, theme: "", phase: "B", sessions: [s({ title: "Seuil" })] }] } as ParsedPlan);
    expect(empty[0].volumeMin).toBeNull();
  });
  it('uses delivered endurance rather than stale totals and rejects phantom race markers',()=>{
    const plan={title:'t',phases:[],totalWeeks:1,weeks:[{weekNumber:1,theme:'Late-race specifics',phase:'Peak',computedVolumeMin:660,sessions:[s({title:'Simulation course IM',durationMin:595}),s({sport:'strength',durationMin:65})]}]} as unknown as ParsedPlan;
    expect(buildPlanTimeline(plan)[0].volumeMin).toBe(595);
    expect(buildPlanTimeline(plan)[0].isRace).toBe(false);
  });
});
