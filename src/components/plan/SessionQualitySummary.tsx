import type { PlanValidationResult } from "@/engines/plan/planValidator";

export function SessionQualitySummary({ result }: { result: Pick<PlanValidationResult, "summary" | "catalogStats" | "issues"> }) {
  const { summary, catalogStats: stats } = result;
  if (!summary.sessionsChecked) return null;
  const findings = result.issues.filter(issue => issue.rule === "session_prescription");
  return (
    <section className="space-y-2 border-t border-border pt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-1">
        <h4 className="text-sm font-semibold">Précision des séances</h4>
        <span className="text-sm font-semibold tabular-nums">{summary.sessionQualityScore}/100</span>
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Part des séances avec une durée ou une distance, une intensité indiquée et les récupérations nécessaires.
      </p>
      {findings.length > 0 && (
        <details className="text-xs">
          <summary className="cursor-pointer py-1 font-medium text-primary">Voir les consignes à préciser</summary>
          <ul className="mt-1 space-y-2">
            {findings.map(issue => (
              <li key={issue.week}>
                <span className="font-medium">Semaine {issue.week}</span>
                <p className="whitespace-pre-line leading-relaxed text-muted-foreground">{issue.detail}</p>
              </li>
            ))}
          </ul>
        </details>
      )}
      {stats.totalKeySessions > 0 && (
        <div className="space-y-1.5 pt-1">
          <h5 className="text-xs font-medium">Origine des séances clés</h5>
          <dl className="grid grid-cols-3 gap-1.5 text-center">
            {[
              ["Catalogue", stats.catalogSessions],
              ["Sur mesure", stats.customSessions],
              ["Non précisée", stats.untaggedSessions],
            ].map(([label, count]) => (
              <div key={label} className="flex flex-col-reverse rounded-lg bg-muted/50 px-1 py-2">
                <dt className="text-[11px] leading-tight text-muted-foreground">{label}</dt>
                <dd className="text-base font-semibold tabular-nums">{count}</dd>
              </div>
            ))}
          </dl>
          <p className="text-xs text-muted-foreground">L’origine des séances n’influence pas la note.</p>
        </div>
      )}
    </section>
  );
}
