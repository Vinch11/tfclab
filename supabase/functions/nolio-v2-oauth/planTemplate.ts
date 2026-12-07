// Modèle de plan Nolio (bibliothèque du coach) réduit à ce que TFCL affiche et imprime.
// Lecture seule. Le texte des séances est conservé (c'est la prescription), nettoyé et borné.
import { sportMap, type HistorySport } from './trainingHistory.ts';

export interface TemplateSession {
  week: number; day: number; kind: 'training' | 'competition';
  name: string; sport: HistorySport; sportName: string | null; description: string;
  durationSec: number | null; distanceKm: number | null; rpe: number | null; goalType: 'a' | 'b' | null;
}
export interface TemplateCycle { name: string; description: string; week: number; day: number; endWeek: number; endDay: number }
export interface TemplateNote { week: number; day: number; text: string }
export interface TemplateContent {
  id: string; name: string; description: string; nbWeeks: number;
  sessions: TemplateSession[]; cycles: TemplateCycle[]; notes: TemplateNote[];
}
export interface TemplateSummary { id: string; name: string; description: string; nbWeeks: number; hourPerWeek: number | null; updatedAt: string | null }

type Raw = Record<string, unknown>;
const text = (v: unknown): string => typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as Raw).untrusted_text === 'string' ? String((v as Raw).untrusted_text) : '';
const num = (v: unknown): number | null => typeof v === 'number' && Number.isFinite(v) ? v : null;
const int = (v: unknown, min: number, max: number) => { const n = num(v); return n != null && Number.isInteger(n) && n >= min && n <= max ? n : null; };
/** Texte affichable : sans caractères de contrôle, longueur bornée. */
export function cleanText(v: unknown, max = 4000): string {
  // deno-lint-ignore no-control-regex
  return text(v).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').replace(/\r\n?/g, '\n').trim().slice(0, max);
}
function quantity(v: unknown, unitFactor: Record<string, number>, fallback: string): number | null {
  if (v == null || typeof v !== 'object') return null;
  const value = num((v as Raw).value);
  if (value == null || value < 0) return null;
  const unit = text((v as Raw).unit) || fallback;
  return value * (unitFactor[unit] ?? 1);
}

export function templateSummaries(items: Raw[]): TemplateSummary[] {
  return items.filter(p => typeof p.id === 'string' && /^pfr_[A-Za-z0-9_-]+$/.test(p.id as string)).map(p => ({
    id: String(p.id), name: cleanText(p.name, 160) || 'Plan sans nom', description: cleanText(p.description, 600),
    nbWeeks: int(p.nb_weeks, 0, 520) ?? 0, hourPerWeek: num(p.hour_per_week), updatedAt: typeof p.updated_at === 'string' ? p.updated_at : null,
  })).sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''));
}

/** Contenu semaine par semaine (`library/plan_frames/{id}/content/`) → séances, cycles et notes. */
export function templateContent(content: Raw, sports: Raw[], header: Raw = {}): TemplateContent {
  const kinds = sportMap(sports);
  const names = new Map(sports.map(s => [String(s.id), cleanText(s.name, 80) || null]));
  const plan = (content.plan ?? {}) as Raw;
  const sessions: TemplateSession[] = [], notes: TemplateNote[] = [];
  const cycles = new Map<string, TemplateCycle>();
  for (const w of Array.isArray(content.weeks) ? content.weeks as Raw[] : []) {
    for (const d of Array.isArray(w.days) ? w.days as Raw[] : []) {
      for (const item of Array.isArray(d.items) ? d.items as Raw[] : []) {
        const week = int(item.week ?? w.week, 1, 520), day = int(item.day ?? d.day, 1, 7);
        if (week == null || day == null) continue;
        if (item.type === 'training' || item.type === 'competition') {
          const sport = String(item.sport ?? '');
          const goal = item.goal_type === 'a' || item.goal_type === 'b' ? item.goal_type : null;
          sessions.push({
            week, day, kind: item.type, name: cleanText(item.name, 160) || (item.type === 'competition' ? 'Compétition' : 'Séance'),
            sport: kinds.get(sport) ?? 'other', sportName: names.get(sport) ?? null, description: cleanText(item.description),
            durationSec: quantity(item.duration, { s: 1, min: 60, h: 3600 }, 's'),
            distanceKm: quantity(item.distance, { km: 1, m: 0.001, mi: 1.609344 }, 'km'),
            rpe: num(item.rpe), goalType: goal,
          });
        } else if (item.type === 'cycle' && typeof item.id === 'string' && !cycles.has(item.id)) {
          cycles.set(item.id, {
            name: cleanText(item.name, 120) || 'Phase', description: cleanText(item.description, 1200),
            week, day, endWeek: int(item.end_week, 1, 520) ?? week, endDay: int(item.end_day, 1, 7) ?? 7,
          });
        } else if (item.type === 'note') {
          const t = cleanText(item.name, 200) + (cleanText(item.description, 800) ? ` — ${cleanText(item.description, 800)}` : '');
          if (t.trim()) notes.push({ week, day, text: t.trim() });
        }
      }
    }
  }
  return {
    id: String(plan.id ?? header.id ?? ''), name: cleanText(plan.name ?? header.name, 160) || 'Plan Nolio',
    description: cleanText(header.description, 2000), nbWeeks: int(plan.nb_weeks, 0, 520) ?? 0,
    sessions: sessions.sort((a, b) => a.week - b.week || a.day - b.day),
    cycles: [...cycles.values()].sort((a, b) => a.week - b.week || a.day - b.day),
    notes,
  };
}
