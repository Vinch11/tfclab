import { reportMetricSourceLabel } from './terrainProvenance';
/** Detailed personal sport diagrams: resolved zones, energy markers and stored long sessions only. */
import { esc, num, RK } from './index';
import { durabilityReviewNotes } from '../coachingCompass/factorStates';
import { metricSourceLabel } from '../coachingCompass/presentation';
import { GARMIN_BOX_CSS } from './garminBox';
import type { DurabilitySport, StoredDurabilitySport } from '../durability/longSessionDurability';

export interface PersonalComparison {
  key?: string;
  label: string;
  value: number | null;
  target?: number | null;
  unit: string;
  source?: string;
  /** Plage de référence de l'objectif, identique aux jauges du rapport (prioritaire sur `target`). */
  range?: { low: number; high: number } | null;
}

export interface SportDiagramZone {
  id: string;
  label: string;
  condition: string;
  absolute: string | null;
  heartRate: string | null;
  pctRef?: string;
  refLabel?: string;
}

export interface SportDiagramInput {
  sport: DurabilitySport;
  comparisons: PersonalComparison[];
  tte: PersonalComparison[];
  zones: SportDiagramZone[];
  durability?: StoredDurabilitySport | null;
  /** Édition athlète : vocabulaire sans jargon interne (compass, repère TFCL). */
  athlete?: boolean;
  /** In Bêta these are legacy TFCL 2.1 values, not newly qualified comparisons. */
  betaLegacyReading?: boolean;
  /** Repères physiologiques posés sur la grille du plan (valeur, zone, source). */
  landmarks?: { label: string; value: string; zone: string | null; source: string }[];
}

export const PEDAGOGY_CSS = GARMIN_BOX_CSS + `
.sport-diagram{margin:22px 0;break-inside:auto;border:1px solid ${RK.line};border-radius:18px;background:${RK.surface};overflow:hidden}
.diagram-overview{display:contents}
@media screen {
  .sport-diagram:has(.tte-block){display:flex;flex-direction:column}
  .sport-diagram .energy-block{order:1}.sport-diagram .zones-block{order:2}
  .sport-diagram .tte-block{order:3}.sport-diagram .durability-block{order:4}
}
.diagram-heading{padding:18px 20px 14px;border-bottom:1px solid ${RK.line};background:${RK.primarySoft}}
.diagram-heading .diagram-kicker{font-size:10px;letter-spacing:.13em;text-transform:uppercase;color:${RK.primary};font-weight:600}
.diagram-heading h3{font-size:22px;line-height:1.25;margin:4px 0 0;color:${RK.ink}}
.diagram-block{padding:18px 20px;border-bottom:1px solid ${RK.line};break-inside:avoid}
.diagram-block:last-child{border-bottom:0}
.diagram-block h4{font-size:15px;line-height:1.35;margin:0 0 4px;color:${RK.ink}}
.diagram-intro{font-size:11px;line-height:1.55;color:${RK.muted};margin:0 0 14px}
.energy-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.energy-marker{min-width:0;padding:12px 13px;border-radius:12px;background:${RK.paper};border-top:3px solid ${RK.primary}}
.energy-marker .energy-label{font-size:11px;line-height:1.4;color:${RK.inkSoft};font-weight:600;min-height:31px}
.energy-value{font-size:27px;line-height:1.2;color:${RK.ink};font-weight:600;margin-top:7px;font-variant-numeric:tabular-nums}
.energy-value small{font-size:11px;color:${RK.muted};font-weight:400}
.energy-target{font-size:10.5px;line-height:1.5;color:${RK.mint};margin-top:5px}
.energy-meaning{font-size:10.5px;line-height:1.5;color:${RK.muted};margin-top:6px}
.energy-source{font-size:9px;line-height:1.4;color:${RK.faint};margin-top:6px}
.zone-direction{display:flex;align-items:center;gap:8px;font-size:9px;text-transform:uppercase;letter-spacing:.09em;color:${RK.faint};margin:12px 0 8px}
.zone-direction span:nth-child(2){height:1px;background:${RK.line};flex:1}
.zone-table{width:100%;table-layout:fixed;border-collapse:collapse}
.zone-table th,.zone-table td{text-align:left;vertical-align:middle;padding:8px 6px}
.zone-table th:first-child{width:10%}.zone-table th:nth-child(2){width:39%}.zone-table th:nth-child(3){width:29%}
.zone-table .zone-head th{font-size:9px;text-transform:uppercase;letter-spacing:.07em;color:${RK.faint};padding:0 10px 6px}
.zone-table .zone-row td{border-top:1px solid ${RK.lineSoft}}
/* Impression : une zone ne se coupe jamais entre deux pages. */
.zone-table tr,.zone-row,.landmark-table tr{break-inside:avoid;page-break-inside:avoid}
.zone-table td{break-inside:avoid}
/* Safari (WebKit) ignore break-inside sur les lignes de tableau : à l'impression, chaque zone devient
   un bloc en grille, que tous les moteurs gardent d'un seul tenant (rapport du 05/12/2026, Z2 coupée). */
@media print{.zone-table,.zone-table tbody,.zone-table thead{display:block}.zone-table td,.zone-table th{display:block;min-width:0}.zone-table tr{display:grid;grid-template-columns:10% 39% 29% 22%;align-items:center}.zone-table .zone-row{border-top:1px solid ${RK.lineSoft};break-inside:avoid;page-break-inside:avoid}.zone-table .zone-row td{border-top:0}}
.zone-id{width:32px;height:32px;border-radius:9px;display:flex;align-items:center;justify-content:center;color:${RK.surface};font-size:11px;font-weight:700}
.zone-name{font-size:12px;line-height:1.35;color:${RK.ink};font-weight:600}
.zone-condition{font-size:10px;line-height:1.4;color:${RK.muted};margin-top:2px}
.zone-absolute{font-size:14px;line-height:1.35;color:${RK.ink};font-weight:600;overflow-wrap:anywhere}
.zone-reference{font-size:9px;line-height:1.4;color:${RK.faint};margin-top:2px}
.zone-hr{font-size:12px;line-height:1.4;color:${RK.inkSoft};font-variant-numeric:tabular-nums}
.zone-hr small{display:block;font-size:9px;color:${RK.faint}}
.tte-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:10px;margin-bottom:14px}
.tte-marker{padding:12px 14px;border:1px solid ${RK.line};border-radius:12px;background:${RK.paper}}
.tte-label{font-size:11px;color:${RK.inkSoft};font-weight:600}
.tte-numbers{display:flex;align-items:baseline;gap:8px;flex-wrap:wrap;margin-top:5px}
.tte-numbers strong{font-size:26px;color:${RK.ink};font-variant-numeric:tabular-nums}
.tte-numbers span{font-size:11px;color:${RK.mint}}
.tte-gap{font-size:10.5px;color:${RK.muted};margin-top:3px}
.tte-track{height:8px;border-radius:4px;background:${RK.surfaceAlt};position:relative;margin-top:12px}
.tte-track .tte-target{position:absolute;top:-3px;width:2px;height:14px;background:${RK.mint}}
.tte-track .tte-value{position:absolute;top:-4px;width:12px;height:16px;border-radius:4px;background:${RK.primary};transform:translateX(-6px)}
.durability-summary{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap;margin:10px 0 4px}
.durability-summary strong{font-size:29px;line-height:1.2;color:${RK.ink}}
.durability-summary span{font-size:11px;color:${RK.muted}}
.durability-session{padding:12px 0;border-top:1px solid ${RK.lineSoft}}
.durability-session-head{display:flex;justify-content:space-between;gap:10px;font-size:11px;color:${RK.inkSoft};margin-bottom:8px}
.durability-session-head strong{color:${RK.ink}}
.durability-pair{display:grid;grid-template-columns:minmax(105px,.7fr) minmax(0,1.5fr) minmax(75px,.5fr);gap:9px;align-items:center;margin:6px 0;font-size:10px}
.durability-pair>span:first-child{color:${RK.muted}}
.durability-pair>strong{text-align:right;font-size:11px;color:${RK.ink};font-variant-numeric:tabular-nums}
.durability-track{height:12px;background:${RK.surfaceAlt};border-radius:3px;overflow:hidden}
.durability-track>span{display:block;height:100%;background:${RK.primary};border-radius:3px}
.durability-pair.late .durability-track>span{background:${RK.amber}}
.zone-landmarks{margin-top:14px;padding:10px 12px;border-radius:10px;background:${RK.mintSoft};break-inside:avoid}
.zone-landmarks h5{font-size:12px;margin:0 0 6px;color:${RK.ink};text-transform:uppercase;letter-spacing:.06em}
.landmark-table{width:100%;border-collapse:collapse}.landmark-table td{padding:5px 4px;border-top:1px solid ${RK.lineSoft};font-size:12px;vertical-align:middle;color:${RK.ink}}
.landmark-table tr:first-child td{border-top:0}.landmark-table small{display:block;font-size:9.5px;color:${RK.muted};font-weight:400}
.landmark-table .landmark-value{font-variant-numeric:tabular-nums;font-weight:600;white-space:nowrap}
.zone-chip{display:inline-block;padding:1px 7px;border-radius:6px;background:${RK.surface};border:1px solid ${RK.line};font-size:11px;font-weight:700}
.diagram-note{font-size:10px;line-height:1.55;color:${RK.muted};margin:10px 0 0}
.diagram-source{font-size:9px;color:${RK.faint};margin-top:5px}
@media screen and (max-width:640px){
  .diagram-heading,.diagram-block{padding:15px 14px}.diagram-heading h3{font-size:20px}
  .energy-grid,.tte-grid{grid-template-columns:1fr}.energy-marker .energy-label{min-height:0}.energy-value{font-size:26px}
  .edition .zone-table,.zone-table tbody{display:block}.zone-table .zone-head{display:none}.zone-table td{display:block;padding:0}.zone-table .zone-row td{border:0}.zone-row{display:grid;align-items:center;border-top:1px solid ${RK.lineSoft};grid-template-columns:38px minmax(0,1fr);gap:8px;padding:11px 4px}
  .zone-row>td:nth-child(3){grid-column:2;min-width:0}.zone-absolute{font-size:16px;white-space:normal}.zone-hr{grid-column:2}.zone-hr small{display:inline;margin-left:5px}
  .durability-pair{grid-template-columns:92px minmax(0,1fr) 70px;gap:6px}.durability-session-head{flex-wrap:wrap}
}
`;

const ZONE_COLORS = [RK.faint, RK.mint, RK.primary, RK.amber, '#C2571A', RK.danger, RK.ink] as const;
const known = (r: PersonalComparison) => r.value != null && Number.isFinite(r.value) && r.value > 0;
const decimalsFor = (unit: string) => unit === 'min' ? 0 : ['mmol/L/s', 'W/kg'].includes(unit) ? 2 : 1;
const display = (r: PersonalComparison, value: number) => `${num(value, decimalsFor(r.unit))} ${esc(r.unit)}`;

function energyMeaning(key: string | undefined, sport: DurabilitySport, betaLegacyReading = false): string {
  if (betaLegacyReading && key === 'vo2max') return 'Valeur de VO₂max du bilan : origine et discipline à confirmer ; elle ne décrit pas automatiquement les deux sports.';
  if (betaLegacyReading && key === 'vlamax') return 'Ancienne VLamax, distincte du G-Index : une estimation de terrain ne mesure pas directement le débit glycolytique.';
  switch (key) {
    case 'vo2max': return 'Plafond d’utilisation de l’oxygène, commun aux deux sports.';
    case 'vlamax': return sport === 'bike' ? 'Production rapide de lactate : elle influence la dépense de sucre à vélo.' : 'Production rapide de lactate propre à la course lorsqu’elle est enregistrée.';
    case 'ftpkg': return 'Puissance de seuil rapportée au poids : un repère du coup de pédale.';
    case 'fatmax': return 'Intensité vélo où l’oxydation des graisses est maximale ; jamais convertie en allure.';
    case 'vma': return 'Vitesse de référence pour régler les efforts intenses en course.';
    default: return sport === 'bike' ? 'Repère personnel enregistré pour le vélo.' : 'Repère personnel enregistré pour la course.';
  }
}

function referenceText(r: PersonalComparison, athlete: boolean, betaLegacyReading = false): string {
  const range = r.range && r.range.low > 0 && r.range.high > 0 ? r.range : null;
  const target = r.target != null && Number.isFinite(r.target) && r.target > 0 ? r.target : null;
  if (!range && target == null) return '';
  const digits = decimalsFor(r.unit);
  const value = range ? (range.low === range.high ? num(range.low, digits) : `${num(range.low, digits)}–${num(range.high, digits)}`) + ' ' + esc(r.unit) : display(r, target!);
  return `<div class="energy-target">${betaLegacyReading ? 'Repère historique TFCL 2.1 · non revalidé' : athlete ? 'Repère pour ton objectif' : 'Cible du compass'} : ${value}</div>`;
}

function energyHTML(input: SportDiagramInput): string {
  const rows = input.comparisons.filter(r => r.key !== 'tte' && known(r));
  if (!rows.length) return '';
  const intro = input.betaLegacyReading
    ? 'Valeurs et repères historiques de TFCL 2.1, reproduits sans revalidation. La lecture Bêta distingue les observations, les estimations et les comparaisons admissibles.'
    : input.athlete
    ? 'Les chiffres ci-dessous viennent de ton bilan. Le repère est le même que sur tes jauges.'
    : 'Les chiffres ci-dessous viennent du bilan affiché dans ton compass. La cible, lorsqu’elle existe, est reprise sans modification.';
  return `<div class="diagram-block energy-block"><h4>Énergie · tes repères physiologiques</h4><p class="diagram-intro">${intro}</p><div class="energy-grid">${rows.map(r =>
    `<div class="energy-marker" data-energy="${esc(r.key ?? '')}"><div class="energy-label">${esc(r.label)}</div><div class="energy-value">${num(r.value, decimalsFor(r.unit))} <small>${esc(r.unit)}</small></div>${referenceText(r, !!input.athlete, input.betaLegacyReading)}<div class="energy-meaning">${energyMeaning(r.key, input.sport, input.betaLegacyReading)}</div>${r.source || input.betaLegacyReading && r.key === 'vlamax' ? `<div class="energy-source">${esc(reportMetricSourceLabel(r.source ?? 'unknown', r.key, input.betaLegacyReading))}</div>` : ''}</div>`
  ).join('')}</div></div>`;
}

function landmarksHTML(input: SportDiagramInput): string {
  const rows = input.landmarks ?? [];
  if (!rows.length) return '';
  return `<div class="zone-landmarks"><h5>Tes repères sur cette grille</h5><table class="landmark-table"><tbody>${rows.map(l =>
    `<tr><td><b>${esc(l.label)}</b><small>${esc(l.source)}</small></td><td class="landmark-value">${esc(l.value)}</td><td>${l.zone ? `<span class="zone-chip">${esc(l.zone)}</span>` : '—'}</td></tr>`).join('')}</tbody></table>
    <p class="diagram-note">Les repères situent tes seuils dans la grille ; ils ne déplacent pas les zones. Une estimation se confirme par un test.</p></div>`;
}

/** Édition athlète : à quoi sert chaque zone, en mots simples (sans SL1 / SV2 / lipolyse). */
const ZONE_USE: Record<string, string> = {
  Z1: 'Récupération, échauffement, retour au calme',
  Z2: 'Sorties longues : la base de ton endurance',
  Z3: 'Endurance active, sorties longues rythmées',
  Z4a: 'Allure marathon, effort long et soutenu',
  Z4b: 'Allure semi, effort soutenu mais contrôlé',
  Z5: 'Seuil : blocs de 8 à 30 minutes',
  Z6: 'VMA / VO₂max : intervalles de 1 à 5 minutes',
  Z7: 'Sprints et accélérations de quelques secondes',
};

function zonesHTML(input: SportDiagramInput): string {
  const rows = input.zones.filter(z => (z.absolute && z.absolute !== '—') || z.pctRef);
  if (!rows.length) return '';
  const unit = input.sport === 'bike' ? 'watts' : 'allure au kilomètre';
  const body = rows.map((z, i) => {
    const zoneNumber = Number(z.id.match(/\d/)?.[0] ?? i + 1);
    const color = ZONE_COLORS[Math.max(0, Math.min(ZONE_COLORS.length - 1, zoneNumber - 1))];
    const absolute = z.absolute && z.absolute !== '—' ? z.absolute : null;
    const reference = absolute && z.pctRef ? [z.pctRef, z.refLabel].filter(Boolean).join(' · ') : z.refLabel;
    return `<tr class="zone-row" data-zone="${esc(z.id)}">
      <td><span class="zone-id" style="background:${color}">${esc(z.id)}</span></td>
      <td><div class="zone-name">${esc(z.label)}</div><div class="zone-condition">${esc(input.athlete ? ZONE_USE[z.id] ?? z.condition : z.condition)}</div></td>
      <td><div class="zone-absolute">${esc(absolute ?? z.pctRef)}</div>${reference && !input.athlete ? `<div class="zone-reference">${esc(reference)}</div>` : ''}</td>
      <td class="zone-hr">${z.heartRate ? esc(z.heartRate) + (input.athlete ? '' : '<small>fréquence cardiaque</small>') : '—'}</td>
    </tr>`;
  }).join('');
  return `<div class="diagram-block zones-block"><h4>Zones d’effort · de la récupération à l’intensité maximale</h4>
    <p class="diagram-intro">Ce sont les zones de tes séances, avec les mêmes chiffres que ton plan. Chaque plage est exprimée en ${unit}, avec la fréquence cardiaque lorsqu’elle est disponible.</p>
    <div class="zone-direction"><span>Plus facile</span><span></span><span>Plus intense</span></div>
    <table class="zone-table"><thead class="zone-head"><tr><th scope="col">Zone</th><th scope="col">Ce que tu travailles</th><th scope="col">Ta plage personnelle</th><th scope="col">Cardio</th></tr></thead><tbody>${body}</tbody></table>${landmarksHTML(input)}</div>`;
}

function tteHTML(rows: PersonalComparison[], athlete = false, betaLegacyReading = false): string {
  const valid = rows.filter(known);
  if (!valid.length) return '';
  return `<div class="tte-grid">${valid.map(r => {
    const value = r.value ?? 0;
    const target = r.target != null && Number.isFinite(r.target) && r.target > 0 ? r.target : null;
    if (betaLegacyReading) return `<div class="tte-marker" data-beta-legacy-observation="tte"><div class="tte-label">${esc(r.label)} · valeur historique</div><div class="tte-numbers"><strong>${display(r, value)}</strong>${target != null ? `<span>Repère historique ${display(r, target)}</span>` : ''}</div><div class="tte-gap">Comparaison non revalidée : vérifier le seuil, les conditions et le motif d’arrêt. Aucun écart interprété ; durée distincte de la durabilité.</div>${r.source ? `<div class="diagram-source">${esc(metricSourceLabel(r.source))}</div>` : ''}</div>`;
    const max = Math.max(value, target ?? 0, 1) * 1.12;
    const ref = athlete ? 'repère de ton objectif' : 'repère interne';
    const gap = target == null ? 'Aucun repère de comparaison disponible.' : value < target ? `${display(r, target - value)} d’écart avec le ${ref}.` : value > target ? `${display(r, value - target)} au-dessus du ${ref}.` : `Durée égale au ${ref}.`;
    return `<div class="tte-marker"><div class="tte-label">${esc(r.label)}</div><div class="tte-numbers"><strong>${display(r, value)}</strong>${target != null ? `<span>${athlete ? 'repère pour ton objectif' : 'repère TFCL'} ${display(r, target)}</span>` : ''}</div><div class="tte-track" aria-hidden="true">${target != null ? `<span class="tte-target" style="left:${(target / max * 100).toFixed(2)}%"></span>` : ''}<span class="tte-value" style="left:${(value / max * 100).toFixed(2)}%"></span></div><div class="tte-gap">${gap}</div>${r.source ? `<div class="diagram-source">${esc(metricSourceLabel(r.source))}</div>` : ''}</div>`;
  }).join('')}</div>`;
}

function durabilityHTML(sport: DurabilitySport, d?: StoredDurabilitySport | null): string {
  if (!d || d.sessions.length < 2) return '';
  const signed = (v: number) => `${v > 0 ? '+' : ''}${num(v, 1)} %`;
  const what = sport === 'bike' ? 'la puissance' : 'la vitesse';
  const review = durabilityReviewNotes(d);
  return `<div class="durability-summary"><strong>${signed(d.meanChangePct)}</strong><span>variation moyenne de ${what} sur ${d.sessions.length} sorties longues</span></div><p class="diagram-intro">Chaque paire compare les 20 meilleures minutes du début et du dernier tiers de la même sortie.</p>${d.sessions.map(s => {
    const scalar = Number.isFinite(s.early) && s.early > 0 && Number.isFinite(s.late) && s.late >= 0;
    if (!scalar) return `<p>${esc(s.date)} · ${signed(s.changePct)} · comparaison enregistrée</p>`;
    const max = Math.max(s.early, s.late);
    const earlyLabel = sport === 'bike' ? `${num(s.early, 1)} W` : '100 % du début';
    const lateLabel = sport === 'bike' ? `${num(s.late, 1)} W` : num(100 + s.changePct, 1) + ' % du début';
    return `<div class="durability-session"><div class="durability-session-head"><span><strong>${esc(s.date)}</strong> · ${esc(s.name)}</span><span>${s.durationMin} min · ${signed(s.changePct)}</span></div><div class="durability-pair"><span>Début · 20 min</span><div class="durability-track"><span style="width:${(s.early / max * 100).toFixed(2)}%"></span></div><strong>${earlyLabel}</strong></div><div class="durability-pair late"><span>Fin · 20 min</span><div class="durability-track"><span style="width:${(s.late / max * 100).toFixed(2)}%"></span></div><strong>${lateLabel}</strong></div></div>`;
  }).join('')}<p class="diagram-note">Une fin de sortie volontairement facile peut expliquer une baisse. Relis ces valeurs avec le parcours, la chaleur et ton ressenti. ${esc(review.join(' '))}</p>`;
}

/** One detailed diagram per sport; missing values stay absent rather than becoming neutral placeholders. */
export function sportDiagramHTML(input: SportDiagramInput): string {
  const durability = durabilityHTML(input.sport, input.durability);
  const tte = tteHTML(input.tte, !!input.athlete, input.betaLegacyReading);
  const energy = energyHTML(input);
  const zones = zonesHTML(input);
  if (!energy && !zones && !tte && !durability) return '<p class="edition-caption">Un test dans cette discipline permettra de préciser les repères.</p>';
  const title = input.sport === 'bike' ? 'Vélo · énergie, zones et durabilité' : 'Course · énergie, zones et durabilité';
  return `<figure class="sport-diagram" data-sport="${input.sport}"><div class="diagram-overview"><div class="diagram-heading"><div class="diagram-kicker">Ton profil en chiffres</div><h3>${title}</h3></div>${tte ? `<div class="diagram-block tte-block"><h4>Combien de temps au seuil ?</h4><p class="diagram-intro">Le TTE exprime une durée à une intensité précise. Sa lecture dépend du seuil retenu, du protocole et du motif de l’arrêt.</p>${tte}</div>` : ''}</div>${energy}${zones}${durability ? `<div class="diagram-block durability-block"><h4>Que devient ton rythme en fin de sortie longue ?</h4>${durability}</div>` : ''}</figure>`;
}
