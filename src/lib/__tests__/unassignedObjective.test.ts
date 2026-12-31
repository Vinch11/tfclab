import { describe, expect, it } from "vitest";
import { declaredObjective, NO_OBJECTIVE_OPTION, NO_OBJECTIVE_LABEL } from "@/lib/declaredObjective";
import { defaultAthlete, getObjectifLabel } from "@/types/athlete";
import { unassignedObjectiveFacts } from "@/lib/unassignedObjectiveProfile";
import { buildProfileCompleteness } from "@/lib/diagnostic/profileCompleteness";
import { buildDashboardAnalysis } from "@/lib/diagnostic/dashboardAnalysis";
import { briefLimiters } from "@/lib/aiBrief/briefLimiters";
import { buildAiBrief, renderAiBriefMarkdown } from "@/lib/aiBrief/aiBrief";
import { readBetaDossierContext } from "@/lib/diagnostic/betaDossierContext";
import { buildBetaProjection, betaBriefMarkdown } from "@/lib/beta/betaProjection";
import { buildUnassignedObjectiveEdition } from "@/lib/reportKit/unassignedObjectiveEdition";
import type { DbAthlete, DbSnapshot } from "@/hooks/useCloudData";

const athlete = { id: "synthetic-unassigned", name: "Profil fictif", goal: null, active_snapshot_id: "s1", birth_date: "1980-01-01", refs: {}, sex: "M" } as DbAthlete;
const active = { id: "s1", athlete_id: athlete.id, date: "2026-12-01", source: "manual", objectif: "IM", ftp: 230, vma: 15, weight_kg: 77, fc_max: 181, pmax_5s: 850, p30s_w: 430, map5min_w: 290, css: 100 } as DbSnapshot;
const snapshots = [{ ...active, athlete_id: "other", ftp: 900 }, { ...active, id: "s2", date: "2026-12-15", ftp: 260 }, active];
const storage = { getItem: () => null };
const inputs = { athlete, snapshots, tests: [], checkins: [], isRunningOnly: false, raceRecordsForVlamax: null, runDurabilityProxy: null };

describe("Objectif réellement non renseigné", () => {
  it.each([null, undefined, "", " ", NO_OBJECTIVE_OPTION])("n'invente aucun objectif (%s)", value => {
    expect(declaredObjective(value)).toBeNull();
    expect(getObjectifLabel(value as string)).toBe(NO_OBJECTIVE_LABEL);
  });
  it("conserve tous les objectifs déclarés, y compris les alias historiques", () => {
    for (const goal of ["IM", "703", "IM70.3", "Marathon", "Course"]) expect(declaredObjective(goal)).toBe(goal);
    expect(defaultAthlete.objectif).toBeNull();
  });
  it("garde le même bilan actif, malgré une ancienne course, et suspend les cibles", () => {
    const d = buildDashboardAnalysis(inputs);
    expect(d.effectiveCloudSnapshot).toBe(active);
    expect(d.dashDiagnostic).toBeNull();
    expect(d.profileInput).toBeNull();
    expect(d.targetRaceDurationMin).toBeNull();
    expect(d.vlamaxEffectif.value).toBeNull();
    expect(briefLimiters(inputs, storage)).toEqual({ limiters: [] });
    const completeness = buildProfileCompleteness(athlete, snapshots, [], "2026-12-31");
    expect(completeness.fiche).toContain("objectif");
    expect(completeness.noBilan).toBe(false);
    expect(completeness.checklist.items.some(i => i.key.startsWith("durability-"))).toBe(false);
    expect(unassignedObjectiveFacts(d.effectiveCloudSnapshot)).toEqual(expect.arrayContaining([
      expect.objectContaining({ key: "ftp", value: 230 }), expect.objectContaining({ key: "vma", value: 15 }),
    ]));
    expect(active.objectif).toBe("IM"); // Historical record isn't rewritten.
  });
  it("le Brief et les deux rapports conservent les repères sans cible ni prescription; Bêta garde le même bilan", () => {
    const d = buildDashboardAnalysis(inputs);
    const brief = buildAiBrief({ athleteName: athlete.name, athlete, refs: d.effectiveRefs, snapshot: active, raceGoals: [], limiters: [{ metric: "FTP", status: "limiting", value: 230, target: 280 }], raceAthlete: null, today: "2026-12-31" });
    expect(brief.objectiveMissing).toBe(true);
    expect(brief.zones).toEqual([]);
    expect(brief.raceTargets).toEqual([]);
    expect(brief.limiters.value).toBeNull();
    const md = renderAiBriefMarkdown(brief);
    expect(md).toContain(NO_OBJECTIVE_LABEL);
    expect(md).toContain("230 W");
    expect(md).toContain("ne pas générer de plan ni écrire dans Nolio");
    expect(md).not.toContain("Ironman");
    const context = readBetaDossierContext(athlete, snapshots, [], [], storage)!;
    expect(context.snapshot).toBe(active);
    expect(context.stableHierarchy).toEqual([]);
    const p = buildBetaProjection(context.snapshot, { ...context, today: "2026-12-31" });
    expect(p.hierarchy.filter(r => r.kind === "stable")).toEqual([]);
    expect(p.readings[0].reading.gIndex.native.comparison.relation).toBe("non_evalue");
    expect(betaBriefMarkdown(md, p, athlete.name)).toContain(md);
    for (const audience of ["coach", "athlete"] as const) {
      const stable = buildUnassignedObjectiveEdition({ name: athlete.name, snapshot: active, audience });
      const beta = buildUnassignedObjectiveEdition({ name: athlete.name, snapshot: active, audience, betaProjection: p });
      for (const html of [stable, beta]) {
        expect(html).toContain(NO_OBJECTIVE_LABEL);
        expect(html).toContain("230 W");
      }
      expect(stable).not.toContain("Ironman");
      expect(beta).toContain("G-Index");
    }
  });
  it("ne substitue pas silencieusement une course datée à l’objectif du profil", () => {
    const b = buildAiBrief({ athleteName: athlete.name, athlete, refs: buildDashboardAnalysis(inputs).effectiveRefs, snapshot: active, raceGoals: [{race_type:"Marathon",race_name:"Course déclarée fictive",race_date:"2027-04-04"}], limiters: [], raceAthlete: null, today: "2026-12-31" });
    expect(b.objectiveMissing).toBe(true);
    expect(b.raceKind).toBeNull();
    expect(renderAiBriefMarkdown(b)).toContain("Course déclarée fictive");
  });
  it.each(["IM", "703", "Marathon"])("garde la lecture existante d'un objectif explicite : %s", goal => {
    const d=buildDashboardAnalysis({...inputs, athlete:{...athlete, goal}});
    expect(d.dashDiagnostic).not.toBeNull();
    expect(d.profileInput).not.toBeNull();
  });
});
