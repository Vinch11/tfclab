/**
 * Limiteurs classés du diagnostic TFCL, tels que le Brief IA les transmet (même diagnostic
 * que le plan IA, ordre et exclusions validés par le coach s'il y en a). Partagé par le
 * Brief IA et la vue d'ensemble du plan Nolio : les deux montrent la même liste.
 */
import { computeDiagnostic } from "@/engines/diagnostic";
import { resolveSprintPolicy, type SprintPolicy } from "@/engines/plan/planConfigBuilder";
import { buildAthleteDiagnosticInput, type AthleteDiagnosticSources } from "@/lib/diagnostic/athleteDiagnosticInput";
import { rankPrescriptionGaps, resolveCoachLimiterOrder } from "@/lib/limiterPrescription";
import { readCommittedLimiterPolicy } from "@/lib/plan/coachLimiterPolicyStorage";
import { getAthleteAmbition } from "@/types/ambitionLevel";
import type { BriefLimiter } from "@/lib/aiBrief/aiBrief";

export function briefLimiters(
  src: Pick<AthleteDiagnosticSources, "athlete" | "snapshots" | "tests" | "checkins">,
  storage: Pick<Storage, "getItem">,
): { limiters: BriefLimiter[]; sprintPolicy?: SprintPolicy } {
  const athlete = src.athlete;
  if (!athlete) return { limiters: [] };
  try {
    const objective = athlete.goal || "IM";
    const diagnostic = computeDiagnostic(buildAthleteDiagnosticInput({ ...src, objective, ambition: getAthleteAmbition(athlete) }));
    const allGaps = diagnostic?.limiter?.gapAnalysis ?? [];
    const gaps = rankPrescriptionGaps(allGaps, objective);
    // Même règle que les interdictions du plan IA (ambition saisie : le brief ne connaît pas le déclassement du formulaire).
    const { policy: sprint } = resolveSprintPolicy(allGaps, objective, getAthleteAmbition(athlete), diagnostic?.effectifs?.vlamax?.value ?? null);
    const policy = readCommittedLimiterPolicy(storage, athlete.id, objective);
    const order = resolveCoachLimiterOrder(gaps.map(g => g.metric), { order: policy?.limiterOrder, excluded: policy?.excludedLimiterMetrics });
    return {
      sprintPolicy: sprint,
      limiters: order.map(metric => gaps.find(g => g.metric === metric)).filter(Boolean).map(g => ({
        metric: g!.metric, status: g!.status, value: g!.value, target: g!.target, note: g!.fieldEstimateNote ?? null,
      })),
    };
  } catch {
    return { limiters: [] };
  }
}
