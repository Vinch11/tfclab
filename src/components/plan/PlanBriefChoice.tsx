import { Checkbox } from "@/components/ui/checkbox";
import type { PlanBriefSelection } from "@/lib/aiBrief/planBrief";

interface Props {
  brief: PlanBriefSelection;
  checked: boolean;
  onChange: (selected: boolean) => void;
  disabled: boolean;
}

export function PlanBriefChoice({ brief, checked, onChange, disabled }: Props) {
  return (
    <section className="min-w-0 space-y-2 rounded-2xl border bg-card p-4 text-sm">
      <label className="flex items-start gap-3 font-medium">
        <Checkbox className="mt-0.5" checked={checked} disabled={disabled} onCheckedChange={v => onChange(v === true)} />
        Inclure les compléments du Brief IA
      </label>
      <p className="text-xs leading-relaxed text-muted-foreground">
        Le diagnostic est déjà pris en compte. Coche pour transmettre les extraits ci-dessous au moteur IA lors de la génération.
        Vérifie la période et les éventuelles notes personnelles. Les réglages du plan restent prioritaires.
      </p>
      {(brief.restDays.length > 0 || brief.preferredRunDay) && (
        <div className="flex flex-wrap gap-1.5 text-xs">
          {brief.restDays.map(day => <span className="rounded-full bg-muted px-2.5 py-1" key={day}>Repos le {day}</span>)}
          {brief.preferredRunDay && <span className="rounded-full bg-primary/10 px-2.5 py-1 text-primary">Piste privilégiée le {brief.preferredRunDay}</span>}
        </div>
      )}
      <details>
        <summary className="cursor-pointer text-xs font-medium text-primary">
          Voir les extraits ({brief.entries.length}){brief.shortened ? " · texte raccourci" : ""}
        </summary>
        <dl className="mt-3 max-h-64 space-y-3 overflow-y-auto text-xs leading-relaxed">
          {brief.entries.map(({ label, value }) =>
            <div key={label}>
              <dt className="font-semibold">{label}</dt>
              <dd className="whitespace-pre-wrap [overflow-wrap:anywhere] text-muted-foreground">{value}</dd>
            </div>)}
        </dl>
      </details>
    </section>
  );
}
