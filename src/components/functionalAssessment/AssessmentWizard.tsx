import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronDown, CircleAlert, Printer, Save, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Progress } from "@/components/ui/progress";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { cn } from "@/lib/utils";
import { openPrintableHTML } from "@/lib/openPrintableHTML";
import { ANKLE, PROTOCOL_VERSION, TESTS, type TestId } from "@/lib/functionalAssessment/protocol";
import { emptyResting, emptyResults, hasRestingData, restingErrors, type Resting, type Results, type SharedResting } from "@/lib/functionalAssessment/model";
import { compareAssessments, scoreTest, summarize } from "@/lib/functionalAssessment/scoring";
import { buildAssessmentReportHTML, frDate } from "@/lib/functionalAssessment/reportHTML";
import { createAssessment, updateAssessment, type Assessment, type AssessmentStatus } from "@/lib/functionalAssessment/storage";
import { RestingStep } from "./RestingStep";
import { TestStep } from "./TestStep";
import { AnkleStep } from "./AnkleStep";
import { SummaryView } from "./SummaryView";

/** Messages en haut de l'écran : en bas, ils recouvriraient les boutons du bilan. */
const say = {
  ok: (message: string) => toast.success(message, { position: "top-center" }),
  err: (message: string) => toast.error(message, { position: "top-center" }),
};

type StepKey = "rest" | "ankle" | "summary" | TestId;
export const WIZARD_STEPS: { key: StepKey; label: string; title: string }[] = [
  { key: "rest", label: "Repos", title: "Mesures au repos" },
  ...(["deep_squat", "hurdle_step", "inline_lunge"] as TestId[]).map((id) => ({ key: id, label: TESTS[id].short, title: TESTS[id].name })),
  { key: "ankle", label: ANKLE.short, title: ANKLE.name },
  ...(["shoulder_mobility", "aslr", "trunk_pushup", "rotary_stability"] as TestId[]).map((id) => ({ key: id, label: TESTS[id].short, title: TESTS[id].name })),
  { key: "summary", label: "Bilan", title: "Bilan" },
];

interface Draft {
  date: string;
  status: AssessmentStatus;
  protocolVersion: string;
  results: Results;
  resting: Resting;
  coachNotes: string;
  athleteNote: string;
  sharedResting: SharedResting[];
  nextReviewDate: string | null;
}

interface Props {
  athlete: { id: string; name: string };
  initial: Assessment | null;
  initialDate: string;
  others: Assessment[];
  step: number;
  onStep: (n: number) => void;
  onSaved: (a: Assessment) => void;
  onClose: () => void;
}

export function AssessmentWizard({ athlete, initial, initialDate, others, step, onStep, onSaved, onClose }: Props) {
  const [draft, setDraft] = useState<Draft>(() =>
    initial
      ? { date: initial.date, status: initial.status, protocolVersion: initial.protocolVersion, results: initial.results, resting: initial.resting, coachNotes: initial.coachNotes, athleteNote: initial.athleteNote, sharedResting: initial.sharedResting, nextReviewDate: initial.nextReviewDate }
      : { date: initialDate, status: "draft", protocolVersion: PROTOCOL_VERSION, results: emptyResults(), resting: emptyResting(), coachNotes: "", athleteNote: "", sharedResting: [], nextReviewDate: null },
  );
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [savedAt, setSavedAt] = useState<string | null>(initial?.updatedAt ?? null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [compareId, setCompareId] = useState("");

  const draftRef = useRef(draft);
  draftRef.current = draft;
  const idRef = useRef<string | null>(initial?.id ?? null);
  const dirtyRef = useRef(false);
  dirtyRef.current = dirty;
  const mounted = useRef(true);
  const chain = useRef<Promise<boolean>>(Promise.resolve(true));
  const onSavedRef = useRef(onSaved);
  onSavedRef.current = onSaved;

  const change = useCallback((patch: Partial<Draft>) => {
    setDraft((d) => ({ ...d, ...patch }));
    setDirty(true);
  }, []);

  /** Enregistre le brouillon (création au premier appel) ; les appels sont mis en file pour ne jamais créer deux lignes. */
  const persist = useCallback((status?: AssessmentStatus, quiet = false): Promise<boolean> => {
    chain.current = chain.current.then(async () => {
      const snapshot = status ? { ...draftRef.current, status } : draftRef.current;
      if (!dirtyRef.current && !status && idRef.current) return true;
      if (Object.keys(restingErrors(snapshot.resting)).length) {
        if (!quiet) say.err("Mesures au repos à corriger avant d'enregistrer.");
        return false;
      }
      if (mounted.current) setSaving(true);
      try {
        const input = { athleteId: athlete.id, ...snapshot };
        const saved = idRef.current ? await updateAssessment(idRef.current, input) : await createAssessment(input);
        idRef.current = saved.id;
        onSavedRef.current(saved);
        if (mounted.current) {
          setSavedAt(saved.updatedAt);
          if (status) setDraft((d) => ({ ...d, status }));
          if (draftRef.current === snapshot || (status && JSON.stringify({ ...draftRef.current, status }) === JSON.stringify(snapshot))) setDirty(false);
        }
        return true;
      } catch (e) {
        if (!quiet) say.err(e instanceof Error ? e.message : "Enregistrement impossible.");
        return false;
      } finally {
        if (mounted.current) setSaving(false);
      }
    });
    return chain.current;
  }, [athlete.id]);

  /** Enregistrement demandé par le coach : toujours confirmé à l'écran, même quand tout est déjà enregistré. */
  const save = async () => {
    const nothingNew = !dirtyRef.current && !!idRef.current;
    if (await persist()) say.ok(nothingNew ? "Tout est déjà enregistré." : "Bilan enregistré.");
  };

  const replaying = useRef(false);
  useEffect(() => {
    const guardNavigation = (event: MouseEvent) => {
      if (!dirtyRef.current || replaying.current) return;
      const target = event.target instanceof Element ? event.target.closest<HTMLElement>("button,a") : null;
      if (!target || target.closest('[data-testid="fa-wizard"]') || !target.closest("nav,aside")) return;
      event.preventDefault();
      event.stopPropagation();
      if (!window.confirm("Des modifications ne sont pas enregistrées. Enregistrer le bilan avant de quitter ?")) return;
      void persist().then((ok) => {
        if (!ok) return;
        replaying.current = true;
        target.click();
        replaying.current = false;
      });
    };
    document.addEventListener("click", guardNavigation, true);
    return () => document.removeEventListener("click", guardNavigation, true);
  }, [persist]);

  // Avertit avant de fermer l'onglet, et enregistre en quittant la page par le menu.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirtyRef.current) e.preventDefault();
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, []);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      if (dirtyRef.current) void persist(undefined, true);
    };
  }, [persist]);

  const current = WIZARD_STEPS[Math.min(Math.max(step, 0), WIZARD_STEPS.length - 1)];
  const index = WIZARD_STEPS.indexOf(current);
  const restInvalid = Object.keys(restingErrors(draft.resting)).length > 0;
  const summary = summarize(draft.results);

  const go = (n: number) => {
    if (current.key === "rest" && restInvalid) {
      say.err("Mesures au repos à corriger avant de continuer.");
      return;
    }
    if (dirty) void persist();
    onStep(Math.min(Math.max(n, 0), WIZARD_STEPS.length - 1));
    requestAnimationFrame(() => {
      document.querySelector("main")?.scrollTo({ top: 0, behavior: "auto" });
      window.scrollTo({ top: 0, behavior: "auto" });
    });
  };

  const stepDone = (key: StepKey) => {
    if (key === "rest") return hasRestingData(draft.resting);
    if (key === "ankle") return draft.results.ankle.left.result !== null && draft.results.ankle.right.result !== null;
    if (key === "summary") return draft.status === "completed";
    return scoreTest(draft.results, key).state !== "incomplete";
  };
  const stepPain = (key: StepKey) =>
    key === "ankle" ? draft.results.ankle.left.pain || draft.results.ankle.right.pain : key !== "rest" && key !== "summary" && scoreTest(draft.results, key).state === "pain";

  const print = () => {
    const other = others.find((o) => o.id === compareId);
    openPrintableHTML(
      buildAssessmentReportHTML({
        athleteName: athlete.name,
        ...draft,
        comparison: other
          ? { beforeDate: other.date, data: compareAssessments({ protocolVersion: other.protocolVersion, results: other.results }, { protocolVersion: draft.protocolVersion, results: draft.results }) }
          : undefined,
      }),
      { filenameHint: `TFCL_Bilan_fonctionnel_${athlete.name.replace(/\s+/g, "_")}_${draft.date}`, responsive: true },
    );
  };

  const leave = () => (dirty ? setConfirmLeave(true) : onClose());

  return (
    <div className="relative min-w-0 space-y-4" data-testid="fa-wizard">
      <div className="grid min-w-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-2 gap-y-2 md:flex md:flex-wrap md:gap-x-3">
        <div className="col-span-2 flex min-w-0 items-start gap-2 md:contents">
          <div className="min-w-0 flex-1">
            <p className="break-words text-base font-semibold md:text-lg">{athlete.name}</p>
            <p className={cn("text-xs leading-snug", saving ? "text-muted-foreground" : dirty ? "font-medium text-destructive" : savedAt ? "font-medium text-foreground" : "text-muted-foreground")} aria-live="polite" data-testid="fa-save-state">
              {saving ? "Enregistrement…" : dirty ? "Modifications non enregistrées" : savedAt ? `✓ Enregistré à ${new Date(savedAt).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })} · ${draft.status === "completed" ? "bilan terminé" : "brouillon"}` : "Nouveau bilan, rien d'enregistré"}
            </p>
          </div>
          <Button type="button" variant="ghost" size="icon" className="size-12 shrink-0 self-start md:order-last" aria-label="Fermer le bilan" onClick={leave}><X className="size-5" /></Button>
        </div>
        <Input type="date" aria-label="Date du bilan" className="h-12 w-full min-w-0 max-w-full px-2 text-base md:w-40" value={draft.date} max="2100-12-31" onChange={(e) => e.target.value && change({ date: e.target.value })} />
        <Button type="button" variant="outline" className="h-12 min-w-0 gap-1.5 px-3 text-sm" disabled={saving} onClick={save}>
          <Save className="size-4 shrink-0" /> Enregistrer
        </Button>
      </div>

      <div className="min-w-0 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
          <p className="text-xs font-medium tabular-nums text-muted-foreground">Étape {index + 1} sur {WIZARD_STEPS.length}</p>
          <p className="break-words text-xs font-medium text-muted-foreground md:text-sm" data-testid="fa-running-total">
            {summary.complete ? `Total ${summary.total} / 21` : `${summary.finalized} / 7 mouvements · ${summary.partial} pt${summary.partial > 1 ? "s" : ""}`}
          </p>
        </div>
        <Progress value={((index + 1) / WIZARD_STEPS.length) * 100} aria-label={`Étape ${index + 1} sur ${WIZARD_STEPS.length}`} className="h-2" />
        <div className="relative min-w-0 md:hidden">
          <select aria-label="Étape du bilan" value={index} onChange={(event) => go(Number(event.target.value))}
            className="ui-field block min-h-12 w-full min-w-0 appearance-none truncate rounded-xl border border-input bg-card py-3 pl-3 pr-10 text-base font-semibold text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            {WIZARD_STEPS.map((s, i) => <option key={s.key} value={i}>
              {i + 1}. {s.title}{stepPain(s.key) ? " · douleur" : stepDone(s.key) ? " · fait" : ""}
            </option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
        </div>
        <nav aria-label="Étapes du bilan" className="hidden min-w-0 gap-1.5 overflow-x-auto pb-1 md:flex">
          {WIZARD_STEPS.map((s, i) => (
            <button key={s.key} type="button" onClick={() => go(i)} aria-current={i === index ? "step" : undefined}
              className={cn("flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm transition",
                i === index ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card text-muted-foreground hover:border-primary/40")}>
              {stepPain(s.key) ? <CircleAlert className={cn("size-4", i !== index && "text-destructive")} aria-label="douleur" /> : stepDone(s.key) ? <Check className="size-4" aria-label="fait" /> : <span className="text-xs tabular-nums opacity-70">{i + 1}</span>}
              {s.label}
            </button>
          ))}
        </nav>
      </div>
      <h2 className="sr-only text-xl font-bold tracking-tight md:not-sr-only md:text-2xl">{current.title}</h2>

      {current.key === "rest" && <RestingStep value={draft.resting} onChange={(p) => change({ resting: { ...draft.resting, ...p } })} />}
      {current.key === "ankle" && <AnkleStep results={draft.results} onChange={(ankle) => change({ results: { ...draft.results, ankle } })} />}
      {current.key === "summary" && (
        <SummaryView date={draft.date} protocolVersion={draft.protocolVersion} results={draft.results} resting={draft.resting} coachNotes={draft.coachNotes}
          others={others} compareId={compareId} onCompare={setCompareId}
          athleteNote={draft.athleteNote} sharedResting={draft.sharedResting} nextReviewDate={draft.nextReviewDate}
          onShare={(p) => change(p)}
          onNotes={(coachNotes) => change({ coachNotes })} onIdeas={(ideas) => change({ results: { ...draft.results, ideas } })} />
      )}
      {current.key !== "rest" && current.key !== "ankle" && current.key !== "summary" && (
        <TestStep key={current.key} id={current.key} results={draft.results}
          onChange={(p) => change({ results: { ...draft.results, tests: { ...draft.results.tests, [current.key]: { ...draft.results.tests[current.key as TestId], ...p } } } })} />
      )}

      <div data-testid="fa-step-actions" className="sticky bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] z-30 grid min-w-0 grid-cols-2 items-center gap-2 rounded-2xl border bg-background/95 p-2 shadow-lg backdrop-blur md:bottom-2 md:flex">
        <Button type="button" variant="outline" className="min-h-12 min-w-0 flex-1 gap-1.5 whitespace-normal px-2 py-2 text-sm sm:flex-none sm:px-6" disabled={index === 0} onClick={() => go(index - 1)}>
          <ArrowLeft className="size-4" /> Précédent
        </Button>
        <span className="hidden flex-1 text-center text-sm text-muted-foreground md:block">{index + 1} / {WIZARD_STEPS.length}</span>
        {current.key === "summary" ? (
          <>
            <Button type="button" variant="outline" className="min-h-12 min-w-0 flex-1 gap-1.5 whitespace-normal px-2 py-2 text-sm sm:flex-none" onClick={print}><Printer className="size-4" /> Imprimer / PDF</Button>
            {draft.status === "completed" && (
              <Button type="button" className="col-span-2 min-h-12 min-w-0 flex-1 gap-2 text-base sm:flex-none sm:px-6" disabled={saving} onClick={save}>
                <Save className="size-4" /> Enregistrer
              </Button>
            )}
            {draft.status !== "completed" && (
              <Button type="button" className="col-span-2 min-h-12 min-w-0 flex-1 gap-2 text-base sm:flex-none sm:px-6" disabled={saving} onClick={async () => { if (await persist("completed")) say.ok(summary.complete ? "Bilan terminé." : "Bilan terminé avec un score incomplet."); }}>
                <Check className="size-4" /> Terminer
              </Button>
            )}
          </>
        ) : (
          <Button type="button" className="min-h-12 min-w-0 flex-1 gap-1.5 whitespace-normal px-2 py-2 text-sm sm:flex-none sm:px-6" onClick={() => go(index + 1)}>
            {index === WIZARD_STEPS.length - 2 ? "Voir le bilan" : "Suivant"} <ArrowRight className="size-4" />
          </Button>
        )}
      </div>
      {current.key === "summary" && <p className="text-xs text-muted-foreground">« Imprimer / PDF » ouvre le bilan dans une page d'impression : choisir « Enregistrer en PDF » dans le navigateur. Bilan du {frDate(draft.date)}.</p>}

      <AlertDialog open={confirmLeave} onOpenChange={setConfirmLeave}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Modifications non enregistrées</AlertDialogTitle>
            <AlertDialogDescription>Enregistrer ce bilan avant de le fermer ?</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Continuer la saisie</AlertDialogCancel>
            <Button type="button" variant="outline" onClick={() => { dirtyRef.current = false; setDirty(false); onClose(); }}>Fermer sans enregistrer</Button>
            <AlertDialogAction onClick={async () => { if (await persist()) onClose(); }}>Enregistrer et fermer</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
