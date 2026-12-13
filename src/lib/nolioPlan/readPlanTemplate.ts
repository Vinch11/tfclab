import { supabase } from "@/integrations/supabase/client";
import { mergeSteps, knownIds, readStepsCache, writeStepsCache } from "./stepsCache";
import type { TemplateContent, TemplateSummary } from "./templateToPlan";

const ERRORS: Record<string, string> = {
  library_scope_missing:
    "TFCL n'a pas encore le droit de lire votre bibliothèque Nolio. Reconnectez Nolio (page Nolio) pour accepter la lecture de la bibliothèque.",
  not_connected: "Nolio n'est pas connecté.",
  template_not_found: "Ce modèle n'existe plus dans votre bibliothèque Nolio.",
};

export async function nolioPlanCall(body: Record<string, unknown>) {
  const { data, error } = await supabase.functions.invoke("nolio-v2-oauth", { body });
  if (error) {
    let code = "";
    try {
      code = (await (error as { context?: Response }).context?.json())?.error ?? "";
    } catch {
      /* corps illisible */
    }
    throw new Error(ERRORS[code] ?? "Lecture Nolio impossible.");
  }
  return data;
}

export async function listPlanTemplates(): Promise<TemplateSummary[]> {
  const d = await nolioPlanCall({ action: "plan_templates" });
  return d?.templates ?? [];
}

export async function readPlanTemplate(id: string) {
  // Déroulés déjà lus pour ce modèle : Nolio ne relit que ceux qui manquent si le modèle n'a pas changé.
  const cached = readStepsCache(localStorage, id);
  const d = await nolioPlanCall({
    action: "plan_template",
    template: id,
    ...(cached ? { cached_updated_at: cached.updatedAt, known: knownIds(cached) } : {}),
  });
  if (!d?.template || d.template.id !== id) throw new Error("Lecture Nolio impossible.");
  const merged = mergeSteps(
    d.template as TemplateContent,
    typeof d.updatedAt === "string" ? d.updatedAt : null,
    cached,
    (d.reused ?? 0) > 0,
  );
  if (merged.cache) writeStepsCache(localStorage, id, merged.cache);
  return {
    template: merged.content,
    stepsMissing: typeof d.stepsMissing === "number" ? d.stepsMissing : 0,
    rateLimited: d.rateLimited === true,
  };
}
