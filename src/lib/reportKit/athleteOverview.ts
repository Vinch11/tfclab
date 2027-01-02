import { esc, num } from './index';
import { athleteRoadmapHighlights, referenceRange, sportName } from './editions';
import { pace } from './visualFigures';
import { metricSourceLabel } from '../coachingCompass/presentation';
import type { AthleteProfileReportInput, ReportRoadmap } from '../athleteProfileReport/types';

export interface OverviewMetric {
  label: string;
  sport: string;
  value: string;
  source: string;
  meaning: string;
}
interface OverviewComparison {
  title: string;
  label: string;
  value: string;
  reference: string;
  rail?: { point: number; left: number; width: number; max: string };
}
interface OverviewInput {
  goal: string;
  ambition: string;
  mainRace?: string;
  nextRace?: string;
  metrics: OverviewMetric[];
  comparisons?: OverviewComparison[];
  roadmap?: ReportRoadmap | null;
  beta?: boolean;
  express?: boolean;
}

const positive = (v: number | null | undefined): v is number =>
  typeof v === 'number' && Number.isFinite(v) && v > 0;
const recorded = 'Bilan enregistré · origine à confirmer';

export function athleteOverviewInput(d: AthleteProfileReportInput): OverviewInput {
  const metrics: OverviewMetric[] = [];
  if (d.swimming) {
    metrics.push({ sport: 'Natation', label: 'Allure critique (CSS)',
      value: positive(d.swimming.css) ? pace(d.swimming.css) + ' /100 m' : 'À mesurer',
      source: positive(d.swimming.css) ? recorded : 'Test en bassin à compléter',
      meaning: 'Ton repère d’allure en bassin.' });
  }
  for (const sport of d.sports ?? []) {
    const isBike = sport === 'bike';
    const set = d.zoneSets.find(z => isBike ? /vélo/i.test(z.sportLabel) : /course/i.test(z.sportLabel));
    const landmark = set?.landmarks?.find(r => r.label === (isBike ? 'FTP' : 'VMA'));
    const metric = d.metrics.find(m => m.key === (isBike ? 'ftpkg' : 'vma') && positive(m.value));
    const useMetric = isBike ? !landmark && !!metric : !!metric;
    const label = isBike ? (useMetric ? 'Puissance / poids' : 'Puissance au seuil (FTP)') : 'Vitesse aérobie (VMA)';
    const value = useMetric && metric ? num(metric.value, metric.decimals ?? 1) + ' ' + metric.unit : landmark?.value ?? 'À mesurer';
    const source = useMetric && metric ? (metric.source ? metricSourceLabel(metric.source) : recorded) :
      landmark ? (landmark.source === 'Bilan' ? recorded : landmark.source || recorded) : 'Test de référence à compléter';
    metrics.push({ sport: sportName[sport], label, value, source,
      meaning: isBike ? 'Ton repère pour les efforts soutenus à vélo.' : 'Ton repère de vitesse pour les efforts intenses.' });
  }
  const comparisons: OverviewComparison[] = [];
  const eligible = (entry: {r:{key:string}}) => !['vlamax','tte','durability'].includes(entry.r.key);
  const support = d.betaProjection ? d.brief?.supports.find(eligible) : d.brief?.supports[0];
  const gap = d.betaProjection ? d.brief?.ranked.find(eligible) : d.brief?.ranked[0];
  const comparison = (entry: typeof support | typeof gap, title: string) => {
    if (!entry || !positive(entry.r.value) || !entry.r.zone) return;
    const low=entry.r.zone.low, high=entry.r.zone.high, max=Math.max(entry.r.value,high);
    const rail=Number.isFinite(low)&&Number.isFinite(high)&&low>=0&&high>=low&&positive(max) ?
      {point:entry.r.value/max*100,left:low/max*100,width:(high-low)/max*100,max:num(max,entry.r.unit==='mmol/L/s'?2:1)+' '+entry.r.unit} : undefined;
    comparisons.push({ title, label: (entry.r.key === 'vo2max' ? '' : sportName[entry.sport] + ' · ') + entry.r.label,
      value: num(entry.r.value, entry.r.unit === 'mmol/L/s' ? 2 : 1) + ' ' + entry.r.unit,
      reference: referenceRange(entry.r), rail });
  };
  comparison(support, d.betaProjection ? 'Repère historique dans la plage' : 'Point d’appui dans les repères');
  comparison(gap, d.betaProjection ? 'Écart de comparaison historique' : 'Écart à discuter avec ton coach');
  return { goal: d.objectifLabel, ambition: d.ambitionLabel, mainRace: d.mainRace, nextRace: d.nextRace,
    metrics, comparisons, roadmap: d.roadmap, beta: !!d.betaProjection };
}

/** A quick read, not a second assessment or a readiness score. No prescription, raw phase names or future results. */
export function athleteOverviewHTML(o: OverviewInput): string {
  const definedGoal = !!o.goal?.trim() && !/^(ton prochain objectif|à définir|non renseigné|—)$/i.test(o.goal.trim());
  const goal = definedGoal ? o.goal : 'Objectif à définir avec ton coach';
  const roadmap = o.roadmap?.phases.length ? o.roadmap : null;
  const highlights = roadmap ? athleteRoadmapHighlights(roadmap) : [];
  const metricCards = o.metrics.map(m => `<article class="athlete-quick-metric"><small class="athlete-quick-sport">${esc(m.sport)}</small><h4>${esc(m.label)}</h4><strong>${esc(m.value)}</strong><small>${esc(m.source)}</small><p>${esc(m.meaning)}</p></article>`).join('');
  const comparisonCards = (o.comparisons ?? []).map(c => `<article class="athlete-quick-comparison"><small>${esc(c.title)}</small><b>${esc(c.label)}</b><div><span>Bilan <strong>${esc(c.value)}</strong></span><span>Repère <strong>${esc(c.reference)}</strong></span></div>${c.rail?`<figure class="athlete-quick-rail" aria-label="Bilan et repère sur une même échelle"><div class="athlete-quick-track"><i style="left:${c.rail.left}%;width:${c.rail.width}%"></i><b style="left:${c.rail.point}%"></b></div><figcaption><span>0</span><span>${esc(c.rail.max)}</span></figcaption></figure>`:""}</article>`).join('');
  const stages = highlights.length ? `<div class="athlete-quick-stages" aria-label="Aperçu des étapes de préparation">${highlights.map(s => s.omitted ? `<div class="athlete-quick-omitted"><b>+${s.omitted}</b> étape${s.omitted > 1 ? 's' : ''}<span>dans la frise complète</span></div>` : `<article class="athlete-quick-stage"><small>${esc(s.period)}</small><b>${esc(s.label)}</b></article>`).join('')}</div>` : '';
  return `<section id="vue-ensemble" class="athlete-quick-overview" data-athlete-quick-overview="true">
    <h2>Ton parcours en un coup d’œil</h2>
    <div class="athlete-quick-section"><h3>Où tu en es</h3>${metricCards ? `<div class="athlete-quick-metrics">${metricCards}</div>` : '<p>Ton coach précisera tes repères avec tes prochains tests.</p>'}
    ${comparisonCards ? `<div class="athlete-quick-comparisons">${comparisonCards}</div><p class="athlete-quick-note">${o.comparisons?.some(c=>c.rail)?"Trait bleu : ton bilan. Bande turquoise : repère de comparaison. ":""}Les repères ne sont ni un score de forme ni une garantie de résultat.</p>` : ''}</div>
    <div class="athlete-quick-goal"><div><h3>Vers quoi tu te diriges</h3><strong>${esc(goal)}</strong>${o.mainRace && o.mainRace !== goal ? `<p>${esc(o.mainRace)}</p>` : ''}${o.ambition && definedGoal ? `<p>Ambition : ${esc(o.ambition)}</p>` : ''}</div>${o.nextRace && o.nextRace !== o.mainRace && o.nextRace !== goal ? `<div><small>Prochain rendez-vous</small><b>${esc(o.nextRace)}</b></div>` : ''}</div>
    <div class="athlete-quick-section"><h3>Comment ça va se passer</h3>${roadmap ? `<p class="athlete-quick-note"><b>${positive(roadmap.totalWeeks) ? esc(roadmap.totalWeeks) + " semaines" : "Grandes étapes"}</b> · ${roadmap.source === 'nolio' ? 'grandes étapes du modèle Nolio lié' : 'trajectoire indicative à adapter avec ton coach'}</p>${stages}<p class="athlete-quick-note">La frise détaillée présente les étapes. Ton coach ajuste les séances selon tes tests, tes retours et ta récupération.</p>` : `<p>${o.express ? 'Un effort de référence dans ta discipline permettra de choisir les prochaines étapes.' : 'Ton coach précisera les grandes étapes à partir de tes repères et de ton objectif.'} Les séances seront ensuite adaptées au fil du suivi dans Nolio.</p>`}</div>
    ${o.beta ? '<p class="athlete-quick-note" data-athlete-beta-context="true">La lecture expérimentale Bêta est expliquée plus loin ; elle ne change pas ton plan ni tes zones.</p>' : ''}
  </section>`;
}

/** Keep the athlete's first printed page useful, rather than a cover with no coaching information. */
export const athleteFirstPage = (cover: string, overview: string) =>
  `<div class="athlete-first-page">${cover}${overview}</div>`;

export const ATHLETE_OVERVIEW_CSS = `
.edition .athlete-first-page {margin-bottom:20px}
.edition .athlete-first-page .folio-cover {margin-bottom:12px}
.edition .athlete-first-page .folio-image {height:clamp(110px,21vw,220px)}
.edition .athlete-first-page .folio-copy {padding:clamp(14px,3vw,26px);border-top-width:3px}
.edition .athlete-first-page .folio-name {margin-bottom:4px}
.edition .athlete-first-page .folio-cover h1 {font-size:clamp(30px,5vw,47px)!important;margin:4px 0 6px}
.edition .athlete-first-page .folio-intro {max-width:none;margin:0;font-size:14px}
.edition .athlete-first-page .folio-facts {margin:10px 0 0;padding-top:8px;gap:8px 24px}
.edition .athlete-first-page .folio-facts dd {font-size:13px}
.edition .athlete-quick-overview {border:1px solid #c9dce9;border-radius:20px;background:#fff;padding:clamp(14px,3.8vw,30px);color:#16334c}
.edition .athlete-quick-overview h2 {margin:0 0 13px;font-size:clamp(23px,3.2vw,32px);line-height:1.15;letter-spacing:-.03em;color:#12385b}
.edition .athlete-quick-overview h3 {margin:0 0 8px;font-size:16px;line-height:1.2;color:#12385b;text-transform:none}
.edition .athlete-quick-overview p {margin:4px 0;font-size:12px;line-height:1.4}
.edition .athlete-quick-section {margin:0 0 12px}
.athlete-quick-metrics,.athlete-quick-comparisons {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,160px),1fr));gap:7px}
.athlete-quick-metric {min-width:0;overflow-wrap:anywhere;display:flex;flex-direction:column;gap:3px;background:linear-gradient(145deg,#f8fbff,#edf6fe);border:1px solid #d5e6f4;border-radius:12px;padding:10px;break-inside:avoid}
.edition .athlete-quick-metric h4 {font-size:12px;margin:0;line-height:1.25;text-transform:none;color:#405d76}
.athlete-quick-metric strong {font-size:clamp(20px,3vw,28px);line-height:1.1;letter-spacing:-.03em;color:#125487;font-variant-numeric:tabular-nums}
.athlete-quick-metric small,.athlete-quick-comparison small,.athlete-quick-stage small,.athlete-quick-goal small {font-size:11px;color:#46627b;line-height:1.25;display:block}
.athlete-quick-metric .athlete-quick-sport {font-size:11px;font-weight:700;color:#12639a;letter-spacing:.025em}
.edition .athlete-quick-metric p {margin:1px 0 0;font-size:11px}
.athlete-quick-comparisons {margin-top:7px}
.athlete-quick-comparison {padding:7px 10px;border:1px solid #d9e3ed;border-radius:9px;min-width:0;overflow-wrap:anywhere;break-inside:avoid}
.athlete-quick-comparison b {display:block;margin:2px 0;font-size:12px}
.athlete-quick-comparison div {display:flex;flex-wrap:wrap;gap:4px 10px;font-size:11px}
.athlete-quick-comparison div span {color:#465f74}.athlete-quick-comparison strong {color:#12385b}
.edition .athlete-quick-rail {margin:5px 3px 0;padding:0;border:0;background:transparent}
.athlete-quick-track {position:relative;height:8px;background:#dce7ef;border-radius:4px}
.athlete-quick-track i {position:absolute;top:-2px;height:12px;min-width:2px;border:1px solid #0e7490;background:#b9e6e5;border-radius:3px}
.athlete-quick-track b {display:block;position:absolute;top:-3px;margin:0;width:5px;height:14px;background:#075985;border-radius:2px;transform:translateX(-50%)}
.edition .athlete-quick-rail figcaption {display:flex;justify-content:space-between;font-size:9px;color:#46627b;margin-top:3px}
.athlete-quick-goal {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,180px),1fr));gap:8px 14px;padding:12px 14px;margin:0 0 12px;background:linear-gradient(110deg,#133b61,#1a557a);border-radius:11px;color:#fff;break-inside:avoid}
.edition .athlete-quick-goal h3,.edition .athlete-quick-goal p,.edition .athlete-quick-goal small {color:#e1f1ff}
.athlete-quick-goal strong {color:white;font-size:20px;line-height:1.2;overflow-wrap:anywhere}
.athlete-quick-goal b {display:block;color:white;margin-top:3px;overflow-wrap:anywhere}
.athlete-quick-stages {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,105px),1fr));gap:6px;margin:8px 0}
.athlete-quick-stage,.athlete-quick-omitted {min-width:0;padding:7px 8px;border:1px solid #cddfeb;border-top:3px solid #2984bb;background:#f6fafc;border-radius:7px;break-inside:avoid;overflow-wrap:anywhere}
.athlete-quick-stage b {display:block;font-size:12px;line-height:1.25;margin-top:4px}
.athlete-quick-omitted {display:flex;flex-direction:column;justify-content:center;text-align:center;border-top-color:#93aabc;font-size:11px}
.athlete-quick-omitted b {font-size:19px;color:#345a7a}.athlete-quick-omitted span {font-size:10px;color:#46627b}
.edition .athlete-quick-note {font-size:11px;color:#46627b}
@media print {
 .edition .athlete-first-page {page-break-after:always;break-after:page;margin:0}
 .edition .athlete-first-page .folio-cover {page-break-after:auto;break-after:auto;margin:0 0 2mm}
 .edition .athlete-first-page .folio-image {height:auto}
 .edition .athlete-first-page .folio-image figure img {height:23mm}
 .edition .athlete-first-page .folio-brand {padding:2mm 5mm}
 .edition .athlete-first-page .folio-copy {padding:2.5mm 5mm}
 .edition .athlete-first-page .folio-cover h1 {font-size:23pt!important;line-height:1;margin:1mm 0 2mm}
 .edition .athlete-first-page .folio-facts {margin:2mm 0 0;padding-top:1mm}
 .edition .athlete-first-page .folio-facts dd {font-size:9pt}
 .edition .athlete-quick-overview {padding:3mm;border-radius:2mm}
 .edition .athlete-quick-overview h2 {font-size:17pt;margin-bottom:2mm}
 .edition .athlete-quick-overview h3 {font-size:12pt;margin-bottom:1.5mm}
 .edition .athlete-quick-section,.edition .athlete-quick-goal {margin-bottom:2mm}
 .athlete-quick-metric {padding:2mm}
 .athlete-quick-metric strong {font-size:17pt}
 .athlete-quick-goal {print-color-adjust:exact;-webkit-print-color-adjust:exact;background:#143d61}
 .athlete-quick-goal strong {font-size:13pt}
 .athlete-quick-stages {margin:1.5mm 0}
 .edition .athlete-quick-overview p,.edition .athlete-quick-note {font-size:8.5pt;line-height:1.3}
}
`;
