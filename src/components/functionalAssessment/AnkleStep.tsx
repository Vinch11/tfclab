import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { ANKLE } from "@/lib/functionalAssessment/protocol";
import { SIDES, SIDE_LABEL, type AnkleResult, type Results, type Side } from "@/lib/functionalAssessment/model";
import { ProtocolCard, ProtocolDetails, Steps } from "./TestStep";
import { PainNotice } from "./ScoreControls";

const TONE: Record<AnkleResult, string> = {
  green: "border-success bg-success text-success-foreground",
  yellow: "border-warning bg-warning text-warning-foreground",
  red: "border-destructive bg-destructive text-destructive-foreground",
  not_tested: "border-foreground/60 bg-muted text-foreground",
};

export function AnkleStep({ results, onChange }: { results: Results; onChange: (ankle: Results["ankle"]) => void }) {
  const ankle = results.ankle;
  const set = (side: Side, patch: Partial<Results["ankle"]["left"]>) => onChange({ ...ankle, [side]: { ...ankle[side], ...patch } });
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2 lg:gap-5">
      <div className="min-w-0 space-y-3">
        <ProtocolCard id="ankle" />
        <ProtocolDetails title="Protocole et matériel">
          <Steps equipment={ANKLE.equipment} goal={ANKLE.goal} steps={ANKLE.steps} sideRule={ANKLE.sideRule} />
        </ProtocolDetails>
      </div>
      <div className="min-w-0 space-y-4" aria-label="Saisie du résultat">
        <ProtocolDetails title="Lecture du résultat">
          <ul className="space-y-2 text-sm">
            {(["green", "yellow", "red"] as const).map((k) => (
              <li key={k} className="flex items-center gap-3">
                <span className={cn("min-w-16 rounded-lg border px-2 py-1 text-center text-xs font-bold", TONE[k])}>{ANKLE.results[k].label}</span>
                <span className="leading-snug">{ANKLE.results[k].detail}</span>
              </li>
            ))}
          </ul>
        </ProtocolDetails>
        {SIDES.map((side) => (
          <div key={side} className="space-y-2">
            <p className="text-base font-semibold">{SIDE_LABEL[side]} <span className="font-normal text-muted-foreground">· pied arrière</span></p>
            <div role="group" aria-label={`Cheville ${SIDE_LABEL[side].toLowerCase()}`} className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {(Object.keys(ANKLE.results) as AnkleResult[]).map((k) => {
                const on = ankle[side].result === k;
                return (
                  <button key={k} type="button" aria-pressed={on} aria-label={`Cheville ${SIDE_LABEL[side].toLowerCase()} : ${ANKLE.results[k].label.toLowerCase()}`}
                    onClick={() => set(side, { result: on ? null : k })}
                    className={cn("flex min-h-14 min-w-0 items-center justify-center gap-2 rounded-xl border-2 px-2 py-2 text-sm font-semibold transition active:scale-95", on ? TONE[k] : "border-border bg-card hover:border-primary/50")}>
                    <span aria-hidden="true" className={cn("size-3 shrink-0 rounded-full border", on ? "border-current bg-current" : k === "green" ? "border-success bg-success" : k === "yellow" ? "border-warning bg-warning" : k === "red" ? "border-destructive bg-destructive" : "border-muted-foreground bg-muted")} />
                    {ANKLE.results[k].label}
                  </button>
                );
              })}
            </div>
            <button type="button" aria-pressed={ankle[side].pain} onClick={() => set(side, { pain: !ankle[side].pain })}
              className={cn("min-h-12 w-full rounded-xl border-2 px-3 text-sm font-semibold transition",
                ankle[side].pain ? "border-destructive bg-destructive text-destructive-foreground" : "border-destructive/40 bg-card text-destructive hover:bg-destructive/10")}>
              {ankle[side].pain ? `Douleur signalée à ${SIDE_LABEL[side].toLowerCase()}` : `Signaler une douleur à ${SIDE_LABEL[side].toLowerCase()}`}
            </button>
          </div>
        ))}
        {(ankle.left.pain || ankle.right.pain) && <PainNotice />}
        <Input aria-label="Note sur la mobilité de cheville" placeholder="Note : où l'étirement est-il ressenti ? (facultatif)" maxLength={600} className="h-12 min-w-0 text-base"
          value={ankle.note ?? ""} onChange={(e) => onChange({ ...ankle, note: e.target.value })} />
        <p className="text-xs text-muted-foreground">
          Complément hors total : la couleur ne change aucun score. Une douleur à ce test met la fente en ligne à 0, comme le prévoit le manuel V2.9 ({ANKLE.manualPage}).
        </p>
      </div>
    </div>
  );
}
