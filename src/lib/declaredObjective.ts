/** Persist a missing goal as SQL null. The Select option is UI-only, never an objective key. */
export const NO_OBJECTIVE_OPTION = "__unset_objective__";
export const NO_OBJECTIVE_LABEL = "Aucun objectif défini";
export const NO_OBJECTIVE_EXPLANATION = "Les mesures restent consultables. Les cibles, la hiérarchie des limiteurs et la stratégie propres à une course ne sont pas évaluées tant qu’aucun objectif n’est défini.";

export function declaredObjective(value: unknown): string | null {
  return typeof value === "string" && value.trim() && value !== NO_OBJECTIVE_OPTION ? value : null;
}
