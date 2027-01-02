import type { ReportRoadmap } from '../athleteProfileReport/types';
import type { ReportRaceMilestone } from './linkedPlanRoadmap';
import { dateLabel } from './editions';
import { esc } from './index';

type Review = {
  roadmap: ReportRoadmap | null | undefined;
  state: 'not-linked' | 'dated-match' | 'unmatched' | 'undated' | 'unavailable';
  start?: string;
  end?: string;
  name?: string;
  matches?: ReportRaceMilestone[];
  main?: ReportRaceMilestone;
};
const DAY = 86400000;
function isoDay(value: string | undefined): number | null {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(time) && new Date(time).toISOString().slice(0, 10) === value ? time : null;
}

/** A coach-selected template ID proves the link, not which race or athlete the
 * template was written for. A race in the final week is only a date match.
 * Never turn an unmatched/undated template into a theoretical replacement. */
export function reviewBetaLinkedPlan(
  roadmap: ReportRoadmap | null | undefined,
  milestones: ReportRaceMilestone[] | undefined,
  linkedUnavailable = false,
): Review {
  if (linkedUnavailable) return { roadmap: null, state: 'unavailable', main: milestones?.find(r => r.priority === 'A') };
  if (roadmap?.source !== 'nolio') return { roadmap, state: 'not-linked' };
  const main = milestones?.find(r => r.priority === 'A' && isoDay(r.date) !== null);
  const start = isoDay(roadmap.startDate);
  const weeks = roadmap.totalWeeks;
  const name = roadmap.title;
  if (start === null || !Number.isSafeInteger(weeks) || weeks <= 0 ||
      !Number.isFinite(new Date(start + (weeks * 7 - 1) * DAY).getTime()) ||
      !roadmap.phases.length ||
      roadmap.phases.some(p => !Number.isSafeInteger(p.startWeek) || !Number.isSafeInteger(p.endWeek) ||
        p.startWeek < 1 || p.endWeek < p.startWeek || p.endWeek > weeks)) {
    return { roadmap: null, state: 'undated', name, main };
  }
  const lastWeekStart = start + (weeks - 1) * 7 * DAY;
  const end = start + (weeks * 7 - 1) * DAY;
  const matches = (milestones ?? []).filter(r => {
    const date = isoDay(r.date);
    return date !== null && date >= lastWeekStart && date <= end;
  });
  const period = {start: roadmap.startDate, end: new Date(end).toISOString().slice(0,10), name, main, matches};
  return matches.length
    ? { ...period, roadmap, state: 'dated-match' }
    : { ...period, roadmap: null, state: 'unmatched' };
}

export function betaLinkedPlanReviewHTML(review: Review, athlete: boolean): string {
  if (review.state === 'not-linked') return '';
  const wrap = (text: string) => `<div class="note" data-beta-linked-plan="${review.state}">${text}</div>`;
  if (athlete) {
    return review.state === 'dated-match'
      ? wrap('Les étapes ci-dessous viennent du modèle lié ; ton coach confirme leur correspondance avec ta course.')
      : wrap('Ton coach précisera les grandes étapes de ta préparation et les confirmera dans Nolio.');
  }
  const plan = `<b>Modèle Nolio lié</b>${review.name ? ' · ' + esc(review.name) : ''}`;
  const period = review.start && review.end ? `<p>Période du modèle : ${esc(dateLabel(review.start))} – ${esc(dateLabel(review.end))}.</p>` : '';
  const main = review.main ? `<p>Course A du dossier : ${esc(review.main.name)} · ${esc(dateLabel(review.main.date))}.</p>` : '';
  if (review.state === 'dated-match') {
    const matches = review.matches ?? [];
    const list = matches.map(r => esc(r.name) + ' · ' + esc(dateLabel(r.date)) + (r.priority ? ' (' + r.priority + ')' : '')).join(' ; ');
    return wrap(plan + period + main + `<p>Course(s) dans la dernière semaine : ${list}. Le rapprochement des dates ne valide ni le contenu ni l’attribution sportive du modèle.</p>`);
  }
  const reason = review.state === 'unavailable'
    ? 'Le modèle lié n’a pas pu être relu ou ne contient pas de cycles exploitables. Aucun gabarit théorique ne le remplace.'
    : review.state === 'unmatched'
    ? 'Aucune course du dossier dans la dernière semaine de ce modèle. Il peut s’agir d’un bloc partiel ou d’un lien à corriger.'
    : 'La période du modèle ou ses cycles ne permettent pas un rapprochement fiable avec les courses du dossier.';
  return wrap(plan + period + main + `<p><b>Planification non confirmée.</b> ${reason} Les phases ne sont pas présentées comme préparation de cet objectif. Vérifier le modèle et la semaine 1 dans Plan Nolio, sans modifier les séances depuis ce rapport.</p>`);
}
