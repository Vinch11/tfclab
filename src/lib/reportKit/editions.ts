import { compassEvidence } from '../coachingCompass/referenceRegistry';
import { IMAGE, athletePriorityTeaching, type ObjectiveFamily, type Teaching, type ZoneLookup } from './athletePedagogy';
import { esc, rich } from './index';
import { sportPhoto } from './story';
import { fmt, planFactorIndex, type FactorRow, type RankedGap } from '../coachingCompass/factorStates';
import type { CalendarEntry, ReportBrief } from './reportBrief';
import { getObjectifLabel } from '@/types/athlete';

export const sportName = { bike: 'Vélo', run: 'Course à pied' };
const tierName = { measured: 'Référence publiée', derived: 'Référence dérivée', cohort: 'Référence de cohorte', coaching: 'Repère interne TFCL' };
export const dateLabel = (iso: string) => /^\d{4}-\d\d-\d\d/.test(iso) ? iso.slice(0, 10).split('-').reverse().join('/') : iso;

export function editionCover(o: {
  label: string; name: string; title: string; intro: string; sport?: 'bike' | 'run' | 'swim';
  meta: [string, string][]; logo?: string | null;
  /** Page de garde illustrée des rapports pour un autre document (plan imprimé, …). */
  folio?: 'coach' | 'athlete';
}): string {
  if (o.folio || o.label === 'Rapport coach' || o.label === 'Rapport athlète') {
    const coach = o.folio ? o.folio === 'coach' : o.label === 'Rapport coach';
    const details = o.meta.filter(([,v]) => v && v !== '—');
    return `<header class="folio-cover ${coach ? 'staff-cover' : 'athlete-cover'}">
      <div class="folio-image"><div class="folio-brand">
        ${o.logo ? `<img src="${esc(o.logo)}" alt="">` : ''}<b>Two For Coaching Lab</b><span>${esc(o.label)}</span></div>${o.sport ? sportPhoto(o.sport, coach) : ''}</div>
      <div class="folio-copy"><p class="folio-name">${esc(o.name)}</p><h1>${esc(o.title)}</h1><p class="folio-intro">${esc(o.intro)}</p>
      <dl class="folio-facts">${details.map(([k,v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl></div></header>`;
  }
  return `<header class="edition-cover${o.sport ? ' illustrated' : ''}">
    <div class="edition-mast">${o.logo ? `<img src="${esc(o.logo)}" alt="Two For Coaching Lab">` : '<b>Two For Coaching Lab</b>'}<span>${esc(o.label)}</span></div>
    <div class="edition-headline"><div><p class="edition-name">${esc(o.name)}</p><h1>${esc(o.title)}</h1><p class="edition-deck">${esc(o.intro)}</p></div>
    ${o.sport ? sportPhoto(o.sport, true) : ''}</div>
    <dl class="edition-meta">${o.meta.filter(([, value]) => value && value !== '—').map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl></header>`;
}

export function editionNav(items: [string, string][]): string {
  return `<nav class="edition-nav" aria-label="Sommaire">${items.map(([id, label]) => `<a href="#${esc(id)}">${esc(label)}</a>`).join('')}</nav>`;
}

export function referenceRange(r: FactorRow): string {
  if (!r.zone) return 'Repère indisponible';
  return (r.zone.low === r.zone.high ? fmt(r.zone.low) : fmt(r.zone.low) + '–' + fmt(r.zone.high)) + ' ' + r.unit;
}

/** Rapport athlète : pourquoi la priorité compte, ce qu'on va faire, comment l'athlète le sentira. */
const teachHTML = (t: Teaching | null, image?: string | null) => t ? `${image ? `<p><b>En image :</b> ${esc(image)}</p>` : ''}<p><b>Pour ta course :</b> ${esc(t.why)}</p><p><b>Ce qu’on va faire :</b> ${esc(t.action)}</p><p><b>Comment tu le sentiras :</b> ${esc(t.feel)}</p>` : '';

export function gapFigure(gaps: RankedGap[], detailed: boolean, brief?: ReportBrief, family: ObjectiveFamily = 'other', _zone?: ZoneLookup, referenceOnly = false, compact = false): string {
  // Une image par notion : le TTE vélo et le TTE course ne la répètent pas.
  const imaged = new Set<string>();
  if (!gaps.length) return '<p>Les comparaisons disponibles ne font ressortir aucun écart classé.</p>';
  // Common scale for the displayed distances. Text retains units, direction and uncertainty.
  const engine = brief?.flow.lead ? [brief.flow.lead, ...brief.flow.others] : [];
  const high = Math.max(...gaps.map(x => x.gap), 1);
  const verbose = detailed && !(referenceOnly && compact);
  // Un facteur du moteur (ex. TTE) peut correspondre à deux sports : seul le premier affiché porte « priorité ».
  const labelled = new Set<number>();
  return `<figure class="gap-figure"><figcaption>Écarts aux repères de l’objectif</figcaption>
    <p class="edition-caption">${referenceOnly ? 'La barre montre la distance au repère. Elle ne dit pas quelle qualité travailler en premier.' : detailed ? 'Longueur de la barre = distance à la borne du repère, en pourcentage.' : 'La barre montre l’écart entre ton bilan et le repère de ton objectif : plus elle est longue, plus il y a de marge de progrès.'}</p>
    ${gaps.map((entry, rank) => {
      const { r, sport, gap, verify } = entry;
      const index = planFactorIndex(engine, entry);
      const lead = index === 0 && !labelled.has(0);
      if (index >= 0) labelled.add(index);
      const citations = r.evidence.map(id => compassEvidence.find(e => e.id === id)).filter(Boolean);
      const tier = detailed ? tierName[r.tier] : 'Repère de ton objectif';
      const engineLabel = detailed ? (lead ? 'Bloc ciblé par le moteur' : 'Également retenu par le moteur') : (lead ? 'C’est l’orientation proposée, à valider avec ton coach' : 'Autre orientation proposée');
      return `<div class="gap-row"><div class="gap-caption"><div><small>${sportName[sport]} · ${tier}</small><b>${referenceOnly ? "" : (rank + 1) + ". "}${esc(r.label)}</b></div><strong>${gap > 0 && gap < 0.5 ? '< 1' : fmt(Math.round(gap))} %</strong></div>
    <div class="gap-track" aria-hidden="true"><i style="width:${gap / high * 100}%"></i></div>
    <p>Bilan <b>${r.value == null ? '—' : fmt(r.value) + ' ' + esc(r.unit)}</b> · Repère <b>${esc(referenceRange(r))}</b></p>
    ${verbose && r.engineNote ? `<p>${esc(r.engineNote)}</p>` : ''}
    ${!detailed && !referenceOnly ? teachHTML(athletePriorityTeaching(r.key, r.state, family, sport), imaged.has(r.key) ? null : (imaged.add(r.key), IMAGE[r.key] ?? null)) : ''}
    ${verify ? `<p class="estimate">À vérifier. Le modèle monte jusqu’à ${fmt(verify.modelHigh)} mmol/L/s${verify.observed != null ? `, avec une estimation de terrain à ${fmt(verify.observed)} mmol/L/s${verify.observedDate ? ' le ' + esc(dateLabel(verify.observedDate)) : ''}` : ''}. L’écart affiché peut refléter cette incertitude.</p>` : ''}
    ${index >= 0 && !referenceOnly ? `<p><b>${engineLabel}</b>${detailed && engine[index].facts ? ' · ' + esc(engine[index].facts) : ''}</p>` : ''}
    ${verbose && r.basis ? `<p>${esc(r.basis)} ${esc(r.adjustment ?? '')}</p>` : ''}${verbose && citations.length ? `<small>${citations.map(e => `<a href="${esc(e.url)}">${esc(e.title)}</a>`).join(' · ')}</small>` : ''}</div>`;
    }).join('')}</figure>`;
}

export function coachDecision(brief: ReportBrief, referenceOnly = false, compact = false): string {
  const {flow, ranked, unmeasured} = brief;
  const lead = ranked[0];
  const engine = flow.lead ? [flow.lead, ...flow.others] : [];
  const offList = engine.filter(f => !ranked.some(x => planFactorIndex([f], x) === 0));
  return `<section id="lecture-coach" class="edition-section"><p class="eyebrow">${referenceOnly ? 'Comparaison TFCL 2.1 (Stable)' : 'Décision de coaching'}</p><h2>${referenceOnly ? "Écarts du Compass — hors hiérarchie du Brief" : lead ? esc(lead.r.label) + " · " + sportName[lead.sport] : esc(flow.title)}</h2>
    <p class="edition-deck">${referenceOnly ? (lead ? "Plus grand écart affiché : " + esc(lead.r.label) + " · " + sportName[lead.sport] + " — " + (lead.gap > 0 && lead.gap < 0.5 ? "&lt; 1" : fmt(Math.round(lead.gap))) + " %. Ce n’est pas un rang de prescription." : "Aucun écart classé transmis par le Compass.") : lead ? (lead.verify ? 'Premier écart du Compass, à confirmer sur le terrain.' : 'Premier écart du Compass pour cet objectif et cette ambition.') : rich(flow.detail)}</p>${referenceOnly ? '\n    <p class="edition-caption" data-beta-stable-reference="true">Les écarts ci-dessous reproduisent le Compass Stable. Leur ordre mesure la distance aux repères internes : ce n’est ni le classement des priorités du Brief ni un reclassement bêta. Les estimations historiques de VLamax ne sont pas le G-Index et ne constituent pas une mesure de laboratoire.</p>' : ''}
    ${!referenceOnly || !compact ? `<div class="decision-pair"><div><h3>${referenceOnly ? "Orientation historique du Compass (distincte du Brief)" : "Orientation du Compass"}</h3><p><b>${esc(flow.title)}</b> · ${esc(flow.decision)}</p></div><div><h3>Contrôle sur le terrain</h3><p>${esc(flow.instruction)}</p></div></div>` : ""}
    ${gapFigure(ranked, true, brief, "other", undefined, referenceOnly, compact)}
    ${offList.length && (!referenceOnly || !compact) ? `<p class="edition-caption">${referenceOnly ? "Facteurs de l’orientation historique du Compass, distincts des rangs du Brief" : "Autres facteurs retenus par le moteur pour le bloc"} · ${offList.map(f => esc(f.title) + (f.facts ? ' (' + esc(f.facts) + ')' : '')).join(', ')}.</p>` : ''}
    ${unmeasured.length ? `<p class="edition-caption">Comparaisons encore ouvertes · ${unmeasured.map(x => esc(x.r.label) + ' (' + sportName[x.sport] + ')').join(', ')}.</p>` : ''}</section>`;
}

const safeNolioPhase = (name: string): string => {
  if (/affût|affut|fraîcheur|taper/i.test(name)) return 'Assimiler le travail et arriver en forme';
  if (/spécifi|specifi|ironman|race.pace/i.test(name)) return 'Se préparer aux exigences de la course';
  if (/reprise|étalonnage|calibr|base/i.test(name)) return 'Reprendre et confirmer les repères';
  if (/récup|recup/i.test(name)) return 'Récupérer et consolider les capacités';
  if (/durabilité|durabilite/i.test(name)) return 'Développer la résistance à la fatigue';
  if (/route|transf/i.test(name)) return 'Transférer les acquis sur le terrain';
  if (/puissance|vo2|vitesse|dévelop/i.test(name)) return 'Développer les qualités ciblées';
  return 'Poursuivre la préparation';
};
const phasePurposes: [RegExp, string][] = [
  [/vlamax/i, 'Le travail régulier en endurance prépare à maintenir le rythme sans multiplier les accélérations coûteuses.'],
  [/vo2/i, 'Les efforts soutenus visent à développer la quantité d’oxygène que le corps peut utiliser à haute intensité.'],
  [/fat adaptation/i, 'Les sorties en endurance travaillent la capacité à utiliser les graisses quand l’effort se prolonge.'],
  [/vélocité|neuro/i, 'Les efforts courts et vifs servent à retrouver de la vitesse avant de chercher à la tenir plus longtemps.'],
  [/force/i, 'Le travail de force aide à répéter un geste efficace quand la résistance augmente.'],
  [/fraîcheur/i, 'À l’approche de l’épreuve, la priorité est de retrouver des jambes fraîches tout en gardant des repères d’allure.'],
  [/seuil/i, 'Ce bloc travaille la capacité à tenir un effort soutenu et régulier. Le repère à suivre est la durée pendant laquelle l’allure ou la puissance reste stable.'],
  [/allure|spécifi|specifi|race.pace|peak/i, 'Les répétitions à l’intensité de course permettent de reconnaître le bon rythme et de vérifier qu’il reste maîtrisé quand la fatigue arrive.'],
  [/affût|affut|taper/i, 'Cette période laisse davantage de place à la récupération à l’approche de la course.'],
  [/base|fonci|endurance/i, 'Cette période installe la régularité et l’aisance nécessaires aux efforts plus longs.'],
  [/build|développement|construction/i, 'Ce bloc développe la qualité ciblée par le plan. Reprendre une séance comparable en fin de bloc aide à voir si le même effort devient plus facile.'],
  [/tte/i, 'Mieux soutenir un effort au seuil. Ce repère est distinct de la résistance à la fatigue après plusieurs heures.'],
  [/durabilité|tenue/i, 'L’enjeu est de conserver un effort régulier quand la fatigue monte. Comparer le début et la fin des efforts longs permet de suivre cette capacité.'],
  [/récup|recup/i, 'Cette période laisse le temps de retrouver de la fraîcheur avant la suite.'],
];

const phaseActions: Record<string, string> = {
  'TTE Builder': 'Tenir plus longtemps au seuil',
  'Fat Adaptation': 'Mieux utiliser les graisses à l’effort',
  'Chantier VLamax ↓': 'Rendre les efforts longs plus économiques',
  'Chantier VO2max': 'Développer la capacité aérobie maximale',
  "Développement W'": 'Mieux soutenir les efforts courts et intenses',
  'Force & Économie': 'Gagner en force et en efficacité',
  'Train Low & Race Pace': 'Travailler l’endurance et le rythme de course',
  'Endurance Spécifique +': 'Prolonger l’effort au rythme de course',
  'Régénération post-pic': 'Récupérer après la course',
  'Neuro & Vélocité': 'Gagner en vitesse',
  'Force Endurance': 'Garder de la force dans la durée',
  'Force Endurance K3': 'Garder de la force dans la durée',
  'Spécifique Race Pace': 'Tenir le rythme de course',
  'Spécifique Marathon': 'Tenir son allure marathon',
  'Spécifique Semi': 'Tenir son allure semi-marathon',
  'Spécifique & Big Week': 'Répéter les efforts de la course',
  'Base Aérobie': 'Construire son endurance',
  'Affûtage': 'Arriver avec des jambes fraîches',
  'Fraîcheur & Densité': 'Arriver avec des jambes fraîches',
};

const CYCLE_SUFFIX = /\s*\(Cycle \d+\/\d+ — [^)]*\)\s*$/;
const shortDate = (iso: string) => dateLabel(iso);
function weekDate(start: string | undefined, week: number, endOfWeek = false): string | null {
  if (!start || !/^\d{4}-\d\d-\d\d$/.test(start)) return null;
  const t = Date.parse(start + 'T00:00:00Z') + ((week - 1) * 7 + (endOfWeek ? 6 : 0)) * 86400000;
  return Number.isFinite(t) ? new Date(t).toISOString().slice(0, 10) : null;
}
type Roadmap = import('../athleteProfileReport/types').ReportRoadmap;
type Cycle = NonNullable<Roadmap['cycles']>[number];
/** Nom lisible d'une course de la trajectoire : nom saisi, type d'épreuve et date. */
export function cycleRaceLabel(c: Cycle): string {
  return [c.raceName?.trim(), getObjectifLabel(c.objective as Parameters<typeof getObjectifLabel>[0]), c.raceDate ? shortDate(c.raceDate) : null]
    .filter((v, i, all) => v && all.indexOf(v) === i).join(' · ');
}

function athletePhaseLabel(roadmap: Roadmap, phase: Roadmap['phases'][number]): string {
  const base = phase.name.replace(CYCLE_SUFFIX, '');
  return roadmap.source === 'nolio' ? safeNolioPhase(base) : phaseActions[base] || safeNolioPhase(base);
}

/** Same public phase descriptions as the detailed timeline. Only an extract of the
 * actual phases, never a schedule, prescription, private phase name or progress score. */
export function athleteRoadmapHighlights(roadmap: Roadmap): {label:string;period:string;omitted?:number}[] {
  const phases = roadmap.phases;
  const item = (phase: Roadmap['phases'][number]) => ({
    label: athletePhaseLabel(roadmap, phase),
    period: phase.startWeek === phase.endWeek ? 'Semaine ' + phase.startWeek : 'Semaines ' + phase.startWeek + ' à ' + phase.endWeek,
  });
  // First steps and destination make the overview legible. All phases follow in the full timeline.
  if (phases.length <= 3) return phases.map(item);
  return [item(phases[0]), item(phases[1]), {label:'',period:'',omitted:phases.length-3}, item(phases[phases.length-1])];
}

export function preparationTimeline(roadmap: Roadmap | null | undefined, goal: string, athlete: boolean, betaLinked = false) {
  if (!roadmap?.phases.length) return '';
  const phases = roadmap.phases;
  const cycles = (roadmap.cycles ?? []).filter(c => c.endWeek >= c.startWeek);
  const multi = cycles.length > 1;
  const lastCycle = multi ? cycles[cycles.length - 1] : null;
  const finalGoal = lastCycle ? cycleRaceLabel(lastCycle) : goal;
  const start = roadmap.startDate;
  // Sans date de départ, la frise est un gabarit : elle ne compte pas les semaines restantes.
  const linkedReading = betaLinked && roadmap.source === 'nolio';
  const heading = linkedReading ? `${roadmap.totalWeeks} semaines dans le modèle lié` : multi
    ? `${cycles.length} courses · ${roadmap.totalWeeks} semaines de préparation`
    : start ? `${roadmap.totalWeeks} semaines jusqu’à l’objectif` : `Trajectoire type sur ${roadmap.totalWeeks} semaines`;
  const span = (phase: Roadmap['phases'][number]) => {
    // Juste après une course : le bloc suivant commence le lendemain, pas à la semaine suivante
    // (la semaine de course s'arrête le jour de la course, il ne doit pas rester de jours sans bloc).
    const weekStart = weekDate(start, phase.startWeek);
    const racePrev = cycles.find(c => c.endWeek === phase.startWeek - 1)?.raceDate;
    const dayAfter = racePrev && /^\d{4}-\d\d-\d\d$/.test(racePrev) ? new Date(Date.parse(racePrev + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10) : null;
    const from = dayAfter && weekStart && dayAfter < weekStart && dayAfter > (weekDate(start, phase.startWeek - 1) ?? '') ? dayAfter : weekStart;
    // La semaine de course se termine le jour de la course : l'affûtage ne déborde pas après.
    const race = cycles.find(c => phase.endWeek === c.endWeek && phase.startWeek >= c.startWeek)?.raceDate;
    const weekEnd = weekDate(start, phase.endWeek, true);
    const to = race && weekEnd && from && race < weekEnd && race >= from ? race : weekEnd;
    const weeks = phase.startWeek === phase.endWeek ? 'Semaine ' + phase.startWeek : 'Semaines ' + phase.startWeek + ' à ' + phase.endWeek;
    const dates = phase.fromDate && phase.toDate ? `Du ${shortDate(phase.fromDate)} au ${shortDate(phase.toDate)}` : from && to ? `Du ${shortDate(from)} au ${shortDate(to)}` : null;
    return athlete ? (dates ?? weeks) : [weeks, dates].filter(Boolean).join(' · ');
  };
  let shown = -1;
  const items = phases.map((phase, index) => {
    const base = phase.name.replace(CYCLE_SUFFIX, '');
    const cycleIndex = multi ? cycles.findIndex(c => phase.startWeek >= c.startWeek && phase.startWeek <= c.endWeek) : -1;
    const header = cycleIndex >= 0 && cycleIndex !== shown
      ? (shown = cycleIndex, `<li class="journey-cycle"><div></div><div><small>Course ${cycleIndex + 1} sur ${cycles.length}</small><h4>${esc(cycleRaceLabel(cycles[cycleIndex]))}</h4></div></li>`) : '';
    const action = athlete && roadmap.source === 'nolio' ? safeNolioPhase(base) : phaseActions[base] || (athlete ? safeNolioPhase(base) : base);
    const explanation = athlete && roadmap.source === 'nolio' ? 'Ton coach adapte cette étape selon les observations du suivi.' : phasePurposes.find(([re]) => re.test(base))?.[1] || (athlete ? 'Ton coach ajuste cette étape en fonction de ta progression et de ta récupération.' : phase.focus);
    return `${header}<li><span class="journey-pin" aria-hidden="true">${athlete ? '' : index + 1}</span><div><small>${esc(span(phase))}</small><h4>${esc(action)}</h4>
        <p>${esc(explanation)}</p>${!athlete && phase.focus !== explanation ? `<p class="journey-detail"><b>Travail prévu</b> · ${esc(phase.focus)}</p>` : ''}
        ${!athlete && phase.targets.length ? `<p class="journey-detail"><b>${athlete ? 'Repère à observer' : 'Repère de fin de bloc'}</b> · ${phase.targets.map(rich).join(' · ')}</p>` : ''}</div></li>`;
  }).join('');
  return `<section class="journey-map${athlete ? ' athlete-journey' : ''}"><p class="journey-kicker">${roadmap.source === 'nolio' ? 'Modèle Nolio lié · aperçu des grandes étapes' : athlete ? 'Trajectoire théorique · à adapter avec ton coach' : 'Trajectoire théorique proposée (hors modèle Nolio)'}</p>
    <h3>${esc(heading)}</h3>
    <ol>${items}</ol>
    ${linkedReading ? '' : `<div class="journey-goal"><small>${multi ? 'Dernière course de la trajectoire' : 'Objectif'}</small><strong>${esc(finalGoal)}</strong></div>`}</section>`;
}

export function calendarPreview(rows: CalendarEntry[] | null | undefined, athlete = false, hideEmpty = false): string {
  if (rows === undefined) return '';
  // Rapport athlète complet : un calendrier vide ou illisible n'apporte rien à l'athlète.
  if (!rows?.length && hideEmpty) return '';
  if (!rows?.length) return `<p class="edition-caption">${rows === null ? 'Le calendrier enregistré n’a pas pu être lu.' : 'Aucune séance à venir dans le calendrier TFCLab.'}</p>`;
  // L'édition publique ne sérialise aucun intitulé, nombre de séances ou prescription.
  if (athlete) return '<section class="calendar-panel"><h3>Ce qui est déjà dans ton calendrier</h3><p>Ta préparation est organisée avec ton coach. Les séances seront communiquées et ajustées dans Nolio au fil du suivi.</p></section>';
  rows = [...rows].sort((a,b) => a.date.localeCompare(b.date));
  const phases: {label: string; start: string; end: string; count: number}[] = [];
  for (const row of rows) {
    const label = row.phase?.trim() || 'Séances planifiées';
    const previous = phases[phases.length - 1];
    if (previous?.label === label) {
      previous.end = row.date;
      previous.count++;
    } else {
      phases.push({label, start: row.date, end: row.date, count: 1});
    }
  }
  return `<section class="calendar-panel"><h3>${athlete ? 'Ce qui est déjà dans ton calendrier' : 'Chantiers inscrits au calendrier'}</h3>
    <ul class="scheduled-blocks">${phases.map(p => `<li><span>${esc(dateLabel(p.start))}${p.end !== p.start ? ' – ' + esc(dateLabel(p.end)) : ''}</span><b>${esc(p.label)}</b><small>${p.count} séance${p.count > 1 ? 's' : ''}</small></li>`).join('')}</ul>
    <h3>Les prochaines séances du calendrier</h3><ol class="calendar-list">${rows.slice(0, 3).map(row =>
      `<li><time datetime="${esc(row.date)}">${esc(dateLabel(row.date))}</time><span><b>${esc(row.title)}</b></span></li>`).join('')}</ol></section>`;
}
