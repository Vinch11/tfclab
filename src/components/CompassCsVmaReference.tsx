import { CS_VMA_REFERENCE_BANDS, CS_VMA_REFERENCE_SOURCES, CS_VMA_REFERENCE_NOTE, csVmaReferenceBand } from '@/lib/criticalSpeedVmaReference';
import type { ProfileComparison } from '@/lib/coachingCompass/profileComparison';

export function CompassCsVmaReference({ metric }: { metric: ProfileComparison }) {
  const current = metric.reference && metric.value != null ? csVmaReferenceBand(metric.value) : null;
  return <div className="mt-3 space-y-3 rounded-lg border border-border p-3 text-sm">
    <h4 className="font-semibold">Grille de référence CS / VMA</h4>
    {current && <p className="font-medium">{metric.provisionalComparison ? 'Lecture indicative · ' : ''}{current.label}{metric.provisionalComparison ? ' · à confirmer' : ''}</p>}
    <ul className="space-y-2" aria-label="Plages de référence CS/VMA">
      {CS_VMA_REFERENCE_BANDS.map(b => <li key={b.id} className={`rounded-md p-2 ${current?.id === b.id ? 'border border-primary bg-primary/10' : 'bg-muted/30'}`}>
        <p className="font-semibold">{b.range} · {b.label}</p>
        <p className="text-xs text-muted-foreground">{b.meaning}</p>
      </li>)}
    </ul>
    <p className="text-xs text-muted-foreground">{CS_VMA_REFERENCE_NOTE}</p>
    <details className="text-xs">
      <summary className="min-h-11 cursor-pointer py-3 font-medium">Études et protocoles (7 références)</summary>
      <ul className="space-y-2">{CS_VMA_REFERENCE_SOURCES.map(s => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="font-semibold underline">{s.name}</a> · {s.result}</li>)}</ul>
    </details>
  </div>;
}
