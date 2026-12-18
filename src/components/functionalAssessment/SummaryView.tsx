import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { ANKLE, PROTOCOL_LABEL, PROTOCOL_RULES, PROTOCOL_SOURCES, PROTOCOL_VERSION, TESTS } from "@/lib/functionalAssessment/protocol";
import { SHARED_RESTING, SIDES, SIDE_LABEL, sharedRestingValue, type Resting, type Results, type SharedResting } from "@/lib/functionalAssessment/model";
import { compareAssessments, genericIdeas, priorities, summarize, type PriorityKind, type TestOutcome } from "@/lib/functionalAssessment/scoring";
import { frDate, restingLines, stateText } from "@/lib/functionalAssessment/reportHTML";
import type { Assessment } from "@/lib/functionalAssessment/storage";

const PRIORITY_TONE: Record<PriorityKind, string> = {
  pain: "bg-destructive/10 text-destructive border-destructive/30",
  score1: "bg-warning/15 text-foreground border-warning/40",
  asymmetry: "bg-accent text-accent-foreground border-border",
  score2: "bg-primary/10 text-primary border-primary/30",
  ankle: "bg-muted text-muted-foreground border-border",
};

function Cells({ value, pain }: { value: number | null; pain?: boolean }) {
  return (
    <span className="flex gap-1" aria-hidden>
      {[1, 2, 3].map((n) => (
        <span key={n} className={cn("h-3 flex-1 rounded-full", pain ? "bg-destructive/25" : value !== null && n <= value ? "bg-primary" : "bg-muted")} />
      ))}
    </span>
  );
}

/** Graphique horizontal : une ligne par mouvement, trois cases par score, côtés gauche et droit séparés. */
function ScoreChart({ outcomes }: { outcomes: TestOutcome[] }) {
  return (
    <div role="img" aria-label={"Scores par mouvement sur 3 : " + outcomes.map((o) => `${TESTS[o.id].name} ${stateText(o)}`).join(", ")} className="space-y-3">
      {outcomes.map((o) => {
        const def = TESTS[o.id];
        return (
          <div key={o.id} data-testid={"chart-row-" + o.id} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[11rem_1fr_6.5rem]">
            <p className="text-sm font-medium leading-tight">{def.name}</p>
            <p className={cn("text-right text-sm font-semibold tabular-nums sm:order-3", o.state === "pain" && "text-destructive", o.state === "incomplete" && "font-normal text-muted-foreground")}>
              {stateText(o)}
            </p>
            <div className="col-span-2 space-y-1 sm:order-2 sm:col-span-1">
              {def.bilateral ? (
                SIDES.map((side) => {
                  const v = side === "left" ? o.left : o.right;
                  return (
                    <div key={side} className="grid grid-cols-[1rem_1fr_1.25rem] items-center gap-2 text-xs text-muted-foreground">
                      <span>{side === "left" ? "G" : "D"}</span>
                      <Cells value={v} pain={v === 0} />
                      <span className="tabular-nums text-foreground">{v ?? "–"}</span>
                    </div>
                  );
                })
              ) : (
                <div className="grid grid-cols-[1rem_1fr_1.25rem] items-center gap-2 text-xs text-muted-foreground">
                  <span />
                  <Cells value={o.final} pain={o.state === "pain"} />
                  <span className="tabular-nums text-foreground">{o.final ?? "–"}</span>
                </div>
              )}
            </div>
          </div>
        );
      })}
      <p className="text-xs text-muted-foreground">Chaque case vaut 1 point (maximum 3). Score retenu : le plus bas des deux côtés ; 0 = douleur.</p>
    </div>
  );
}

interface Props {
  date: string;
  protocolVersion: string;
  results: Results;
  resting: Resting;
  coachNotes: string;
  others: Assessment[];
  compareId: string;
  onCompare: (id: string) => void;
  onNotes: (v: string) => void;
  onIdeas: (v: string) => void;
  athleteNote: string;
  sharedResting: SharedResting[];
  nextReviewDate: string | null;
  onShare: (patch: { athleteNote?: string; sharedResting?: SharedResting[]; nextReviewDate?: string | null }) => void;
}

export function SummaryView({ date, protocolVersion, results, resting, coachNotes, others, compareId, onCompare, onNotes, onIdeas, athleteNote, sharedResting, nextReviewDate, onShare }: Props) {
  const s = summarize(results);
  const list = priorities(results);
  const rest = restingLines(resting);
  const [showProtocol, setShowProtocol] = useState(false);
  const other = others.find((o) => o.id === compareId);
  const cmp = other ? compareAssessments({ protocolVersion: other.protocolVersion, results: other.results }, { protocolVersion, results }) : null;
  const sign = (n: number | null) => (n === null ? "–" : n > 0 ? "+" + n : String(n));
  const suggestion = genericIdeas(results);
  const shareable = (Object.keys(SHARED_RESTING) as SharedResting[]).map((key) => ({ key, value: sharedRestingValue(resting, key) })).filter((x) => x.value);

  return (
    <div className="space-y-5">
      <section className="rounded-2xl border bg-card p-4 sm:p-5" aria-label="Score global">
        <div className="flex flex-wrap items-end gap-x-4 gap-y-1">
          {s.complete ? (
            <p className="text-5xl font-bold tracking-tight tabular-nums" data-testid="fms-total">{s.total}<span className="text-2xl font-semibold text-muted-foreground"> / 21</span></p>
          ) : (
            <p className="text-2xl font-bold tracking-tight" data-testid="fms-total">Score incomplet</p>
          )}
          <p className="pb-1 text-sm text-muted-foreground">
            {s.complete ? "Total des sept mouvements" : `${s.finalized} mouvement${s.finalized > 1 ? "s" : ""} finalisé${s.finalized > 1 ? "s" : ""} sur 7 · pas de total tant qu'il en manque`}
          </p>
        </div>
        {s.hasPain && (
          <p className="mt-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm font-medium text-destructive">
            Douleur signalée : mouvement coté 0. Conseiller l'avis d'un professionnel de santé ; ce bilan ne pose aucun diagnostic.
          </p>
        )}
        <div className="mt-4"><ScoreChart outcomes={s.outcomes} /></div>
      </section>

      <section className="rounded-2xl border bg-card p-4" aria-label="Mobilité de cheville">
        <h3 className="text-sm font-semibold">Mobilité de cheville <span className="font-normal text-muted-foreground">· hors total</span></h3>
        <div className="mt-2 flex flex-wrap gap-2">
          {SIDES.map((side) => {
            const a = results.ankle[side];
            return (
              <span key={side} className={cn("rounded-full border px-3 py-1.5 text-sm",
                a.pain ? "border-destructive/40 bg-destructive/10 text-destructive" : a.result === "green" ? "border-success/40 bg-success/15" : a.result === "yellow" ? "border-warning/50 bg-warning/20" : a.result === "red" ? "border-destructive/40 bg-destructive/10" : "bg-muted text-muted-foreground")}>
                {SIDE_LABEL[side]} : {a.result ? ANKLE.results[a.result].label : "non renseigné"}{a.pain && " · douleur"}
              </span>
            );
          })}
        </div>
      </section>

      <section className="rounded-2xl border bg-card p-4" aria-label="Points relevés">
        <h3 className="text-sm font-semibold">Points relevés, par ordre de priorité</h3>
        {list.length ? (
          <ol className="mt-2 space-y-2">
            {list.map((p, i) => (
              <li key={i} className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-3" data-priority={p.kind}>
                <span className={cn("w-fit shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold", PRIORITY_TONE[p.kind])}>{p.label}</span>
                <span className="text-sm"><span className="font-medium">{p.title}</span> <span className="text-muted-foreground">— {p.detail}</span></span>
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-2 text-sm text-muted-foreground">Aucun point relevé sur les mouvements cotés.</p>
        )}
        <p className="mt-3 text-xs text-muted-foreground">Constats de mouvement uniquement : un score ne désigne ni une cause anatomique ni un risque.</p>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="space-y-1.5">
          <Label htmlFor="fa-notes">Commentaire du coach <span className="font-normal text-muted-foreground">· interne, jamais montré à l'athlète</span></Label>
          <Textarea className="text-base" id="fa-notes" rows={5} maxLength={4000} value={coachNotes} onChange={(e) => onNotes(e.target.value)} placeholder="Ce que vous retenez de la passation" />
        </div>
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="fa-ideas">Pistes de travail <span className="font-normal text-muted-foreground">· génériques, à adapter</span></Label>
            {suggestion && (
              <Button type="button" variant="outline" className="min-h-11" onClick={() => onIdeas([results.ideas?.trim(), suggestion].filter(Boolean).join("\n"))}>Proposer</Button>
            )}
          </div>
          <Textarea className="text-base" id="fa-ideas" rows={5} maxLength={3000} value={results.ideas ?? ""} onChange={(e) => onIdeas(e.target.value)} placeholder="Idées d'exercices, non prescriptives" />
          <p className="text-xs text-muted-foreground">Jamais pour un mouvement douloureux : la douleur s'oriente vers un professionnel de santé.</p>
        </div>
      </section>

      <section className="space-y-4 rounded-2xl border bg-card p-4" aria-label="Rapport de l'athlète" data-testid="fa-share">
        <div>
          <h3 className="text-sm font-semibold">Dans le rapport de l'athlète</h3>
          <p className="text-xs text-muted-foreground">
            {s.complete ? "Une fois terminé, ce bilan apparaît dans le chapitre « Comment ton corps bouge » du rapport athlète." : "Un bilan sans total n'est pas publié dans le rapport athlète."} Le commentaire interne, les notes de passation et les pistes de travail n'y figurent jamais.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="fa-athlete-note">Mot pour l'athlète <span className="font-normal text-muted-foreground">· facultatif</span></Label>
          <Textarea className="text-base" id="fa-athlete-note" rows={3} maxLength={1500} value={athleteNote} onChange={(e) => onShare({ athleteNote: e.target.value })} placeholder="Ce que l'athlète doit retenir, avec vos mots" />
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_12rem]">
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Mesures au repos à partager</legend>
            {shareable.length ? shareable.map(({ key, value }) => (
              <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 text-sm">
                <Checkbox checked={sharedResting.includes(key)} onCheckedChange={(on) => onShare({ sharedResting: on ? [...sharedResting.filter((k) => k !== key), key] : sharedResting.filter((k) => k !== key) })} />
                <span className="flex-1">{SHARED_RESTING[key]}</span><span className="font-medium tabular-nums">{value}</span>
              </label>
            )) : <p className="text-xs text-muted-foreground">Aucune mesure au repos relevée.</p>}
            <p className="text-xs text-muted-foreground">Rien n'est partagé sans être coché. Les notes ne sont jamais partagées.</p>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="fa-review">Prochaine réévaluation</Label>
            <Input id="fa-review" type="date" className="h-12 min-w-0 text-base" value={nextReviewDate ?? ""} min={date} max="2100-12-31" onChange={(e) => onShare({ nextReviewDate: e.target.value || null })} />
          </div>
        </div>
      </section>

      {rest.length > 0 && (
        <section className="rounded-2xl border bg-card p-4" aria-label="Mesures au repos">
          <h3 className="text-sm font-semibold">Mesures au repos</h3>
          <dl className="mt-2 grid grid-cols-1 gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
            {rest.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b py-1"><dt className="text-muted-foreground">{k}</dt><dd className="text-right font-medium">{v}</dd></div>
            ))}
          </dl>
          <p className="mt-2 text-xs text-muted-foreground">Valeurs relevées, sans interprétation médicale.</p>
        </section>
      )}

      <section className="rounded-2xl border bg-card p-4" aria-label="Comparaison">
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-sm font-semibold">Comparer avec un autre bilan</h3>
          <Select value={compareId || "none"} onValueChange={(v) => onCompare(v === "none" ? "" : v)}>
            <SelectTrigger className="h-12 w-full min-w-0 text-base sm:w-64" aria-label="Bilan à comparer"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{others.length ? "Aucun" : "Aucun autre bilan"}</SelectItem>
              {others.map((o) => <SelectItem key={o.id} value={o.id}>{frDate(o.date)} · {o.status === "completed" ? "terminé" : "brouillon"}</SelectItem>)}
            </SelectContent>
          </Select>
        </div>
        {cmp && other && (cmp.comparable ? (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-sm" data-testid="fms-comparison">
              <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-1 font-medium">Mouvement</th><th className="font-medium">{frDate(other.date)}</th><th className="font-medium">{frDate(date)}</th><th className="font-medium">Écart</th></tr></thead>
              <tbody>
                {cmp.rows.map((r) => (
                  <tr key={r.id} className="border-t"><td className="py-1.5">{TESTS[r.id].name}</td><td className="tabular-nums">{r.before ?? "–"}</td><td className="tabular-nums">{r.after ?? "–"}</td><td className="font-semibold tabular-nums">{sign(r.delta)}</td></tr>
                ))}
                <tr className="border-t font-semibold"><td className="py-1.5">Total</td><td className="tabular-nums">{cmp.totalBefore ?? "incomplet"}</td><td className="tabular-nums">{cmp.totalAfter ?? "incomplet"}</td><td className="tabular-nums">{sign(cmp.totalDelta)}</td></tr>
              </tbody>
            </table>
            <p className="mt-2 text-xs text-muted-foreground">Écarts bruts entre deux dates, sans extrapolation.</p>
          </div>
        ) : <p className="mt-3 text-sm text-muted-foreground" data-testid="fms-comparison">{cmp.reason}</p>)}
      </section>

      <section className="rounded-2xl border bg-card p-4 text-sm">
        <button type="button" className="flex min-h-11 w-full items-center justify-between text-left font-semibold" aria-expanded={showProtocol} onClick={() => setShowProtocol((v) => !v)}>
          Protocole et sources <span className="text-xs font-normal text-muted-foreground">{protocolVersion === PROTOCOL_VERSION ? PROTOCOL_LABEL : protocolVersion}</span>
        </button>
        {showProtocol && (
          <div className="mt-2 space-y-2 text-muted-foreground">
            <ul className="list-disc space-y-1 pl-5">{PROTOCOL_RULES.map((r) => <li key={r}>{r}</li>)}</ul>
            <ul className="space-y-1">
              {PROTOCOL_SOURCES.map((x) => (
                <li key={x.url}><a className="font-medium text-primary underline" href={x.url} target="_blank" rel="noreferrer">{x.label}</a> — {x.use}</li>
              ))}
            </ul>
            <p>Version conservée avec ce bilan : <code>{protocolVersion}</code>. Critères reformulés en français ; le manuel reste la référence.</p>
          </div>
        )}
      </section>
    </div>
  );
}
