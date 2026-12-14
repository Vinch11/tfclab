import { useEffect, useMemo, useState } from "react";
import { Download, FileText, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  makeSheet,
  minutes,
  monday,
  readSheetSource,
  sportName,
  when,
  type CoachSheet,
  type SheetSource,
} from "@/lib/coachSheet/model";

interface Props {
  source: SheetSource;
  athleteName?: string | null;
  startDate?: string | null;
}
const selectClass = "h-11 w-full min-w-0 rounded-md border border-input bg-background px-2 text-sm";
type PdfResult =
  | { sheet: CoachSheet; ready: true; url: string; file: File }
  | { sheet: CoachSheet; ready: false };

function CoachSheetDownload({ sheet }: { sheet: CoachSheet }) {
  const [result, setResult] = useState<PdfResult | null>(null);
  const [attempt, setAttempt] = useState(0);

  // Prepare the file ahead of the tap. Safari and embedded previews need a real
  // user gesture to open a document or present the system share sheet.
  useEffect(() => {
    let active = true;
    let url: string | undefined;
    const timer = window.setTimeout(async () => {
      try {
        const { coachPdf, sheetFilename } = await import("@/lib/coachSheet/pdf");
        if (!active) return;
        const file = new File([coachPdf(sheet).output("blob")], sheetFilename(sheet), { type: "application/pdf" });
        url = URL.createObjectURL(file);
        setResult({ sheet, ready: true, url, file });
      } catch {
        if (active) setResult({ sheet, ready: false });
      }
    }, 200);
    return () => {
      active = false;
      window.clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [sheet, attempt]);

  if (result?.sheet !== sheet) {
    return (
      <Button type="button" className="min-h-11 w-full gap-2" disabled>
        <Loader2 className="size-4 animate-spin" /> Préparation du PDF…
      </Button>
    );
  }
  if (!result.ready) {
    return (
      <div role="alert" className="space-y-2 text-sm">
        <p>La création du PDF a échoué.</p>
        <Button type="button" variant="outline" onClick={() => {
          setResult(null);
          setAttempt((n) => n + 1);
        }}>
          Réessayer
        </Button>
      </div>
    );
  }
  const { url, file } = result;
  const share = async () => {
    try {
      await navigator.share({ files: [file], title: file.name });
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) {
        toast.error("Utilisez « Ouvrir le PDF » pour l’enregistrer depuis le navigateur.");
      }
    }
  };
  return (
    <div className="space-y-2">
      <Button asChild className="min-h-11 w-full gap-2">
        <a href={url} download={file.name}><Download className="size-4" /> Télécharger la fiche PDF</a>
      </Button>
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="outline" className="min-h-11">
          <a href={url} target="_blank" rel="noopener noreferrer">Ouvrir le PDF</a>
        </Button>
        {navigator.canShare?.({ files: [file] }) && (
          <Button type="button" variant="outline" className="min-h-11" onClick={share}>Partager le PDF</Button>
        )}
      </div>
      {window.self !== window.top && (
        <a href={window.location.href} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center text-sm text-primary underline">
          Ouvrir TFCL hors de l’aperçu
        </a>
      )}
    </div>
  );
}

export function CoachSheetForm({ source, athleteName, startDate }: Props) {
  const input = useMemo(() => readSheetSource(source), [source]);
  const [title, setTitle] = useState(input.title);
  const [name, setName] = useState(athleteName ?? "");
  const [start, setStart] = useState(startDate ?? "");
  const [focus, setFocus] = useState(
    input.disciplines.includes("run") ? "run" : (input.disciplines[0] ?? "other"),
  );
  const [from, setFrom] = useState(input.weeks[0]?.n ?? 1);
  const [to, setTo] = useState(input.weeks.at(-1)?.n ?? 1);
  const [note, setNote] = useState("");
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>();
  const sheet = useMemo(
    () => ({
      ...makeSheet(input, { name, focus, start, from, to, note, selectedKeys }),
      title: title.trim() || "Plan d’entraînement",
    }),
    [input, name, focus, start, from, to, note, selectedKeys, title],
  );
  const marked = new Set(sheet.highlights.map((e) => e.id));
  const invalidDate = !!start && !monday(start);
  const empty = !sheet.highlights.length;
  return (
    <div className="min-w-0 space-y-4">
      <label className="grid min-w-0 gap-1.5 text-sm font-medium">
        Titre du document
        <Input
          className="h-11 min-w-0"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={160}
          placeholder="Plan d’entraînement"
        />
      </label>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          Nom sur le PDF
          <Input
            className="h-11 min-w-0"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={70}
            placeholder="Facultatif"
          />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          Lundi de la semaine 1
          <Input
            type="date"
            className="h-11 min-w-0"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            aria-invalid={invalidDate}
          />
        </label>
        <label className="grid min-w-0 gap-1.5 text-sm font-medium">
          Discipline principale
          <select
            className={selectClass}
            value={focus}
            onChange={(e) => {
              setSelectedKeys(undefined);
              setFocus(e.target.value);
            }}
          >
            {(input.disciplines.length ? input.disciplines : ["other"]).map((k) => (
              <option key={k} value={k}>
                {sportName(k)}
              </option>
            ))}
          </select>
        </label>
        <div className="grid grid-cols-2 gap-2">
          <label className="grid gap-1.5 text-sm font-medium">
            De
            <select
              className={selectClass}
              value={from}
              onChange={(e) => {
                const n = Number(e.target.value);
                setSelectedKeys(undefined);
                setFrom(n);
                setTo(Math.max(n, to));
              }}
            >
              {input.weeks.map((w) => (
                <option key={w.n} value={w.n}>
                  S{w.n}
                </option>
              ))}
            </select>
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            À
            <select
              className={selectClass}
              value={to}
              onChange={(e) => {
                setSelectedKeys(undefined);
                setTo(Number(e.target.value));
              }}
            >
              {input.weeks
                .filter((w) => w.n >= from)
                .map((w) => (
                  <option key={w.n} value={w.n}>
                    S{w.n}
                  </option>
                ))}
            </select>
          </label>
        </div>
      </div>
      {invalidDate ? (
        <p role="alert" className="text-sm text-destructive">
          Choisissez un lundi ou effacez la date pour garder les numéros de semaine.
        </p>
      ) : (
        !start && (
          <p className="text-xs text-muted-foreground">
            Sans date, le PDF indique les semaines et les jours du plan.
          </p>
        )
      )}
      <div className="rounded-xl border bg-muted/30 p-4">
        <div className="flex flex-wrap justify-between gap-1 text-xs font-medium text-muted-foreground">
          <span>{sportName(focus)} · Volume par semaine</span>
          <span>Hors compétitions</span>
        </div>
        <p className="mt-1 text-lg font-bold tabular-nums">
          {sheet.peak?.volume
            ? "Pic de " + minutes(sheet.peak.volume) + " en S" + sheet.peak.n
            : "Volume non renseigné"}
        </p>
        {sheet.weeks.length === 1 ? (
          <div className="mt-2 text-sm">
            {sheet.long && sheet.long.min
              ? "Séance la plus longue · " + minutes(sheet.long.min)
              : "Pas de durée disponible pour cette discipline."}
          </div>
        ) : (
          <>
            <div
              className="mt-3 flex h-16 items-end gap-0.5 sm:gap-1"
              role="img"
              aria-label={sheet.weeks
                .map((w) => "S" + w.n + " " + minutes(w.volume) + (w.partial ? " incomplet" : ""))
                .join(", ")}
            >
              {sheet.weeks.map((w) => (
                <div
                  key={w.n}
                  title={"S" + w.n + " • " + minutes(w.volume)}
                  className="flex min-w-0 flex-1 flex-col justify-end overflow-hidden rounded-t-sm bg-teal-600 dark:bg-teal-400"
                  style={{ height: Math.max(2, (w.volume / (sheet.peak.volume || 1)) * 100) + "%" }}
                >
                  <div className="bg-orange-400" style={{ height: (w.longest / (w.volume || 1)) * 100 + "%" }} />
                </div>
              ))}
            </div>
            <div className="mt-1 flex justify-between gap-2 text-[11px] text-muted-foreground">
              <span>S{from}</span>
              <span>En orange, la sortie la plus longue</span>
              <span>S{to}</span>
            </div>
          </>
        )}
        <p className="mt-2 text-xs">
          {sheet.training.length} séance{sheet.training.length > 1 ? "s" : ""} tous sports · {sheet.races.length}{" "}
          compétition{sheet.races.length > 1 ? "s" : ""} · options incluses
        </p>
        {sheet.missing > 0 && (
          <p className="mt-2 text-xs font-medium">{sheet.missing} durée(s) non renseignée(s). Volumes partiels.</p>
        )}
        {input.missingSteps > 0 && (
          <p className="mt-2 text-xs font-medium">
            {input.missingSteps} déroulé(s) Nolio indisponible(s) sur le modèle. Les cibles peuvent être
            incomplètes.
          </p>
        )}
        {sheet.review && <p className="mt-2 text-xs font-medium">Revue du coach requise avant prescription.</p>}
      </div>
      {sheet.training.length > 0 && (
        <details className="rounded-lg border px-3 text-sm">
          <summary className="cursor-pointer py-3 font-medium">
            Séances à détailler ({sheet.highlights.length - sheet.races.length} sur {sheet.training.length})
          </summary>
          <p className="mb-2 text-xs text-muted-foreground">
            Les compétitions restent visibles. Le choix des séances ne change pas les volumes.
          </p>
          <div className="max-h-56 divide-y overflow-y-auto">
            {sheet.training.map((e) => (
              <label key={e.id} className="flex min-h-11 cursor-pointer items-center gap-2 py-1.5">
                <input
                  type="checkbox"
                  className="size-4 shrink-0 accent-teal-700"
                  checked={marked.has(e.id)}
                  onChange={(event) => {
                    const next = new Set(marked);
                    if (event.target.checked) next.add(e.id);
                    else next.delete(e.id);
                    setSelectedKeys(next);
                  }}
                />
                <span className="min-w-0 break-words">
                  <span className="font-semibold">
                    {when(e)} · {sportName(e.sport)}
                  </span>{" "}
                  · {e.title}
                </span>
              </label>
            ))}
          </div>
          <Button
            className="my-2"
            size="sm"
            type="button"
            variant="outline"
            onClick={() => setSelectedKeys(undefined)}
          >
            Sélection automatique
          </Button>
        </details>
      )}
      <label className="grid gap-1.5 text-sm font-medium">
        Note du coach sur le PDF
        <Textarea
          value={note}
          maxLength={210}
          rows={2}
          placeholder="Facultatif. Priorité du bloc, adaptation en cas de fatigue…"
          onChange={(e) => setNote(e.target.value)}
        />
      </label>
      {empty && (
        <p role="status" className="text-sm text-muted-foreground">
          Aucune séance à détailler. Modifiez la période ou la sélection.
        </p>
      )}
      {invalidDate || empty ? (
        <Button type="button" className="min-h-11 w-full gap-2" disabled>
          <Download className="size-4" /> Télécharger la fiche PDF
        </Button>
      ) : (
        <CoachSheetDownload sheet={sheet} />
      )}
    </div>
  );
}

export function CoachSheetButton(props: Props) {
  const title = "template" in props.source ? props.source.template.name : props.source.plan.title;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button type="button" className="min-h-11 gap-2">
          <FileText className="size-4" />
          Fiche coach PDF
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] w-[calc(100%-1.5rem)] max-w-xl overflow-y-auto rounded-xl p-4 sm:p-6">
        <DialogHeader className="min-w-0 pr-5 text-left">
          <DialogTitle>Fiche coach PDF</DialogTitle>
          <DialogDescription className="break-words">{title}</DialogDescription>
        </DialogHeader>
        <CoachSheetForm {...props} key={JSON.stringify([props.athleteName, props.startDate, title])} />
      </DialogContent>
    </Dialog>
  );
}
