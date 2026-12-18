import { cn } from "@/lib/utils";
import type { Clearing, Score } from "@/lib/functionalAssessment/model";

const SCORE_HINT: Record<Score, string> = { 0: "Douleur", 1: "Échec", 2: "Compensé", 3: "Conforme" };

/** Quatre grands boutons 0/1/2/3 ; un second appui efface la cotation (retour à « non coté »). */
export function ScoreButtons({ label, value, onChange }: { label: string; value: Score | null; onChange: (v: Score | null) => void }) {
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2 min-[360px]:grid-cols-4">
      {([0, 1, 2, 3] as Score[]).map((n) => {
        const on = value === n;
        return (
          <button
            key={n}
            type="button"
            aria-pressed={on}
            aria-label={`${label} : score ${n}`}
            onClick={() => onChange(on ? null : n)}
            className={cn(
              "flex min-h-[68px] min-w-0 flex-col items-center justify-center rounded-2xl border-2 text-2xl font-bold tabular-nums transition active:scale-95",
              on && n === 0 && "border-destructive bg-destructive text-destructive-foreground",
              on && n > 0 && "border-primary bg-primary text-primary-foreground",
              !on && n === 0 && "border-destructive/40 bg-card text-destructive hover:bg-destructive/10",
              !on && n > 0 && "border-border bg-card text-foreground hover:border-primary/50 hover:bg-primary/5",
            )}
          >
            {n}
            <span className="px-0.5 text-xs font-medium leading-tight opacity-90">{SCORE_HINT[n]}</span>
          </button>
        );
      })}
    </div>
  );
}

/** Test de dégagement : non fait / indolore / douleur. */
export function ClearingButtons({ label, value, onChange }: { label: string; value: Clearing; onChange: (v: Clearing) => void }) {
  const options: [boolean, string][] = [[false, "Indolore"], [true, "Douleur"]];
  return (
    <div role="group" aria-label={label} className="grid grid-cols-2 gap-2">
      {options.map(([v, text]) => {
        const on = value === v;
        return (
          <button
            key={text}
            type="button"
            aria-pressed={on}
            aria-label={`${label} : ${text.toLowerCase()}`}
            onClick={() => onChange(on ? null : v)}
            className={cn(
              "min-h-12 min-w-0 rounded-xl border-2 px-2 text-sm font-semibold transition active:scale-95",
              on && v && "border-destructive bg-destructive text-destructive-foreground",
              on && !v && "border-primary bg-primary text-primary-foreground",
              !on && v && "border-destructive/40 bg-card text-destructive hover:bg-destructive/10",
              !on && !v && "border-border bg-card hover:border-primary/50",
            )}
          >
            {text}
          </button>
        );
      })}
    </div>
  );
}

export function ToggleChips({ label, options, selected, onToggle }: { label: string; options: readonly string[]; selected: string[]; onToggle: (v: string) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <button
            key={o}
            type="button"
            aria-pressed={on}
            onClick={() => onToggle(o)}
            className={cn(
              "min-h-12 rounded-xl border px-3 text-sm transition",
              on ? "border-primary bg-primary/10 font-medium text-primary" : "border-border bg-card text-muted-foreground hover:border-primary/40",
            )}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function PainNotice() {
  return (
    <p role="alert" className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm font-medium text-destructive">
      Douleur signalée : arrêter ce mouvement, score 0. Conseiller l'avis d'un professionnel de santé. Aucun diagnostic n'est posé ici.
    </p>
  );
}
