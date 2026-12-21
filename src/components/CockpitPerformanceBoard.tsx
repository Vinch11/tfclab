import { useId, useState, type ReactNode, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import { Activity, ArrowDownRight, ArrowUpRight, Bike, CheckCircle2, CircleGauge, Footprints, Focus, Gauge, Timer, Waves, Zap } from "lucide-react";
import { CompassProfileRadar, formatProfileComparisonValue } from "./CompassProfileRadar";
import { fmt, glycolyticHypothesis, rankWithHypothesis, type FactorStates } from "@/lib/coachingCompass/factorStates";
import type { buildProfileComparisons, ProfileComparison } from "@/lib/coachingCompass/profileComparison";
import type { compassFlow } from "@/lib/coachingCompass/compassFlow";
import { parseStoredDurability } from "@/lib/durability/longSessionDurability";

type Sport = "bike" | "run";
type ProfileGroups = ReturnType<typeof buildProfileComparisons>;
const SPORT = { bike: "Vélo", run: "Course" };
const METRIC_ICONS = { vo2max: Waves, vma: Zap, ftpkg: Gauge, vlamax: Activity, tte: Timer, csvma: CircleGauge } as const;
const featured = { bike: ["vo2max", "ftpkg", "vlamax", "tte"], run: ["vo2max", "vma", "csvma", "tte"] };
const referenceLabel = (m: ProfileComparison) => !m.reference ? "Sans repère chiffré" :
  (m.reference.kind === "coaching" ? "Repère TFCL" : m.reference.kind === "cohort" ? "Moyenne publiée" : m.reference.kind === "ideal" ? "Idéal" : "Objectif") +
  " " + fmt(m.reference.low) + (m.reference.low !== m.reference.high ? "–" + fmt(m.reference.high) : "") + " " + m.unit;
const pct = (n: number) => fmt(n) + " %";

function InstrumentMetric({ metric: m }: { metric: ProfileComparison }) {
  const Icon = METRIC_ICONS[m.key as keyof typeof METRIC_ICONS] ?? Gauge;
  const label = formatProfileComparisonValue(m);
  const numberWithUnit = m.value != null && !m.observationLabel && label.endsWith(" " + m.unit);
  const comparable = m.value != null && m.reference && m.reference.low >= 0 && m.reference.high > 0;
  const max = comparable ? Math.max(m.value!, m.reference!.high) * 1.12 : 1;
  const pos = (v: number) => Math.min(100, Math.max(0, v / max * 100)) + "%";
  const status = m.provisionalComparison ? "Estimation à confirmer" : m.status === "inside" ? "Dans le repère" : m.status === "below" ? "Sous le repère" : m.status === "above" ? "Au-dessus du repère" : m.status === "missing" ? "À documenter" : "Non comparable";
  return <article className="cockpit-instrument-metric cockpit-glass" data-metric={m.key} data-state={m.status}>
    <div className="cockpit-metric-label"><Icon aria-hidden /><h3>{m.label}</h3></div>
    <p className={"cockpit-metric-number" + (numberWithUnit ? "" : " cockpit-metric-reading")}>
      {numberWithUnit ? <>{label.slice(0, -m.unit.length - 1)}<span>{m.unit}</span></> : label}
    </p>
    {comparable ? <div className="cockpit-mini-scale" role="img" aria-label={label + " · " + referenceLabel(m)}>
      <div className="cockpit-mini-track">
        <span className="cockpit-mini-current" style={{ width: pos(m.value!) }} />
        <span className="cockpit-mini-reference" style={{ left: pos(m.reference!.low), width: m.reference!.low === m.reference!.high ? "2px" : pos(m.reference!.high - m.reference!.low) }} />
        <span className="cockpit-mini-marker" style={{ left: pos(m.value!) }} />
      </div>
      <p>{referenceLabel(m)}</p>
    </div> : <p className="cockpit-metric-reference">{referenceLabel(m)}</p>}
    <div className="cockpit-metric-status"><span aria-hidden />{status}</div>
  </article>;
}

function CoverageInstrument({ coverage, date, href }: { coverage: { filled: number; total: number } | null; date: string; href: { search: string } }) {
  const ringId = useId();
  const valid = coverage && coverage.total > 0 && coverage.filled >= 0 && coverage.filled <= coverage.total;
  const theta = valid ? (coverage.filled / coverage.total) * 2 * Math.PI - Math.PI / 2 : 0;
  return <section className="cockpit-coverage-panel cockpit-glass" aria-label="Complétude du bilan">
    <div className="cockpit-module-heading"><h2><CheckCircle2 aria-hidden /> Bilan</h2><span>{date}</span></div>
    {valid ? <>
      <div className="cockpit-orbit">
        <svg viewBox="0 0 160 160" aria-hidden="true">
          <defs>
            <linearGradient id={ringId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#e5f4ff" />
              <stop offset="46%" stopColor="#a5d0fe" />
              <stop offset="100%" stopColor="#527eae" />
            </linearGradient>
          </defs>
          <circle className="cockpit-ring-bezel" cx="80" cy="80" r="77" />
          <circle className="cockpit-ring-ticks" cx="80" cy="80" r="73" pathLength="100" />
          <circle className="cockpit-ring-major-ticks" cx="80" cy="80" r="73" pathLength="100" transform="rotate(-90 80 80)" />
          <circle className="cockpit-ring-track" cx="80" cy="80" r="60" />
          {coverage.filled > 0 && <>
            <circle className="cockpit-ring-value" style={{ stroke: `url(#${ringId})` }} cx="80" cy="80" r="60" pathLength={coverage.total} strokeDasharray={coverage.filled + " " + coverage.total} transform="rotate(-90 80 80)" />
            <circle className="cockpit-ring-shine" cx="80" cy="80" r="64" pathLength={coverage.total} strokeDasharray={coverage.filled + " " + coverage.total} transform="rotate(-90 80 80)" />
            {coverage.filled < coverage.total && <circle className="cockpit-ring-tip" cx={80 + 60 * Math.cos(theta)} cy={80 + 60 * Math.sin(theta)} r="2.6" />}
          </>}
          <circle className="cockpit-ring-inner" cx="80" cy="80" r="49" />
        </svg>
        <div className="cockpit-ring-value-text"><strong>{coverage.filled}<small>/{coverage.total}</small></strong><span>repères renseignés</span></div>
      </div>
      <progress aria-label="Repères physiologiques renseignés" className="sr-only" value={coverage.filled} max={coverage.total} />
      <p className="cockpit-coverage-note">Complétude des données, pas un score de forme.</p>
    </> : <p className="cockpit-empty-reading">Bilan à renseigner.</p>}
    <Link to={href} className="cockpit-module-link">Ouvrir la fiche athlète <ArrowUpRight aria-hidden /></Link>
  </section>;
}

function GapInstrument({ states, flow }: { states?: FactorStates | null; flow: ReturnType<typeof compassFlow> }) {
  const ranked = states ? rankWithHypothesis(states, glycolyticHypothesis(flow.overlap)) : [];
  const visible = ranked.slice(0, 5);
  const max = Math.max(10, Math.ceil(Math.max(0, ...visible.map(x => x.gap)) / 10) * 10);
  return <section className="cockpit-gap-panel cockpit-glass" aria-label="Écarts aux repères">
    <div className="cockpit-module-heading"><h2><Focus aria-hidden /> Écarts aux repères</h2><span>%</span></div>
    {visible.length > 0 ? <>
      <div className="cockpit-gap-chart">
        <div className="cockpit-gap-axis" aria-hidden="true"><span>0</span><span>{fmt(max / 2)}</span><span>{fmt(max)} %</span></div>
        <ol className="cockpit-gap-bars">
          {visible.map(x => <li key={x.sport + x.r.key} data-verify={!!x.verify}>
            <div className="cockpit-gap-label"><span>{x.r.label}<small>{SPORT[x.sport]}{x.verify ? " · à vérifier" : ""}</small></span><strong>{pct(x.gap)}</strong></div>
            <div className="cockpit-gap-track" aria-hidden="true"><span style={{ width: x.gap / max * 100 + "%" }} /></div>
          </li>)}
        </ol>
      </div>
      <p className="cockpit-chart-note">Écart à la zone de référence. Les hypothèses restent à vérifier.</p>
    </> : <p className="cockpit-empty-reading">{states && states.sections.length ? "Aucun écart chiffré classé sur les mesures comparables." : "Repères à compléter."}</p>}
    <a className="cockpit-module-link" href="#dashboard-limiters">Hiérarchie détaillée <ArrowUpRight aria-hidden /></a>
  </section>;
}

function DurabilityInstrument({ raw, sport }: { raw: unknown; sport: Sport }) {
  const data = parseStoredDurability(raw)[sport];
  const sessions = data?.sessions.slice().sort((a,b) => a.date.localeCompare(b.date)).slice(-6) ?? [];
  const max = Math.max(5, ...sessions.map(s => Math.abs(s.changePct)));
  const signed = (n: number) => (n > 0 ? "+" : "") + pct(n);
  return <section className="cockpit-durability-panel cockpit-glass" aria-label={"Durabilité " + SPORT[sport]}>
    <div className="cockpit-module-heading"><h2><Activity aria-hidden /> Durabilité</h2><span>{SPORT[sport]}</span></div>
    {data && sessions.length ? <>
      <div className="cockpit-durability-reading"><strong>{signed(data.meanChangePct)}</strong><span>Moyenne · {data.sessions.length} sorties<br/>Estimation Nolio</span></div>
      <div className="cockpit-durability-chart" aria-label="Variation entre le début et la fin des sorties">
        <span className="cockpit-durability-zero" aria-hidden="true">0 %</span>
        {sessions.map(s => <div key={s.id} className="cockpit-duration-column" style={{ "--bar-height": Math.abs(s.changePct) / max * 100 + "%" } as CSSProperties}>
          <div className="cockpit-duration-bar" data-negative={s.changePct < 0} title={s.date + " · " + signed(s.changePct)} aria-label={s.date + " · " + signed(s.changePct)} role="img"><span /></div>
          <strong>{signed(s.changePct)}</strong><small>{s.date.slice(5, 10).split("-").reverse().join("/")}</small>
        </div>)}
      </div>
      <p className="cockpit-chart-note">Meilleur effort de 20 min dans la première partie et le dernier tiers · {sessions.length} dernières sorties. Ce n’est pas un test certifié.</p>
    </> : <div className="cockpit-empty-reading"><p>Pas encore de mesure exploitable.</p><Link to="/diagnostic/tests" className="cockpit-module-link">Protocole de durabilité <ArrowUpRight aria-hidden /></Link></div>}
  </section>;
}

/** A read-only instrumentation view: the same profile comparison and ranking readers as the detailed dashboard. */
export function CockpitPerformanceBoard({ groups, states, flow, athleteName, coverage, date, dataHref, criticalMetrics, decision, reference }: {
  groups: ProfileGroups; states?: FactorStates | null; flow: ReturnType<typeof compassFlow>; athleteName: string;
  coverage: { filled: number; total: number } | null; date: string; dataHref: { search: string }; criticalMetrics: unknown;
  decision: ReactNode; reference: ReactNode;
}) {
  const [sport, setSport] = useState<Sport>(() => groups[0]?.sport ?? "run");
  const current = groups.find(g => g.sport === sport) ?? groups[0];
  if (!current) return null;
  const metrics = featured[current.sport].flatMap(key => current.metrics.find(m => m.key === key) ?? []);
  return <section className="cockpit-command-board" aria-label="Cockpit de performance">
    <div className="cockpit-board-heading">
      <div><h2>Profil de performance</h2><span>{SPORT[current.sport]} · bilan du {date}</span></div>
      {groups.length > 1 && <div className="cockpit-sport-control" role="group" aria-label="Discipline du cockpit">
        {groups.map(g => <button key={g.sport} type="button" aria-pressed={g.sport === current.sport} onClick={() => setSport(g.sport)}>
          {g.sport === "bike" ? <Bike aria-hidden /> : <Footprints aria-hidden />}{SPORT[g.sport]}
        </button>)}
      </div>}
    </div>
    {metrics.length > 0 && <div className="cockpit-metric-strip" aria-label={"Indicateurs " + SPORT[current.sport]}>
      {metrics.map(m => <InstrumentMetric key={current.sport + m.key} metric={m} />)}
    </div>}
    <div className="cockpit-instrument-grid">
      <section className="cockpit-visual-profile cockpit-glass" aria-label="Compass comparé">
        <div className="cockpit-module-heading"><h2><CircleGauge aria-hidden /> Compass</h2><span>{SPORT[current.sport]}</span></div>
        <div className="cockpit-radar-instrument"><CompassProfileRadar key={current.sport} metrics={current.metrics} athleteName={athleteName} summaryOnly /></div>
        <a href="#cockpit-profile-detail" className="cockpit-module-link">Mesures et références <ArrowDownRight aria-hidden /></a>
      </section>
      <GapInstrument states={states} flow={flow} />
      <CoverageInstrument coverage={coverage} date={date} href={dataHref} />
      {decision}
      <DurabilityInstrument raw={criticalMetrics} sport={current.sport} />
      <div className="cockpit-board-reference">{reference}</div>
    </div>
  </section>;
}
