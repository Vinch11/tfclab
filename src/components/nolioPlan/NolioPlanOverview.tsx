/**
 * Vue d'ensemble d'un plan Nolio pour le coach : charge par semaine (domaines d'intensité et
 * charge RPE × min), chantiers par bloc et limiteurs travaillés. Lecture seule ; les calculs
 * viennent de `lib/nolioPlan/planOverview`.
 */
import { useMemo, useState } from "react";
import { AlertTriangle, ChevronDown, Flag } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { DOMAIN_TEXT, weekRanges, type BlockOverview, type LimiterOverview, type PlanOverview, type WeekOverview } from "@/lib/nolioPlan/planOverview";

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

/** Barres empilées (minutes par domaine) et courbe de charge (RPE × min), une colonne par semaine. */
function LoadChart({ weeks }: { weeks: WeekOverview[] }) {
  const col = 34, left = 40, right = 44, top = 26, h = 170, bottom = 40;
  const W = left + weeks.length * col + right;
  const maxMin = Math.max(60, ...weeks.map(w => w.enduranceMin + w.strengthMin));
  const maxLoad = Math.max(1, ...weeks.map(w => w.foster));
  const hourStep = maxMin > 600 ? 120 : 60;
  const y = (min: number) => top + h - (min / maxMin) * h;
  const yl = (load: number) => top + h - (load / maxLoad) * h;
  const x = (i: number) => left + i * col;
  const line = weeks.map((w, i) => `${i ? "L" : "M"}${x(i) + col / 2},${yl(w.foster)}`).join(" ");
  return (
    <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Charge par semaine">
      <svg width={W} height={top + h + bottom} role="img" aria-label="Minutes par domaine d'intensité et charge RPE × minutes, par semaine" className="block text-foreground">
        {Array.from({ length: Math.floor(maxMin / hourStep) + 1 }, (_, k) => k * hourStep).map(m => (
          <g key={m}>
            <line x1={left - 4} x2={W - right} y1={y(m)} y2={y(m)} stroke="hsl(var(--border))" strokeDasharray="2 3" />
            <text x={left - 8} y={y(m) + 4} fontSize={10} textAnchor="end" fill="hsl(var(--muted-foreground))">{m / 60} h</text>
          </g>
        ))}
        <text x={W - right + 8} y={top - 10} fontSize={10} fill={COLORS.load}>UA</text>
        <text x={W - right + 8} y={yl(maxLoad) + 4} fontSize={10} fill={COLORS.load}>{Math.round(maxLoad)}</text>
        {weeks.map((w, i) => {
          let acc = 0;
          const seg = (min: number, color: string, key: string) => {
            if (min <= 0) return null;
            const y1 = y(acc + min), y0 = y(acc);
            acc += min;
            return <rect key={key} x={x(i) + 6} width={col - 12} y={y1} height={Math.max(0, y0 - y1)} fill={color} />;
          };
          const mark = w.race ? "🏁" : w.lighter ? "allège" : w.rise != null && w.rise > 15 ? `+${w.rise} %` : "";
          return (
            <g key={w.week}>
              <title>{`S${w.week} · ${fmtH(w.enduranceMin)} d'endurance${w.strengthMin ? ` + ${fmtH(w.strengthMin)} de force` : ""}\nModéré ${fmtH(w.domains.moderate)} · Lourd ${fmtH(w.domains.heavy)} · Sévère ${fmtH(w.domains.severe)}${w.unclassified ? ` · Non classé ${fmtH(w.unclassified)}` : ""}\nCharge ${Math.round(w.foster)} UA${w.rise != null ? ` · volume +${w.rise} % vs le pic des 3 semaines précédentes` : ""}`}</title>
              {seg(w.domains.moderate, COLORS.moderate, "m")}
              {seg(w.domains.heavy, COLORS.heavy, "h")}
              {seg(w.domains.severe, COLORS.severe, "s")}
              {seg(w.unclassified, COLORS.unclassified, "u")}
              {seg(w.strengthMin, COLORS.strength, "f")}
              {mark && <text x={x(i) + col / 2} y={top - 8} fontSize={9.5} fontWeight={700} textAnchor="middle" fill={w.rise != null && w.rise > 15 && !w.race && !w.lighter ? "hsl(var(--destructive))" : "hsl(var(--muted-foreground))"}>{mark}</text>}
              <text x={x(i) + col / 2} y={top + h + 16} fontSize={11} fontWeight={700} textAnchor="middle" fill="currentColor">S{w.week}</text>
              <text x={x(i) + col / 2} y={top + h + 30} fontSize={9.5} textAnchor="middle" fill="hsl(var(--muted-foreground))">{fmtH(w.enduranceMin)}</text>
            </g>
          );
        })}
        <path d={line} fill="none" stroke={COLORS.load} strokeWidth={2.5} strokeLinejoin="round" />
        {weeks.map((w, i) => <circle key={w.week} cx={x(i) + col / 2} cy={yl(w.foster)} r={3} fill="hsl(var(--background))" stroke={COLORS.load} strokeWidth={2} />)}
      </svg>
    </div>
  );
}

function Legend() {
  const items: [string, string][] = [
    [COLORS.moderate, DOMAIN_TEXT.moderate], [COLORS.heavy, DOMAIN_TEXT.heavy], [COLORS.severe, DOMAIN_TEXT.severe],
    [COLORS.unclassified, DOMAIN_TEXT.unclassified], [COLORS.strength, DOMAIN_TEXT.strength],
  ];
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
      {items.map(([c, l]) => <li key={l} className="inline-flex items-center gap-1.5"><span className="inline-block size-3 rounded-sm" style={{ background: c }} />{l}</li>)}
      <li className="inline-flex items-center gap-1.5"><span className="inline-block h-0.5 w-4 rounded" style={{ background: COLORS.load }} />Charge (RPE × min, UA)</li>
    </ul>
  );
}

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
  const rises = useMemo(() => overview.weeks.filter(w => w.rise != null && w.rise > 15 && !w.race), [overview.weeks]);
  return (
    <div className="space-y-4">
      <Card>
        <CardHeader className="p-4 pb-2 space-y-1">
          <CardTitle className="text-base">Charge par semaine</CardTitle>
          <p className="text-xs text-muted-foreground">Temps d'endurance par domaine d'intensité (barres, heures) et charge de séance RPE × minutes (courbe, UA). {gridNote} {pct(overview.structuredShare)} du volume est calculé depuis les cibles du déroulé Nolio, le reste d'après le texte des séances.</p>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-3">
          <LoadChart weeks={overview.weeks} />
          <Legend />
          {rises.length > 0 && (
            <p className="flex gap-1.5 text-xs text-amber-700 dark:text-amber-400"><AlertTriangle className="size-3.5 mt-0.5 shrink-0" />
              Volume en hausse de plus de 15 % par rapport à la plus grosse des 3 semaines précédentes : {rises.map(w => `S${w.week} (+${w.rise} %)`).join(", ")}.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-4 pb-2 space-y-1">
          <CardTitle className="text-base">Chantiers par bloc</CardTitle>
          <p className="text-xs text-muted-foreground">Un bloc par phase Nolio : son chantier (texte de la phase), la répartition de l'intensité, les séances de qualité (≥ 10 min en lourd ou ≥ 4 min en sévère) et les tests.</p>
        </CardHeader>
        <CardContent className="p-4 pt-0 grid gap-3 lg:grid-cols-2">
          {overview.blocks.map(b => <BlockCard key={`${b.name}-${b.start}`} b={b} start={start} />)}
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="p-4 pb-2 space-y-1">
          <CardTitle className="text-base">Limiteurs travaillés</CardTitle>
          <p className="text-xs text-muted-foreground">Limiteurs du diagnostic TFCL de l'athlète, dans l'ordre du Brief IA. Chaque case est une semaine : plus elle est foncée, plus de séances y travaillent ce limiteur.</p>
        </CardHeader>
        <CardContent className="p-4 pt-0 space-y-3">
          {limitersMissing
            ? <p className="text-sm text-muted-foreground">Aucun limiteur dans le diagnostic TFCL de cet athlète : complétez son bilan pour voir quels limiteurs le plan travaille.</p>
            : overview.limiters.map(l => <LimiterRow key={l.metric} l={l} weeks={overview.weeks.length} />)}
        </CardContent>
      </Card>
    </div>
  );
}
