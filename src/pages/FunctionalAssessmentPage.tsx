/**
 * Bilan fonctionnel — passation FMS et mesures au repos, par athlète.
 * Module coach, affichage et saisie uniquement : rien n'est lu par le Compass, les limiteurs, les plans ou Nolio.
 */
import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, CircleAlert, Loader2, PersonStanding, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { FunctionalCoachGate } from "@/components/functionalAssessment/FunctionalCoachGate";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useAthletes } from "@/contexts/AthleteContext";
import { AssessmentWizard, WIZARD_STEPS } from "@/components/functionalAssessment/AssessmentWizard";
import { PROTOCOL_LABEL, PROTOCOL_RULES } from "@/lib/functionalAssessment/protocol";
import { summarize } from "@/lib/functionalAssessment/scoring";
import { frDate } from "@/lib/functionalAssessment/reportHTML";
import { deleteAssessment, getAssessment, listAssessments, type Assessment } from "@/lib/functionalAssessment/storage";

const NEW = "nouveau";
const today = () => new Date().toLocaleDateString("sv-SE");

function FunctionalAssessmentWorkspace() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [params, setParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState("diagnostic");
  const [staffMode, setStaffMode] = useState(() => localStorage.getItem("vlab-staff-mode") === "true");
  const { visibleAthletes, athletes, selectedAthleteId } = useAthletes();
  const [date, setDate] = useState(today);
  const [toDelete, setToDelete] = useState<Assessment | null>(null);

  const athleteId = params.get("athlete") || selectedAthleteId || "";
  const athlete = athletes.find((a) => a.id === athleteId) ?? null;
  const bilan = params.get("bilan") ?? "";
  const step = Number.parseInt(params.get("etape") ?? "0", 10) || 0;
  const patch = (changes: Record<string, string | null>, replace = false) =>
    setParams((prev) => {
      const next = new URLSearchParams(prev);
      for (const [k, v] of Object.entries(changes)) v === null ? next.delete(k) : next.set(k, v);
      return next;
    }, { replace });

  const history = useQuery({
    queryKey: ["functional-assessments", athleteId],
    queryFn: () => listAssessments(athleteId),
    enabled: !!athlete,
  });
  const opened = useQuery({
    queryKey: ["functional-assessment", bilan],
    queryFn: () => getAssessment(bilan),
    enabled: !!bilan && bilan !== NEW,
    staleTime: Infinity,
    gcTime: 0,
  });

  const firstOpenStep = (a: Assessment) => {
    if (a.status === "completed") return WIZARD_STEPS.length - 1;
    const outcomes = summarize(a.results).outcomes;
    const i = WIZARD_STEPS.findIndex((s) => outcomes.some((o) => o.id === s.key && o.state === "incomplete"));
    return i < 0 ? WIZARD_STEPS.length - 1 : i;
  };

  const confirmDelete = async () => {
    if (!toDelete) return;
    try {
      await deleteAssessment(toDelete.id);
      toast.success("Bilan supprimé.");
      queryClient.invalidateQueries({ queryKey: ["functional-assessments", athleteId] });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Suppression impossible.");
    }
    setToDelete(null);
  };

  const inWizard = !!athlete && !!bilan && (bilan === NEW || opened.data?.athleteId === athleteId);

  return (
    <SidebarLayout activeTab={activeTab} onTabChange={setActiveTab} staffMode={staffMode} onStaffModeChange={setStaffMode}>
      <div className="mx-auto min-w-0 w-full max-w-5xl space-y-4 pb-6 sm:space-y-6 sm:pb-12 animate-fade-in">
        {!inWizard && (
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" aria-label="Retour aux tests" onClick={() => navigate("/diagnostic")}><ArrowLeft className="h-4 w-4" /></Button>
            <div className="rounded-xl bg-primary/10 p-2"><PersonStanding className="h-5 w-5 text-primary sm:h-6 sm:w-6" /></div>
            <div>
              <h1 className="text-lg font-bold sm:text-2xl">Bilan fonctionnel</h1>
              <p className="text-xs text-muted-foreground sm:text-sm">Sept mouvements FMS, mobilité de cheville, mesures au repos</p>
            </div>
          </div>
        )}

        {inWizard && athlete ? (
          <AssessmentWizard
            key={athlete.id}
            athlete={{ id: athlete.id, name: athlete.nom }}
            initial={bilan === NEW ? null : opened.data!}
            initialDate={date}
            others={(history.data ?? []).filter((a) => a.id !== bilan)}
            step={step}
            onStep={(n) => patch({ etape: String(n) })}
            onSaved={(a) => {
              queryClient.setQueryData(["functional-assessment", a.id], a);
              queryClient.invalidateQueries({ queryKey: ["functional-assessments", athleteId] });
              if (bilan !== a.id) patch({ bilan: a.id }, true);
            }}
            onClose={() => patch({ bilan: null, etape: null })}
          />
        ) : bilan && bilan !== NEW && athlete ? (
          opened.isLoading ? (
            <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Ouverture du bilan…</p>
          ) : (
            <div className="rounded-2xl border bg-card p-5 text-sm">
              <p className="font-medium">Ce bilan est introuvable ou n'appartient pas à cet athlète.</p>
              <Button className="mt-3" variant="outline" onClick={() => patch({ bilan: null, etape: null })}>Revenir à l'historique</Button>
            </div>
          )
        ) : (
          <>
            <section className="grid gap-3 rounded-2xl border bg-card p-4 shadow-sm sm:grid-cols-[1fr_11rem_auto] sm:items-end">
              <div>
                <Label htmlFor="fa-athlete" className="text-xs">Athlète</Label>
                <Select value={athleteId || undefined} onValueChange={(v) => patch({ athlete: v })}>
                  <SelectTrigger id="fa-athlete" className="h-12 text-base"><SelectValue placeholder="Choisir un athlète" /></SelectTrigger>
                  <SelectContent>
                    {(athlete && !visibleAthletes.some((a) => a.id === athlete.id) ? [athlete, ...visibleAthletes] : visibleAthletes).map((a) => (
                      <SelectItem key={a.id} value={a.id}>{a.nom}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="fa-date" className="text-xs">Date du bilan</Label>
                <Input id="fa-date" type="date" className="h-12 min-w-0 max-w-full text-base" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} />
              </div>
              <Button className="h-12 gap-2 px-6 text-base" disabled={!athlete} onClick={() => patch({ athlete: athleteId, bilan: NEW, etape: "0" })}>
                <Plus className="size-5" /> Nouveau bilan
              </Button>
            </section>

            {!athlete ? (
              <p className="text-sm text-muted-foreground">Choisir un athlète pour commencer un bilan ou revoir ses bilans.</p>
            ) : (
              <section aria-label="Historique des bilans" className="space-y-2">
                <h2 className="text-base font-semibold">Bilans de {athlete.nom}</h2>
                {history.isLoading && <p className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="size-4 animate-spin" /> Lecture des bilans…</p>}
                {history.isError && <p role="alert" className="text-sm text-destructive">Impossible de lire les bilans de cet athlète.</p>}
                {history.data?.length === 0 && <p className="rounded-2xl border border-dashed p-5 text-sm text-muted-foreground">Aucun bilan pour cet athlète.</p>}
                <ul className="space-y-2">
                  {history.data?.map((a) => {
                    const s = summarize(a.results);
                    return (
                      <li key={a.id} className="flex items-center gap-2 rounded-2xl border bg-card p-2 pl-4" data-testid="fa-history-item">
                        <button type="button" className="grid min-h-12 min-w-0 flex-1 grid-cols-[minmax(0,1fr)_auto] items-center gap-2 text-left sm:flex sm:gap-3" onClick={() => patch({ athlete: athleteId, bilan: a.id, etape: String(firstOpenStep(a)) })}>
                          <span className="min-w-0 flex-1">
                            <span className="block font-semibold">{frDate(a.date)}</span>
                            <span className="block text-xs text-muted-foreground">{a.status === "completed" ? "Terminé" : "Brouillon · reprendre"}</span>
                          </span>
                          {s.hasPain && <span className="col-span-2 flex items-center gap-1 text-xs font-medium text-destructive sm:order-none"><CircleAlert className="size-4" /> Douleur</span>}
                          <span className="col-start-2 row-start-1 min-w-0 text-right sm:shrink-0">
                            <span className="block text-base font-bold tabular-nums sm:text-lg">{s.complete ? `${s.total} / 21` : "Incomplet"}</span>
                            {!s.complete && <span className="block text-xs text-muted-foreground">{s.finalized} / 7 mouvements</span>}
                          </span>
                        </button>
                        <Button variant="ghost" size="icon" className="size-11 shrink-0 text-muted-foreground" aria-label={`Supprimer le bilan du ${frDate(a.date)}`} onClick={() => setToDelete(a)}>
                          <Trash2 className="size-4" />
                        </Button>
                      </li>
                    );
                  })}
                </ul>
              </section>
            )}

            <section className="rounded-2xl border bg-card p-4 text-sm">
              <h2 className="font-semibold">Avant de commencer</h2>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">{PROTOCOL_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
              <p className="mt-2 text-xs text-muted-foreground">Protocole : {PROTOCOL_LABEL}. Sources détaillées dans chaque bilan.</p>
            </section>
          </>
        )}
      </div>

      <AlertDialog open={!!toDelete} onOpenChange={(o) => !o && setToDelete(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Supprimer ce bilan ?</AlertDialogTitle>
            <AlertDialogDescription>Le bilan du {toDelete && frDate(toDelete.date)} sera supprimé définitivement. Les autres bilans ne changent pas.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Annuler</AlertDialogCancel>
            <AlertDialogAction onClick={confirmDelete}>Supprimer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </SidebarLayout>
  );
}

export default function FunctionalAssessmentPage() {
  return <FunctionalCoachGate><FunctionalAssessmentWorkspace /></FunctionalCoachGate>;
}
