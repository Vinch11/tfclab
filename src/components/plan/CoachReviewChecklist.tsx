/**
 * Revue coach — liste complète, semaine par semaine, des points de structure à
 * vérifier avant d'envoyer le plan (`coachReviewChecks`). Recalculée sur le plan
 * affiché ; un clic ouvre la semaine concernée. Ne modifie jamais le plan.
 */
import { useMemo } from "react";
import { CheckCircle2, ClipboardCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { coachReviewIssues, type CoachReviewRule, type ReviewPlanLike } from "@/lib/plan/coachReviewChecks";

const RULE_LABEL: Record<CoachReviewRule, string> = {
  review_back_to_back_intensity: "Enchaînement",
  review_recovery_long_session: "Décharge",
  review_duration_content_mismatch: "Durée",
  review_taper_abrupt_drop: "Affûtage",
  review_taper_no_race_pace: "Affûtage",
};

interface Props {
  plan: ReviewPlanLike;
  objective?: string | null;
  onOpenWeek?: (weekNumber: number) => void;
}

export function CoachReviewChecklist({ plan, objective, onOpenWeek }: Props) {
  const issues = useMemo(() => coachReviewIssues(plan, objective), [plan, objective]);
  if (!plan?.weeks?.length) return null;
  if (issues.length === 0) {
    return (
      <div className="flex items-center gap-2 rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-900">
        <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden />
        <span><strong>Revue coach :</strong> aucun point de structure à revoir (enchaînements, décharges, durées, affûtage).</span>
      </div>
    );
  }
  return (
    <section aria-label="Revue coach" className="rounded-md border border-amber-300 bg-amber-50/60 px-3 py-2 text-amber-950">
      <p className="flex items-center gap-2 text-sm font-medium">
        <ClipboardCheck className="h-4 w-4 shrink-0" aria-hidden />
        Revue coach : {issues.length} point{issues.length > 1 ? "s" : ""} à vérifier avant l'envoi
      </p>
      <ol className="mt-2 max-h-72 space-y-1 overflow-y-auto text-sm">
        {issues.map((issue, i) => (
          <li key={`${issue.rule}-${issue.weekNumber}-${issue.dayIndex ?? "w"}-${i}`}>
            <button
              type="button"
              onClick={() => onOpenWeek?.(issue.weekNumber)}
              className="flex w-full items-start gap-2 rounded px-1 py-0.5 text-left hover:bg-amber-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
            >
              <Badge variant="outline" className="mt-0.5 shrink-0 border-amber-400 text-[10px] text-amber-900">
                S{issue.weekNumber} · {RULE_LABEL[issue.rule]}
              </Badge>
              <span>{issue.message}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
