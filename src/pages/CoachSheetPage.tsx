import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, FileDown, Loader2 } from "lucide-react";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CoachSheetForm } from "@/components/CoachSheet";
import { useAuth } from "@/contexts/AuthContext";
import { supabase } from "@/integrations/supabase/client";
import { listPlanTemplates, readPlanTemplate } from "@/lib/nolioPlan/readPlanTemplate";
import { restoreStructuredPlan } from "@/lib/plan/restoreStructuredPlan";
import type { SheetSource } from "@/lib/coachSheet/model";

type Mode = "nolio" | "archive";
interface Choice {
  id: string;
  label: string;
  athlete?: string;
}
interface Loaded {
  source: SheetSource;
  athleteName?: string;
  startDate?: string;
}

async function choices(mode: Mode, coachId: string): Promise<Choice[]> {
  if (mode === "nolio")
    return (await listPlanTemplates()).map((t) => ({ id: t.id, label: t.name + " · " + t.nbWeeks + " sem." }));
  // Do not fetch the full archive or use the athlete currently open in the sidebar.
  const [versions, athletes] = await Promise.all([
    supabase
      .from("plan_versions")
      .select("id,athlete_id,objective,weeks_count,created_at")
      .eq("coach_id", coachId)
      .order("created_at", { ascending: false }),
    supabase.from("athletes").select("id,name").eq("coach_id", coachId),
  ]);
  if (versions.error || athletes.error) throw Error("Impossible de lire les plans enregistrés.");
  const names = new Map(athletes.data.map((a) => [a.id, a.name]));
  return versions.data.map((v) => {
    const athlete = names.get(v.athlete_id);
    const date = new Date(v.created_at).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" });
    return {
      id: v.id,
      athlete,
      label: [athlete || "Sans nom", v.objective, v.weeks_count && v.weeks_count + " sem.", date]
        .filter(Boolean)
        .join(" · "),
    };
  });
}
async function load(mode: Mode, item: Choice, coachId: string): Promise<Loaded> {
  if (mode === "nolio") {
    const source = await readPlanTemplate(item.id);
    return { source };
  }
  const { data, error } = await supabase
    .from("plan_versions")
    .select("plan_json")
    .eq("coach_id", coachId)
    .eq("id", item.id)
    .single();
  if (error) throw Error("Ce plan n’est plus disponible.");
  const plan = restoreStructuredPlan(data.plan_json);
  if (!plan)
    throw Error(
      "Cette archive ne contient pas de plan structuré. Ouvrez-la dans Plan IA pour vérifier les séances.",
    );
  const start = (plan as { _planStartDate?: unknown })._planStartDate;
  return {
    source: { plan, origin: "Plan enregistré" },
    athleteName: item.athlete,
    startDate: typeof start === "string" ? start : "",
  };
}

function PlanPicker({ mode, coachId }: { mode: Mode; coachId: string }) {
  const [id, setId] = useState("");
  const list = useQuery({
    queryKey: ["coach-sheet", coachId, mode],
    queryFn: () => choices(mode, coachId),
    retry: false,
    refetchOnWindowFocus: false,
    gcTime: 0,
  });
  const item = list.data?.find((i) => i.id === id);
  const selected = useQuery({
    queryKey: ["coach-sheet", coachId, mode, id],
    queryFn: () => load(mode, item!, coachId),
    enabled: !!item,
    retry: false,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    gcTime: 0,
  });
  const error = list.error ?? selected.error;
  const nolio = mode === "nolio";
  return (
    <div className="space-y-4">
      <label className="grid min-w-0 gap-1.5 text-sm font-medium">
        {nolio ? "Modèle de la bibliothèque Nolio" : "Plan TFCL enregistré"}
        <select
          value={id}
          disabled={!list.data?.length}
          onChange={(e) => setId(e.target.value)}
          className="h-11 w-full min-w-0 truncate rounded-md border border-input bg-background px-2 text-sm"
        >
          <option value="">
            {list.isPending ? "Chargement…" : list.data?.length ? "Choisir un plan" : "Aucun plan disponible"}
          </option>
          {list.data?.map((i) => (
            <option key={i.id} value={i.id}>
              {i.label}
            </option>
          ))}
        </select>
      </label>
      {nolio && (
        <p className="text-sm text-muted-foreground">
          Aucune fiche athlète requise. Le nom et le calendrier saisis ici servent uniquement au PDF.
        </p>
      )}
      {!nolio && !list.isPending && !error && !list.data?.length && (
        <p className="text-sm">Vous pouvez aussi ouvrir la fiche depuis un plan IA ou DET en cours.</p>
      )}
      {error && (
        <div role="alert" className="space-y-2 text-sm">
          <p className="text-destructive">{error.message}</p>
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              type="button"
              onClick={() => void (list.error ? list.refetch() : selected.refetch())}
            >
              Réessayer
            </Button>
            {nolio && (
              <Link to="/nolio-v2" className="text-primary underline">
                Connexion Nolio
              </Link>
            )}
          </div>
        </div>
      )}
      {selected.isFetching && (
        <p role="status" className="flex items-center gap-2 text-sm">
          <Loader2 className="size-4 animate-spin" />
          Lecture du plan et des séances…
        </p>
      )}
      {item && selected.data && !error && !selected.isFetching && (
        <div className="space-y-4 border-t pt-4">
          <CoachSheetForm key={id} {...selected.data} />
        </div>
      )}
    </div>
  );
}

export default function CoachSheetPage() {
  const { user } = useAuth();
  const [active, setActive] = useState("planning");
  const [staff, setStaff] = useState(() => localStorage.getItem("vlab-staff-mode") === "true");
  const [mode, setMode] = useState<Mode>("nolio");
  return (
    <SidebarLayout
      activeTab={active}
      onTabChange={setActive}
      staffMode={staff}
      onStaffModeChange={(v) => {
        localStorage.setItem("vlab-staff-mode", String(v));
        setStaff(v);
      }}
    >
      <div className="mx-auto max-w-2xl space-y-4 pb-24">
        <Link to="/planning" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary">
          <ArrowLeft className="size-4" />
          Planification
        </Link>
        <div className="space-y-2">
          <h1 className="flex items-center gap-2 text-xl font-bold sm:text-2xl">
            <FileDown className="size-6 text-primary" />
            Fiche coach PDF
          </h1>
          <p className="text-sm text-muted-foreground">
            Retrouvez les volumes hebdomadaires, les séances clés et les repères à vérifier avec l’athlète.
          </p>
        </div>
        <Card>
          <CardContent className="space-y-4 p-4 sm:p-6">
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Source du plan">
              {(["nolio", "archive"] as const).map((m) => (
                <Button
                  type="button"
                  className="min-h-11 whitespace-normal px-2"
                  key={m}
                  aria-pressed={mode === m}
                  variant={mode === m ? "default" : "outline"}
                  onClick={() => setMode(m)}
                >
                  {m === "nolio" ? "Modèle Nolio" : "Plan TFCL"}
                </Button>
              ))}
            </div>
            {user && <PlanPicker key={user.id + mode} mode={mode} coachId={user.id} />}
          </CardContent>
        </Card>
        <p className="text-sm text-muted-foreground">
          Pour un plan en cours, utilisez le bouton « Fiche coach PDF » dans{" "}
          <Link to="/planning/ai-plan" className="text-primary underline">
            Plan IA ou DET
          </Link>
          .
        </p>
      </div>
    </SidebarLayout>
  );
}
