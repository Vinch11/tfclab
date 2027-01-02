import { milestoneHTML } from '../reportKit/linkedPlanRoadmap';
import { reviewBetaLinkedPlan, betaLinkedPlanReviewHTML } from '../reportKit/betaLinkedPlanReview';
import { esc, num, reportDocument, rich } from '../reportKit';
import { ATHLETE_VISUAL_CSS, sportPhoto } from '../reportKit/story';
import { PEDAGOGY_CSS, sportDiagramHTML } from '../reportKit/pedagogy';
import { preparationTimeline, calendarPreview, dateLabel, editionCover, editionNav, gapFigure, referenceRange, sportName } from '../reportKit/editions';
import editionCSS from '../reportKit/editions.css?raw';
import { athleteFirstPage, athleteOverviewHTML, athleteOverviewInput, ATHLETE_OVERVIEW_CSS } from '../reportKit/athleteOverview';
import { visualChapter } from '../reportKit/visualProfile';
import { swimFigure } from '../reportKit/swimFigure';
import { fmt } from '../coachingCompass/factorStates';
import { metricSourceLabel } from '../coachingCompass/presentation';
import { garminBoxHTML } from '../reportKit/garminBox';
import type { AthleteProfileReportInput } from './types';
import { carbsExample, objectiveFamily } from '../reportKit/athletePedagogy';
import { INTENSITY_CARBS_CSS, intensityCarbsHTML } from '../raceSimulation/raceIntensityCarbsHTML';
import { COACH_LABEL, FORECAST_LABEL } from '../raceSimulation/raceIntensityCarbs';
import { FUNCTIONAL_CSS, FUNCTIONAL_NAV, functionalChapterHTML } from '../functionalAssessment/athleteReport';

import { betaReportSectionsHTML } from "../beta/betaProjection";

const guide: Record<string, string> = {
  vma: 'Ta vitesse maximale aérobie aide à situer l’effort que représente ton allure de course. On la relira avec ton prochain résultat sur le terrain.',
  vo2max: 'Ce chiffre décrit la quantité d’oxygène que ton corps peut utiliser pendant un effort intense. Ton allure ou ta puissance sur le terrain nous dit comment tu utilises cette capacité.',
  vlamax: 'Sur une relance, tu peux fournir de l’énergie très vite. Sur une épreuve longue, la question est de savoir ce que ces accélérations te coûtent. Un sprint et un effort soutenu dans le même sport nous aident à le comprendre.',
  tte: 'Atteindre ton seuil est une chose. Savoir combien de minutes tu peux y rester nous aide à choisir la durée des efforts que tu répètes.',
  ftpkg: 'Ce repère relie la puissance que tu peux soutenir à vélo à ton poids. Il aide à comprendre ce que le parcours exigera, particulièrement dans les montées.',
  fatmax: 'Ce repère situe la zone où ton corps utilise le plus de graisses. À vélo, on le confronte à ce que tu arrives à maintenir et à manger en sortie longue.',
  demand: 'Le chrono que tu vises demande de soutenir une certaine part de ta vitesse maximale aérobie. Cette comparaison aide ton coach à juger l’exigence de l’allure visée.',
};

/** Les décisions du compass sont écrites pour le coach : on les traduit pour l'athlète. */
const NEXT_STEP: Record<string, string> = {
  'Contrôler le progrès sur le terrain': 'Ton plan démarre sur cette priorité. Ton coach suivra tes séances pour vérifier que ce repère progresse.',
  'Vérifier le facteur prioritaire': 'Avant de lancer le premier bloc, ton coach vérifiera ce repère avec toi lors d’un prochain test.',
  'Compléter la comparaison': 'Il manque encore quelques tests pour choisir ton premier chantier. Ton coach te dira lesquels.',
};
/** Tests du prochain bilan, mêmes listes que la carte Profil de la fiche (blocs numérotés des pages Day). */
function nextBilanHTML(n: AthleteProfileReportInput['nextBilan']): string {
  if (!n || (!n.toDo.length && !n.toRedo.length && !n.toCheck.length)) return '';
  const todo = n.toDo.flatMap(g => g.blocks.map(b => `<li><b>${esc(g.label)}</b>${b.n ? ` · bloc ${b.n}` : ''} : ${esc(b.what)} → ${esc(b.tests.join(', '))}</li>`));
  const redo = [...n.toRedo.map(r => `<li><b>${esc(r.label)}</b> · dernier test il y a ${esc(r.since)}</li>`),
    ...n.toCheck.map(c => `<li><b>${esc(c.label)}</b> · ${esc(c.reason)}</li>`)];
  return `<div class="keep-together">${todo.length ? `<h3>Tests à faire au prochain bilan</h3><ul>${todo.join('')}</ul>` : ''}${redo.length ? `<h3>À refaire pour confirmer</h3><ul>${redo.join('')}</ul>` : ''}</div>`;
}

/** Noms de blocs du moteur (« Semaine Endurance Longue ») traduits pour l'athlète. */
const PLAIN_BLOCK: Record<string, string> = {
  'Semaine Développement VO₂max': 'développer ton plafond aérobie (VO₂max)',
  'Semaine Endurance Métabolique': 'économiser tes sucres à allure soutenue',
  'Semaine Endurance Longue': 'tenir l’effort plus longtemps',
  'Semaine Renforcement Durabilité': 'mieux résister à la fatigue en fin d’effort',
  'Semaine Puissance Neuromusculaire': 'gagner en force et en vitesse',
  'Semaine Générale': 'consolider tes bases',
};
export const plainBlock = (block: string) => PLAIN_BLOCK[block] ?? block.replace(/^Semaine\s+/i, '').toLowerCase();

export function athleteNextStep(decision: string | null | undefined): string {
  if (!decision) return 'Ton coach précisera le premier chantier avec toi.';
  return NEXT_STEP[decision] ?? `Le premier chantier proposé est « ${decision} ».`;
}

/** La natation n'entre pas dans le classement vélo-course du plan : son écart est signalé à part, sans rang. */
function swimGapNote(g: import('../reportKit/profileGauges').ExtraGauge | null | undefined): string {
  if (!g || g.row.state !== 'below' || !g.row.zone || g.row.value == null || !(g.row.zone.low > 0)) return '';
  const gap = Math.round((g.row.zone.low - g.row.value) / g.row.zone.low * 1000) / 10;
  const show = g.display ?? ((v: number) => String(v));
  return `<p class="edition-caption"><b>Natation</b> · CSS ${esc(show(g.row.value))} · repère ${esc(show(g.row.zone.high))} – ${esc(show(g.row.zone.low))} (écart ${gap.toLocaleString('fr-FR')} %). Elle n’entre pas dans ce classement vélo-course : ton coach la suit à part.</p>`;
}

export function buildAthleteProfileReportHTML(d: AthleteProfileReportInput): string {
  const linkedReview = d.betaProjection ? reviewBetaLinkedPlan(d.roadmap, d.milestones, d.betaLinkedPlanUnavailable) : null;
  if (linkedReview) d = {...d, roadmap: linkedReview.roadmap ?? null};
  const sports = d.sports ?? [];
  const brief = d.brief;
  const first = brief?.ranked[0];
  const support = brief?.supports[0];
  const flow = brief?.flow;
  const firstName = d.athleteName.trim().split(/\s+/)[0];
  const chapter = (id: string, heading: string, content: string) =>
    `<section class="edition-section" id="${id}"><h2>${esc(heading)}</h2>${content}</section>`;
  const cover = d.betaProjection ? editionCover({ label: 'Rapport athlète', name: d.athleteName, title: 'Ton chemin vers la course',
    intro: `${firstName}, tes repères, ton objectif et les grandes étapes de ta préparation.`,
    meta: [['Bilan de référence', d.snapshotDate ? dateLabel(d.snapshotDate) : 'À compléter'], ['Édition du', d.generatedAt]],
    sport: sports[0] ?? (d.swimming ? 'swim' : undefined), logo: d.logoBase64 }) :
    editionCover({ label: 'Rapport athlète', name: d.athleteName, title: 'Ton chemin vers la course',
    intro: `${firstName}, voici ce que tes efforts racontent déjà. On part de tes repères pour comprendre ce qui te rapproche de ton objectif et choisir la suite de ton entraînement.`,
    meta: [['Objectif', d.objectifLabel], ['Ambition', d.ambitionLabel], ['Objectif principal', d.mainRace ?? ''], ['Prochaine course', d.nextRace ?? ''], ['Bilan de référence', d.snapshotDate ? dateLabel(d.snapshotDate) : 'À compléter'], ['Édition du', d.generatedAt]],
    sport: sports[0], logo: d.logoBase64 });
  const firstPage=d.betaProjection ? athleteFirstPage(cover,athleteOverviewHTML(athleteOverviewInput(d))) : cover;
  const betaSections=d.betaProjection?betaReportSectionsHTML(d.betaProjection,'athlete'):null;
  const opening = chapter('portrait', 'Ce que tes tests racontent', `
    ${betaSections && brief ? '<p class="edition-caption" data-beta-stable-reference="true">Cette partie reprend les comparaisons habituelles de ton profil ; elles ne déterminent pas à elles seules la priorité de ton entraînement. Une estimation n’est pas une mesure de laboratoire.</p>' : ''}
    ${support ? `<p class="edition-deck">${support.r.key === 'vo2max' ? (betaSections ? 'Ta VO₂max est une valeur du bilan dont la discipline et la provenance restent à confirmer.' : 'Ta VO₂max est un repère commun à tes sports.') : `En ${sportName[support.sport].toLowerCase()}, le repère de ${esc(support.r.label)} aide à lire ton profil.`} Ton bilan indique <b>${fmt(support.r.value!)} ${esc(support.r.unit)}</b>, dans la plage de comparaison de ton objectif (${esc(referenceRange(support.r))}). Sa portée dépend de la qualité des données : vérifie la provenance indiquée dans les jauges.</p>` : `<p class="edition-deck">${brief ? 'On part des efforts que tu as déjà réalisés. Ton prochain test permettra de situer les qualités sur lesquelles tu peux t’appuyer.' : 'Ton coach confrontera tes repères aux prochains tests pour identifier les axes de progression.'}</p>`}
    ${first ? `<h3>${betaSections ? 'Écart de comparaison' : 'Ce qui mérite ton attention'} en ${sportName[first.sport].toLowerCase()}</h3><p><b>${esc(first.r.label)}.</b> ${esc(betaSections ? 'Ce repère montre un écart de comparaison, pas une priorité de travail.' : guide[first.r.key] ?? 'Ce repère aide à préciser la qualité à travailler pour ton épreuve.')}</p>${gapFigure(brief.ranked.slice(0, 3), false, brief, objectiveFamily(d.objectifLabel), undefined, !!betaSections)}${swimGapNote(d.swimming?.gauge)}` : ''}
    ${flow ? betaSections ? `<div class="note"><b>La suite de ton entraînement</b><p>Ton coach conserve la priorité de travail déjà retenue avec toi et vérifie les pistes expérimentales avant tout changement.</p></div>` : `<div class="note"><b>Orientation de travail à confirmer avec ton coach</b><p>${first ? esc(first.r.label) : 'À préciser avec ton coach'}</p></div>` : ''}`);
  const journey = chapter('preparation', 'Comment on prépare ton objectif', `
    ${linkedReview ? betaLinkedPlanReviewHTML(linkedReview, true) : ''}${preparationTimeline(d.roadmap, [d.objectifLabel, d.mainRace].filter(Boolean).join(' · '), true, !!linkedReview)}
    <div class="note next-step"><b>Prochaine étape avec ton coach</b><p>${d.betaProjection ? `${d.roadmap?.phases.length ? 'Cette trajectoire présente les grandes étapes, pas un programme de séances.' : 'Ton coach précisera les grandes étapes de ta préparation.'} Les séances sont adaptées à tes tests, tes retours et ta récupération puis communiquées dans Nolio.` : 'Cette trajectoire présente les grandes étapes, pas un programme de séances. Ton coach adapte la planification à tes tests, tes retours et ta récupération. Les séances détaillées sont communiquées progressivement dans Nolio.'}</p></div>
    ${milestoneHTML(d.milestones)}
    ${calendarPreview(d.calendar, true, true)}`);
  const disciplines = sports.map(sp => {
    const tte = (d.sportTte ?? []).filter(r => sp === 'run' ? /course/i.test(r.label) : /vélo/i.test(r.label));
    const sets = d.zoneSets.filter(z => sp === 'run' ? /course/i.test(z.sportLabel) : /vélo/i.test(z.sportLabel));
    const refs = (d.sportReferences ?? []).filter(r => {
      if (r.sport !== (sp === 'run' ? 'running' : 'cycling') || r.value == null || r.value <= 0) return false;
      const covered = d.visuals?.illustratedCritical?.includes(sp);
      return !covered || (sp === 'run' && (r.unit === 'W' || r.unit === 'kJ'));
    });
    // La VO₂max du bilan est commune aux sports : en triathlon, elle n'est montrée qu'une fois (vélo),
    // avec un seul repère, plutôt que deux fois avec deux plages différentes.
    const sharedVo2 = sp === 'run' && sports.includes('bike');
    const comparisons = (d.sportComparisons?.[sp] ?? []).filter(r => !(sharedVo2 && r.key === 'vo2max'));
    const vo2 = sharedVo2 ? undefined : d.metrics.find(m => m.key === 'vo2max' && m.value != null && m.value > 0);
    const sectionRows = brief?.sections.find(s => s.sport === sp)?.rows ?? [];
    const withRange = <T extends { key?: string }>(r: T) => ({ ...r, range: sectionRows.find(x => x.key === r.key)?.zone ?? null });
    const energy = (vo2 && !comparisons.some(r => r.key === 'vo2max') ? [{...vo2, target: vo2.target?.[0], source: vo2.source ?? undefined}, ...comparisons] : comparisons).map(withRange);
    const landmarks = sets.flatMap(z => z.landmarks ?? []);
    return chapter('reperes-' + sp, sp === 'run' ? 'Ta course à pied en chiffres' : 'Ton vélo en chiffres', `
      <div class="sport-intro"><div class="chapter-image">${sportPhoto(sp)}</div><div>
      <p>${sp === 'run' ? 'Sur le terrain, tes allures donnent un sens aux chiffres du bilan. Retrouve ici les repères à consulter avant une séance.' : 'Sur la route, tes watts permettent de retrouver un effort d’une sortie à l’autre. Ces repères t’aident à lire tes séances.'}</p>
      ${sets.map(z => `<p class="chapter-detail">${esc(z.summary ?? (z.source === 'derived' ? 'Zones calculées à partir de ton bilan.' : 'Grille de zones provisoire, à confirmer par un test.'))}</p>`).join('')}
      </div></div>
      ${sportDiagramHTML({sport: sp, athlete: true, betaLegacyReading: !!betaSections, landmarks, comparisons: energy, tte: tte.map(r => ({...r, key:'tte', unit:'min'})), zones: sets.flatMap(z => z.zones), durability: d.durabilityDataBySport?.[sp]})}
      ${sets.map(z => garminBoxHTML(z.garmin, sp, true)).join('')}
      ${refs.length ? `<dl class="edition-meta">${refs.map(r => `<div><dt>${esc(r.label)}</dt><dd>${fmt(r.value!)} ${esc(r.unit)}</dd><small>${esc(metricSourceLabel(r.source))}</small></div>`).join('')}</dl>` : ''}`);
  }).join('');
  const swim = d.swimming ? chapter('reperes-swim', 'Tes repères en natation', swimFigure(d.swimming.css)) : '';
  const targets = d.targetProgress.filter(t => t.current != null && t.current > 0 && t.target != null && t.target > 0 && t.progress != null);
  const review = chapter('suivi', 'Ce que tu observeras avec ton coach', `
    <p class="edition-deck">${esc('Lors du suivi, ton coach comparera tes efforts de référence dans des conditions similaires.')} </p>
    <p>Garde ensemble le résultat, la durée, le terrain et ton ressenti sur 10. Au prochain bilan, ton coach pourra voir si le même effort te coûte moins ou si tu tiens plus longtemps.</p>
    ${nextBilanHTML(d.nextBilan)}
    ${!brief && targets.length ? `<h3>Écart à ta cible « ${esc(d.ambitionLabel)} »</h3>${targets.map(t => `<p>${esc(t.label)} · ${num(t.current, t.decimals)} / ${num(t.target, t.decimals)} ${esc(t.unit)} · écart restant ${Math.max(0, Math.round(100 - t.progress!))} %</p>`).join('')}` : ''}`);
  const illustrations = d.visuals;
  const portrait = visualChapter('empreinte','Ton profil en un regard',betaSections ? 'Valeurs et repères historiques de TFCL 2.1, non revalidés. La nouvelle lecture Bêta les distingue de ses propres observations.' : 'L’aiguille bleue représente ton bilan. Le vert situe le repère utilisé pour ton objectif. Chaque cadran se lit dans sa propre unité.', illustrations?.portrait ?? '');
  const terrain = visualChapter('terrain','Tes repères de terrain','Ces repères viennent de tes efforts enregistrés. Ils donnent un sens concret aux sensations et aux chiffres de ta montre.', illustrations?.terrain ?? '');
  // Un seul récapitulatif par discipline (intensité visée, dépense estimée, apport conseillé), lu sur la
  // carte de course de la page /race ; les exemples chiffrés suivent, sans second tableau (15/12/2026).
  const race = d.raceIntensity?.summary ?? null;
  // Exemples : toujours rattachés à leur scénario (prévision du modèle ou objectif du coach), jamais présentés comme une consigne validée.
  const example = (label: string, c: { gh: [number, number] | null; minutes: number | null }) => c.gh ? carbsExample(label, [Math.round(c.gh[0]), Math.round(c.gh[1])], c.minutes) : null;
  const carbExamples = (race?.rows ?? []).filter(r => r.sport !== 'swim').flatMap(r => [example(`${FORECAST_LABEL} · ${r.discipline}`, r), r.coach ? example(`${COACH_LABEL} · ${r.discipline}`, r.coach) : null]).filter(Boolean);
  const carbs = race?.rows.length ? `<div class="keep-together">${intensityCarbsHTML(race, { heading: 'h3', showRace: true })}${carbExamples.map(t => `<p>${esc(t!)}</p>`).join('')}<p>Les lignes « ${FORECAST_LABEL} » viennent de la simulation de course faite à partir de ton profil : ce sont des estimations du modèle, pas des consignes validées. La dépense est une estimation ; l’apport est ce que tu prévois de manger et de boire, à tester à l’entraînement avec ton coach.${race.coach ? ` Les lignes « ${COACH_LABEL} » reprennent le chrono${race.coach.bikeToValidate ? ' et la puissance' : ''} que ton coach envisage pour cette course${race.coach.bikeToValidate ? ' : la puissance à vélo reste un objectif à valider en sortie longue' : ''}.` : ''}</p></div>` : '';
  const curve = illustrations?.metabolism ?? '';
  // Le chapitre ne se présente comme un chapitre vélo que s'il ne contient que la courbe vélo.
  const fuelTitle = curve && !race ? 'Ce qui alimente ton effort à vélo' : race?.runOnly ? 'Ce qui alimente ton effort en course à pied' : 'Ce qui alimente ton effort en course';
  const fuelDeck = curve && race ? 'La courbe montre, à vélo, comment ton profil partage l’effort entre graisses et glucides selon les watts. Le tableau résume ensuite chaque discipline de ta course.'
    : curve ? 'Voici comment ton profil influence le recours aux graisses et aux glucides selon les watts que tu développes.'
    : race?.runOnly ? 'Voici l’allure visée pour ta course, les glucides que ton corps devrait brûler à cette allure et ceux à prévoir.'
    : 'Voici, pour chaque discipline de ta course, l’intensité visée, les glucides que ton corps devrait brûler et ceux à prévoir.';
  const fuels = visualChapter('carburants', fuelTitle, fuelDeck, curve + carbs);
  // Stable must render its original edition, with no Bêta CSS, content or layout.
  if (!d.betaProjection) {
    // Règle coach (13/11/2026) : aucun historique ni progression dans le rapport athlète ; l'historique reste dans l'édition coach.
    const nav:[string,string][]=[];
    if(betaSections)nav.push(['beta-profil','Nouvelle lecture']);
    nav.push(['portrait', betaSections && brief ? 'Repères habituels' : 'Ton profil']);
    if (portrait) nav.push(['empreinte','Tes jauges']);
    if (terrain) nav.push(['terrain','Tes tests']);
    if (fuels) nav.push(['carburants','Tes carburants']);
    nav.push(['preparation','Ta préparation']);
    if (swim) nav.push(['reperes-swim','Natation']);
    nav.push(...sports.map((sp):[string,string]=>['reperes-'+sp,sportName[sp]]));
    // Bilan fonctionnel : dernier bilan terminé de l'athlète ; sans lui, ni chapitre ni entrée de sommaire.
    const movement = functionalChapterHTML(d.functional, d.athleteName);
    if (movement) nav.push(FUNCTIONAL_NAV);
    nav.push(['suivi','Ton prochain bilan']);
    return reportDocument({title: `Rapport athlète — ${d.athleteName}`, extraCSS: ATHLETE_VISUAL_CSS + PEDAGOGY_CSS + editionCSS + INTENSITY_CARBS_CSS + (movement ? FUNCTIONAL_CSS : ''),
      body: `<main class="edition">${cover}${editionNav(nav)}${betaSections?.decision??""}${opening}${portrait}${terrain}${fuels}${journey}${swim}${disciplines}${movement}${betaSections?.review??""}<div class="edition-ending">${review}<footer>Two For Coaching Lab · ${esc(d.athleteName)} · ${esc(d.generatedAt)}</footer></div></main>`});
  }
  // Règle coach (13/11/2026) : aucun historique ni progression dans le rapport athlète ; l'historique reste dans l'édition coach.
  const nav:[string,string][]=[['vue-ensemble','Ton parcours'],['preparation','Ta préparation']];
  if (portrait) nav.push(['empreinte','Tes jauges']);
  nav.push(['portrait', betaSections && brief ? 'Repères habituels' : 'Ton profil']);
  if (terrain) nav.push(['terrain','Tes tests']);
  if (swim) nav.push(['reperes-swim','Natation']);
  nav.push(...sports.map((sp):[string,string]=>['reperes-'+sp,sportName[sp]]));
  if (fuels) nav.push(['carburants','Tes carburants']);
  // Bilan fonctionnel : dernier bilan terminé de l'athlète ; sans lui, ni chapitre ni entrée de sommaire.
  const movement = functionalChapterHTML(d.functional, d.athleteName);
  if (movement) nav.push(FUNCTIONAL_NAV);
  if(betaSections)nav.push(['beta-profil','Lecture expérimentale']);
  nav.push(['suivi','Ton prochain bilan']);
  return reportDocument({title: `Rapport athlète — ${d.athleteName}`, extraCSS: ATHLETE_VISUAL_CSS + PEDAGOGY_CSS + editionCSS + ATHLETE_OVERVIEW_CSS + INTENSITY_CARBS_CSS + (movement ? FUNCTIONAL_CSS : ''),
    body: `<main class="edition">${firstPage}${editionNav(nav)}${journey}${portrait}${opening}${terrain}${swim}${disciplines}${fuels}${movement}${betaSections?.decision??""}${betaSections?.review??""}<div class="edition-ending">${review}<footer>Two For Coaching Lab · ${esc(d.athleteName)} · ${esc(d.generatedAt)}</footer></div></main>`});
}
