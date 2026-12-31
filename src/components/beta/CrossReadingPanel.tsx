import { shortPowerRatioLines, sprintMeanRatioLine } from "@/lib/beta/nativeGIndex";
import { FlaskConical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { BETA_AXES, BETA_SOURCES, type CrossReading, type ObsRow } from "@/lib/beta/crossReading";
import { VERDICT_LABEL } from "@/lib/beta/betaProjection";

/** Distinct zone for anything experimental: dashed outline, flask and « Bêta » label. */
export function ExperimentalZone({ title, children, testId }: { title: string; children: React.ReactNode; testId?: string }) {
  return (
    <section data-testid={testId ?? "beta-zone"} aria-label={`${title} — expérimental`}
      className="rounded-[20px] border border-dashed border-primary/50 bg-primary/[0.04] p-4 sm:p-5 print:break-inside-avoid">
      <header className="mb-3 flex flex-wrap items-center gap-2">
        <FlaskConical className="h-4 w-4 shrink-0 text-primary" aria-hidden />
        <h3 className="text-sm font-semibold text-foreground">{title}</h3>
        <Badge variant="outline" className="border-primary/40 text-primary">Bêta · expérimental</Badge>
      </header>
      {children}
    </section>
  );
}

const stateTone = (state: ObsRow["state"]) =>
  state === "indetermine" || state === "non_applicable" || state === "enregistre" ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary";

function ObservationCard({ row }: { row: ObsRow }) {
  return (
    <li data-testid={`beta-obs-${row.key}`} className="rounded-2xl bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-medium text-foreground">{row.label}</p>
        <p className="text-base font-semibold tabular-nums text-foreground">{row.display}</p>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
        <span className={cn("rounded-full px-2 py-0.5 font-medium", stateTone(row.state))}>{row.stateLabel}</span>
        {row.state !== "indetermine" && !row.independent && (
          <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground">Non comptée deux fois</span>
        )}
        <span className="text-muted-foreground">Provenance : {row.provenance}</span>
      </div>
      {row.limitations.length > 0 && <p className="mt-1.5 text-xs text-muted-foreground"><strong>Lecture à confirmer :</strong> {row.limitations.join(" ")}</p>}
      {row.gap && <p className="mt-1.5 text-xs text-foreground">{row.gap}</p>}
      {row.notes.length > 0 && (
        <ul className="mt-1.5 space-y-0.5 text-xs leading-snug text-muted-foreground">
          {row.notes.map((n) => <li key={n}>{n}</li>)}
        </ul>
      )}
    </li>
  );
}

const pct = (v: number, min: number, max: number) => `${Math.max(0, Math.min(100, ((v - min) / (max - min)) * 100))}%`;
const dec2 = (v: number) => v.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Sortie native sur l'échelle héritée de l'estimateur : point, enveloppe heuristique et, s'ils sont évalués, les deux repères historiques. */
export function GIndexTrack({ reading }: { reading: CrossReading }) {
  const n = reading.gIndex.native;
  if (!n.scale || n.value == null) return null;
  const { min, max } = n.scale;
  return (
    <div className="mt-3" data-testid="beta-gindex-track">
      <div role="img" className="relative h-9"
        aria-label={`Sortie native ${reading.gIndex.display}, enveloppe ${reading.gIndex.envelope}, sur l'échelle héritée de l'estimateur de ${dec2(min)} à ${dec2(max)}`}>
        <div className="absolute inset-x-0 top-[14px] h-2 rounded-full bg-muted" />
        {n.comparison.ranges.map((r, i) => (
          <div key={r.label} title={r.label} className={cn("absolute h-5 rounded-md border-2 border-foreground/45", i === 0 ? "top-[8px] border-dashed" : "top-[8px] border-dotted")}
            style={{ left: pct(r.min, min, max), width: `calc(${pct(r.max, min, max)} - ${pct(r.min, min, max)})` }} />
        ))}
        {n.envelope && <div className="absolute top-[14px] h-2 rounded-full bg-primary/40" style={{ left: pct(n.envelope.low, min, max), width: `calc(${pct(n.envelope.high, min, max)} - ${pct(n.envelope.low, min, max)})` }} />}
        <div className="absolute top-[7px] h-[22px] w-1.5 -translate-x-1/2 rounded-full bg-primary" style={{ left: pct(n.value, min, max) }} />
      </div>
      <div className="flex justify-between text-[11px] tabular-nums text-muted-foreground"><span>{dec2(min)}</span><span>échelle héritée de l'estimateur · sans unité validée</span><span>{dec2(max)}</span></div>
      <p className="mt-1 text-[11px] leading-snug text-muted-foreground">
        Trait : sortie native. Bande pleine : enveloppe heuristique{n.comparison.ranges.length ? ". Cadre en tirets : repère historique par ambition ; cadre en pointillés : repère canonique par objectif (non calibrés)" : ""}.
      </p>
      {!!n.tierBoundaryProbe?.length&&<div className="mt-3 space-y-2 rounded-xl border border-amber-500/30 bg-amber-500/[0.06] p-2.5" data-testid="beta-tier-boundary">
        <p className="text-xs font-semibold">Sensibilité du modèle · comparaison suspendue</p>
        <p className="text-[11px] text-muted-foreground">Bascule des pondérations à FTP / puissance 5 min = 85 %.</p>
        {n.tierBoundaryProbe.map(probe=><div key={probe.field+":"+probe.adjacentW} className="grid min-w-0 grid-cols-2 gap-2">
          <div className="min-w-0 rounded-lg bg-card p-2"><p className="text-[11px] text-muted-foreground">Sortie du bilan</p><p className="text-lg font-semibold tabular-nums">{dec2(probe.recordedOutput)}</p><p className="text-xs tabular-nums">{probe.field==="ftp"?"FTP":"5 min"} · {probe.recordedW} W</p></div>
          <div className="min-w-0 rounded-lg border border-dashed border-amber-500/50 p-2"><p className="text-[11px] text-muted-foreground">Test numérique (non mesuré)</p><p className="text-lg font-semibold tabular-nums">{probe.adjacentOutput==null?"—":dec2(probe.adjacentOutput)}</p><p className="text-xs tabular-nums">{probe.field==="ftp"?"FTP":"5 min"} · {probe.adjacentW} W</p></div>
        </div>)}
        <p className="text-[11px] leading-snug text-muted-foreground">Le test adjacent ne représente ni une mesure, ni une marge d'erreur, ni une évolution de l'athlète.</p>
      </div>}
    </div>
  );
}

/** Shared panel: it only renders the native reading carried by a CrossReading. */
export function GIndexPanel({ reading }: { reading: CrossReading }) {
  const g = reading.gIndex;
  const n = g.native;
  const tone = g.status === "piste" ? "bg-warning/15 text-foreground" : g.status === "caracteristique" || g.status === "exploratoire" ? "bg-primary/10 text-primary" : "bg-muted text-muted-foreground";
  return (
    <div data-testid="beta-gindex" data-status={g.status} className="rounded-2xl bg-card p-3 sm:p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-sm font-medium text-foreground">G-Index · limiteur potentiel à part entière</p>
        <p className="text-2xl font-semibold tabular-nums text-foreground" data-testid="beta-gindex-value">{g.display}</p>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs">
        <span data-testid="beta-gindex-status" className={cn("rounded-full px-2 py-0.5 font-medium", tone)}>{g.statusLabel}</span>
        <span className="rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground">Rang : aucun</span>
        {n.value != null && <span className="text-muted-foreground" data-testid="beta-gindex-envelope">Enveloppe {g.envelope}</span>}
      </div>
      <GIndexTrack reading={reading} />
      <dl className="mt-2 space-y-1.5 text-xs leading-snug">
        <div><dt className="font-medium text-foreground">Lecture du profil</dt><dd className="text-muted-foreground">{g.profileLine}</dd></div>
        <div><dt className="font-medium text-foreground">Comparaison à l'objectif et à l'ambition</dt><dd className="text-muted-foreground" data-testid="beta-gindex-comparison">{g.compatibilityLine}</dd></div>
        <div><dt className="font-medium text-foreground">Classement</dt><dd className="text-muted-foreground">{g.rankNote}</dd></div>
      </dl>
      {!!n.shortPowerRatios?.length && <div className="mt-3 rounded-xl border border-border/60 px-3 py-2" data-testid="beta-short-power-ratios">
        <p className="text-xs font-medium text-foreground">Puissances courtes / FTP · lecture mécanique</p>
        <ul className="mt-1 space-y-1 text-xs leading-snug text-muted-foreground">{shortPowerRatioLines(n).map(l=><li key={l}>{l}</li>)}</ul>
      </div>}
      {n.sprintMeanRatio && <div className="mt-3 rounded-xl border border-border/60 px-3 py-2" data-testid="beta-sprint-mean-ratio">
        <p className="text-xs font-medium text-foreground">Vitesse moyenne sur 15 s / VMA · lecture mécanique</p>
        <p className="mt-1 text-xs leading-snug text-muted-foreground">{sprintMeanRatioLine(n)}</p>
      </div>}
      {n.status !== "non_applicable" && (
        <details className="mt-2 text-xs" data-testid="beta-gindex-detail">
          <summary className="flex min-h-11 cursor-pointer items-center font-medium text-primary">Entrées utilisées, écartées et raisons</summary>
          <ul className="space-y-1 leading-snug text-muted-foreground">
            {n.entries.map((e) => (
              <li key={e.field} data-verdict={e.verdict}>
                <span className="font-medium text-foreground">{e.label}</span> : {e.display} · <span className={e.verdict === "utilisee" ? "text-primary" : "text-foreground"}>{VERDICT_LABEL[e.verdict]}</span> · {e.provenance}{e.reason ? ` · ${e.reason}` : ""}
              </li>
            ))}
            {n.formula && <li>Calcul : {n.formula}</li>}
            {n.value != null && <li>{n.envelopeNote}</li>}
            {n.reasons.map((r) => <li key={r}>{r}</li>)}
            {n.comparison.ranges.map((r) => <li key={r.label}>{r.label} : {dec2(r.min)}–{dec2(r.max)} · écart du point natif {r.gap === 0 ? "nul (dans la plage)" : `${r.gap > 0 ? "+" : "−"}${dec2(Math.abs(r.gap))}`}</li>)}
            {n.lactateReference && <li>{n.lactateReference}</li>}
          </ul>
        </details>
      )}
    </div>
  );
}

function AxisTrack({ row }: { row: ObsRow }) {
  if (row.state === "indetermine") {
    return <div role="img" aria-label={`${row.label} : indéterminé`} className="h-2 rounded-full border border-dashed border-muted-foreground/40" />;
  }
  const g = row.gauge;
  if (!g) return <p className="text-[11px] text-muted-foreground">{row.limitations.length ? "Valeur seule : comparaison suspendue." : "Valeur seule : aucune échelle validée pour la situer."}</p>;
  return (
    <div>
      <div role="img" aria-label={`${row.label} ${row.display}. ${g.caption}${g.marker ? `. ${g.marker.label}` : ""}`} className="relative h-4">
        <div className="absolute inset-x-0 top-1 h-2 rounded-full bg-muted" />
        <div className="absolute left-0 top-1 h-2 rounded-full bg-primary/70" style={{ width: pct(g.value, g.min, g.max) }} />
        {g.marker && <div className="absolute top-0 h-4 w-0.5 bg-foreground" style={{ left: pct(g.marker.value, g.min, g.max) }} />}
      </div>
      <p className="text-[11px] leading-snug text-muted-foreground">{g.caption}{g.marker ? ` · trait : ${g.marker.label}` : ""}</p>
    </div>
  );
}

/** Synthèse graphique du Compass bêta : un axe par qualité, valeurs réelles seulement, absence ≠ zéro, aucun score. */
export function BetaCompassChart({ reading }: { reading: CrossReading }) {
  if (!reading.applicable) return null;
  return (
    <div data-testid="beta-compass-chart" className="rounded-2xl bg-card p-3 sm:p-4">
      <p className="text-sm font-medium text-foreground">Axes du profil · ce que le bilan montre réellement</p>
      <p className="text-xs text-muted-foreground">Chaque axe garde son unité : pas de score, pas de note sur 100. Un axe sans donnée reste vide. <span data-testid="beta-independent">{reading.independentCount} lecture(s) retenue(s) sans doublon identifié · décompte technique, pas une preuve d’indépendance physiologique</span>.</p>
      <ul className="mt-3 space-y-3">
        {BETA_AXES.map((axis) => (
          <li key={axis.id} data-testid={`beta-axis-${axis.id}`} className="grid gap-x-4 gap-y-1 sm:grid-cols-[150px_1fr]">
            <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{axis.label}</p>
            <div className="space-y-2">
              {axis.keys.map((k) => reading.rows.find((r) => r.key === k)).filter((r): r is ObsRow => !!r).map((row) => (
                <div key={row.key}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-sm text-foreground">{row.label}</span>
                    <span className="text-sm font-semibold tabular-nums text-foreground">{row.display}</span>
                  </div>
                  <AxisTrack row={row} />
                  <p className="text-[11px] leading-snug text-muted-foreground">
                    {row.stateLabel}{row.state !== "indetermine" && !row.independent ? " · non comptée (entrée déjà utilisée)" : ""}{row.inputs.length ? ` · repose sur : ${row.inputs.join(", ")}` : ""}{row.gap ? ` · ${row.gap}` : ""}{row.limitations.length ? ` · Lecture à confirmer : ${row.limitations.join(" ")}` : ""}
                  </p>
                </div>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export function ObservationsPanel({ reading }: { reading: CrossReading }) {
  if (!reading.applicable) {
    return <p className="text-sm text-muted-foreground" data-testid="beta-not-applicable">Natation : lecture croisée non applicable. Aucune observation n'est affichée.</p>;
  }
  return (
    <details data-testid="beta-observations">
      <summary className="flex min-h-11 cursor-pointer items-center text-xs font-medium text-primary">Détail des observations : provenance et réserves</summary>
      <ul className="grid gap-2 md:grid-cols-2">
        {reading.rows.map((r) => <ObservationCard key={r.key} row={r} />)}
      </ul>
    </details>
  );
}

export function BetaSources() {
  return (
    <ul className="space-y-0.5 text-[11px] leading-snug text-muted-foreground">
      {BETA_SOURCES.map((s) => <li key={s.pmid}>{s.label} (PMID {s.pmid}) — {s.scope}</li>)}
    </ul>
  );
}
