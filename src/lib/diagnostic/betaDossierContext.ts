/** Read-only adapter at the stable diagnostic boundary. Beta readers do not fetch or invoke engines. */
import type { DbAthlete, DbSnapshot, DbTest, DbCheckin } from "@/hooks/useCloudData";
import { briefLimiters } from "@/lib/aiBrief/briefLimiters";
import { pickReferenceSnapshot } from "@/lib/referenceSnapshot";
import { calculateAge } from "@/lib/ageAdjustment";
import { HOLD_PROTOCOL } from "@/lib/diagnostic/fieldHold";
import { durabilityProtocol } from "@/lib/diagnostic/durabilityDay";
import { comparisonGoals, performanceGoalKey } from "@/lib/coachingCompass/performanceComparison";
import { readExplicitAmbitionLevel } from "@/types/ambitionLevel";

/** Canonical reference ranks are the structured Brief diagnostic, with the committed coach order/exclusions.
 * Manual free-text overrides remain authoritative in the stable Brief; no experimental rank modifies them.
 * Every beta surface receives the same raw, athlete-scoped snapshot and same scope for the stable reader.
 */
export function readBetaDossierContext(athlete: DbAthlete | null | undefined, snapshots: DbSnapshot[],
  tests: DbTest[], checkins: DbCheckin[], storage: Pick<Storage, "getItem">) {
  if (!athlete) return null;
  const scoped = {
    athlete,
    snapshots: snapshots.filter(s => s.athlete_id === athlete.id),
    tests: tests.filter(t => t.athlete_id === athlete.id),
    checkins: checkins.filter(c => c.athlete_id === athlete.id),
  };
  const { limiters } = briefLimiters(scoped, storage);
  // The actual Brief ranks all entries returned by briefLimiters, including the
  // "acceptable" (sous-optimal) status. Dropping those rows silently changes its order.
  const ranked=limiters;
  // The stable reader retains its existing default. Beta must not treat a default as declared evidence.
  const refs = athlete.refs;
  const declaredAmbition = refs && typeof refs === "object" && !Array.isArray(refs) ? refs.ambition : null;
  const ambition=readExplicitAmbitionLevel(declaredAmbition);
  // No default objective or ambition, and no search through other profile keys.
  const performanceGoal=athlete.goal?.trim()&&ambition?comparisonGoals(refs)[performanceGoalKey(athlete.goal,ambition)]:undefined;
  return {
    performanceGoal,
    athleteId: athlete.id, athleteName: athlete.name, goal: athlete.goal,
    profileCss: refs && typeof refs === "object" && !Array.isArray(refs) && typeof refs.css === "number" ? refs.css : null,
    ambition: ambition ?? "", age: calculateAge(athlete.birth_date),
    snapshot: pickReferenceSnapshot(scoped.snapshots, athlete.id, athlete.active_snapshot_id),
    // Existing athlete-scoped records; no extra fetch or automatic historical profiling.
    comparisonSnapshots: scoped.snapshots,
    holdTests: scoped.tests.filter(t=>t.type===HOLD_PROTOCOL),
    durabilityTests: scoped.tests.filter(t=>t.type===durabilityProtocol),
    archiveTests: scoped.tests.filter(t=>t.type==="TTE"||t.type==="VLAMAX"),
    stableHierarchy: ranked.map(l=>l.metric),
    stableLimiterDetails: ranked.map(({metric,value,target,note,status})=>({metric,value,target,note,status})),
  };
}
export type BetaDossierContext = NonNullable<ReturnType<typeof readBetaDossierContext>>;
