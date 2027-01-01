import { esc } from './index';
import { dateLabel } from './editions';
import { metricSourceLabel } from '../coachingCompass/presentation';

const object = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? v as Record<string, unknown> : {};
const numeric = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const n = (v: number) => v.toLocaleString('fr-BE', {maximumFractionDigits: 2});
const pace = (s: number) => Math.floor(s / 60) + ':' + String(Math.round(s % 60)).padStart(2, '0');
const fields: Record<string, string> = {ftpkg:'ftp', vma:'vma', vo2max:'vo2max', css:'css', thresholdSpeed:'pace_threshold_sec_per_km', thresholdPctVma:'pace_threshold_sec_per_km'};
/** Source déclarée dans le bilan : une valeur provisoire saisie par le coach n'est pas une mesure. */
export function terrainSourceLabel(sourceData: unknown, key: string): string | undefined {
  const sources = object(sourceData);
  const f = object(sources[fields[key] ?? key]);
  if (f.source === 'garmin' || f.source === 'watch') return 'Estimation montre Garmin · à confirmer';
  if (f.estimate === true || f.source === 'estimated' || f.source === 'estimate') return 'Estimation provisoire · à confirmer par un test';
  if (f.nonMaximal === true) return 'Effort observé · non maximal';
  if (f.source === 'nolio') return 'Observation Nolio · protocole non confirmé';
  return undefined;
}

/** Lecture seule, champs structurés explicitement sélectionnés ; aucun commentaire interne libre. */
export function terrainContextHTML(sourceData: unknown): string {
  const sources = object(sourceData);
  const rows: string[] = [];
  const add = (label: string, value: string, status: string) => rows.push('<tr><td>'+esc(label)+'</td><td><b>'+esc(value)+'</b></td><td>'+esc(status)+'</td></tr>');
  for (const [field,label] of [['ftp','FTP vélo'],['vma','VMA course'],['css','CSS natation']]) {
    const f = object(sources[field]), range = object(f.workingRange);
    if (numeric(range.min) && numeric(range.max)) add(label, n(range.min)+'–'+n(range.max)+' '+(typeof range.unit === 'string' ? range.unit : ''),'Fourchette provisoire, pas un intervalle de confiance');
  }
  const terrain=object(sources.terrain_records), bike=object(terrain.bike), run=object(terrain.run);
  for (const [key,label] of [['p20min_w','Vélo · record 20 min'],['p60min_w','Vélo · record 1 h'],['p180min_w','Vélo · record 3 h']]) {
    if (numeric(bike[key])) add(label,n(bike[key])+' W','Observation historique'+(bike.nonMaximal === true ? ' non maximale' : ' · maximalité non vérifiée'));
  }
  if(numeric(run.best6min_pace_sec_km)) add('Course · meilleur segment 6 min',pace(run.best6min_pace_sec_km)+'/km','Terrain, non assimilé à un test maximal');
  for(const [key,label] of [['pool','Natation · bassin'],['open_water','Natation · eau libre']]){
    const r=object(terrain[key]); if(numeric(r.distance_m)&&numeric(r.duration_sec)&&r.distance_m>0&&r.duration_sec>0) add(label,n(r.distance_m)+' m · '+pace(r.duration_sec/r.distance_m*100)+'/100 m','Allure observée, pas un test CSS'+(typeof r.date==='string'?' · '+dateLabel(r.date):''));
  }
  const metrics=object(object(sources.garminDailyBaseline).metrics);
  for(const [key,label,stat] of [['FCREPOS','FC au repos','median'],['RMSSD','Variabilité (RMSSD)','median'],['SOMMEIL','Sommeil','mean']]){
    const m=object(metrics[key]), value=m[stat]; if(!numeric(value))continue;
    const unit=typeof m.unit==='string'?m.unit:'';
    const display=key==='SOMMEIL'&&['s','hh:mm:ss'].includes(unit)?Math.floor(Math.round(value/60)/60)+' h '+Math.round(value/60)%60+' min':n(value)+' '+unit;
    add(label,display,(stat==='median'?'Médiane':'Moyenne')+(numeric(m.n)?' · '+m.n+' relevés':'')+' · montre Garmin');
  }
  return rows.length? '<figure class="lab-figure"><figcaption><h3>Qualité et contexte des données</h3><small>Provenance déclarée dans le bilan · Nolio / Garmin</small></figcaption><table class="lab-data"><thead><tr><th>Repère</th><th>Valeur</th><th>Statut</th></tr></thead><tbody>'+rows.join('')+'</tbody></table><p class="figure-reading">Un record d’entraînement n’est pas nécessairement un maximum et une montre n’est pas un laboratoire. Les estimations restent des points de départ à confirmer. Les observations de fatigue dépendent notamment du terrain, de l’intention et des conditions.</p></figure>':'';
}

/** Dans les rapports, la VLamax est une estimation sauf protocole effectivement déclaré. */
export function reportMetricSourceLabel(source: string, key?: string, betaLegacyReading = false): string {
  if (betaLegacyReading && key && /^vlamax/.test(key))
    return source === 'test_labo' ? 'VLamax · laboratoire déclaré, protocole à vérifier' : 'VLamax historique · estimation ou valeur déclarée, non mesurée en laboratoire par TFCL';
  if (key && /^vlamax/.test(key) && !['test_labo','test','test_terrain','observed'].includes(source))
    return source === 'unknown' ? 'Données insuffisantes' : 'Estimation du modèle · non mesurée';
  return metricSourceLabel(source, key);
}
