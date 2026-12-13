import type { AthleteDiagnostic } from '@/engines/diagnostic';

/** Read-only classification; never changes the diagnostic or plan priorities. */
export function diagnosticMetricPresentation(diagnostic: AthleteDiagnostic) {
  const informational = (metric: string) => /^(W['′](?:\s*\(kJ\))?|TTE|Durability|Durabilité|FatMax)$/i.test(metric);
  const scored = diagnostic.limiter.gapAnalysis
    .filter(g => g.prescriptionApplicable !== false && !informational(g.metric) && !/^(Economy|Économie)$/i.test(g.metric))
    .map(g => {
      if (g.metric !== 'VLamax') return g;
      const { optimal, min, max } = diagnostic.targets.vlamaxRange;
      return { ...g, target: optimal, targetRange: { min, max } };
    });
  const hasScore = scored.some(g => g.status !== "unknown" && g.value != null);
  return {
    scored,
    score: hasScore ? diagnostic.synthesis?.globalScore ?? null : null,
    references: diagnostic.limiter.gapAnalysis.filter(g => g.prescriptionApplicable === false || informational(g.metric) || /^(Economy|Économie)$/i.test(g.metric)),
    tte: diagnostic.effectifs.tte?.tte_min && diagnostic.effectifs.tte.tte_min > 0 ? diagnostic.effectifs.tte : null,
  };
}
