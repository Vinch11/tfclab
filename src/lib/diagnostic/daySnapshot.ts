/**
 * Bilan unique de campagne pour les Days (Track Day, Bike Day, Pool Day, Tri Test Day).
 *
 * Avant (audit nov. 2026) : chaque Day créait son propre bilan, partiel, et l'app n'utilise qu'un
 * bilan de référence (l'actif, sinon le plus récent). Le Pool Day « effaçait » ainsi la FTP, la CP,
 * la VMA et la vitesse critique des Days précédents jusqu'à une fusion manuelle.
 *
 * Maintenant : un Day complète le bilan de référence s'il date de moins de CAMPAIGN_DAYS jours
 * (même campagne de tests). Les valeurs du Day gagnent ; les autres sont reprises ; les métriques
 * critiques (CP, CS, durabilité, données brutes des Days) et les provenances de champs sont fusionnées
 * clé par clé. Le bilan créé devient le bilan actif (à faire par l'appelant, voir saveDaySnapshot).
 */
import type { DbSnapshot } from '@/hooks/useCloudData';
import { archiveHeldDuration } from '@/lib/snapshotEditPatch';
import { pickReferenceSnapshot } from '@/lib/referenceSnapshot';
import { criticalEnvelope, mergeRunningTest, parseStoredCriticalMetrics } from '@/lib/criticalMetrics';
import { confirmedBikeReference,eligibleBikeReferenceReplacement } from './bikeDayCapture';

/** Fenêtre d'une campagne de tests : au-delà, les valeurs du bilan précédent ne sont pas reprises. */
export const CAMPAIGN_DAYS = 42;

/** Champs mesurés repris d'un Day à l'autre dans une même campagne. */
export const DAY_CARRIED_FIELDS = [
  'weight_kg', 'fat_pct', 'fc_max', 'fc_repos', 'vo2max', 'css', 'pmax_5s', 'p30s_w', 'p60s_w', 'map5min_w', 'ftp',
  'tte_observed_min', 'vma', 'pace_threshold_sec_per_km', 'sprint_15s_distance', 'tte_observed_min_run',
  'vlamax', 'vlamax_source', 'vlamax_protocol', 'vlamax_is_reference', 'vlamax_run', 'run_hr_drift_pct', 'bike_hr_drift_flag', 'bike_cadence_rpm',
  'run_pace_ref_sec_per_km', 'run_hr_ref_bpm', 'run_duration_min', 'run_economy_score', 'run_economy_label',
  'running_power_max', 'running_power_threshold', 'running_power_1s', 'running_power_5s', 'running_power_30s', 'running_power_60s', 'running_power_5min',
  'time_5k_sec', 'time_5k_date', 'time_10k_sec', 'time_10k_date', 'time_20k_sec', 'time_20k_date', 'time_half_sec', 'time_half_date', 'time_marathon_sec', 'time_marathon_date',
] as const satisfies readonly (keyof DbSnapshot)[];

/** Valeurs de test dont la checklist suit l'âge : elles gardent la date de leur test d'un bilan à l'autre. */
export const TEST_DATED_FIELDS = new Set<string>(['vo2max', 'pmax_5s', 'p30s_w', 'p60s_w', 'map5min_w', 'ftp', 'vma', 'pace_threshold_sec_per_km', 'sprint_15s_distance', 'vlamax_run']);

/** Métadonnées qui ne voyagent qu'avec leur valeur : si le Day mesure la VLamax, on ne reprend pas la source de l'ancienne. */
const VALUE_METADATA: Partial<Record<string, string>> = { vlamax_source: 'vlamax', vlamax_protocol: 'vlamax', vlamax_is_reference: 'vlamax' };

type DayPayload = Omit<DbSnapshot, 'id' | 'created_at' | 'updated_at' | 'coach_id'> & { coach_id?: string };
type Snap = Pick<DbSnapshot, 'id' | 'athlete_id' | 'date' | 'source'> & Partial<DbSnapshot> & { created_at?: string | null };

const object = (v: unknown): Record<string, unknown> => v && typeof v === 'object' && !Array.isArray(v) ? { ...v as Record<string, unknown> } : {};
const present = (v: unknown) => v !== null && v !== undefined;
const asMeta = (v: unknown): Record<string, unknown> => typeof v === 'string' ? { source: v } : object(v);
const isEstimate = (meta: unknown) => /estim|track_day_cs/i.test(String(asMeta(meta).source ?? ''));
/** Date du test qui a produit une valeur du bilan : sa date propre si elle est connue, sinon celle du bilan. */
export const testDateOf = (snapshot: Pick<Snap, 'date'> & { field_sources?: unknown }, field: string): string | null => {
  const d = asMeta(object(snapshot.field_sources)[field]).testDate;
  return typeof d === 'string' ? d : snapshot.date ?? null;
};
/** Dates de test connues champ par champ (bilans complétés par un Day). */
export function fieldTestDates(snapshot: { field_sources?: unknown } | null | undefined): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [key, meta] of Object.entries(object(snapshot?.field_sources))) {
    const d = asMeta(meta).testDate;
    if (typeof d === 'string') out[key] = d;
  }
  return out;
}
const daysBetween = (a: string, b: string) => (Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000;

/** Bilan de la campagne en cours à compléter, ou null (premier Day, ou bilan trop ancien / postérieur). */
export function campaignBase<T extends Snap>(snapshots: readonly T[], athleteId: string, activeSnapshotId: string | null | undefined, dayDate: string): T | null {
  const ref = pickReferenceSnapshot(snapshots as T[], athleteId, activeSnapshotId);
  if (!ref || !ref.date) return null;
  const age = daysBetween(ref.date, dayDate);
  return Number.isFinite(age) && age >= 0 && age <= CAMPAIGN_DAYS ? ref : null;
}

/** Payload final : valeurs du Day + valeurs reprises du bilan de campagne, métriques fusionnées. */
export function completeDaySnapshot(day: DayPayload, base: Snap | null): { payload: DayPayload; carried: string[] } {
  if (!base) return { payload: day, carried: [] };
  const payload: Record<string, unknown> = { ...day };
  const carried: string[] = [];
  const daySources = object(day.field_sources);
  const oldBike=confirmedBikeReference(base);
  const incomingBike=parseStoredCriticalMetrics(day.critical_metrics).cycling;
  const bikeReview=object(criticalEnvelope(day.critical_metrics).bikeDayThresholdReview);
  // Only the Bike Day writer may propose adoption. The original declaration,
  // raw watts and fit remain distinct. A confirmed old CP is not refreshed.
  const alternateProposal=bikeReview.protocol==="tfcl-bike-threshold-review-v1"&&
    (bikeReview.selectedOrigin==="test_20min"||bikeReview.selectedOrigin==="entered")&&
    typeof day.ftp==="number"&&day.ftp>0&&bikeReview.proposedFtpW===day.ftp;
  const keepBike=day.source==="bike_track_day"&&!!oldBike&&(!!incomingBike||alternateProposal)&&
    (!eligibleBikeReferenceReplacement(base,incomingBike)||bikeReview.adoptConfirmedCp!==true);
  const baseSourcesIn = object(base.field_sources);
  for (const field of DAY_CARRIED_FIELDS) {
    const owner = VALUE_METADATA[field];
    if (owner && present((day as Record<string, unknown>)[owner])) continue;
    if (field === 'vma' && present(base.vma) && present(payload.vma)) {
      const current = String(asMeta(baseSourcesIn.vma).source ?? '');
      const incoming = String(asMeta(daySources.vma).source ?? '');
      if ((/lab/i.test(current) && !/lab/i.test(incoming)) ||
          (incoming === 'estimated_1500' && current !== 'estimated_1500')) {
        payload.vma = base.vma;
        delete daySources.vma;
        carried.push(field);
        continue;
      }
    }
    // Une estimation du Day (ex. VO₂max = 3,5 × VMA) ne remplace jamais une valeur mesurée du bilan.
    if (present(payload[field]) && present(base[field]) && isEstimate(daySources[field]) && !isEstimate(baseSourcesIn[field])) {
      payload[field] = base[field]; delete daySources[field]; carried.push(field); continue;
    }
    if (!present(payload[field]) && present(base[field])) { payload[field] = base[field]; carried.push(field); }
  }
  if(keepBike){
    // The derived FTP and VLamax cannot come from an unadopted CP.
    // Preserve each prior value and its own provenance, including nulls.
    for(const field of ["ftp","vlamax","vlamax_source","vlamax_protocol","vlamax_is_reference"] as const){
      payload[field]=base[field]??null;
      delete daySources[field];
      if(present(base[field])&&!carried.includes(field))carried.push(field);
    }
  }
  // Métriques critiques : enveloppe JSON partagée (cycling, running, durability, trackDay, poolDay…).
  const selected = criticalEnvelope(day.critical_metrics);
  const incoming = parseStoredCriticalMetrics(selected).running;
  const critical = { ...criticalEnvelope(base.critical_metrics), ...selected };
  // Separate Track Day efforts can be saved on separate days. Preserve the
  // raw counterpart (and its own historical date) when only one is entered.
  // Do not turn the new Day date into the date of the carried effort.
  if(day.source==="track_day"){
    const oldCritical=criticalEnvelope(base.critical_metrics);
    const ownDate=(row:Record<string,unknown>,field:string)=>Object.prototype.hasOwnProperty.call(row,field)?row[field]:row.date??null;
    for(const [archive,fields] of [["trackVma",[["metres6","metres6Date"],["metres20","metres20Date"]]],["trackSprints",[["flying15Metres","flying15Date"]]]] as const){
      const next=object(selected[archive]),old=object(oldCritical[archive]);
      if(!Object.keys(next).length||!Object.keys(old).length)continue;
      for(const [value,date] of fields)if(!present(next[value])&&present(old[value])){
        next[value]=old[value];next[date]=ownDate(old,date);
      }
      critical[archive]=next;
    }
  }
  if(keepBike){
    critical.cycling=criticalEnvelope(base.critical_metrics).cycling;
    if(incomingBike)critical.cyclingCandidate=criticalEnvelope(day.critical_metrics).cycling;
    critical.bikeDayThresholdReview={...bikeReview,referenceKept:true,adoptConfirmedCp:false};
  }else if(day.source==="bike_track_day"&&incomingBike&&eligibleBikeReferenceReplacement(base,incomingBike)&&bikeReview.adoptConfirmedCp===true){
    delete critical.cyclingCandidate;
  }
  if (incoming) {
    const merged = mergeRunningTest(base.critical_metrics, incoming, new Date().toISOString().slice(0, 10));
    critical.running = merged.running;
    if (merged.runningCandidate) critical.runningCandidate = merged.runningCandidate;
    else delete critical.runningCandidate;
    if (merged.runningCandidate && asMeta(daySources.pace_threshold_sec_per_km).source === 'track_day_cs') {
      payload.pace_threshold_sec_per_km = base.pace_threshold_sec_per_km ?? null;
      delete daySources.pace_threshold_sec_per_km;
      if (!carried.includes('pace_threshold_sec_per_km')) carried.push('pace_threshold_sec_per_km');
    }
  }
  if (Object.keys(critical).length) payload.critical_metrics = critical;
  // Provenance de champ : celle du bilan précédent ne reste attachée qu'aux valeurs reprises
  // (une FTP saisie dans le Day sans provenance ne doit pas hériter de « Bike Day : puissance critique »).
  const baseSources = object(base.field_sources);
  for (const key of Object.keys(baseSources)) if (present((day as Record<string, unknown>)[key]) && !carried.includes(key)) delete baseSources[key];
  // Une déclaration entrante ne peut pas qualifier une valeur conservée du bilan
  // précédent, même si le champ numérique entrant est absent ou nul.
  for (const field of carried) delete daySources[field];
  const sources: Record<string, unknown> = { ...baseSources, ...daySources };
  // Date de test par valeur : préserver la déclaration explicite de la valeur
  // reprise (y compris une date inconnue/invalide, sans lui substituer une date).
  // La date du bilan précédent reste le repli historique pour les anciens champs
  // sans aucune déclaration. Ne pas modifier les lecteurs ni qualifier un effort.
  for (const field of carried) {
    if (!TEST_DATED_FIELDS.has(field)) continue;
    const meta = asMeta(sources[field]);
    if (Object.prototype.hasOwnProperty.call(meta, 'testDate') || Object.prototype.hasOwnProperty.call(meta, 'date')) continue;
    const d = testDateOf(base, field);
    if (d && d !== day.date) sources[field] = { ...meta, testDate: d };
  }
  // Même si la fusion supprime la dernière provenance orpheline, ne pas
  // réutiliser implicitement day.field_sources via la copie initiale du payload.
  if (Object.keys(sources).length || day.field_sources != null || base.field_sources != null) payload.field_sources = sources;
  // Une TTE reprise n'a de sens qu'au seuil auquel elle a été tenue : si le Day change ce seuil
  // de plus de 5 % (FTP recalibrée, nouvelle allure seuil), elle sort des calculs et reste gardée à part.
  const sourcesOut = object(payload.field_sources);
  for (const [column, threshold, refKey, record] of [
    ['tte_observed_min', 'ftp', 'refW', 'tte_observed_min_record'],
    ['tte_observed_min_run', 'pace_threshold_sec_per_km', 'refPaceSec', 'tte_observed_min_run_record'],
  ] as const) {
    if (!carried.includes(column) || carried.includes(threshold) || !present((day as Record<string, unknown>)[threshold])) continue;
    const meta = object(sourcesOut[column]);
    const ref = typeof meta[refKey] === 'number' ? meta[refKey] as number : (base as Record<string, unknown>)[threshold] as number | null;
    const now = payload[threshold] as number;
    if (typeof ref !== 'number' || !(ref > 0) || !(now > 0) || Math.abs(ref - now) / now <= 0.05) continue;
    archiveHeldDuration(sourcesOut,column,record,refKey,payload[column],Math.round(ref),Math.round(now));
    // Historical fallback keeps the existing exclusion rule, not evidence that
    // this intensity was actually sustained or that the bilan date was the test.
    if (!(typeof meta[refKey] === 'number' && meta[refKey] > 0)) sourcesOut[record] = { ...object(sourcesOut[record]), referenceInferred: true };
    payload[column] = null;
    carried.splice(carried.indexOf(column), 1);
  }
  if (Object.keys(sourcesOut).length) payload.field_sources = sourcesOut;
  if (!present(payload.sport_main) && present(base.sport_main)) payload.sport_main = base.sport_main;
  if (carried.length) {
    const note = `Complète le bilan du ${base.date} (${base.source}) : ${carried.length} valeur(s) reprise(s).`+(keepBike?" CP/FTP de référence conservées ; la nouvelle proposition reste distincte.":"");
    payload.coach_notes = [day.coach_notes, note].filter(Boolean).join(' — ').slice(0, 2000);
  }
  return { payload: payload as DayPayload, carried };
}

/**
 * Mise à jour du bilan de campagne lui-même (« Compléter le bilan actuel ») : mêmes règles de fusion
 * que pour un nouveau bilan, mais seules les valeurs utiles sont écrites ; le bilan garde sa date et sa
 * source, chaque valeur du Day porte sa propre date de test.
 */
export function completeInPlace(day: DayPayload, base: Snap): Record<string, unknown> {
  const { payload, carried } = completeDaySnapshot(day, base);
  const patch: Record<string, unknown> = {};
  const skip = new Set(['athlete_id', 'date', 'source', 'coach_id', 'coach_notes', 'sport_main']);
  for (const [key, value] of Object.entries(payload)) if (!skip.has(key) && present(value)) patch[key] = value;
  // TTE tenue à un autre seuil : sortie des calculs (voir completeDaySnapshot).
  for (const column of ['tte_observed_min', 'tte_observed_min_run'] as const) if (present(base[column]) && !present(payload[column])) patch[column] = null;
  const sources = object(payload.field_sources);
  for (const field of TEST_DATED_FIELDS) {
    if (!carried.includes(field) && present((day as Record<string, unknown>)[field]) && patch[field] === (day as Record<string, unknown>)[field]) {
      const meta = asMeta(sources[field]);
      // La date du formulaire n'est qu'un repli pour une saisie sans date propre.
      // Conserver toute déclaration explicite : notamment la date réelle d'un
      // effort importé, même si elle diffère de la date de la campagne.
      if (!Object.prototype.hasOwnProperty.call(meta, 'testDate') && !Object.prototype.hasOwnProperty.call(meta, 'date')) sources[field] = { ...meta, testDate: day.date };
    }
  }
  patch.field_sources = sources;
  const label = day.date + ' (' + day.source + ')';
  patch.coach_notes = [base.coach_notes, 'Complété par le Day du ' + label + (day.coach_notes ? ' : ' + day.coach_notes : ''),
    day.source==='bike_track_day'&&object(criticalEnvelope(payload.critical_metrics).bikeDayThresholdReview).referenceKept===true?'CP/FTP de référence conservées ; nouvelle proposition en attente.':null].filter(Boolean).join(' — ').slice(0, 2000);
  return patch;
}

export type DaySaveMode = 'complete' | 'new';

/**
 * Enregistre le Day : `complete` (par défaut quand un bilan de campagne existe) complète ce bilan
 * sans en créer un nouveau ; `new` crée un bilan qui reprend les valeurs du bilan de campagne.
 * Le bilan obtenu devient le bilan actif. `addSnapshot`, `updateSnapshot` et `setActiveSnapshot`
 * viennent de CloudDataContext.
 */
export async function saveDaySnapshot<T extends Snap>(opts: {
  day: DayPayload;
  snapshots: readonly T[];
  activeSnapshotId: string | null | undefined;
  addSnapshot: (s: DayPayload) => Promise<{ id: string } | null>;
  updateSnapshot?: (id: string, patch: Partial<DbSnapshot>) => Promise<unknown>;
  setActiveSnapshot?: (athleteId: string, snapshotId: string | null) => Promise<boolean>;
  mode?: DaySaveMode;
}): Promise<{ snapshot: { id: string } | null; carried: string[]; activated: boolean; completed: boolean }> {
  const base = campaignBase(opts.snapshots, opts.day.athlete_id, opts.activeSnapshotId, opts.day.date);
  if (opts.mode === 'complete' && base && opts.updateSnapshot) {
    const ok = await opts.updateSnapshot(base.id, completeInPlace(opts.day, base) as Partial<DbSnapshot>);
    if (!ok) return { snapshot: null, carried: [], activated: false, completed: false };
    const activated = opts.activeSnapshotId === base.id || (!!opts.setActiveSnapshot && await opts.setActiveSnapshot(opts.day.athlete_id, base.id));
    return { snapshot: { id: base.id }, carried: [], activated, completed: true };
  }
  const { payload, carried } = completeDaySnapshot(opts.day, base);
  const snapshot = await opts.addSnapshot(payload);
  const activated = !!snapshot && !!opts.setActiveSnapshot && await opts.setActiveSnapshot(opts.day.athlete_id, snapshot.id);
  return { snapshot, carried, activated, completed: false };
}
