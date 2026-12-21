import { Bike, Footprints } from "lucide-react";
import { ReferenceGauge } from "@/components/charts/ReferenceGauge";
import { getAmbitionDefinition, type AmbitionLevel } from "@/types/ambitionLevel";
import { getObjectifLabel, type ObjectifType } from "@/types/athlete";
import type { CoachingCompassInput, TFCLCoachingCompassResult } from "@/lib/coachingCompass/types";
import { buildFactorStates, fmt, type FactorRow } from "@/lib/coachingCompass/factorStates";
import { compassEvidence } from "@/lib/coachingCompass/referenceRegistry";
import { MeasureStatus } from "@/components/ObservedFactors";

const TIER = {
  measured: { label: "Mesuré", hint: "Cohorte publiée du même niveau", cls: "bg-[var(--mint)] text-accent" },
  derived: { label: "Dérivé", hint: "Calculé à partir de cohortes publiées", cls: "bg-[var(--lavender)] text-primary" },
  cohort: { label: "Cohorte", hint: "Moyenne publiée, sans seuil de réussite", cls: "bg-[var(--mint)] text-accent" },
  observed: { label: "Observé", hint: "Mesure de l’athlète, sans cible publiée", cls: "bg-[var(--lavender)] text-primary" },
  coaching: { label: "Repère TFCL", hint: "Cible du moteur de plans, valeur de coaching", cls: "bg-muted text-muted-foreground" },
} as const;
const STATE = {
  below: { text: "Sous la zone", cls: "bg-[#fff0ce] text-[#3d2e13]" },
  inside: { text: "Dans la zone", cls: "bg-[var(--mint)] text-accent" },
  above: { text: "Au-dessus de la zone", cls: "bg-[var(--lavender)] text-primary" },
  missing: { text: "À mesurer", cls: "bg-muted text-muted-foreground" },
  none: { text: "Sans repère", cls: "bg-muted text-muted-foreground" },
} as const;

function FactorTile({ r }: { r: FactorRow }) {
  const tier = TIER[r.tier];
  const override = r.state === "below" || r.state === "inside" || r.state === "above" ? r.stateText?.[r.state] : undefined;
  const state = { ...STATE[r.state], text: override ?? STATE[r.state].text };
  const links = r.evidence.map(id => compassEvidence.find(e => e.id === id)).filter((e): e is NonNullable<typeof e> => !!e);
  const range = r.zone && r.zone.low !== r.zone.high ? { min: r.zone.low, max: r.zone.high } : undefined;
  const missing = r.observation == null && r.value == null;
  const zoneText = r.zone ? (r.zone.low === r.zone.high ? fmt(r.zone.low) : fmt(r.zone.low) + "–" + fmt(r.zone.high)) : null;
  return (
    <li className="dashboard-factor-tile compass-step space-y-3" data-factor-state={r.state}>
      <div className="factor-heading flex items-start justify-between gap-2">
        <h4 className="text-sm font-semibold leading-snug">{r.label}</h4>
        <span data-factor-status className={"ui-badge shrink-0 px-2.5 py-1 text-xs " + state.cls}>{state.text}</span>
      </div>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <p className={missing ? "text-base font-medium text-muted-foreground" : "text-3xl font-semibold leading-none tracking-[-0.05em] tabular-nums"}>
          {r.observation ?? (r.value != null ? fmt(r.value) : "non renseigné")}
          {!missing && <span className="ml-1 text-sm font-medium tracking-normal text-muted-foreground">{r.unit}</span>}
        </p>
        {zoneText && <p className="text-sm tabular-nums text-muted-foreground">{r.tier === "coaching" ? "Repère TFCL" : r.tier === "cohort" ? "Repère de lecture" : "Idéal"} <strong className="font-semibold text-foreground">{zoneText} {r.unit}</strong></p>}
      </div>
      {r.value != null && r.zone && r.zone.low > 0 && (
        <ReferenceGauge value={r.value} target={r.zone.point ?? (r.zone.low + r.zone.high) / 2} range={range} unit={r.unit} name={r.label} showLabels={false} />
      )}
      <p className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
        <span data-factor-tier={r.tier} className={"ui-badge px-2 py-0.5 " + tier.cls}>{tier.label}</span>
        <span>{tier.hint}</span>
      </p>
      {r.caption && <p className="text-xs text-muted-foreground">{r.caption}</p>}
      <MeasureStatus r={r} />
      {r.engineNote && <p className="text-xs leading-relaxed text-muted-foreground">{r.engineNote}</p>}
      {r.conversions && (
        <div className="space-y-1" data-testid={"factor-conversions-" + r.key}>
          <p className="text-xs font-medium">{r.conversions.title}</p>
          <table className="w-full table-fixed text-xs tabular-nums">
            <tbody>
              <tr className="text-muted-foreground"><th scope="row" className="w-16 text-left font-medium">{r.conversions.from}</th>{r.conversions.rows.map(c => <td key={c.from} className="text-center">{fmt(c.from)}</td>)}</tr>
              <tr><th scope="row" className="w-16 text-left font-medium">{r.conversions.to}</th>{r.conversions.rows.map(c => <td key={c.from} className={"text-center font-semibold" + (c.to > 100 ? " text-primary" : "")}>{fmt(Math.round(c.to))}</td>)}</tr>
            </tbody>
          </table>
          {r.conversions.note && <p className="text-[11px] leading-relaxed text-muted-foreground">{r.conversions.note}</p>}
        </div>
      )}
      {(r.basis || r.adjustment || links.length > 0) && (
        <details className="text-xs text-muted-foreground">
          <summary className="cursor-pointer py-1 font-medium text-foreground">D’où vient cette valeur</summary>
          {r.basis && <p className="pb-1 leading-relaxed">{r.basis}</p>}
          {r.adjustment && <p className="pb-1 leading-relaxed">{r.adjustment}</p>}
          {links.map(e => <p key={e.id}><a className="underline" href={e.url} target="_blank" rel="noreferrer">{e.title}</a></p>)}
        </details>
      )}
    </li>
  );
}

/**
 * État de chaque facteur du profil face au repère TFCL du moteur (même repère que le radar),
 * avec l’idéal des études pour comparaison. Affichage seul : ne touche ni le classement ni les plans.
 * Le classement des écarts vit dans la carte « Limiteurs hiérarchisés ».
 */
export function DashboardFactorStates({ input, compass }: { input: CoachingCompassInput; compass: TFCLCoachingCompassResult }) {
  const { sections } = buildFactorStates(input, compass);
  if (!sections.length) return null;
  const objective = getObjectifLabel(input.objectif as ObjectifType);
  const ambition = getAmbitionDefinition(input.ambition as AmbitionLevel).label;
  return (
    <section aria-labelledby="dashboard-factors" className="dashboard-factor-panel ui-card min-w-0 space-y-5 rounded-3xl border bg-card p-5 sm:p-7">
      <div>
        <h2 id="dashboard-factors" className="text-xl font-semibold tracking-[-0.04em] sm:text-2xl">État des facteurs face aux repères</h2>
        <p className="text-sm text-muted-foreground">Objectif {objective} · ambition {ambition}</p>
      </div>
      <div className={"dashboard-factor-groups grid gap-6 " + (sections.length > 1 ? "md:grid-cols-2" : "")}>
        {sections.map(s => (
          <div key={s.sport} className="min-w-0">
            <h3 className="mb-3 flex items-center gap-2 text-base font-semibold">
              {s.sport === "bike" ? <Bike aria-hidden className="size-5 text-primary" /> : <Footprints aria-hidden className="size-5 text-primary" />}
              {s.sport === "bike" ? "Vélo" : "Course à pied"}
            </h3>
            <ul className="dashboard-factor-list space-y-3">{s.rows.map(r => <FactorTile key={r.key} r={r} />)}</ul>
          </div>
        ))}
      </div>
      <details className="text-xs leading-relaxed text-muted-foreground">
        <summary className="cursor-pointer py-1 font-medium text-foreground">Comment lire ces repères</summary>
        « Mesuré » : moyenne d’une cohorte publiée du niveau correspondant. « Dérivé » : calculé à partir de cohortes publiées par une règle écrite, faute de cohorte directe.
        « Observé » : mesure propre à l’athlète (seuil critique, réserve anaérobie, durabilité), affichée sans cible ni classement faute de norme publiée. « Repère TFCL » : cible du moteur de plans, valeur de coaching sans cohorte publiée ; c’est le repère du radar, du classement des limiteurs et des plans. Quand un idéal des études existe, il est rappelé dessous pour comparaison. Natation : aucune cohorte lue, aucun idéal affiché.
        La zone est la moyenne ± ½ écart-type : une largeur de lecture, pas un seuil de réussite.
        L’idéal des études est affiché pour comparaison : il ne modifie ni le classement des limiteurs ni les plans.
      </details>
    </section>
  );
}
