// Historique réalisé Nolio, réduit au strict nécessaire pour le Brief IA (lecture seule).
// Seuls la date, le sport (classé), la durée, la distance et la charge des séances sortent ;
// le nom n'est gardé que pour les compétitions, nettoyé. Jamais de GPS, d'URL ni de texte libre de l'athlète.

export type HistorySport = 'swim' | 'bike' | 'run' | 'strength' | 'other';
export interface HistorySession { date: string; sport: HistorySport; durationSec: number | null; distanceKm: number | null; load: number | null }
export interface HistoryCompetition { date: string; name: string; sport: HistorySport; durationSec: number | null; distanceKm: number | null }

type Raw = Record<string, unknown>;
const text = (v: unknown): string | null => typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as Raw).untrusted_text === 'string' ? String((v as Raw).untrusted_text) : null;
const num = (v: unknown): number | null => typeof v === 'number' && Number.isFinite(v) ? v : null;
const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Sport Nolio → famille, d'après le nom du sport (FR ou EN). */
export function sportKind(name: string | null | undefined): HistorySport {
  const s = norm(name ?? '');
  if (/natation|swim|eau libre|nage/.test(s)) return 'swim';
  if (/velo|cycl|bike|vtt|gravel|home ?trainer|zwift|spinning/.test(s)) return 'bike';
  if (/course|running|run\b|trail|footing|tapis|treadmill/.test(s)) return 'run';
  if (/renfo|muscu|force|strength|bodybuilding|gainage|pilates|crossfit|ppg/.test(s)) return 'strength';
  return 'other';
}

function seconds(v: unknown): number | null {
  if (v == null) return null;
  const value = num(typeof v === 'object' ? (v as Raw).value : v);
  if (value == null || value < 0) return null;
  const unit = text(typeof v === 'object' ? (v as Raw).unit : null) ?? 's';
  return unit === 'min' ? value * 60 : unit === 'h' ? value * 3600 : value;
}
function kilometres(v: unknown): number | null {
  if (v == null) return null;
  const value = num(typeof v === 'object' ? (v as Raw).value : v);
  if (value == null || value < 0) return null;
  const unit = text(typeof v === 'object' ? (v as Raw).unit : null) ?? 'km';
  return unit === 'm' ? value / 1000 : unit === 'mi' ? value * 1.609344 : value;
}
const round2 = (v: number | null) => v == null ? null : Math.round(v * 100) / 100;
const dateOf = (item: Raw) => { const d = text(item.date_start); return d && /^\d{4}-\d{2}-\d{2}/.test(d) ? d.slice(0, 10) : null; };
const EXCLUDED_BIKE = new Set(['velo-deplacement', 'velo-electrique', 'velo-elliptique', 'velo-aquabiking', 'velo-bmx']);
const EXCLUDED_RUN = new Set(['marche-nordique', 'marche-batons']);
const STRENGTH = new Set(['renforcement-musculaire', 'musculation', 'crossfit']);
/** Classement par famille Nolio (sport_base de Natation / Vélo - Route / Course à pied), sinon par nom. */
export function sportMap(sports: Raw[]): Map<string, HistorySport> {
  const baseOf = (slug: string) => sports.find(s => s.slug === slug)?.sport_base;
  const swimBase = baseOf('natation'), bikeBase = baseOf('velo-route'), runBase = baseOf('course-a-pied');
  return new Map(sports.map(s => {
    const slug = typeof s.slug === 'string' ? s.slug : '';
    const base = s.sport_base;
    let kind: HistorySport;
    if (s.is_multisport === true) kind = 'other';
    else if (STRENGTH.has(slug)) kind = 'strength';
    else if (swimBase && base === swimBase) kind = 'swim';
    else if (bikeBase && base === bikeBase) kind = EXCLUDED_BIKE.has(slug) ? 'other' : 'bike';
    else if (runBase && base === runBase) kind = EXCLUDED_RUN.has(slug) ? 'other' : 'run';
    else kind = slug ? 'other' : sportKind(text(s.name));
    return [String(s.id), kind] as const;
  }));
}

export function historySessions(items: Raw[], sports: Raw[]): HistorySession[] {
  const kinds = sportMap(sports);
  return items.flatMap(item => {
    const date = dateOf(item);
    if (!date) return [];
    const load = item.load && typeof item.load === 'object' ? num((item.load as Raw).coggan) ?? num((item.load as Raw).foster) : null;
    return [{ date, sport: kinds.get(String(item.sport)) ?? 'other', durationSec: seconds(item.duration), distanceKm: round2(kilometres(item.distance)), load }];
  });
}

/** Compétitions : une ligne par épreuve (les parties d'un triathlon sont regroupées par date et nom). */
export function historyCompetitions(items: Raw[], sports: Raw[]): HistoryCompetition[] {
  const kinds = sportMap(sports);
  const byKey = new Map<string, HistoryCompetition>();
  for (const item of items) {
    const date = dateOf(item);
    const rawName = text(item.name)?.replace(/\s+/g, ' ').trim() ?? '';
    if (!date) continue;
    const name = /https?:|www\./i.test(rawName) ? 'Compétition' : rawName.slice(0, 80) || 'Compétition';
    const key = `${date}|${norm(name)}`;
    const prev = byKey.get(key);
    const durationSec = seconds(item.duration), distanceKm = kilometres(item.distance);
    if (!prev) byKey.set(key, { date, name, sport: kinds.get(String(item.sport)) ?? 'other', durationSec, distanceKm: round2(distanceKm) });
    else {
      prev.durationSec = prev.durationSec != null || durationSec != null ? (prev.durationSec ?? 0) + (durationSec ?? 0) : null;
      prev.distanceKm = prev.distanceKm != null || distanceKm != null ? round2((prev.distanceKm ?? 0) + (distanceKm ?? 0)) : null;
      if (prev.sport !== (kinds.get(String(item.sport)) ?? 'other')) prev.sport = 'other';
    }
  }
  return [...byKey.values()].sort((a, b) => b.date.localeCompare(a.date));
}

/** Période lue : 400 jours au plus, pour garder la lecture courte et bornée. */
export function historyPeriodAllowed(from: string, to: string): boolean {
  const days = (Date.parse(to) - Date.parse(from)) / 86400000;
  return Number.isFinite(days) && days >= 0 && days <= 400;
}
