// Modèle de plan Nolio (bibliothèque du coach) réduit à ce que TFCL affiche et imprime.
// Lecture seule. Le texte des séances est conservé (c'est la prescription), nettoyé et borné.
import { sportMap, type HistorySport } from './trainingHistory.ts';

export interface TemplateSession {
  /** Id Nolio de la séance du modèle (ptrn_…, pcmp_…) : sert au cache des déroulés côté TFCL. */
  id: string | null;
  week: number; day: number; kind: 'training' | 'competition';
  name: string; sport: HistorySport; sportName: string | null; description: string;
  durationSec: number | null; distanceKm: number | null; rpe: number | null; goalType: 'a' | 'b' | null;
  /** Déroulé structuré (blocs, répétitions, cibles, exercices) tel que Nolio le résume ; '' sans séance structurée. */
  steps: string;
  /** Temps et distances du déroulé par cible (répétitions dépliées), pour la charge par domaine ; [] sans structure. */
  parts: WorkoutPart[];
}

/** Morceau du déroulé : durée (s) ou distance (m) passée sur une même cible Nolio. */
export interface WorkoutPart {
  sec: number; m: number;
  /** Métrique de la cible (VMA, FCMAX, FTP, VITESSECRITIQUENATATION…), RPE, ou null sans cible. */
  metric: string | null;
  lo: number | null; hi: number | null;
  /** Pas de récupération (repos, retour au calme) : jamais compté comme travail. */
  rest: boolean;
}

/** Déroulé relu d'une séance : texte lisible et parts chiffrées. */
export interface TemplateDetail { steps: string; parts: WorkoutPart[] }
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
export function templateContent(content: Raw, sports: Raw[], header: Raw = {}, details: Map<string, TemplateDetail> = new Map()): TemplateContent {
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
            id: typeof item.id === 'string' && /^p(?:trn|cmp)_[A-Za-z0-9_-]+$/.test(item.id) ? item.id : null,
            week, day, kind: item.type, name: cleanText(item.name, 160) || (item.type === 'competition' ? 'Compétition' : 'Séance'),
            sport: kinds.get(sport) ?? 'other', sportName: names.get(sport) ?? null, description: cleanText(item.description),
            durationSec: quantity(item.duration, { s: 1, min: 60, h: 3600 }, 's'),
            distanceKm: quantity(item.distance, { km: 1, m: 0.001, mi: 1.609344 }, 'km'),
            rpe: num(item.rpe), goalType: goal,
            steps: typeof item.id === 'string' ? details.get(item.id)?.steps ?? '' : '',
            parts: typeof item.id === 'string' ? details.get(item.id)?.parts ?? [] : [],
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

/** Séances du modèle dont Nolio a un déroulé structuré (le contenu ne le donne pas : il faut lire chaque séance). */
export function structuredTrainingIds(content: Raw, max = 400): string[] {
  const ids: string[] = [];
  for (const w of Array.isArray(content.weeks) ? content.weeks as Raw[] : []) {
    for (const d of Array.isArray(w.days) ? w.days as Raw[] : []) {
      for (const item of Array.isArray(d.items) ? d.items as Raw[] : []) {
        if (item.type === 'training' && item.has_structured_workout === true && typeof item.id === 'string' && /^ptrn_[A-Za-z0-9_-]+$/.test(item.id) && !ids.includes(item.id)) ids.push(item.id);
      }
    }
  }
  return ids.slice(0, max);
}

/** Ids de séances déjà connus du navigateur (cache des déroulés), bornés et validés ; [] sinon. */
export function knownTrainingIds(v: unknown, max = 400): string[] {
  if (!Array.isArray(v)) return [];
  return [...new Set(v.filter((x): x is string => typeof x === 'string' && /^ptrn_[A-Za-z0-9_-]+$/.test(x)))].slice(0, max);
}

export interface DetailRead { status: number; data: unknown; retryAfterSec?: number | null }
export interface DetailsResult { details: Map<string, TemplateDetail>; missing: number; rateLimited: boolean }

/**
 * Relit le déroulé de chaque séance structurée, `concurrency` à la fois.
 * Le quota Nolio de l'application TFCL est partagé (par heure) : au premier refus pour quota
 * (429), plus aucune lecture n'est lancée, les séances restantes sont comptées manquantes et
 * `rateLimited` le signale. Une erreur passagère (5xx, réseau) est retentée une fois.
 */
export async function readTemplateDetails(ids: string[], read: (id: string) => Promise<DetailRead>, concurrency = 6): Promise<DetailsResult> {
  const details = new Map<string, TemplateDetail>();
  let missing = 0, rateLimited = false;
  const once = async (id: string): Promise<DetailRead | null> => {
    try { return await read(id); } catch { return null; }
  };
  for (let i = 0; i < ids.length; i += concurrency) {
    const batch = ids.slice(i, i + concurrency);
    if (rateLimited) { missing += batch.length; continue; }
    await Promise.all(batch.map(async id => {
      let r = await once(id);
      if (!rateLimited && (r == null || r.status >= 500)) r = await once(id);
      if (r?.status === 429) { rateLimited = true; missing++; return; }
      if (r == null || r.status >= 400 || !r.data || typeof r.data !== 'object') { missing++; return; }
      const d = r.data as Raw;
      const text = workoutSteps(d), parts = workoutParts(d.workout);
      if (text || parts.length) details.set(id, { steps: text, parts });
    }));
  }
  return { details, missing, rateLimited };
}

const collapse = (t: string) => t.replace(/\s+/g, ' ').trim();
/** « 12 rep Difficile 6/10 », « 30" », « 1'30 » : une série d'un exercice dans le résumé Nolio. */
const SET = /(\d+\s*rep(?:\s+[A-Za-zÀ-ÿ]+(?:\s+[a-zà-ÿ]+)?\s+\d{1,2}\/10)?|\d+(?:'\d*|"|\s*m\b|\s*km\b))/g;

function exerciseLine(line: string): string {
  const first = line.search(/\s\d/);
  if (first < 0) return line;
  const name = line.slice(0, first).trim(), rest = line.slice(first).trim();
  const sets = rest.match(SET);
  if (!sets || collapse(sets.join(' ')) !== collapse(rest)) return line;
  const shown = sets.map(x => x.replace(/\s+[A-Za-zÀ-ÿ]+(?:\s+[a-zà-ÿ]+)?\s+(\d{1,2})\/10$/, ' · RPE $1').replace(/\s*rep\b/, ' rép.'));
  const same = shown.every(x => x === shown[0]);
  return `${name} : ${same ? `${shown.length} × ${shown[0]}` : shown.join(' / ')}`;
}

function stepLine(line: string): string {
  return line
    .replace(/@(\d+(?:[.,]\d+)?)\s*%\s*-\s*(\d+(?:[.,]\d+)?)\s*%/g, 'à $1–$2 %')
    .replace(/@(\d+(?:[.,]\d+)?)\s*%/g, 'à $1 %')
    .replace(/\s*\|\s*à\s/g, ' · ')
    .replace(/@\s*/g, 'à ')
    .replace(/\s+Corps de séance\b/g, '')
    .replace(/\b(?:Très facile|Facile|Modéré|Modérée|Difficile|Très difficile|Maximal|Maximale)\s+(\d{1,2})\/10\b/g, 'RPE $1')
    .replace(/\s{2,}/g, ' ').trim()
    // « 15' à 62–72 % VMA Échauffement Z2 » → « Échauffement : 15' à 62–72 % VMA — Z2 »
    .replace(/^(.+?)\s(Échauffement|Repos|Récupération)\b\s*(.*)$/, (_m, what: string, phase: string, note: string) => `${phase} : ${what}${note ? ` — ${note}` : ''}`);
}

/**
 * Déroulé lisible d'une séance de modèle (`library/plan_frames/{id}/trainings/{ptrn}/`).
 * Part du résumé que Nolio calcule (il nomme les exercices de renforcement), retire la
 * description qu'il recopie en tête, puis met en forme blocs, répétitions et cibles.
 * Rien n'est inventé : sans résumé, la séance garde sa seule description.
 */
export function workoutSteps(detail: Raw): string {
  const summary = cleanText(detail.summary, 6000);
  if (!summary) return '';
  const description = collapse(cleanText(detail.description, 6000));
  const lines = summary.split('\n').map(l => l.replace(/\s+$/, ''));
  let cut = 0, seen = '';
  if (description) {
    for (let i = 0; i < lines.length; i++) {
      if (!lines[i].trim()) continue;
      const next = collapse(seen + ' ' + lines[i]);
      if (!description.startsWith(next)) break;
      seen = next; cut = i + 1;
      if (seen === description) break;
    }
  }
  const out: string[] = [];
  let inRepeat = false;
  for (const raw of lines.slice(cut)) {
    const line = raw.trim();
    if (!line) continue;
    const repeat = line.match(/^--\s*(\d+)\s*x$/i);
    if (repeat) { out.push(`${repeat[1]} × :`); inRepeat = true; continue; }
    if (/^--$/.test(line)) { inRepeat = false; continue; }
    const block = line.match(/^(.+?)\s+-\s+(?:Superset|Circuit)$/i);
    if (block) { out.push(`${block[1]} :`); continue; }
    const nested = inRepeat || /^\s{2,}\S/.test(raw);
    const rest = line.match(/^récup\s+(.+)$/i);
    const shown = rest ? `récupération ${rest[1]} entre les tours` : nested && !/@|%/.test(line) ? exerciseLine(line) : stepLine(line);
    out.push(nested ? `– ${shown}` : shown);
  }
  return cleanText(out.join('\n'), 4000);
}

/**
 * Parts chiffrées d'un déroulé Nolio (`workout`) : répétitions dépliées, regroupées par cible.
 * Les blocs de force (superset, exercice) sont laissés de côté : la séance de force est comptée à part.
 */
export function workoutParts(workout: unknown): WorkoutPart[] {
  const acc = new Map<string, WorkoutPart>();
  const walk = (nodes: unknown, times: number, depth: number) => {
    if (!Array.isArray(nodes) || depth > 4) return;
    for (const n of nodes as Raw[]) {
      const kind = cleanText(n?.kind, 20);
      if (kind === 'repeat') { const t = num(n.times); if (t && t > 0 && t <= 100) walk(n.steps, times * t, depth + 1); continue; }
      if (kind !== 'step') continue;
      const sec = (quantity(n.duration, { s: 1, min: 60, h: 3600 }, 's') ?? 0) * times;
      const m = (quantity(n.distance, { m: 1, km: 1000, mi: 1609.344 }, 'm') ?? 0) * times;
      if (!sec && !m) continue;
      const targets = Array.isArray(n.targets) ? n.targets as Raw[] : [];
      const t = targets.find(x => x?.type === 'metric') ?? targets.find(x => x?.type === 'rpe') ?? null;
      const metric = t?.type === 'metric' ? cleanText(t.metric, 40).toUpperCase() || null : t?.type === 'rpe' ? 'RPE' : null;
      const lo = t?.type === 'metric' ? num(t.percent) : t?.type === 'rpe' ? num(t.rpe) : null;
      const hi = t?.type === 'metric' ? num(t.percent_max) ?? lo : lo;
      const intensity = cleanText(n.intensity, 20);
      const rest = intensity === 'rest' || intensity === 'cooldown';
      const key = `${metric}|${lo}|${hi}|${rest}`;
      const cur = acc.get(key) ?? { sec: 0, m: 0, metric, lo, hi, rest };
      cur.sec += sec; cur.m += m;
      acc.set(key, cur);
    }
  };
  walk(workout, 1, 0);
  return [...acc.values()].slice(0, 40).map(p => ({ ...p, sec: Math.round(p.sec), m: Math.round(p.m) }));
}
