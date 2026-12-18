import { CS_VMA_ATTENTION, CS_VMA_PLAUSIBLE, CS_VMA_ZONE, csVmaReferenceBand } from '@/lib/criticalSpeedVmaReference';
import type { ProfileComparison } from '@/lib/coachingCompass/profileComparison';

const format = (n: number) => n.toLocaleString('fr-BE', { maximumFractionDigits: 1 });
const percent = (n: number) => (n - CS_VMA_PLAUSIBLE.low) / (CS_VMA_PLAUSIBLE.high - CS_VMA_PLAUSIBLE.low) * 100;
const points = (n: number) => format(n) + (Math.round(n * 10) === 10 ? ' point' : ' pts');

/** Direct, fixed-scale reading of the same reference as the radar. Never a limiter score. */
export function CompassCsVmaPosition({ metric, expanded, onDetails }: { metric: ProfileComparison; expanded: boolean; onDetails: () => void }) {
  const { value, reference, provisionalComparison } = metric;
  const comparable = Boolean(reference) && value != null && Number.isFinite(value) &&
    value >= CS_VMA_PLAUSIBLE.low && value <= CS_VMA_PLAUSIBLE.high;
  const result = comparable ? csVmaReferenceBand(value!) : null;
  const status = result?.id === 'reference' ? 'Dans le repère' : result?.label;
  const gap = comparable ? value! < CS_VMA_ZONE.low
    ? `${points(CS_VMA_ZONE.low - value!)} sous la borne basse`
    : value! > CS_VMA_ZONE.high
      ? `${points(value! - CS_VMA_ZONE.high)} au-dessus de la borne haute`
      : `${points(value! - CS_VMA_ZONE.low)} au-dessus de la borne basse · ${points(CS_VMA_ZONE.high - value!)} sous la borne haute` : null;
  const approx = provisionalComparison || metric.source.startsWith('estimat') || metric.source === 'records';
  const ranges = [
    { from: CS_VMA_PLAUSIBLE.low, to: CS_VMA_ATTENTION, tone: 'low' },
    { from: CS_VMA_ATTENTION, to: CS_VMA_ZONE.low, tone: 'attention' },
    { from: CS_VMA_ZONE.low, to: CS_VMA_ZONE.high, tone: 'reference' },
    { from: CS_VMA_ZONE.high, to: CS_VMA_PLAUSIBLE.high, tone: 'high' },
  ] as const;
  return <section className="compass-csvma-position" aria-label="Comparaison CS/VMA au repère TFCL" data-testid="compass-csvma-position">
    <div className="compass-csvma-heading">
      <h4>CS / VMA</h4>
      <button type="button" className="compass-csvma-details" onClick={onDetails} aria-expanded={expanded}>{expanded ? 'Masquer le détail' : 'Voir le détail'}</button>
    </div>
    <div className="compass-csvma-values">
      <div>
        <span className="compass-csvma-caption">Athlète</span>
        <div className="compass-csvma-value">{value != null && Number.isFinite(value) ? `${approx ? '≈ ' : ''}${format(value)} %` : 'À mesurer'}</div>
      </div>
      <div className="compass-csvma-reference-value">
        <span className="compass-csvma-caption">Repère TFCL</span>
        <div>{format(CS_VMA_ZONE.low)}–{format(CS_VMA_ZONE.high)} %</div>
      </div>
    </div>
    <div className="compass-csvma-result-line">
      {result ? <span className={`compass-csvma-status compass-csvma-status--${result.id}`}>{status}</span>
        : <span className="compass-csvma-status">Comparaison indisponible</span>}
      {comparable && provisionalComparison && <span className="compass-csvma-caption">Estimation · à confirmer</span>}
    </div>
    <div className="compass-csvma-scale" aria-label={comparable ? `${format(value!)} %, ${status}, repère ${format(CS_VMA_ZONE.low)} à ${format(CS_VMA_ZONE.high)} %${provisionalComparison ? ', estimation à confirmer' : ''}` : 'Plage TFCL sans position individuelle'}>
      <div className="compass-csvma-track">
        {ranges.map(r => <span key={r.tone} className={`compass-csvma-segment compass-csvma-segment--${r.tone}`} style={{ left: `${percent(r.from)}%`, width: `${percent(r.to) - percent(r.from)}%` }} />)}
        {comparable && <span data-testid="cs-vma-gauge-marker" data-provisional={Boolean(provisionalComparison)} className={`compass-csvma-marker${provisionalComparison ? ' compass-csvma-marker--provisional' : ''}`} style={{ left: `${percent(value!)}%` }} />}
      </div>
      <div className="compass-csvma-ticks" aria-hidden="true">
        <span className="compass-csvma-tick compass-csvma-tick--start" style={{ left: '0%' }}>{format(CS_VMA_PLAUSIBLE.low)}</span>
        <span className="compass-csvma-tick compass-csvma-tick--ref" style={{ left: `${percent(CS_VMA_ZONE.low)}%` }}>{format(CS_VMA_ZONE.low)}</span>
        <span className="compass-csvma-tick compass-csvma-tick--ref" style={{ left: `${percent(CS_VMA_ZONE.high)}%` }}>{format(CS_VMA_ZONE.high)}</span>
        <span className="compass-csvma-tick compass-csvma-tick--end" style={{ left: '100%' }}>{format(CS_VMA_PLAUSIBLE.high)}</span>
      </div>
      <div className="compass-csvma-band-label"> <span /> Plage de référence TFCL</div>
    </div>
    {gap && <p className="compass-csvma-gap">{gap}{provisionalComparison ? ' · position indicative' : ''}</p>}
    {!comparable && (!expanded || !metric.detail) && <p className="compass-csvma-gap">{value == null ? (metric.detail || 'Renseigner la vitesse critique et la VMA pour situer l’athlète.') : 'Vérifier la validité des données avant de situer l’athlète.'}</p>}
  </section>;
}
