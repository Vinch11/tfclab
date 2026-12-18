import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { FIGURES } from "@/lib/functionalAssessment/figures";
import { TESTS, type TestId } from "@/lib/functionalAssessment/protocol";
import { SIDES, SIDE_LABEL, type Results, type Score, type Side, type TestResult } from "@/lib/functionalAssessment/model";
import { scoreTest, suggestShoulderScore } from "@/lib/functionalAssessment/scoring";
import { stateText } from "@/lib/functionalAssessment/reportHTML";
import { FmsFigure } from "./FmsFigure";
import { ClearingButtons, PainNotice, ScoreButtons, ToggleChips } from "./ScoreControls";

const numberOrNull = (v: string) => {
  if (v.trim() === "") return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

export function ProtocolCard({ id }: { id: TestId | "ankle" }) {
  const figures = FIGURES[id];
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-3">
        {figures.map((f) => <FmsFigure key={f.title} figure={f} />)}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">Photos de démonstration générées. Appuyer pour agrandir et voir le schéma précis du protocole ; celui-ci et les critères écrits restent les repères de cotation.</p>
    </div>
  );
}

export function Steps({ equipment, goal, steps, sideRule }: { equipment: string; goal: string; steps: readonly string[]; sideRule?: string }) {
  return (
    <div className="space-y-2 text-sm">
      <p><span className="font-semibold">Objectif.</span> {goal}</p>
      <p><span className="font-semibold">Matériel.</span> {equipment}{sideRule ? ` · ${sideRule}` : ""}</p>
      <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
        {steps.map((s) => <li key={s}>{s}</li>)}
      </ol>
    </div>
  );
}

export function TestStep({ id, results, onChange }: { id: TestId; results: Results; onChange: (patch: Partial<TestResult>) => void }) {
  const def = TESTS[id];
  const r = results.tests[id];
  const outcome = scoreTest(results, id);
  const toggleComp = (c: string) => {
    const cur = r.compensations ?? [];
    onChange({ compensations: cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c] });
  };
  const gap = (side: Side) => (side === "left" ? r.gapLeftCm : r.gapRightCm);

  return (
    <div className="grid gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <ProtocolCard id={id} />
        <Steps equipment={def.equipment} goal={def.goal} steps={def.steps} sideRule={def.sideRule} />
      </div>

      <div className="space-y-4">
        <section aria-label="Critères de cotation" className="rounded-2xl border bg-card p-3">
          <ul className="space-y-2 text-sm">
            {([3, 2, 1] as const).map((n) => (
              <li key={n} className="flex gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-base font-bold text-primary">{n}</span>
                <span className="pt-1 leading-snug">{def.criteria[n].join(" · ")}</span>
              </li>
            ))}
            <li className="flex gap-3">
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-destructive/10 text-base font-bold text-destructive">0</span>
              <span className="pt-1 leading-snug">Douleur à n'importe quel moment du mouvement{def.clearing ? " ou du test de dégagement" : ""}</span>
            </li>
          </ul>
        </section>

        {id === "rotary_stability" && <p className="text-xs text-muted-foreground">Version 2021 : le score 2 reste homolatéral. La variante diagonale et le contact coude-genou de l'ancien protocole ne sont pas utilisés.</p>}
        {id === "shoulder_mobility" && (
          <section className="grid grid-cols-3 gap-2 rounded-2xl border bg-card p-3" aria-label="Mesures facultatives">
            {([["handLengthCm", "Main (cm)"], ["gapLeftCm", "Écart G (cm)"], ["gapRightCm", "Écart D (cm)"]] as const).map(([key, label]) => (
              <div key={key}>
                <Label htmlFor={"sm-" + key} className="text-xs">{label}</Label>
                <Input id={"sm-" + key} type="number" inputMode="decimal" min={0} step="0.5" className="h-11" value={r[key] ?? ""}
                  onChange={(e) => onChange({ [key]: numberOrNull(e.target.value) })} />
              </div>
            ))}
            <p className="col-span-3 text-xs text-muted-foreground">Facultatif. Avec les deux mesures, un score est proposé ; à égalité avec une limite, le score inférieur.</p>
          </section>
        )}

        {def.bilateral ? (
          SIDES.map((side) => {
            const suggestion = id === "shoulder_mobility" ? suggestShoulderScore(r.handLengthCm, gap(side)) : null;
            return (
              <div key={side} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-semibold">{SIDE_LABEL[side]}</p>
                  {suggestion !== null && r[side] !== suggestion && (
                    <Button type="button" variant="outline" size="sm" onClick={() => onChange({ [side]: suggestion })}>
                      Score proposé : {suggestion} — appliquer
                    </Button>
                  )}
                </div>
                <ScoreButtons label={`${def.name} ${SIDE_LABEL[side].toLowerCase()}`} value={(r[side] ?? null) as Score | null} onChange={(v) => onChange({ [side]: v })} />
              </div>
            );
          })
        ) : (
          <ScoreButtons label={def.name} value={(r.score ?? null) as Score | null} onChange={(v) => onChange({ score: v })} />
        )}

        {def.clearing && (
          <section className="space-y-2 rounded-2xl border bg-card p-3">
            <p className="text-sm"><span className="font-semibold">{def.clearing.name}.</span> <span className="text-muted-foreground">{def.clearing.steps}</span></p>
            {def.clearing.kind === "single" ? (
              <ClearingButtons label={def.clearing.name} value={r.clearing ?? null} onChange={(v) => onChange({ clearing: v })} />
            ) : (
              SIDES.map((side) => (
                <div key={side} className="grid grid-cols-[4.5rem_1fr] items-center gap-2">
                  <span className="text-sm font-medium">{SIDE_LABEL[side]}</span>
                  <ClearingButtons label={`${def.clearing!.name} ${SIDE_LABEL[side].toLowerCase()}`}
                    value={(side === "left" ? r.clearingLeft : r.clearingRight) ?? null}
                    onChange={(v) => onChange(side === "left" ? { clearingLeft: v } : { clearingRight: v })} />
                </div>
              ))
            )}
          </section>
        )}

        {outcome.state === "pain" && <PainNotice />}

        <p className="text-sm" data-testid="test-outcome">
          <span className="text-muted-foreground">Score retenu : </span>
          <strong>{stateText(outcome)}</strong>
          {outcome.state === "pain" && <span className="text-muted-foreground"> · {outcome.painSources.join(" · ")}</span>}
          {outcome.state === "incomplete" && <span className="text-muted-foreground"> · reste : {outcome.missing.join(", ").toLowerCase()}</span>}
          {outcome.asymmetry ? <span className="text-muted-foreground"> · asymétrie G {outcome.left} / D {outcome.right}</span> : null}
        </p>

        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">Compensations observées</p>
          <ToggleChips label="Compensations observées" options={def.compensations} selected={r.compensations ?? []} onToggle={toggleComp} />
          <Input aria-label={`Note sur ${def.name}`} placeholder="Note (facultatif)" maxLength={600} className="h-11" value={r.note ?? ""} onChange={(e) => onChange({ note: e.target.value })} />
        </div>
        <p className="text-xs text-muted-foreground">Trois essais au maximum, sans échauffement. Manuel V2.9, {def.manualPage}.</p>
      </div>
    </div>
  );
}
