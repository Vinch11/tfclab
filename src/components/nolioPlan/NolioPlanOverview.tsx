/**
 * Planification en un coup d'œil d'un plan Nolio : une seule frise (phases et chantiers, charge,
 * séances clés, repères, limiteurs travaillés), puis, sur demande, le détail des blocs et des
 * limiteurs. Lecture seule ; calculs dans `lib/nolioPlan/planOverview`, dessin dans `planBoard`.
 */
import { useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, Flag } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { weekRanges, type BlockOverview, type LimiterOverview, type PlanOverview } from "@/lib/nolioPlan/planOverview";
import { boardLegend, renderPlanBoardSVG, SCREEN_BOARD_PALETTE } from "@/lib/nolioPlan/planBoard";

const fmtH = (min: number) => { const m = Math.round(min); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`; };
const pct = (x: number) => `${Math.round(x * 100)} %`;
const addDays = (iso: string, n: number) => { const d = new Date(`${iso}T12:00:00`); d.setDate(d.getDate() + n); return d.toLocaleDateString("fr-FR", { day: "2-digit", month: "2-digit" }); };

const COLORS = {
  moderate: "hsl(var(--success))",
  heavy: "hsl(var(--warning))",
  severe: "hsl(var(--destructive))",
  unclassified: "hsl(var(--muted-foreground) / 0.35)",
  strength: "hsl(var(--muted-foreground) / 0.7)",
  load: "hsl(var(--primary))",
};
const STATUS: Record<LimiterOverview["status"], { label: string; className: string }> = {
  limiting: { label: "limitant", className: "bg-destructive/10 text-destructive border-destructive/30" },
  acceptable: { label: "sous-optimal", className: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400" },
  optimal: { label: "dans la cible", className: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-400" },
  unknown: { label: "à confirmer", className: "bg-muted text-muted-foreground" },
};

function ShareBar({ b }: { b: BlockOverview }) {
  const moderate = Math.max(0, 1 - b.heavyShare - b.severeShare);
  return (
    <div className="space-y-1">
      <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
        <span style={{ width: pct(moderate), background: COLORS.moderate }} />
        <span style={{ width: pct(b.heavyShare), background: COLORS.heavy }} />
        <span style={{ width: pct(b.severeShare), background: COLORS.severe }} />
      </div>
      <p className="text-xs text-muted-foreground">Modéré {pct(moderate)} · lourd {pct(b.heavyShare)} · sévère {pct(b.severeShare)} du temps classé</p>
    </div>
  );
}

function BlockCard({ b, start }: { b: BlockOverview; start: string | null }) {
  const dates = start ? `${addDays(start, (b.start - 1) * 7)} → ${addDays(start, b.end * 7 - 1)}` : null;
  const names = Array.from(new Set(b.quality.map(q => q.name)));
  return (
    <div className="rounded-2xl border bg-card p-4 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">{b.name}</p>
        <p className="text-xs text-muted-foreground">S{b.start}{b.end !== b.start ? `–S${b.end}` : ""}{dates ? ` · ${dates}` : ""} · {b.end - b.start + 1} sem.</p>
      </div>
      {b.description && <p className="text-sm leading-relaxed">{b.description}</p>}
      <div className="grid grid-cols-2 gap-2 text-sm">
        <div><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Volume moyen</p><p className="font-semibold">{fmtH(b.avgEnduranceMin)} / sem.</p></div>
        <div><p className="text-[11px] uppercase tracking-wide text-muted-foreground">Force</p><p className="font-semibold">{b.strengthSessions} séance{b.strengthSessions > 1 ? "s" : ""}</p></div>
      </div>
      <ShareBar b={b} />
      {names.length > 0 && (
        <div className="space-y-1">
          <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Séances de qualité ({b.quality.length})</p>
          <ul className="space-y-0.5 text-sm">
            {names.map(n => <li key={n}>· {n} <span className="text-xs text-muted-foreground">({b.quality.filter(q => q.name === n).map(q => `S${q.week}`).join(", ")})</span></li>)}
          </ul>
        </div>
      )}
      {b.notes.length > 0 && (
        <ul className="space-y-1 text-xs">
          {b.notes.map((n, i) => <li key={i} className="flex gap-1.5"><Flag className="size-3.5 mt-0.5 shrink-0 text-primary" /><span><span className="font-medium">S{n.week}</span> · {n.text}</span></li>)}
        </ul>
      )}
    </div>
  );
}

function LimiterRow({ l, weeks }: { l: LimiterOverview; weeks: number }) {
  const [open, setOpen] = useState(false);
  const max = Math.max(1, ...l.perWeek);
  const total = l.sessions.length;
  const s = STATUS[l.status];
  return (
    <div className="rounded-2xl border bg-card p-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <span className="flex size-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">{l.rank}</span>
        <span className="font-semibold">{l.metric}</span>
        <Badge variant="outline" className={`text-[11px] ${s.className}`}>{s.label}</Badge>
        <span className="ml-auto text-xs text-muted-foreground">{total} séance{total > 1 ? "s" : ""}</span>
      </div>
      <div className="grid gap-0.5" style={{ gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` }} role="img" aria-label={`${l.metric} : séances par semaine, ${weekRanges(l.perWeek) || "aucune"}`}>
        {l.perWeek.map((n, i) => (
          <div key={i} title={`S${i + 1} : ${n} séance${n > 1 ? "s" : ""}`} className="h-5 rounded-sm" style={{ background: n ? `hsl(var(--primary) / ${0.25 + 0.75 * (n / max)})` : "hsl(var(--muted))" }} />
        ))}
      </div>
      <div className="flex justify-between text-[10px] text-muted-foreground"><span>S1</span><span>S{weeks}</span></div>
      {total === 0
        ? <p className="flex gap-1.5 text-xs text-amber-700 dark:text-amber-400"><AlertTriangle className="size-3.5 mt-0.5 shrink-0" />Aucune séance ne le travaille selon la règle ci-dessous.</p>
        : <p className="text-sm">Travaillé {weekRanges(l.perWeek)}{l.namedIn.length ? <> · chantier nommé dans <span className="font-medium">{l.namedIn.join(", ")}</span></> : null}</p>}
      <p className="text-xs text-muted-foreground">Compté : {l.rule}.</p>
      {total > 0 && (
        <button type="button" className="inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary" aria-expanded={open} onClick={() => setOpen(o => !o)}>
          <ChevronDown className={`size-3.5 transition-transform ${open ? "rotate-180" : ""}`} /> {open ? "Masquer les séances" : "Voir les séances"}
        </button>
      )}
      {open && <ul className="space-y-0.5 text-xs">{l.sessions.map((x, i) => <li key={i}><span className="font-medium">S{x.week}</span> · {x.name}</li>)}</ul>}
    </div>
  );
}

export function NolioPlanOverview({ overview, start, gridNote, limitersMissing }: { overview: PlanOverview; start: string | null; gridNote: string; limitersMissing: boolean }) {
  const [details, setDetails] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const svg = useMemo(() => renderPlanBoardSVG(overview, { palette: SCREEN_BOARD_PALETTE, start, today }), [overview, start, today]);
  const rises = overview.weeks.filter(w => w.rise != null && w.rise > 15 && !w.race);
  return (
    <Card>
      <CardHeader className="p-4 pb-2 space-y-1">
        <CardTitle className="text-base">Planification en un coup d'œil</CardTitle>
        <p className="text-xs text-muted-foreground">Une colonne par semaine : phases et chantiers, charge, séances clés, repères et limiteurs travaillés. Survolez ou touchez une case pour le détail.</p>
      </CardHeader>
      <CardContent className="p-4 pt-0 space-y-3">
        <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Planification en un coup d'œil">
          <div className="min-w-[760px]" dangerouslySetInnerHTML={{ __html: svg }} />
        </div>
        <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
          {boardLegend(SCREEN_BOARD_PALETTE).map(i => (
            <li key={i.label} className="inline-flex items-center gap-1.5">
              <span className={i.shape === "line" ? "inline-block h-0.5 w-4 rounded" : i.shape === "dot" ? "inline-block size-2.5 rounded-full" : "inline-block size-3 rounded-sm"} style={{ background: i.color }} />{i.label}
            </li>
          ))}
          <li className="inline-flex items-center gap-1.5"><span className="inline-block size-2.5 rounded-full" style={{ background: SCREEN_BOARD_PALETTE.heavy }} /><span className="inline-block size-2.5 rounded-full" style={{ background: SCREEN_BOARD_PALETTE.severe }} />séance clé (≥ 10 min lourd / ≥ 4 min sévère)</li>
        </ul>
        {rises.length > 0 && (
          <p className="flex gap-1.5 text-xs text-amber-700 dark:text-amber-400"><AlertTriangle className="size-3.5 mt-0.5 shrink-0" />
            Volume en hausse de plus de 15 % par rapport à la plus grosse des 3 semaines précédentes : {rises.map(w => `S${w.week} (+${w.rise} %)`).join(", ")}.
          </p>
        )}
        {limitersMissing && <p className="text-xs text-muted-foreground">Aucun limiteur dans le diagnostic TFCL de cet athlète : complétez son bilan pour voir quels limiteurs le plan travaille.</p>}
        <p className="text-xs text-muted-foreground">{gridNote} {pct(overview.structuredShare)} du volume est calculé depuis les cibles du déroulé Nolio, le reste d'après le texte des séances. Charge = RPE de séance × minutes (UA).</p>
        <button type="button" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-primary" aria-expanded={details} onClick={() => setDetails(d => !d)}>
          <ChevronDown className={`size-4 transition-transform ${details ? "rotate-180" : ""}`} /> {details ? "Masquer le détail des blocs et des limiteurs" : "Détail des blocs et des limiteurs"}
        </button>
        {details && (
          <div className="space-y-3">
            <div className="grid gap-3 lg:grid-cols-2">{overview.blocks.map(b => <BlockCard key={`${b.name}-${b.start}`} b={b} start={start} />)}</div>
            {!limitersMissing && <div className="grid gap-3 lg:grid-cols-2">{overview.limiters.map(l => <LimiterRow key={l.metric} l={l} weeks={overview.weeks.length} />)}</div>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
