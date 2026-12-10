// Valeurs Nolio d'un athlète sur lesquelles se calculent les cibles en % d'un plan
// (FTP, VMA, vitesse critique en natation…). Lecture seule, scope metrics:read.
// Sans valeur, Nolio envoie à la montre les étapes de la séance mais aucune cible chiffrée.
type Raw = Record<string, unknown>;
const text = (v: unknown): string => typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as Raw).untrusted_text === 'string' ? String((v as Raw).untrusted_text) : '';

/** Clés de métriques demandées par la page (VMA, FTP, VITESSECRITIQUENATATION…), validées et bornées. */
export function athleteTargetKeys(v: unknown, max = 8): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === 'string' && /^[A-Z0-9_]{2,40}$/.test(x) && x !== 'RPE'))].slice(0, max);
}

/** Métrique dont la clé est exactement `key` dans une réponse `metrics/items/` (la recherche `q` est approximative). */
export function metricItemFor(data: unknown, key: string): { id: string; unit: string | null } | null {
  const list = Array.isArray((data as { data?: unknown })?.data) ? (data as { data: Raw[] }).data : [];
  const item = list.find(i => text(i?.key).toUpperCase() === key && typeof i.id === 'string' && /^mti_[A-Za-z0-9_-]+$/.test(String(i.id)));
  return item ? { id: String(item.id), unit: text(item.unit) || null } : null;
}

/** Valeur la plus récente d'une réponse `metrics/values/` (triée de la plus récente à la plus ancienne). */
export function latestMetricValue(data: unknown): { value: number; date: string } | null {
  const list = Array.isArray((data as { data?: unknown })?.data) ? (data as { data: Raw[] }).data : [];
  const v = list.find(x => typeof x?.value === 'number' && Number.isFinite(x.value) && typeof x.date_start === 'string');
  return v ? { value: Number(v.value), date: String(v.date_start).slice(0, 10) } : null;
}
