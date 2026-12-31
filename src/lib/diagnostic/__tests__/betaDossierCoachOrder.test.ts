import { describe, expect, it } from "vitest";
import { readBetaDossierContext } from "../betaDossierContext";
import { briefLimiters } from "@/lib/aiBrief/briefLimiters";
import { writeCommittedLimiterPolicy } from "@/lib/plan/coachLimiterPolicyStorage";
import type { DbAthlete, DbSnapshot } from "@/hooks/useCloudData";

// Synthetic inputs only. Real stable diagnostic and committed-policy readers, no backend.
const today = new Date().toISOString().slice(0, 10);
const athlete: DbAthlete = { coach_id: "fictif-coach", vo2max: null, is_hidden: false, created_at: today, id: "fictif-order", name: "Fictif", goal: "IM", refs: { ambition: "competitor" }, birth_date: "1985-01-01", sex: "M", active_snapshot_id: "bike" };
const snapshot = { id: "bike", athlete_id: athlete.id, date: today, source: "bike_track_day", weight_kg: 85, ftp: 150, map5min_w: 240, p30s_w: 670, p60s_w: 450, pmax_5s: 1050, vo2max: 35, vlamax: 0.8, vlamax_source: "test_labo", tte_observed_min: 20, vma: 13, pace_threshold_sec_per_km: 380 } as DbSnapshot;

describe("la bêta reprend le vrai ordre structuré du Brief", () => {
  it("respecte le reclassement et l'exclusion enregistrés par le coach", () => {
    const memory = new Map<string, string>();
    const storage = { getItem: (key: string) => memory.get(key) ?? null, setItem: (key: string, value: string) => { memory.set(key, value); } };
    const initial = readBetaDossierContext(athlete, [snapshot], [], [], storage)!;
    expect(initial.stableHierarchy.length).toBeGreaterThanOrEqual(2);
    const [excluded, ...remaining] = initial.stableHierarchy;
    const promoted = remaining[remaining.length - 1];
    expect(writeCommittedLimiterPolicy(storage, athlete.id, athlete.goal!, { limiterOrder: [promoted, ...remaining], excludedLimiterMetrics: [excluded] })).toBe(true);
    const before = JSON.stringify([...memory]);
    const context = readBetaDossierContext(athlete, [snapshot], [], [], storage)!;
    expect(context.stableHierarchy[0]).toBe(promoted);
    expect(context.stableHierarchy).not.toContain(excluded);
    const stable = briefLimiters({ athlete, snapshots: [snapshot], tests: [], checkins: [] }, storage);
    expect(context.stableHierarchy).toEqual(stable.limiters.filter(l => l.status === "limiting").map(l => l.metric));
    expect(context.stableLimiterDetails).toEqual(stable.limiters.filter(l=>l.status==="limiting").map(({metric,value,target,note})=>({metric,value,target,note})));
    expect(JSON.stringify([...memory])).toBe(before);
  });
});
