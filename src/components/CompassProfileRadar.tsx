import { useId, useState } from 'react';
import { fieldIntensity } from '@/lib/diagnostic/fieldHold';
import { CompassCsVmaPosition } from './CompassCsVmaPosition';
import { CompassCsVmaReference } from './CompassCsVmaReference';
import type { ProfileComparison } from '@/lib/coachingCompass/profileComparison';

const format = (value: number) => value.toLocaleString('fr-BE', { maximumFractionDigits: 2 });
const display = (m: ProfileComparison, value: number) => m.key === 'raceSpeed' ? fieldIntensity('run', 3600 / value) : format(value) + ' ' + m.unit;
export const formatProfileComparisonValue = (m: ProfileComparison) => {
  if (m.observationLabel) return m.observationLabel;
  if (m.value == null) return m.key === 'raceSpeed' ? 'Chrono absent' : 'À mesurer';
  const estimated = m.provisionalComparison || m.source === 'records' || m.source.startsWith('estimat') || m.source === 'power_model' || m.source === 'test';
  return (estimated ? '≈ ' : '') + display(m, m.value);
};
const referenceKind = (m: ProfileComparison) => m.reference?.kind === 'cohort' ? 'Moyenne publiée' : m.reference?.kind === 'goal' ? 'Objectif personnel' : m.reference?.kind === 'ideal' ? 'Idéal' : 'Repère TFCL';
const referenceLabel = (m: ProfileComparison) => m.reference ? referenceKind(m) + ' · ' + (m.reference.high !== m.reference.low ? format(m.reference.low) + '–' + display(m, m.reference.high) : display(m, m.reference.low)) : 'sans repère chiffré';
const PLOT = { width: 420, height: 380, cx: 210, cy: 190 } as const;
const point = (index: number, count: number, radius: number) => {
  const angle = -Math.PI / 2 + index * 2 * Math.PI / count;
  return { x: PLOT.cx + Math.cos(angle) * radius, y: PLOT.cy + Math.sin(angle) * radius };
};
// The SVG holds short axis names only, outside the marker envelope. All values and units live in a
// separate accessible reading grid, so long captions cannot cover data on a narrow phone.
const axisLabel = (index: number, count: number) => {
  const angle = -Math.PI / 2 + index * 2 * Math.PI / count;
  const p = point(index, count, 177);
  const side = Math.abs(Math.cos(angle)) > .82;
  return {
    x: Math.max(43, Math.min(PLOT.width - 43, p.x)),
    y: Math.max(12, Math.min(PLOT.height - 13, p.y + (side ? (Math.sin(angle) > .05 ? 22 : -22) : 0))),
  };
};
const shortAxisName = (m: ProfileComparison) => m.key === 'ftpkg' ? 'Seuil/kg' : m.key === 'raceSpeed' ? 'Course' : m.label;
const coordinates = (points: Array<{ x: number; y: number }>) => points.map(p => `${p.x},${p.y}`).join(' ');
const offset = (p: { x: number; y: number }, index: number, count: number, width: number) => {
  const angle = -Math.PI / 2 + index * 2 * Math.PI / count;
  return { x: p.x - Math.sin(angle) * width, y: p.y + Math.cos(angle) * width };
};
function rangeRibbon(low: {x:number;y:number}, high: {x:number;y:number}, i: number, count: number) {
  // Only the transverse width is enlarged for legibility; radial endpoints are the real values.
  const halfWidth = 17;
  const a = offset(low, i, count, -halfWidth);
  const b = offset(low, i, count, halfWidth);
  const c = offset(high, i, count, halfWidth);
  const d = offset(high, i, count, -halfWidth);
  return { corners: [a, b, c, d], capLow: [a,b], capHigh: [d,c] };
}

const targetRadius = 108;
const maxRadius = 155;
function radius(m: ProfileComparison, value: number) {
  if (!m.reference) return null;
  const { low, high } = m.reference;
  const anchor = m.key === 'vlamax' || m.reference.kind === 'ideal' ? (low + high) / 2 : low;
  return anchor > 0 ? targetRadius * value / anchor : null;
}
const rangeStatus = { below: 'Sous la plage', inside: 'Dans la plage', above: 'Au-dessus de la plage', missing: '', unavailable: '' };

const hasRange = (m: ProfileComparison) => Boolean(m.reference && m.reference.high > m.reference.low);
const referenceValue = (m: ProfileComparison) => !m.reference ? '—' :
  m.key === 'raceSpeed' ? display(m, m.reference.low) :
  hasRange(m) ? `${format(m.reference.low)}–${format(m.reference.high)}` : format(m.reference.low);
const referenceSource = (m: ProfileComparison) => !m.reference ? 'Non établi' :
  m.reference.kind === 'cohort' ? 'Moyenne' : m.reference.kind === 'goal' ? 'Objectif' : m.reference.kind === 'ideal' ? 'Idéal' : 'TFCL';
function readingStatus(m: ProfileComparison) {
  if (m.value == null) return m.observationLabel ? 'Tenue observée' : 'À mesurer';
  if (!m.reference) return 'Non comparable';
  if (m.status === 'inside') return hasRange(m) ? 'Dans la plage' : m.reference.kind === 'cohort' ? 'À la moyenne' : 'Au repère';
  if (m.status !== 'above' && m.status !== 'below') return '';
  const above = m.status === 'above';
  const difference = Math.abs(m.value - (above ? m.reference.high : m.reference.low));
  if (m.key === 'raceSpeed') return above ? 'Plus rapide' : 'Plus lent';
  if (format(difference) === '0') return above ? 'Légèrement au-dessus' : 'Légèrement en dessous';
  const sign = above ? '+' : '−';
  return `${sign}${format(difference)}${m.key === 'csvma' ? ' pt' : ''} ${above ? 'au-dessus' : 'en dessous'}`;
}

function RadarReadingGrid({ axes, selected, onSelect }: { axes: ProfileComparison[]; selected: string | null; onSelect: (key:string) => void }) {
  return <div className="compass-radar-readings" aria-label="Comparer les indicateurs du Compass">
    <div className="compass-radar-reading-head" aria-hidden="true"><span>Indicateur</span><span>Athlète</span><span>Repère</span></div>
    {axes.map(m => {
      const shown = m.observationLabel ?? (m.value == null ? '—' : formatProfileComparisonValue(m));
      const clipped = m.value != null && (radius(m, m.value) ?? 0) > maxRadius;
      const isEstimated = shown.startsWith('≈');
      const status = readingStatus(m);
      // Keep the unit in the indicator column; the two numeric columns share that unit.
      const unit = m.key === 'raceSpeed' ? 'min/km' : m.unit;
      const value = m.key !== 'raceSpeed' && m.value != null && unit && shown.endsWith(' ' + unit)
        ? shown.slice(0, -unit.length - 1) : shown;
      return <button type="button" className="compass-radar-reading-row" key={m.key}
        aria-label={m.label} aria-pressed={selected === m.key} onClick={() => onSelect(m.key)} data-testid={`radar-reading-${m.key}`}>
        <span className="compass-radar-reading-cell">
          <span className="compass-radar-reading-name">{m.label}</span>
          {unit && <span className="compass-radar-reading-unit">{unit}</span>}
        </span>
        <span className="compass-radar-reading-cell">
          <span className="compass-radar-reading-value">{value}</span>
          {status && <span className={`compass-radar-reading-status${m.status === 'inside' ? ' compass-radar-reading-status--inside' : ''}`}>{status}</span>}
          {clipped && <span className="compass-radar-reading-unit">Hors échelle du radar</span>}
          {isEstimated && m.provisionalComparison && <span className="compass-radar-reading-unit">À confirmer</span>}
        </span>
        <span className="compass-radar-reading-cell">
          <span className="compass-radar-reading-reference">{referenceValue(m)}</span>
          <span className="compass-radar-reading-unit">{referenceSource(m)}</span>
        </span>
      </button>;
    })}
    <p className="compass-radar-reading-help">Toucher un indicateur pour afficher son détail.</p>
  </div>;
}

/** Relative geometry is a display comparison, never a diagnostic score. */
export function CompassProfileRadar({ metrics, athleteName, summaryOnly = false }: { metrics: ProfileComparison[]; athleteName?: string; summaryOnly?: boolean }) {
  const id = useId();
  const axes = metrics.filter(m => ['tte', 'vo2max', 'vma', 'vlamax', 'ftpkg', 'raceSpeed', 'csvma'].includes(m.key));
  const [selected, setSelected] = useState<string | null>(null);
  const active = axes.find(m => m.key === selected);
  const complete = axes.length >= 3 && axes.every(m => m.reference && m.value != null && !m.provisionalComparison);
  const targetPoints = axes.map((m, i) => m.reference ? point(i, axes.length, targetRadius) : null);
  const athletePoints = axes.map((m, i) => {
    const r = m.value == null ? null : radius(m, m.value);
    return r == null ? null : point(i, axes.length, Math.min(maxRadius, r));
  });
  return <div className="compass-radar-stage">
    {axes.length >= 3 ? <>
      <svg viewBox={`0 0 ${PLOT.width} ${PLOT.height}`} className="compass-radar-plot" role="img" aria-labelledby={`${id}-title ${id}-description`}>
        <title id={`${id}-title`}>Profil physiologique de {athleteName || 'l’athlète'}</title>
        <desc id={`${id}-description`}>Profil comparé aux repères de l’objectif. Chaque axe a sa propre unité. Les valeurs absentes ne sont pas reliées. Les losanges verts matérialisent les repères ponctuels, les plages sont encadrées en vert et les résultats personnels sont bleus. {summaryOnly ? "Les valeurs sont détaillées dans le profil complet." : "Les valeurs sont détaillées dans la liste sous la toile."} {axes.map(m => `${m.label} : ${formatProfileComparisonValue(m)}, repère ${referenceLabel(m)}`).join('; ')}</desc>
        {summaryOnly && <defs><radialGradient id={`${id}-profile-glass`} cx="50%" cy="46%" r="60%"><stop offset="0%" stopColor="#b4e6ff" stopOpacity=".04" /><stop offset="65%" stopColor="#74afea" stopOpacity=".18" /><stop offset="100%" stopColor="#b4e6ff" stopOpacity=".43" /></radialGradient></defs>}
        {[36, 72, 108, 144].map(r => <polygon key={r} points={coordinates(axes.map((_, i) => point(i, axes.length, r)))} className="compass-radar-grid" />)}
        {axes.map((m, i) => { const end = point(i, axes.length, 144); return <line key={m.key} x1={PLOT.cx} y1={PLOT.cy} x2={end.x} y2={end.y} className="compass-radar-axis" />; })}
        {targetPoints.every(p => p != null) ? <polygon points={coordinates(targetPoints.filter((p): p is {x:number;y:number} => p != null))} className="compass-radar-target" /> : targetPoints.map((p, i) => { const next = targetPoints[(i + 1) % targetPoints.length]; return p ? <g key={i}>{next && <line x1={p.x} y1={p.y} x2={next.x} y2={next.y} className="compass-radar-target" />}</g> : null; })}
        {complete && <polygon points={coordinates(athletePoints.filter((p): p is { x: number; y: number } => p != null))} className="compass-radar-profile" style={summaryOnly ? { fill: `url(#${id}-profile-glass)` } : undefined} />}
        {!complete && athletePoints.map((p, i) => {
          const next = athletePoints[(i + 1) % athletePoints.length];
          return p && next && !axes[i].provisionalComparison && !axes[(i + 1) % axes.length].provisionalComparison ? <line key={i} x1={p.x} y1={p.y} x2={next.x} y2={next.y} className="compass-radar-segment" /> : null;
        })}
        {axes.map((m, i) => {
          const label = axisLabel(i, axes.length);
          const p = athletePoints[i];
          const target = targetPoints[i];
          const rangePoint = (value: number) => point(i, axes.length, Math.min(maxRadius, radius(m, value) ?? 0));
          const band = hasRange(m) && m.reference
            ? { low: rangePoint(m.reference.low), high: rangePoint(m.reference.high) } : null;
          const ribbon = band && rangeRibbon(band.low, band.high, i, axes.length);
          return <g key={m.key} data-testid={`radar-axis-${m.key}`}>
            {target && !band && <polygon className="compass-radar-reference-point" data-testid={`radar-reference-point-${m.key}`} points={coordinates([
              { x: target.x, y: target.y - 10 }, { x: target.x + 10, y: target.y },
              { x: target.x, y: target.y + 10 }, { x: target.x - 10, y: target.y },
            ])}><title>{referenceLabel(m)}</title></polygon>}
            {band && ribbon && <g data-testid={`radar-reference-range-${m.key}`}>
              <title>{referenceLabel(m)}</title>
              <polygon points={coordinates(ribbon.corners)} className="compass-radar-range-fill" />
              <line x1={band.low.x} y1={band.low.y} x2={band.high.x} y2={band.high.y} className="compass-radar-band" />
              <line x1={ribbon.capLow[0].x} y1={ribbon.capLow[0].y} x2={ribbon.capLow[1].x} y2={ribbon.capLow[1].y} className="compass-radar-range-cap" />
              <line x1={ribbon.capHigh[0].x} y1={ribbon.capHigh[0].y} x2={ribbon.capHigh[1].x} y2={ribbon.capHigh[1].y} className="compass-radar-range-cap" />
            </g>}
            {p && m.provisionalComparison && <g><circle cx={p.x} cy={p.y} r="8" className="compass-radar-provisional-dot" strokeWidth="2.8" strokeDasharray="3 2" data-testid="cs-vma-provisional-point"><title>Estimation · à confirmer</title></circle><circle cx={p.x} cy={p.y} r="3.3" className="compass-radar-provisional-center" /></g>}
            {p && !m.provisionalComparison && <><circle cx={p.x} cy={p.y} r="7.5" className="compass-radar-dot-halo" /><circle cx={p.x} cy={p.y} r="5" className="compass-radar-dot" /></>}
            <text x={label.x} y={label.y} textAnchor="middle" dominantBaseline="middle" className="compass-radar-label">{shortAxisName(m)}</text>
          </g>;
        })}
      </svg>
      <div className="compass-radar-legend">
        <span><span className="compass-legend-athlete" />{athleteName || 'Athlète'}</span>
        <span><span className="compass-legend-target" />Repère / moyenne</span>
        {axes.some(hasRange) && <span><span className="compass-legend-band" />Plage de référence</span>}
        {axes.some(m => m.provisionalComparison) && <span><span className="compass-legend-provisional" />Estimation à confirmer</span>}
      </div>
    </> : <div className="py-8 text-center"><p className="text-lg font-semibold">Profil à compléter</p><p className="mt-2 text-sm text-muted-foreground">Données insuffisantes pour une toile comparée.</p></div>}
      {!summaryOnly && axes.length > 0 && <RadarReadingGrid axes={axes} selected={selected} onSelect={key => setSelected(selected === key ? null : key)} />}
      {active?.key === 'csvma' && <CompassCsVmaPosition metric={active} />}
      {active && <div className="mt-3 border-l-2 border-primary pl-4 text-sm" aria-live="polite"><span className="font-semibold">{active.label} · {formatProfileComparisonValue(active)}</span><span className="block text-muted-foreground">{active.reference ? `${referenceLabel(active)}` : active.key === 'csvma' ? 'Comparaison individuelle indisponible · voir la grille' : 'Référence non établie · valeur personnelle uniquement'}{active.observationLabel ? ' · Résultat du protocole de tenue' : active.value == null ? ' · Mesure manquante' : (radius(active, active.value) ?? 0) > maxRadius ? ' · Valeur au-delà du cadre graphique' : ''}</span></div>}
      {active?.detail && !(active.key === 'csvma' && active.value == null) && <p className="mt-1 text-sm text-muted-foreground">{active.detail}</p>}
      {active?.key === 'csvma' && (!active.reference || active.provisionalComparison) && <a className="inline-block py-2 text-sm underline" href="/diagnostic/track-day">Ouvrir le Track Day</a>}
      {active?.key === 'vlamax' && <p className="mt-1 text-xs text-muted-foreground">La plage TFCL dépend de la discipline et de la distance. Les publications disponibles ne la valident pas par niveau d’ambition. {active.value != null && active.reference && rangeStatus[active.status] + ' TFCL.'}</p>}
      {active?.key === 'tte' && <p className="mt-1 text-xs text-muted-foreground">Temps tenu en continu au seuil de la discipline. Un arrêt volontaire donne une durée minimale. Les minutes du repère sont une estimation de coaching.</p>}
      {active?.reference?.kind === 'cohort' && active.value != null && <p className="text-sm">Écart à la moyenne publiée · {active.value > active.reference.low ? '+' : ''}{format(active.value - active.reference.low)} {active.unit}</p>}
      {active?.key === 'csvma' && <CompassCsVmaReference metric={active} />}
      {active?.key !== 'csvma' && active?.reference?.note && <p className="text-xs text-muted-foreground">{active.reference.note}</p>}
      {active?.reference?.kind === 'coaching' && active.ideal && <p className="text-xs text-muted-foreground">Pour comparaison, idéal des études · {format(active.ideal.low)}{active.ideal.high !== active.ideal.low ? '–' + format(active.ideal.high) : ''} {active.ideal.unit}</p>}
      {axes.length >= 3 && !complete && <p className="mt-3 text-center text-xs text-muted-foreground">Les mesures absentes ou non comparables ne sont pas tracées.</p>}
  </div>;
}
