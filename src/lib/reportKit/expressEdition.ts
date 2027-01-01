import { FUNCTIONAL_CSS, FUNCTIONAL_NAV, functionalChapterHTML } from '../functionalAssessment/athleteReport';
import { EXPRESS_HR_ZONES } from '../expressHeartRateZones';
import { esc, reportDocument } from './index';
import { calendarPreview, dateLabel, editionCover, editionNav } from './editions';
import { ATHLETE_VISUAL_CSS } from './story';
import type { CalendarEntry } from './reportBrief';
import editionCSS from './editions.css?raw';
import { athleteFirstPage, athleteOverviewHTML, ATHLETE_OVERVIEW_CSS } from './athleteOverview';
import { INTENSITY_CARBS_TITLE } from '../raceSimulation/raceIntensityCarbs';
import { INTENSITY_CARBS_CSS, intensityCarbsHTML } from '../raceSimulation/raceIntensityCarbsHTML';
import type { ReportRaceIntensity } from '../raceSimulation/raceCardData';

import {betaReportSectionsHTML,type BetaProjection} from "../beta/betaProjection";

interface ExpressEdition {
  betaProjection?:BetaProjection|null;
  coach: boolean;
  name: string;
  goal: string;
  ambition: string;
  date: string;
  logo: string;
  sport: 'run' | 'bike';
  snapshot: { fc_max?: number | null; weight_kg?: number | null };
  calendar?: CalendarEntry[] | null;
  evidence: string;
  functional?: import('../functionalAssessment/athleteReport').AthleteFunctionalInput | null;
  coachFunctionalHTML?: string;
  /** Récapitulatif de course (même carte que la page /race) ou ce qui empêche de l'établir. */
  race?: ReportRaceIntensity | null;
}

function buildStableExpressEdition(d: ExpressEdition): string {
  const label = d.coach ? 'Rapport coach' : 'Rapport athlète';
  const cover = editionCover({ label, title: d.coach ? 'Bilan Express' : 'Ton point de départ', name: d.name,
    intro: d.coach ? 'Le bilan Express enregistre les premiers repères. Le prochain test dans la discipline de course permettra d’orienter le choix du bloc.'
      : 'Ton histoire commence avec un premier bilan. Une sortie de référence avec ton coach donnera ensuite du sens à tes allures et à tes sensations.',
    meta: [['Objectif', d.goal], ['Ambition', d.ambition], ['Bilan de référence', dateLabel(d.date)]], logo: d.logo, sport: d.sport });
  const nav: [string, string][] = [['profil', 'Repères du bilan'], ...(d.race ? [['course', 'Course'] as [string, string]] : []), ['preparation', 'Préparation'], ['suivi', 'Prochain bilan']];
  const betaSections=d.betaProjection?betaReportSectionsHTML(d.betaProjection,d.coach?"coach":"athlete"):null;
  if(betaSections)nav.splice(1,0,[d.coach?"beta-decision":"beta-profil","Lecture bêta"]);
  const movement = d.coach ? d.coachFunctionalHTML ?? '' : functionalChapterHTML(d.functional, d.name);
  if (movement) nav.splice(nav.length - 1, 0, d.coach ? ['bilan-fonctionnel', 'Bilan fonctionnel'] : FUNCTIONAL_NAV);
  if (d.coach) nav.push(['staff-evidence', 'Mesures et sources']);
  // Données de course présentes : le récapitulatif ; sinon ses limites, sans chiffre inventé.
  const race = !d.race ? '' : `<section class="edition-section" id="course">${d.race.summary?.hasRaceData
    ? intensityCarbsHTML(d.race.summary, { showRace: true })
    : `<h2>${esc(INTENSITY_CARBS_TITLE)}</h2><p>${esc(d.race.limit ?? 'Le bilan Express ne contient pas encore de repère de course.')}</p><p>${d.coach ? 'Le bilan Express ne mesure que la fréquence cardiaque maximale et le poids.' : 'Ton bilan Express ne mesure que ta fréquence cardiaque maximale et ton poids.'} Un test dans la discipline de course permettra de chiffrer l’intensité visée et les glucides.</p>`}</section>`;
  const metrics = [['Fréquence cardiaque maximale', d.snapshot.fc_max, 'bpm'], ['Poids', d.snapshot.weight_kg, 'kg']] as const;
  const maxHr=d.snapshot.fc_max;
  const zones=maxHr && maxHr>0?`<figure class="lab-figure"><figcaption><h3>Les zones de fréquence cardiaque</h3><small>Grille Express · FC max ${esc(maxHr)} bpm</small></figcaption>
    ${EXPRESS_HR_ZONES.map(z=>`<div class="landmark"><div><b>${z.id} · ${z.label}</b><strong>${Math.round(z.min*maxHr)}–${Math.round(z.max*maxHr)} bpm</strong></div><div class="landmark-rail"><i style="margin-left:${z.min*100}%;width:${(z.max-z.min)*100}%"></i></div></div>`).join('')}
    <p class="figure-reading">Les bandes situent chaque zone sur l’échelle de 0 à ${esc(maxHr)} bpm. Le profil Express utilise des pourcentages de la fréquence cardiaque maximale.</p></figure>`:'';
  return reportDocument({ title: label + ' — ' + d.name, extraCSS: ATHLETE_VISUAL_CSS + editionCSS + INTENSITY_CARBS_CSS + (movement && !d.coach ? FUNCTIONAL_CSS : ''),
    body: `<main class="edition">${cover}${editionNav(nav)}<section class="edition-section" id="profil"><h2>Les premiers repères</h2>
    <dl class="edition-meta">${metrics.map(([name, value, unit]) => `<div><dt>${name}</dt><dd>${value != null && value > 0 ? esc(value) + ' ' + unit : 'À renseigner'}</dd></div>`).join('')}</dl>
    <p>La fréquence cardiaque et le poids donnent le contexte du bilan. Pour situer la capacité à tenir un effort ou choisir une priorité physiologique, il faut aussi un effort de référence dans le sport concerné.</p></section>
    ${betaSections?.decision??""}${betaSections?.evidence??""}${race}
    <section class="edition-section" id="preparation"><h2>${d.coach ? 'Calendrier de préparation' : 'Tes premières étapes'}</h2>${calendarPreview(d.calendar, !d.coach)}</section>
    ${movement}<section class="edition-section" id="suivi"><h2>Au prochain bilan</h2><p>${d.coach ? 'Documenter la durée, le résultat et le ressenti d’un test de terrain adapté au niveau de l’athlète. Reprendre ensuite le Compass pour préciser la priorité.' : 'Avec ton coach, choisis un effort de référence adapté à ton expérience. Garde sa durée, ton résultat et ton ressenti sur 10. Ce sera ton point de comparaison pour la suite.'}</p></section>
    ${betaSections?.review??""}${zones}${d.coach ? d.evidence : ''}<footer>Two For Coaching Lab · ${esc(d.name)}</footer></main>` });
}

export function buildExpressEdition(d: ExpressEdition): string {
  // No projection = exactly the original Stable report.
  if (!d.betaProjection) return buildStableExpressEdition(d);
  const label = d.coach ? 'Rapport coach' : 'Rapport athlète';
  const cover = editionCover({ label, title: d.coach ? 'Bilan Express' : 'Ton point de départ', name: d.name,
    intro: d.coach ? 'Le bilan Express enregistre les premiers repères. Le prochain test dans la discipline de course permettra d’orienter le choix du bloc.'
      : 'Ton histoire commence avec un premier bilan. Une sortie de référence avec ton coach donnera ensuite du sens à tes allures et à tes sensations.',
    meta: d.coach ? [['Objectif', d.goal], ['Ambition', d.ambition], ['Bilan de référence', dateLabel(d.date)]] : [['Bilan de référence', dateLabel(d.date)]], logo: d.logo, sport: d.sport });
  const nav: [string, string][] = [['profil', 'Repères du bilan'], ...(d.race ? [['course', 'Course'] as [string, string]] : []), ['preparation', 'Préparation'], ['suivi', 'Prochain bilan']];
  const betaSections=d.betaProjection?betaReportSectionsHTML(d.betaProjection,d.coach?"coach":"athlete"):null;
  if(betaSections && d.coach)nav.splice(1,0,["beta-decision","Lecture bêta"]);
  if(!d.coach){nav.unshift(['vue-ensemble','Ton parcours']); if(betaSections)nav.splice(nav.length-1,0,['beta-profil','Lecture expérimentale']);}
  const movement = d.coach ? d.coachFunctionalHTML ?? '' : functionalChapterHTML(d.functional, d.name);
  if (movement) nav.splice(nav.length - 1, 0, d.coach ? ['bilan-fonctionnel', 'Bilan fonctionnel'] : FUNCTIONAL_NAV);
  if (d.coach) nav.push(['staff-evidence', 'Mesures et sources']);
  // Données de course présentes : le récapitulatif ; sinon ses limites, sans chiffre inventé.
  const race = !d.race ? '' : `<section class="edition-section" id="course">${d.race.summary?.hasRaceData
    ? intensityCarbsHTML(d.race.summary, { showRace: true })
    : `<h2>${esc(INTENSITY_CARBS_TITLE)}</h2><p>${esc(d.race.limit ?? 'Le bilan Express ne contient pas encore de repère de course.')}</p><p>${d.coach ? 'Le bilan Express ne mesure que la fréquence cardiaque maximale et le poids.' : 'Ton bilan Express ne mesure que ta fréquence cardiaque maximale et ton poids.'} Un test dans la discipline de course permettra de chiffrer l’intensité visée et les glucides.</p>`}</section>`;
  const metrics = [['Fréquence cardiaque maximale', d.snapshot.fc_max, 'bpm'], ['Poids', d.snapshot.weight_kg, 'kg']] as const;
  const firstPage=d.coach?cover:athleteFirstPage(cover,athleteOverviewHTML({goal:d.goal,ambition:d.ambition,express:true,beta:!!betaSections,
    metrics:metrics.map(([label,value,unit])=>({sport:'Bilan Express',label,value:typeof value==='number'&&Number.isFinite(value)&&value>0?value.toLocaleString('fr-FR')+' '+unit:'À renseigner',source:typeof value==='number'&&Number.isFinite(value)&&value>0?'Bilan enregistré':'Donnée à compléter',meaning:unit==='bpm'?'Un repère pour les zones de fréquence cardiaque.':'Un repère de contexte pour ton bilan.'}))}));
  const maxHr=d.snapshot.fc_max;
  const zones=maxHr && maxHr>0?`<figure class="lab-figure"><figcaption><h3>Les zones de fréquence cardiaque</h3><small>Grille Express · FC max ${esc(maxHr)} bpm</small></figcaption>
    ${EXPRESS_HR_ZONES.map(z=>`<div class="landmark"><div><b>${z.id} · ${z.label}</b><strong>${Math.round(z.min*maxHr)}–${Math.round(z.max*maxHr)} bpm</strong></div><div class="landmark-rail"><i style="margin-left:${z.min*100}%;width:${(z.max-z.min)*100}%"></i></div></div>`).join('')}
    <p class="figure-reading">Les bandes situent chaque zone sur l’échelle de 0 à ${esc(maxHr)} bpm. Le profil Express utilise des pourcentages de la fréquence cardiaque maximale.</p></figure>`:'';
  return reportDocument({ title: label + ' — ' + d.name, extraCSS: ATHLETE_VISUAL_CSS + editionCSS + (d.coach?'':ATHLETE_OVERVIEW_CSS) + INTENSITY_CARBS_CSS + (movement && !d.coach ? FUNCTIONAL_CSS : ''),
    body: `<main class="edition">${firstPage}${editionNav(nav)}<section class="edition-section" id="profil"><h2>Les premiers repères</h2>
    ${d.coach?`<dl class="edition-meta">${metrics.map(([name, value, unit]) => `<div><dt>${name}</dt><dd>${value != null && value > 0 ? esc(value) + ' ' + unit : 'À renseigner'}</dd></div>`).join('')}</dl>`:""}
    <p>La fréquence cardiaque et le poids donnent le contexte du bilan. Pour situer la capacité à tenir un effort ou choisir une priorité physiologique, il faut aussi un effort de référence dans le sport concerné.</p>${d.coach?"":zones}</section>
    ${d.coach?betaSections?.decision??"":""}${d.coach?betaSections?.evidence??"":""}${race}
    <section class="edition-section" id="preparation"><h2>${d.coach ? 'Calendrier de préparation' : 'Tes premières étapes'}</h2>${calendarPreview(d.calendar, !d.coach)}</section>
    ${movement}${!d.coach?betaSections?.decision??"":""}<section class="edition-section" id="suivi"><h2>Au prochain bilan</h2><p>${d.coach ? 'Documenter la durée, le résultat et le ressenti d’un test de terrain adapté au niveau de l’athlète. Reprendre ensuite le Compass pour préciser la priorité.' : 'Avec ton coach, choisis un effort de référence adapté à ton expérience. Garde sa durée, ton résultat et ton ressenti sur 10. Ce sera ton point de comparaison pour la suite.'}</p></section>
    ${betaSections?.review??""}${d.coach?zones:""}${d.coach ? d.evidence : ''}<footer>Two For Coaching Lab · ${esc(d.name)}</footer></main>` });
}
