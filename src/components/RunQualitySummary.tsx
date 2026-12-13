import { stability, STABILITY_LABEL, type RunQuality, type Stability } from '@/lib/criticalEfforts';

const colour: Record<Stability, string> = {
  stable: 'text-emerald-700 dark:text-emerald-300',
  review: 'text-amber-700 dark:text-amber-300',
  low: 'text-destructive',
  unknown: 'text-muted-foreground',
};

export function RunQualitySummary({ quality }: { quality?: RunQuality }) {
  if (!quality) return null;
  return <div className="space-y-2 text-sm sm:col-span-2">
    <dl className="grid gap-2 sm:grid-cols-2" aria-label="Stabilité au retrait d’un effort">
      {(['speed', 'reserve'] as const).map(metric => {
        const pct = metric === 'speed' ? quality.speedPct : quality.reservePct;
        const level = stability(pct, metric);
        return <div className="rounded-xl bg-muted/50 p-3" key={metric}>
          <dt className="text-xs text-muted-foreground">{metric === 'speed' ? 'Vitesse critique' : 'Réserve D′'}</dt>
          <dd className={colour[level]}>{STABILITY_LABEL[level]}{pct != null && ' · ' + pct.toLocaleString('fr-BE', { maximumFractionDigits: 2 }) + ' %'}</dd>
        </div>;
      })}
    </dl>
    <p className="text-xs text-muted-foreground">Variation maximale en retirant un chrono à la fois. Repères de coaching TFCL à vérifier sur le terrain. La CS est stable jusqu’à 2 %, le D′ jusqu’à 10 %.</p>
    {stability(quality.reservePct, 'reserve') !== 'stable' && <p className="text-xs">Les séances qui utilisent la réserve D′ restent suspendues.</p>}
  </div>;
}
