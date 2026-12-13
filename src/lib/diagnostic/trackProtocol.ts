/** Ordre commun à la saisie, au dossier terrain et aux étapes Nolio. */
export const TRACK_VERSION = 'tfcl-track-v2';
export const TRACK_PROFILES = {
  short: { label: 'Court', metres: [2000, 1200, 600] },
  medium: { label: 'Intermédiaire', metres: [2600, 1600, 800] },
  standard: { label: 'Standard', metres: [3000, 1500, 1000] },
  long: { label: 'Long', metres: [3600, 2400, 1200] },
} as const;
export type TrackProfile = keyof typeof TRACK_PROFILES;
export const PROFILE_IDS = Object.keys(TRACK_PROFILES) as TrackProfile[];
export const trackProfile = (key: string): TrackProfile => PROFILE_IDS.find(id => id === key) ?? 'standard';
export const trackDistances = (id: TrackProfile, express = false) => {
  const [long, middle, short] = TRACK_PROFILES[id].metres;
  return express ? [long, short] : [long, middle, short];
};
export function trackLaps(m: number) {
  const full = Math.floor(m / 400), part = m % 400;
  return full + (full > 1 ? ' tours' : ' tour') + (part ? ' + ' + part + ' m' : '');
}
// Aide au choix seulement. Le coach peut toujours choisir une autre série.
// Utiliser une allure prévue sur 3 km ou un repère de terrain, jamais un chrono inventé.
export function suggestTrackProfile(kmh?: number | null): TrackProfile {
  if (!kmh || !Number.isFinite(kmh) || kmh < 0) return 'standard';
  const score = (id: TrackProfile) => {
    const [long, mid, short] = TRACK_PROFILES[id].metres.map(d => d * 3.6 / kmh);
    return Math.max(0, long - 900, 120 - short) * 10 +
      Math.abs(long - 720) + 0.4 * Math.abs(mid - 420) + Math.abs(short - 210);
  };
  return PROFILE_IDS.reduce((best, id) => score(id) < score(best) ? id : best);
}
export const TRACK_REST = '30 min entre les efforts, dont 20 min de marche ou de repos puis 10 min de trot très lent. Rejoins la ligne avant le départ.';
export const TRACK_VMA = 'Teste la VMA un autre jour, sur jambes fraîches. Privilégie une mesure de laboratoire récente ou un test de terrain indépendant.';
export const TRACK_SAFETY = 'Reporte le test en cas de fatigue ou de récupération incomplète. Arrête immédiatement en cas de douleur thoracique, malaise ou vertige.';
export const TRACK_WARMUP = '20 min de footing progressif et éducatifs, puis 3 × 80 m progressifs avec 1 min de marche après chaque accélération.';
