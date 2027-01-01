/**
 * Lecteur natif expérimental du G-Index — lecture seule du bilan déjà sélectionné par TFCL 2.1.
 *
 * Il rejoue les estimateurs existants sans toucher à leurs coefficients : amont = estimateur de la
 * discipline (vélo `computeVLamaxBikeV2Enhanced`, course `estimateVLamaxCap`), aval =
 * `computeVLamaxEffectif` sur les mêmes entrées, sans tests ni historique. La sortie est une estimation
 * expérimentale sur l'échelle héritée de l'estimateur : ni une mesure de VLamax, ni une valeur validée,
 * ni un score. Le point natif ne dépend ni de l'objectif ni de l'ambition ; ils ne servent qu'à la
 * comparaison aux deux repères historiques. Voir AGENTS.md du dossier.
 */
import { CRITICAL_POLICY } from "@/lib/criticalEfforts";
import { criticalEnvelope, parseStoredCriticalMetrics, referencePace } from "@/lib/criticalMetrics";
import { THRESHOLD_TO_CRITICAL } from "@/lib/zones/anchoredZoneGrid";
import { readEvidenceDate, reviewCriticalFit } from "./criticalFitReview";
import { reviewedBikePowerCapture, validTestDate, matchesTrackDistance, reviewedTrackDistance } from "@/lib/testMeasurementReview";
import { resolveGoalFitContext } from "./goalFitContext";
import { buildMechanicalProfile, type MechanicalProfile } from "./mechanicalProfile";
import { readHistoricalAmbitionVlamax } from "@/lib/physiologicalTargets";
import { computeVLamaxBikeV2Enhanced } from "@/lib/v2/vlamaxBikeV2Enhanced";
import { estimateVLamaxCap } from "@/lib/v2/vlamaxCapEstimator";
import { getVlamaxTarget } from "@/lib/v2/vlamaxTargets";
import { computeVLamaxEffectif } from "@/lib/vlamaxEffectif";
import { hasBikeVlamaxMeasurementEvidence, hasRunVlamaxMeasurementEvidence } from "@/lib/vlamaxEvidence";

export type NativeSport = "bike" | "run" | "swim";
export type NativeStatus = "non_applicable" | "indetermine" | "technique" | "exploratoire" | "rejeu_strict" | "garde_fou";
export type EntryVerdict = "utilisee" | "ecartee" | "ecartee_natif" | "absente" | "non_transmise";

/** Champs du bilan lus par le lecteur natif. */
export interface NativeSnapshot {
  date?: string | null;
  source?: string | null;
  ftp?: number | null;
  p30s_w?: number | null;
  p60s_w?: number | null;
  map5min_w?: number | null;
  pmax_5s?: number | null;
  vma?: number | null;
  pace_threshold_sec_per_km?: number | null;
  sprint_15s_distance?: number | null;
  vlamax?: number | null;
  vlamax_run?: number | null;
  vlamax_source?: string | null;
  vlamax_protocol?: string | null;
  field_sources?: unknown;
  critical_metrics?: unknown;
}

export interface NativeEntry {
  field: string;
  label: string;
  display: string;
  verdict: EntryVerdict;
  provenance: string;
  date: string | null;
  reason: string | null;
  /** Seuil calculé à partir d’entrées documentées, pas une mesure directe. */
  calculated?: boolean;
  /** Exact, replayed source of a calculated field. No inference from a method label or numerical coincidence. */
  calculationSource?: {kind:"cp_fit"|"cs_fit"|"track_6min"|"track_20min"|"bike_20min";date:string;display:string};
  /** A model-specific exclusion is not a rejection of the underlying field protocol. */
  sourceBeforeNativeGuard?: { reason:string|null };
}

/** Restore only the source-level admission of an entry explicitly excluded by
 * the historical estimator, never a non-maximal/estimated/invalid raw field. */
export function sourceEntry(e:NativeEntry|undefined):NativeEntry|undefined {
  return e?.verdict==="ecartee_natif"&&e.sourceBeforeNativeGuard
    ? {...e,verdict:"utilisee",reason:e.sourceBeforeNativeGuard.reason}:e;
}
export type PowerConflict={kind:"power_order"|"threshold_order";fields:[string,string];detail:string};

export type Relation = "au_dessus" | "en_dessous" | "dans" | "indetermine" | "non_evalue";
export interface ReferenceRange { label: string; min: number; max: number; /** Écart signé du point natif à la plage (0 dedans). */ gap: number }
export interface Comparison { relation: Relation; relationLabel: string; line: string; ranges: ReferenceRange[] }

/** Existing power/FTP ratios, descriptive only. Raw admission is distinct from native weights. */
export interface ShortPowerRatio {
  durationSec: 30 | 60;
  watts: number;
  ftpWatts: number;
  pct: number;
  date: string;
  ftpDate: string;
}

export interface SprintMeanRatio {
  distanceM: number;
  meanKmh: number;
  vmaKmh:number;
  pct:number;
  sprintDate:string;
  vmaDate:string;
}

export interface NativeGIndex {
  sport: NativeSport;
  status: NativeStatus;
  statusLabel: string;
  /** Sortie arithmétique de l'estimateur natif ; null si rien n'a pu être calculé. */
  value: number | null;
  /** Enveloppe heuristique : union des intervalles natifs amont et aval. Pas un intervalle de confiance. */
  envelope: { low: number; high: number } | null;
  envelopeNote: string;
  /** Bornes de l'échelle héritée de l'estimateur (ses propres limites de sortie). */
  scale: { min: number; max: number } | null;
  formula: string | null;
  /** Native replay path for explicitly selected, like-for-like dossier comparisons. */
  replayMethod?: { formula:string; fusion:string|null; cpQuality:string|null; cpDiagnostics:string[]; components:string[] };
  entries: NativeEntry[];
  reasons: string[];
  nativeWarnings: string[];
  /** Existing power-order guards with explicit field dependencies. */
  powerConflicts?:PowerConflict[];
  /** Same-bilan documented raw powers, never a new score or a glycolytic estimate. */
  shortPowerRatios?: ShortPowerRatio[];
  /** Separate mechanical coaching signature. It never substitutes the native score. */
  mechanicalProfile?: MechanicalProfile;
  /** Numerical counterfactual at the existing historical branch switch.
   * The adjacent 1 W probe is not a measurement, error bar or physiological norm. */
  tierBoundaryProbe?: {field:"ftp"|"map5min_w";recordedW:number;adjacentW:number;recordedOutput:number;adjacentOutput:number|null}[];
  /** Mean 15 s speed relative to independently documented field VMA, not maximal sprint speed/ASR. */
  sprintMeanRatio?: SprintMeanRatio;
  /** Mesure lactate protocolaire du bilan : référence séparée, jamais requalifiée en G-Index. */
  lactateReference: string | null;
  comparison: Comparison;
}

/** Minimum existing inputs for native replay, not an instruction to conduct tests. */
export const NATIVE_CORE_FIELDS={
  bike:[{field:"ftp",label:"FTP"},{field:"p30s_w",label:"Puissance 30 s"},{field:"map5min_w",label:"Puissance 5 min"}],
  run:[{field:"sprint_15s_distance",label:"Sprint 15 s"},{field:"vma",label:"VMA"},{field:"pace_threshold_sec_per_km",label:"Allure seuil"}],
  swim:[],
} as const;

/** A limitation of the historical estimator, independent of filling a dossier. */
export function nativeModelLimit(g:NativeGIndex):string|null {
  if(g.sport==="run")return "Limite du modèle CAP : discontinuité de la formule au passage de 140 m. Compléter le bilan ou refaire un test ne corrige pas cette limite ; aucune catégorie glycolytique ni rang. Les observations mécaniques restent distinctes.";
  if(g.sport==="bike"&&g.tierBoundaryProbe?.length)return "Limite du modèle vélo : bascule discontinue de ses pondérations lorsque FTP / puissance 5 min franchit 85 %. Le test numérique à 1 W de distance n'est pas une nouvelle mesure ; compléter le dossier ne corrige pas cette limite. Aucun repère directionnel.";
  if(g.sport==="bike"&&g.replayMethod&&(g.replayMethod.cpQuality===null||["implausible","suspect"].includes(g.replayMethod.cpQuality)))return "Limite du modèle vélo : ajustement CP historique non admissible ou à vérifier avec les efforts courts. Un fit critique indépendant ou un nouveau test ne valide pas cette formule ; les efforts documentés gardent leur propre lecture mécanique.";
  return null;
}

/** Separate the work a coach can do on an existing dossier from a defect
 * of the estimator itself. This is not a test prescription or a new score. */
export function gIndexReviewNote(g:NativeGIndex,today:string):string {
  if(g.sport==="swim")return "Sans objet pour la natation.";
  const required:string[] = NATIVE_CORE_FIELDS[g.sport].map(e=>e.field);
  const sources=g.entries.map(e=>sourceEntry(e)!);
  const missing=sources.filter(e=>required.includes(e.field)&&e.verdict==="absente").map(e=>e.label);
  const excluded=sources.filter(e=>e.verdict==="ecartee").map(e=>e.label+(e.reason?" ("+e.reason+")":""));
  const unverified=sources.filter(e=>e.verdict==="utilisee"&&(!e.date||!!e.reason||!e.provenance.startsWith("Provenance déclarée :")&&!/^(Bike Day|Track Day|Tri Day) du bilan/.test(e.provenance))).map(e=>e.label+(e.reason?" ("+e.reason+")":""));
  const lines=[
    ...(missing.length?["Entrées absentes pour le rejeu : "+missing.join(", ")+". Relire les archives existantes si disponibles."]:[]),
    ...(excluded.length?["Entrées écartées au niveau de la source : "+excluded.join(", ")+". Vérifier leurs protocoles et dates."]:[]),
    ...(unverified.length?["Origines, protocoles ou dates à vérifier : "+unverified.join(", ")+"."]:[]),
    ...(g.powerConflicts?.length?["Conflits entre efforts : "+g.powerConflicts.map(c=>c.detail).join(" ")+" Vérifier les traces concernées, sans invalider les autres observations par association."]:[]),
    ...datesIssue(sources,today),
  ];
  const methodLimit=nativeModelLimit(g);if(methodLimit)lines.push(methodLimit);
  if(g.entries.some(e=>e.verdict==="ecartee_natif"))lines.push("Exclusion propre à l'estimateur : ne pas effacer une observation de terrain ni ses rapports descriptifs lorsque leurs propres conditions sont remplies.");
  if(g.status==="indetermine"&&!missing.length&&!excluded.length&&!g.powerConflicts?.length&&g.reasons[0])lines.push(g.reasons[0]);
  if(g.status==="exploratoire")lines.push("Couverture partielle : aucun rapprochement avec une couverture différente ; pas de test supplémentaire imposé.");
  if(!lines.length)lines.push("Relire les dates, les protocoles et les entrées retenues ; une sortie arithmétique ne valide pas la dominante glycolytique.");
  return lines.join(" ");
}

export interface NativeContext { goal?: string | null; ambition?: string | null; today?: string; age?:number|null }

export const NATIVE_STATUS_LABEL: Record<NativeStatus, string> = {
  non_applicable: "Non applicable",
  indetermine: "Indéterminé",
  technique: "Sortie technique non interprétable",
  exploratoire: "Estimation exploratoire · couverture partielle",
  rejeu_strict: "Estimation native · rejeu strict",
  garde_fou: "Non interprétable comme dominante glycolytique · garde-fou de recherche",
};

const SCALE_NOTE = "échelle héritée de l'estimateur, sans unité validée";
const fr2 = (v: number) => v.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const finite = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const obj = (v: unknown): Record<string, unknown> => (v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {});
const isoDay = (v: unknown): string | null => (typeof v === "string" && validTestDate(v.slice(0, 10)) ? v.slice(0, 10) : null);
const frDay = (iso: string) => iso.split("-").reverse().join("/");
const days = (a: string, b: string) => Math.round((Date.parse(a) - Date.parse(b)) / 86400000);

const TEST_DAY: Record<Exclude<NativeSport, "swim">, Record<string, string>> = {
  bike: { bike_track_day: "Bike Day", tri_test_day: "Tri Day", testing_week_consolidated: "Semaine de tests" },
  run: { track_day: "Track Day", tri_test_day: "Tri Day", testing_week_consolidated: "Semaine de tests" },
};
/** Provenances déclarées qui désignent une estimation non testée : l'entrée est écartée du calcul natif. */
const UNTESTED = /^(calculator|watch|estimation|estimated|estimate|inferred|provisional|model)$/i;
/** Provenances qui désignent une valeur dérivée d'un autre test : gardée, signalée. */
const DERIVED: Record<string, string> = { estimated_1500: "estimée sur le 1 500 m du test de vitesse critique", track_day_cs: "estimée à partir de la vitesse critique" };
const VERIFIED: Record<string, Record<string, string>> = {
  ftp: { lab: "laboratoire", test_20min: "FTP calculée à partir du test 20 min", cp_test: "FTP calculée à partir du test de puissance critique" },
  pace_threshold_sec_per_km: { lab: "laboratoire", test_20min: "allure seuil calculée à partir du test 20 min" },
  vma: { lab: "laboratoire", vma_test: "test VMA indépendant" },
};
const DERIVED_FIELD: Record<string, string> = { estimated_1500: "vma", track_day_cs: "pace_threshold_sec_per_km" };
const EFFORT_SECONDS: Record<string, number> = { pmax_5s: 5, p30s_w: 30, p60s_w: 60, map5min_w: 300, sprint_15s_distance: 15 };

interface Admitted { entry: NativeEntry; value: number | null; unknownSource: boolean; derived: boolean }

function admit(s: NativeSnapshot, sport: "bike" | "run", field: keyof NativeSnapshot & string, label: string, unit: string, today: string): Admitted {
  const raw = s[field];
  const meta = obj(obj(s.field_sources)[field]);
  const declaration = typeof obj(s.field_sources)[field] === "string" ? String(obj(s.field_sources)[field]) : typeof meta.source === "string" ? meta.source : null;
  const declared = declaration?.trim().toLowerCase() || null;
  const snapshotDate = isoDay(s.date);
  // An explicitly unknown or malformed effort date cannot inherit the dossier date.
  // Legacy fields without a declaration retain the existing fallback.
  const testDate=readEvidenceDate(meta);
  const date = testDate.declared ? testDate.date : snapshotDate;
  const base = { field, label, date };
  if (raw == null) {
    return { value: null, unknownSource: false, derived: false, entry: { ...base, display: "—", verdict: "absente", provenance: "Absente du bilan", reason: null } };
  }
  if(!finite(raw)||raw<=0){
    // A recorded invalid value is not a missing test. Keep invalid numeric
    // values as recorded, without interpreting a zero or guessing a unit.
    return {value:null,unknownSource:false,derived:false,entry:{...base,
      display:finite(raw)?`${raw.toLocaleString("fr-FR",{maximumFractionDigits:1})} ${unit}`:"Valeur non numérique ou non finie",
      verdict:"ecartee",provenance:"Valeur enregistrée",reason:"Valeur non positive, non numérique ou non finie : non admissible ; ne pas assimiler à un test absent."}};
  }
  const display = `${raw.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} ${unit}`;
  // No unit conversion is assumed in the native fields. Only explicit compatible units are admitted.
  const unitAlias: Record<string, string[]> = { W: ["w", "watt", "watts"], m: ["m", "mètre", "mètres"], "km/h": ["km/h", "kmh"], "s/km": ["s/km", "sec/km"] };
  if (meta.unit != null && (typeof meta.unit !== "string" || !unitAlias[unit]?.includes(meta.unit.trim().toLowerCase()))) {
    const declaredUnit = typeof meta.unit === "string" ? meta.unit.trim() : "unité malformée";
    return { value: null, unknownSource: false, derived: false, entry: { ...base,
      display: `${raw.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} ${declaredUnit} (déclarée)`, verdict: "ecartee",
      provenance: declaration ?? "Unité déclarée", reason: `Unité déclarée incompatible avec le champ en ${unit} ; pas de conversion supposée.` } };
  }
  const rejected = (reason: string, provenance: string): Admitted => ({ value: null, unknownSource: false, derived: false, entry: { ...base, display, verdict: "ecartee", provenance, reason } });
  if ((declared && UNTESTED.test(declared)) || meta.estimate === true || meta.nonMaximal === true || ((!!EFFORT_SECONDS[field] || field === "vma" || field === "pace_threshold_sec_per_km") && meta.maximal === false)) {
    return rejected("Estimation ou effort déclaré non maximal : n'entre pas dans le calcul natif.", `Provenance déclarée : ${declaration ?? "non confirmée"}`);
  }
  const expected = EFFORT_SECONDS[field];
  if(sport==="bike"&&expected&&typeof meta.captureProtocol==="string"&&meta.captureProtocol.startsWith("tfcl-bike-power-")&&!reviewedBikePowerCapture(meta,raw,expected))
    return rejected("Déclaration Bike Day non concordante avec la valeur, la durée ou la preuve brute enregistrée.", "Provenance déclarée : capture à vérifier");
  const durations = [meta.durationSec, meta.duration_s].filter(v => v != null);
  if (expected) for (const duration of durations) {
    if (!finite(duration)) return rejected("Durée déclarée malformée : protocole non confirmé.", declaration ?? "Protocole déclaré");
    if (duration !== expected) return rejected(`Durée déclarée ${duration} s, différente des ${expected} s attendues.`, declaration ?? "Protocole déclaré");
  }
  const protocol = typeof meta.protocol === "string" ? meta.protocol.toLowerCase() : "";
  if (field === "pmax_5s" && /\b10\s*(?:s|sec(?:ondes?)?)\b/.test(protocol) && !/\b5\s*(?:s|sec(?:ondes?)?)\b/.test(protocol))
    return rejected("Sprint 10 s déclaré : ne pas le rebaptiser puissance 5 s.", declaration ?? "Protocole déclaré");
  // Both explicit test-date aliases already exist in the evidence readers.
  // Never pick one of contradictory declarations or grant a date to a carried field.
  if(testDate.conflict)
    return rejected("Dates de test déclarées contradictoires ou malformées : provenance à vérifier.", "Date contradictoire");
  if (!date) return rejected("Date du test absente ou illisible.", "Date inconnue");
  if (date > today) return rejected("Date du test dans le futur.", `Daté du ${frDay(date)}`);
  // Only a direct, dated Day for this discipline can support an implicit field provenance.
  // A consolidated dossier or a carried field does not prove which protocol produced it.
  const own = (map: Record<string, string> | undefined, key: string) => map && Object.prototype.hasOwnProperty.call(map, key) ? map[key] : undefined;
  const directDay = (src: string | null | undefined) => src && src !== "testing_week_consolidated" ? own(TEST_DAY[sport], src) : undefined;
  const day = declared ? directDay(declared) : date === snapshotDate ? directDay(s.source) : undefined;
  let provenance: string, unknownSource = false, derived = false;
  if (declared && own(DERIVED, declared) && own(DERIVED_FIELD, declared) === field) { provenance = `Valeur ${DERIVED[declared]}`; derived = true; }
  else if (declared && own(VERIFIED[field], declared)) provenance = `Provenance déclarée : ${VERIFIED[field][declared]}`;
  else if (sport === "bike" && expected) {
    // Bike Day can store estimated road watts and Nolio records with only the dossier date.
    // Its source label is NOT evidence that a specific power window is a maximal measurement.
    const explicitSource = declared && ["bike_track_day", "nolio", "manual", "lab", "power_meter"].includes(declared);
    if (explicitSource && meta.measurement === "power" && meta.estimate === false && meta.maximal === true
      && testDate.date!=null && durations.length > 0) {
      provenance = `Provenance déclarée : ${declaration} · puissance mesurée, effort maximal déclaré (${expected} s)`;
    } else {
      provenance = `Provenance non vérifiée (${declaration ?? day ?? "saisie"} : puissance mesurée, maximalité, durée et date propre à confirmer)`;
      unknownSource = true;
    }
  }
  else if (day && EFFORT_SECONDS[field] && day !== "Tri Day") provenance = `${day} du bilan`;
  else { provenance = `Provenance non vérifiée (${declaration ?? "saisie sans protocole déclaré"})`; unknownSource = true; }
  // A legacy bike record may have been imported on another day. Retain the dossier
  // date for display only, never silently make it the test date of the stored power.
  const unknownBikeDate = sport === "bike" && !!expected && testDate.date==null;
  return { value: raw, unknownSource, derived, entry: { ...base, date: unknownBikeDate ? null : date,
    display, verdict: "utilisee", provenance: `${provenance} · ${unknownBikeDate ? "bilan du " : ""}${frDay(date)}`, reason: null } };
}

/**
 * A threshold-origin selection only states a method. For an admissible technical
 * bike replay verify the underlying calculation; keep old watts visible if the
 * raw test was not stored. No writes or automatic backfill.
 */
function checkBikeFtp(s: NativeSnapshot, ftp: Admitted, today: string): Admitted {
  if (ftp.value == null) return ftp;
  const raw = obj(s.field_sources).ftp;
  const meta = obj(raw);
  const source = (typeof raw === "string" ? raw : typeof meta.source === "string" ? meta.source : "").trim().toLowerCase();
  if (!["cp_test","test_20min","lab"].includes(source)) return ftp;
  const unverified = (reason: string, date: string|null = null): Admitted => ({
    ...ftp, unknownSource:true,
    entry:{...ftp.entry, date, provenance: `Provenance non vérifiée (${source}) · FTP enregistrée`,reason},
  });
  const explicitDate = readEvidenceDate(meta).date;
  const watts = ftp.value;
  if (source==="cp_test") {
    const m=parseStoredCriticalMetrics(s.critical_metrics).cycling;
    if(!m) return unverified("FTP déclarée issue de CP : ajustement et efforts bruts non documentés dans ce bilan.",explicitDate);
    const {limits,fit}=reviewCriticalFit(m,today,"bike");
    const date=validTestDate(m.latestEffortDate)?m.latestEffortDate:null;
    if(m.status!=="confirmed" || !fit || limits.length)
      return unverified("FTP issue de CP non admissible : "+[...(m.status!=="confirmed"?["ajustement non confirmé"]:[]),...limits].join(" ; "),date);
    if(explicitDate && explicitDate!==date)
      return unverified("FTP : date déclarée différente du dernier effort de l’ajustement CP.",date);
    // BikeTrackDayPage stores Math.round(CP / THRESHOLD_TO_CRITICAL.bike).
    if(Math.round(fit.critical/THRESHOLD_TO_CRITICAL.bike)!==watts)
      return unverified("FTP enregistrée différente de la convention CP × 0,965 du Bike Day ; aucun remplacement.",date);
    return {...ftp,entry:{...ftp.entry,date,calculated:true,calculationSource:{kind:"cp_fit",date:date!,display:`${fr2(fit.critical)} W (CP)`},reason:null,
      provenance:`Provenance déclarée : FTP calculée (CP × 0,965), ajustement confirmé et rejoué · ${frDay(date!)}`}};
  }
  if(source==="test_20min") {
    // Optional raw evidence in the existing field_sources JSON, not populated
    // by older records. Proposed capture contract, not an inferred P20.
    const durations=[meta.durationSec,meta.duration_s].filter(v=>v!=null);
    if(!explicitDate || !durations.length || durations.some(v=>v!==1200) || meta.measurement!=="power" || meta.maximal!==true ||
      meta.estimate!==false || !finite(meta.testPowerW) || meta.testPowerW<=0)
      return unverified("FTP déclarée issue de 20 min : puissance brute, date, durée 1200 s et maximalité à documenter.",explicitDate);
    // Native Bike Day convention; rounding matches snapshot persistence.
    if(Math.round(meta.testPowerW*0.95)!==watts)
      return unverified("FTP enregistrée différente de la convention 20 min × 0,95 ; aucun remplacement.",explicitDate);
    return {...ftp,entry:{...ftp.entry,date:explicitDate,calculated:true,calculationSource:{kind:"bike_20min",date:explicitDate,display:`${meta.testPowerW} W / 20 min`},reason:null,
      provenance:`Provenance déclarée : FTP calculée (20 min × 0,95), test de ${meta.testPowerW} W · ${frDay(explicitDate)}`}};
  }
  if(!explicitDate || typeof meta.protocol!=="string" || !meta.protocol.trim() || meta.measurement!=="power" || meta.estimate!==false)
    return unverified("FTP de laboratoire déclarée : date, protocole et nature de la mesure non documentés.",explicitDate);
  return ftp;
}

const NO_COMPARISON = (line: string): Comparison => ({ relation: "non_evalue", relationLabel: "Non évalué", line, ranges: [] });

/** Clés d'objectif directes des deux repères historiques : aucune interpolation, aucun transfert vélo → course. */
const DIRECT: Record<"bike" | "run", Record<string, string>> = {
  run: { "5K": "5k", "10km": "10k", Semi: "semi", Marathon: "marathon" },
  bike: { Sprint: "sprint", Olympic: "olympic", "703": "703", IM: "im" },
};

/** Comparaison arithmétique par intervalle aux deux repères historiques (non calibrés). */
export function compareToHistoricalReferences(sport: "bike" | "run", value: number, envelope: { low: number; high: number }, ctx: NativeContext): Comparison {
  const goal = ctx.goal?.trim();
  if (!goal) return NO_COMPARISON("Objectif non renseigné : aucune comparaison aux repères.");
  const scope=resolveGoalFitContext(ctx);
  if(scope.reason || !scope.key || !scope.ambition) return NO_COMPARISON(scope.reason ?? "Contexte non évalué.");
  const legacy = readHistoricalAmbitionVlamax(scope.key, scope.ambition);
  if (!legacy) return NO_COMPARISON("Objectif non reconnu ou ambition hors des quatre niveaux directs (finisher, age group, compétiteur, élite) : aucun repère n'est interpolé.");
  const canonicalKey = DIRECT[sport][legacy.key];
  if (!canonicalKey) {
    return NO_COMPARISON(sport === "run"
      ? "Repères directs en course : 5 km, 10 km, semi, marathon seulement. Aucun repère vélo de triathlon n'est transféré à la course."
      : "Repères directs à vélo : sprint, olympique, 70.3, Ironman seulement.");
  }
  const canonical = getVlamaxTarget(canonicalKey, sport);
  const gap = (min: number, max: number) => +(value > max ? value - max : value < min ? value - min : 0).toFixed(2);
  const ranges: ReferenceRange[] = [
    { label: "Repère historique par ambition (ancienne table, non calibré)", min: legacy.min, max: legacy.max, gap: gap(legacy.min, legacy.max) },
    { label: "Repère canonique par objectif (non calibré)", min: canonical.min, max: canonical.max, gap: gap(canonical.min, canonical.max) },
  ];
  const all = (test: (r: ReferenceRange) => boolean) => ranges.every(test);
  let relation: Relation, line: string;
  if (all((r) => envelope.low > r.max)) { relation = "au_dessus"; line = "Enveloppe entièrement au-dessus des deux repères : piste directionnelle expérimentale, à confirmer."; }
  else if (all((r) => envelope.high < r.min)) { relation = "en_dessous"; line = "Enveloppe entièrement en dessous des deux repères : piste directionnelle expérimentale, à confirmer."; }
  else if (all((r) => envelope.low >= r.min && envelope.high <= r.max)) { relation = "dans"; line = "Enveloppe à l'intérieur des deux repères : aucune piste ouverte. Ce n'est pas une compatibilité validée avec l'objectif ou l'ambition."; }
  else { relation = "indetermine"; line = "L'enveloppe franchit une borne ou les deux repères divergent : position indéterminée."; }
  const LABEL: Record<Relation, string> = { au_dessus: "Au-dessus des deux repères", en_dessous: "En dessous des deux repères", dans: "Dans les deux repères", indetermine: "Position indéterminée", non_evalue: "Non évalué" };
  return { relation, relationLabel: LABEL[relation], line, ranges };
}

function base(sport: NativeSport, status: NativeStatus, reasons: string[], entries: NativeEntry[] = [], lactateReference: string | null = null): NativeGIndex {
  return { sport, status, statusLabel: NATIVE_STATUS_LABEL[status], value: null, envelope: null, envelopeNote: "Aucune enveloppe : rien n'a été calculé.",
    scale: null, formula: null, entries, reasons, nativeWarnings: [], lactateReference, comparison: NO_COMPARISON("Aucune comparaison sans sortie native interprétable.") };
}

function datesIssue(entries: NativeEntry[], today: string): string[] {
  const dates = entries.filter((e) => e.verdict === "utilisee" && e.date).map((e) => e.date as string).sort();
  if (!dates.length) return [];
  const out: string[] = [];
  if (days(today, dates[0]) > CRITICAL_POLICY.maxAgeDays) out.push(`Entrée datant de plus de ${CRITICAL_POLICY.maxAgeDays} jours (${frDay(dates[0])}).`);
  if (days(dates[dates.length - 1], dates[0]) > CRITICAL_POLICY.maxDateSpanDays) out.push(`Entrées réalisées à plus de ${CRITICAL_POLICY.maxDateSpanDays} jours d'écart.`);
  return out;
}

/** The historical CP quality guard can zero score weights, but does not invalidate
 * a documented raw maximal power independently. Only comparable documented pairs
 * from this same reference dossier are eligible for descriptive division. */
function documentedDatedEntry(x:Admitted):x is Admitted & {value:number;entry:NativeEntry & {date:string}}{
  return x.value!=null&&x.entry.verdict==="utilisee"&&!x.unknownSource&&!x.derived&&validTestDate(x.entry.date);
}
function shortPowerRatios(ftp: Admitted, p30: Admitted, p60: Admitted, today:string):ShortPowerRatio[] {
  if(!documentedDatedEntry(ftp))return [];
  return ([[30,p30],[60,p60]] as const).flatMap(([durationSec,x])=>{
    if(!documentedDatedEntry(x)||x.value<=ftp.value||datesIssue([ftp.entry,x.entry],today).length)return [];
    return [{durationSec,watts:x.value,ftpWatts:ftp.value,pct:Math.round(1000*x.value/ftp.value)/10,date:x.entry.date,ftpDate:ftp.entry.date}];
  });
}
export function shortPowerRatioLines(g:NativeGIndex):string[]{
  return (g.shortPowerRatios??[]).map(r=>`Puissance ${r.durationSec} s / FTP : ${r.pct.toLocaleString("fr-FR",{maximumFractionDigits:1})} % (${r.watts} W / ${r.ftpWatts} W ; effort du ${frDay(r.date)}, seuil du ${frDay(r.ftpDate)}). Rapport mécanique descriptif, ni G-Index ni catégorie glycolytique.`);
}

/** A 15 s mean velocity is NOT maximal sprint velocity or ASR. The
 * division by independently documented field VMA is only a mechanical ratio.
 * It remains separate from the CAP formula even when that formula is blocked. */
function sprintMeanRatio(sprint:Admitted,vma:Admitted,today:string):SprintMeanRatio|undefined{
  if(!documentedDatedEntry(sprint)||!documentedDatedEntry(vma)||datesIssue([sprint.entry,vma.entry],today).length)return undefined;
  const meanKmh=sprint.value*3.6/15;
  if(meanKmh<=vma.value)return undefined; // an allegedly maximal 15 s mean that does not exceed VMA is not comparable
  return {distanceM:sprint.value,meanKmh,vmaKmh:vma.value,pct:Math.round(1000*meanKmh/vma.value)/10,sprintDate:sprint.entry.date,vmaDate:vma.entry.date};
}
export function sprintMeanRatioLine(g:NativeGIndex):string|null{
  const r=g.sprintMeanRatio;
  if(!r)return null;
  const fmt=(n:number)=>n.toLocaleString("fr-FR",{maximumFractionDigits:2});
  return `Vitesse moyenne sur 15 s / VMA : ${fmt(r.pct)} % (${fmt(r.meanKmh)} km/h sur ${fmt(r.distanceM)} m ; VMA ${fmt(r.vmaKmh)} km/h ; sprint du ${frDay(r.sprintDate)}, VMA du ${frDay(r.vmaDate)}). Rapport mécanique descriptif, ni vitesse maximale de sprint, ni ASR, ni G-Index.`;
}
function downstream(sport: "bike" | "run", s: NativeSnapshot, fields: Record<string, number | null>, today: string) {
  // Même estimateur aval que TFCL 2.1, sur une copie réduite aux entrées retenues : ni tests, ni historique,
  // ni objectif, ni mesure lactate (qui reste une référence séparée).
  return computeVLamaxEffectif({
    athleteId: "beta", asOf: today, objectif: "", tests: [], sportOverride: sport === "bike" ? "velo" : "cap",
    snapshots: [{ id: "beta", athlete_id: "beta", date: isoDay(s.date) ?? today, source: s.source ?? null, ...fields }],
  });
}

function union(a: { low: number; high: number } | null, b: { low: number; high: number } | null) {
  if (!a) return b; if (!b) return a;
  return { low: Math.min(a.low, b.low), high: Math.max(a.high, b.high) };
}

/**
 * Historical Score G changes weights discontinuously at rfm > .85. Check
 * the adjacent watt on the actual stored scale only when that exact branch
 * changes. No generic uncertainty margin or physiological threshold is
 * introduced. Keep the native recorded output and envelope untouched.
 */
function probeBikeTierBoundary(input:{ftp:number;map5min_w:number;p30s_w:number;p60s_w:number;pmax_5s:number},output:number):NonNullable<NativeGIndex["tierBoundaryProbe"]>{
  const hybrid=(ftp:number,p5:number)=>ftp/p5>0.85; // exact existing computeScoreG tier rule
  const side=hybrid(input.ftp,input.map5min_w);
  const probes:NonNullable<NativeGIndex["tierBoundaryProbe"]>=[];
  for(const field of ["map5min_w","ftp"] as const){
    const recordedW=input[field];
    for(const delta of [-1,1]){
      const adjacentW=recordedW+delta;
      const neighbor={...input,[field]:adjacentW};
      if(!(neighbor.ftp>0&&neighbor.map5min_w>neighbor.ftp&&neighbor.p60s_w>=neighbor.map5min_w)||
        hybrid(neighbor.ftp,neighbor.map5min_w)===side)continue;
      const alternative=computeVLamaxBikeV2Enhanced(neighbor);
      const next=alternative.formula==="insufficient"||!(alternative.value>0)?null:alternative.value;
      if(next!==output)probes.push({field,recordedW,adjacentW,recordedOutput:output,adjacentOutput:next});
    }
  }
  return probes;
}
function tierProbeNote(probes:NonNullable<NativeGIndex["tierBoundaryProbe"]>):string{
  return "Garde-fou de recherche vélo : la pondération historique change brusquement au passage de FTP / puissance 5 min = 85 %."+
    probes.map(p=>` Test numérique (non mesuré) : ${p.field==="ftp"?"FTP":"puissance 5 min"} ${p.recordedW} → ${p.adjacentW} W, sortie ${fr2(p.recordedOutput)} → ${p.adjacentOutput==null?"indéterminée":fr2(p.adjacentOutput)}.`).join("")+
    " Aucune comparaison directionnelle ni conclusion glycolytique sur ce bilan ; les puissances documentées restent distinctes.";
}

function bike(s: NativeSnapshot, ctx: NativeContext, today: string): NativeGIndex {
  const lactate = finite(s.vlamax) && s.vlamax > 0 && hasBikeVlamaxMeasurementEvidence(s)
    ? `Mesure lactate déclarée à vélo : ${fr2(s.vlamax)} mmol/L/s — référence séparée, non utilisée par le lecteur natif.` : null;
  const a = {
    ftp: checkBikeFtp(s, admit(s, "bike", "ftp", "FTP", "W", today), today),
    p30: admit(s, "bike", "p30s_w", "Puissance 30 s", "W", today),
    p60: admit(s, "bike", "p60s_w", "Puissance 60 s", "W", today),
    p5: admit(s, "bike", "map5min_w", "Puissance 5 min (n'est pas une PMA mesurée)", "W", today),
    pmax: admit(s, "bike", "pmax_5s", "Puissance 5 s", "W", today),
  };
  const all = [a.ftp, a.p30, a.p60, a.p5, a.pmax];
  const entries = all.map((x) => x.entry);
  if (a.ftp.value == null) return base("bike", "indetermine", ["FTP absente ou écartée : l'estimateur natif ne peut pas être rejoué."], entries, lactate);
  // Cohérence de la courbe : 5 s ≥ 30 s ≥ 60 s ≥ 5 min > FTP, sur les seules entrées présentes.
  const chain = [a.pmax, a.p30, a.p60, a.p5].filter((x) => x.value != null);
  const powerConflicts:PowerConflict[]=[];
  for (let i = 0; i + 1 < chain.length; i++) {
    if ((chain[i].value as number) < (chain[i + 1].value as number)) {
      powerConflicts.push({kind:"power_order",fields:[chain[i].entry.field,chain[i+1].entry.field],detail:`Entrées incohérentes : ${chain[i].entry.label} (${chain[i].entry.display}) inférieure à ${chain[i + 1].entry.label} (${chain[i + 1].entry.display}).`});
    }
  }
  // Keep the native rule, but retain ALL conflicts. A 30/60 s ordering issue
  // is not by itself a conflict with independently documented FTP and mass.
  for(const x of [...chain].reverse())if((x.value as number)<=a.ftp.value)
    powerConflicts.push({kind:"threshold_order",fields:[x.entry.field,"ftp"],detail:`Entrées incohérentes : ${x.entry.label} (${x.entry.display}) n'est pas supérieure à la FTP (${a.ftp.entry.display}).`});
  if(powerConflicts.length)return {...base("bike","indetermine",powerConflicts.map(c=>c.detail),entries,lactate),powerConflicts};
  // Capture before the native CP guard can mutate the entry verdicts.
  const shortPower=shortPowerRatios(a.ftp,a.p30,a.p60,today);
  if (a.p30.value == null || a.p5.value == null) {
    return {...base("bike", "indetermine", ["Puissance 30 s ou puissance 5 min absente ou écartée : pas de rejeu sur des entrées insuffisantes."], entries, lactate),shortPowerRatios:shortPower};
  }
  const res = computeVLamaxBikeV2Enhanced({ ftp: a.ftp.value, p30s_w: a.p30.value, p60s_w: a.p60.value, map5min_w: a.p5.value, pmax_5s: a.pmax.value });
  if (res.formula === "insufficient" || !(res.value > 0)) {
    return { ...base("bike", "indetermine", ["Entrées insuffisantes pour l'estimateur natif (il faut la FTP et au moins deux puissances parmi 5 s, 30 s, 60 s, 5 min)."], entries, lactate), nativeWarnings: res.warnings,shortPowerRatios:shortPower };
  }
  const reasons: string[] = [];
  const drop = (x: Admitted, reason: string) => { x.entry.sourceBeforeNativeGuard={reason:x.entry.reason}; x.entry.verdict = "ecartee_natif"; x.entry.reason = reason; reasons.push(`${x.entry.label} : ${reason}`); };
  if (a.pmax.value != null && res.warnings.some((w) => w.startsWith("Pmax_5s ignorée"))) drop(a.pmax, "écartée par l'estimateur natif (rapport à la FTP hors de sa plage admise).");
  if (a.p5.value != null && res.warnings.some((w) => w.startsWith("MAP5min ignorée"))) drop(a.p5, "écartée par l'estimateur natif (rapport à la FTP hors de sa plage admise).");
  const cpQuality = res.components?.cpResult?.dataQuality ?? null;
  // The legacy model fits 30/60/300 s, not the independent critical-effort protocol.
  // A null fit previously fell through as if it were of good quality.
  if(cpQuality===null)reasons.push("L’ajustement CP historique n’a retourné aucun résultat : qualité du fit non établie, comparaison suspendue.");
  if(cpQuality===null||cpQuality==="implausible"||cpQuality==="suspect"){
    reasons.push(`Ajustement CP historique : les puissances 30 et 60 s sont hors du protocole critique TFCL (${CRITICAL_POLICY.minSec}–${CRITICAL_POLICY.maxSec} s). Le blocage du modèle ne suffit pas à invalider un effort court dont la provenance est documentée ; aucune substitution dans le G-Index.`);
    const archived=parseStoredCriticalMetrics(s.critical_metrics).cycling;
    if(archived?.status==="confirmed"){
      const review=reviewCriticalFit(archived,today,"bike");
      if(review.fit&&!review.limits.length)
        reasons.push(`Ajustement CP du bilan confirmé et rejoué séparément (dernier effort du ${frDay(archived.latestEffortDate)}). Ce fit ne remplace pas celui utilisé dans l’estimateur historique du G-Index.`);
    }
  }
  if (cpQuality === "implausible") {
    for (const x of [a.p30, a.p60]) if (x.value != null) drop(x, "poids ramené à zéro par l'estimateur natif (puissance critique jugée implausible).");
  } else if (cpQuality === "suspect") {
    reasons.push("Puissance critique jugée « à vérifier » par l'estimateur natif : le poids des puissances 30 s et 60 s y est réduit de moitié.");
  }
  const dropped = all.some((x) => x.entry.verdict === "ecartee_natif");
  const fallback = res.components?.fusion_method === "pmax_fallback" || res.formula === "tfcl_v1_fallback";
  if (fallback) reasons.push("L'estimateur natif a basculé sur sa formule de repli (5 s / FTP seule).");
  const unknown = all.filter((x) => x.entry.verdict === "utilisee" && x.unknownSource);
  if (unknown.length) reasons.push(`Provenance non vérifiée : ${unknown.map((x) => x.entry.label).join(", ")}.`, ...unknown.flatMap(x => x.entry.reason ? [x.entry.reason] : []));
  const dateNotes = datesIssue(entries, today);
  reasons.push(...dateNotes);
  const used = (x: Admitted) => x.entry.verdict === "utilisee";
  let status: NativeStatus;
  const rejected = all.filter((x) => x.entry.verdict === "ecartee");
  if (rejected.length) reasons.push(`Entrées déclarées, écartées avant calcul : ${rejected.map((x) => x.entry.label).join(", ")}.`);
  if (fallback || dropped || rejected.length || unknown.length || dateNotes.length || cpQuality===null) status = "technique";
  else if (used(a.p30) && used(a.p60) && used(a.p5) && used(a.pmax)) {
    // The existing estimator has already flagged CP quality; keep its arithmetic, not a directional classification.
    status = cpQuality === "suspect" ? "technique" : "rejeu_strict";
    if (cpQuality === "suspect") reasons.push("Comparaison suspendue : puissance critique à vérifier selon le diagnostic natif.");
  }
  else if ((a.p60.entry.verdict === "absente" || a.pmax.entry.verdict === "absente") && used(a.p30) && used(a.p5)) {
    status = "exploratoire";
    // Changing the components changes their effective fusion weights, even for the same athlete.
    // Preserve the estimate without interpreting differently covered observations as one comparable scale.
    if (a.p60.entry.verdict === "absente") reasons.push("Puissance 60 s absente du bilan : couverture partielle. Aucune catégorie, aucune adéquation et aucun classement n'en sont tirés ; un test de 60 s n'est pas exigé.");
    if (a.pmax.entry.verdict === "absente") reasons.push("Puissance 5 s absente du bilan : couverture partielle. Ne pas substituer une puissance 10 s ni exiger un nouveau test.");
    reasons.push("Les entrées absentes modifient la combinaison native : ne pas comparer cette valeur à un bilan de couverture différente.");
  } else {
    status = "technique";
    reasons.push("Couverture insuffisante pour un rejeu : il manque la puissance 30 s ou la puissance 5 min.");
  }
  const retained = { ftp: a.ftp.value, p30s_w: used(a.p30) || a.p30.entry.verdict === "ecartee_natif" ? a.p30.value : null, p60s_w: a.p60.value, map5min_w: a.p5.value, pmax_5s: a.pmax.value };
  const eff = downstream("bike", s, retained, today);
  const up = { low: res.rangeMin, high: res.rangeMax };
  const down = eff.value != null && eff.range && eff.source === "estimated" ? eff.range : null;
  if (down && Math.abs((eff.value as number) - res.value) > 0.005) reasons.push(`L'estimateur aval renvoie ${fr2(eff.value as number)} pour les mêmes entrées (amont ${fr2(res.value)}).`);
  const envelope = union(up, down);
  const g: NativeGIndex = {
    sport: "bike", status, statusLabel: NATIVE_STATUS_LABEL[status], value: res.value, envelope,
    envelopeNote: `Enveloppe heuristique = union de l'intervalle amont (${fr2(up.low)}–${fr2(up.high)})${down ? ` et de l'intervalle aval (${fr2(down.low)}–${fr2(down.high)})` : " ; intervalle aval indisponible"}. Ce n'est pas un intervalle de confiance statistique.`,
    scale: { min: 0.2, max: 1.05 }, formula: `${res.formulaLabel} — ${SCALE_NOTE}. VO₂max, poids, TTE et objectif ne sont pas transmis à l'estimateur.`,
    replayMethod: { formula:res.formula, fusion:res.components?.fusion_method??null, cpQuality, cpDiagnostics:(res.components?.cpResult?.diagnostics??[]).map(d=>d.code).sort(),
      components:(["S_pmax","S30","S60","E","D","W"] as const).filter(k=>res.components?.[k]!=null) },
    entries, reasons, nativeWarnings: res.warnings, shortPowerRatios:shortPower, lactateReference: lactate,
    comparison: NO_COMPARISON(status === "exploratoire" ? "Couverture partielle : aucune comparaison aux repères ni à un bilan de couverture différente, aucune catégorie." : "Sortie technique : aucune comparaison aux repères."),
  };
  if (status === "rejeu_strict" && envelope) {
    // All five values are present after a strict replay; no provenance is
    // assigned to the adjacent numerical counterfactual.
    const probes=probeBikeTierBoundary({ftp:a.ftp.value!,map5min_w:a.p5.value!,p30s_w:a.p30.value!,p60s_w:a.p60.value!,pmax_5s:a.pmax.value!},res.value);
    if(probes.length){
      const note=tierProbeNote(probes);
      g.status="garde_fou";g.statusLabel=NATIVE_STATUS_LABEL.garde_fou;
      g.tierBoundaryProbe=probes;g.reasons.unshift(note);
      g.comparison=NO_COMPARISON("Limite du modèle : bascule discontinue de pondération à 85 % FTP / puissance 5 min, constatée par le test numérique adjacent. Aucun repère directionnel.");
    }else g.comparison = compareToHistoricalReferences("bike", res.value, envelope, ctx);
  }
  return g;
}

/**
 * A Track Day stores specific raw records in critical_metrics, including when
 * merged into a different Day. Check their actual date and native arithmetic;
 * do not infer test provenance from the displayed bilan date or label alone.
 */
function checkRunEntry(s: NativeSnapshot, admitted: Admitted, today: string): Admitted {
  if (admitted.value == null) return admitted;
  const field = admitted.entry.field;
  const raw = obj(s.field_sources)[field], meta = obj(raw);
  const source = (typeof raw === "string" ? raw : typeof meta.source === "string" ? meta.source : "").trim().toLowerCase();
  const records = criticalEnvelope(s.critical_metrics);
  const testDate=readEvidenceDate(meta);
  const sameDate = (date: unknown): date is string => validTestDate(date) && date <= today && (!testDate.declared || testDate.date === date);
  const unknown = (reason: string): Admitted => ({ ...admitted, unknownSource: true, entry: {
    ...admitted.entry, date: field !== "sprint_15s_distance" ? testDate.date : null, provenance: `Provenance non vérifiée (${source || "saisie"}) · valeur enregistrée`, reason,
  } });
  const verified = (date: string, method: string, calculated = false, calculationSource?: NativeEntry["calculationSource"]): Admitted => ({
    ...admitted, unknownSource: false, entry: { ...admitted.entry, date, calculated, ...(calculationSource?{calculationSource}:{}), reason: null, provenance: `Provenance déclarée : ${method} · ${frDay(date)}` },
  });
  const invalidEntry = (reason: string): Admitted => ({ ...admitted, value: null, entry: {
    ...admitted.entry, verdict: "ecartee", date: null, reason,
  } });
  if (field === "pace_threshold_sec_per_km" && source === "track_day_cs") {
    const running = parseStoredCriticalMetrics(s.critical_metrics).running;
    if (!running) return invalidEntry("Seuil dérivé d'une vitesse critique non admissible : ajustement absent.");
    const { limits, fit } = reviewCriticalFit(running,today,"run");
    if (running.status !== "confirmed" || !fit || limits.length || !sameDate(running.latestEffortDate))
      return invalidEntry("Seuil dérivé d'une vitesse critique non admissible : " + [...(running.status !== "confirmed" ? ["ajustement non confirmé"] : []),...limits,...(!sameDate(running.latestEffortDate)?["date de seuil incompatible ou invalide"]:[])].join(" ; "));
    const reference = referencePace({ ...s, field_sources: { pace_threshold_sec_per_km: "track_day_cs" } }, today);
    if (reference == null || Math.round(admitted.value) !== reference)
      return invalidEntry("Allure du bilan différente du seuil dérivé de la vitesse critique actuelle ou référence non admissible.");
    return verified(running.latestEffortDate, "allure calculée à partir de la vitesse critique, ajustement confirmé et rejoué", true,{kind:"cs_fit",date:running.latestEffortDate,display:`${fr2(fit.critical)} m/s (VC)`});
  }
  // Newly recorded efforts have their own exact raw value and date. The date
  // of a separate Day (or an unrelated later archive) cannot qualify them.
  if (typeof meta.captureProtocol === "string" && meta.captureProtocol.startsWith("tfcl-track-distance-")) {
    const duration = field === "sprint_15s_distance" ? 15 : field === "vma" ? 360 : 1200;
    if (!matchesTrackDistance(meta, admitted.value, duration, today))
      return invalidEntry("Capture Track Day : valeur, durée ou date réelle non concordante.");
    const date = testDate.date!;
    if (!reviewedTrackDistance(meta, admitted.value, duration, today)) {
      const isRecord = duration === 15 && source === "nolio" && meta.measurement === "speed" &&
        finite(meta.recordSpeedMps) && meta.recordSpeedMps > 0 && Math.round(meta.recordSpeedMps * 15 * 10) / 10 === admitted.value &&
        typeof meta.recordOrigin === "string";
      if (isRecord) return { ...unknown("Record Nolio : vitesse moyenne convertie en distance ; mesure directe et maximalité non documentées."), entry: {
        ...admitted.entry, date, provenance: "Record Nolio · distance convertie", reason: "Mesure directe et maximalité non documentées.",
      } };
      return { ...unknown("Distance enregistrée ; protocole maximal mesuré non confirmé."), entry: {
        ...admitted.entry, date, provenance: "Distance déclarée · non vérifiée", reason: "Protocole maximal mesuré non confirmé.",
      } };
    }
    if (duration === 15) return verified(date, "distance sur 15 s lancé et maximalité déclarées");
    if (duration === 360) return verified(date, "VMA de terrain calculée sur la distance déclarée en 6 min (m ÷ 100)", true,
      {kind:"track_6min",date,display:`${meta.distanceM} m / 6 min`});
    return verified(date, "allure calculée sur la distance déclarée en 20 min ; pas de seuil lactate mesuré", true,
      {kind:"track_20min",date,display:`${meta.distanceM} m / 20 min`});
  }
  // Prefer evidence for the declared method. The native timed Track Day
  // persists both raw distances in metres; the 20-min speed is not MLSS.
  const timed = obj(records.trackVma), sprint = obj(records.trackSprints);
  const ownDate = (row:Record<string,unknown>,field:string) => Object.prototype.hasOwnProperty.call(row,field)?row[field]:row.date;
  const sixDate=ownDate(timed,"metres6Date"), twentyDate=ownDate(timed,"metres20Date"), sprintEffortDate=ownDate(sprint,"flying15Date");
  if (field === "vma" && source === "estimated_1500") {
    // Shared input to the critical fit, never an independent VMA test.
    return { ...admitted, entry: {...admitted.entry,date:testDate.date} };
  }
  if (field === "vma" && source === "vma_test" && timed.protocol === "6min_20min" &&
      sameDate(sixDate) && finite(timed.metres6) && timed.metres6 > 0 && timed.metres6/100 === admitted.value)
    return verified(sixDate, "VMA de terrain calculée sur la distance déclarée en 6 min (m ÷ 100)",true,{kind:"track_6min",date:sixDate,display:`${timed.metres6} m / 6 min`});
  if (field === "pace_threshold_sec_per_km" && source === "test_20min" && timed.protocol === "6min_20min" &&
      sameDate(twentyDate) && finite(timed.metres20) && timed.metres20 > 0 && Math.round(3600/(timed.metres20*0.003)) === admitted.value)
    return verified(twentyDate, "allure calculée sur la distance déclarée en 20 min ; pas de seuil lactate mesuré",true,{kind:"track_20min",date:twentyDate,display:`${timed.metres20} m / 20 min`});
  // Track Day can prefill the 15-s distance from a Nolio record; the saved
  // archive contains the selected Day date, not necessarily the actual record
  // date or an independently confirmed maximal effort. Never promote it alone.
  const sprintArchiveMatches = finite(sprint.flying15Metres) && sprint.flying15Metres === admitted.value;
  // Additional explicitly documented observations may be independently
  // declared, but a legacy laboratory / test label alone does not establish a measurement.
  const explicitDate = sameDate(testDate.date) ? testDate.date : null;
  const protocol = typeof meta.protocol === "string" && meta.protocol.trim();
  if (explicitDate && protocol && meta.estimate === false) {
    if (source === "lab" && (field === "vma" || field === "pace_threshold_sec_per_km") && meta.measurement === "speed")
      return verified(explicitDate, "protocole de laboratoire déclaré, mesure de vitesse");
    if (field === "vma" && source === "vma_test" && meta.measurement === "speed" && meta.maximal === true &&
        timed.protocol !== "6min_20min") return verified(explicitDate, "test VMA indépendant, protocole et maximalité déclarés");
    if (field === "sprint_15s_distance" && ["track_day","manual","nolio","lab"].includes(source) &&
        meta.measurement === "distance" && meta.maximal === true &&
        (meta.durationSec === 15 || meta.duration_s === 15) &&
        (source !== "track_day" || !Object.keys(sprint).length || (sprintArchiveMatches && sameDate(sprintEffortDate))))
      return verified(explicitDate,"distance sur 15 s et maximalité déclarées");
  }
  return unknown(field === "sprint_15s_distance"
    ? sprintArchiveMatches
      ? "Distance 15 s enregistrée dans le Track Day : import Nolio possible ; date réelle de l'effort, mesure et maximalité à documenter."
      : "Distance 15 s : protocole maximal et provenance documentée manquants ou archive divergente."
    : field === "vma" ? "VMA : test indépendant daté et concordant non documenté."
    : "Allure seuil : test daté et concordant non documenté.");
}

function run(s: NativeSnapshot, today: string): NativeGIndex {
  const lactate = finite(s.vlamax_run) && s.vlamax_run > 0 && hasRunVlamaxMeasurementEvidence(s)
    ? `Mesure lactate déclarée en course : ${fr2(s.vlamax_run)} mmol/L/s — référence séparée, non utilisée par le lecteur natif.` : null;
  const a = {
    sprint: checkRunEntry(s, admit(s, "run", "sprint_15s_distance", "Sprint 15 s (distance)", "m", today),today),
    vma: checkRunEntry(s, admit(s, "run", "vma", "VMA", "km/h", today),today),
    pace: checkRunEntry(s, admit(s, "run", "pace_threshold_sec_per_km", "Allure soutenue (seuil)", "s/km", today),today),
  };
  const all = [a.sprint, a.vma, a.pace];
  const entries = all.map((x) => x.entry);
  const sprintRatio=sprintMeanRatio(a.sprint,a.vma,today);
  const missing = all.filter((x) => x.value == null);
  if (missing.length) return {...base("run", "indetermine", [`Entrée absente ou écartée : ${missing.map((x) => x.entry.label + (x.entry.reason ? " (" + x.entry.reason + ")" : "")).join(", ")}. Le lecteur natif course exige le sprint 15 s, la VMA et l'allure soutenue du même bilan.`], entries, lactate),sprintMeanRatio:sprintRatio};
  const thresholdKmh = 3600 / (a.pace.value as number);
  if (thresholdKmh > (a.vma.value as number)) {
    return base("run", "indetermine", [`Entrées incohérentes : l'allure soutenue (${thresholdKmh.toFixed(1)} km/h) dépasse la VMA (${a.vma.entry.display}).`], entries, lactate);
  }
  const est = estimateVLamaxCap({ vma: a.vma.value, paceThresholdSecPerKm: a.pace.value, sprint15sDistance: a.sprint.value });
  if (est.method === "insufficient" || !(est.value > 0)) return base("run", "indetermine", ["L'estimateur natif course n'a rien renvoyé pour ces entrées."], entries, lactate);
  const eff = downstream("run", s, { vma: a.vma.value, pace_threshold_sec_per_km: a.pace.value, sprint_15s_distance: a.sprint.value }, today);
  const down = eff.value != null && eff.range && eff.source === "estimated" ? eff.range : null;
  const reasons = [
    "Garde-fou de recherche : la contribution du sprint s'inverse artificiellement au passage de 139,99 m à 140 m dans l'estimateur ; la sortie n'est pas admise comme catégorie ni comme limiteur.",
    "Le rapport allure soutenue / VMA entre aussi dans la fraction d'utilisation : information redondante, non comptée deux fois.",
  ];
  const derived = all.filter((x) => x.derived);
  if (derived.length) reasons.push(`Entrée dérivée d'un autre test : ${derived.map((x) => `${x.entry.label} (${x.entry.provenance})`).join(", ")}.`);
  const unknown = all.filter((x) => x.unknownSource);
  if (unknown.length) reasons.push(`Provenance non vérifiée : ${unknown.map((x) => x.entry.label).join(", ")}.`, ...unknown.flatMap(x => x.entry.reason ? [x.entry.reason] : []));
  reasons.push(...datesIssue(entries, today));
  if (down && Math.abs((eff.value as number) - est.value) > 0.005) reasons.push(`L'estimateur aval renvoie ${fr2(eff.value as number)} pour les mêmes entrées (amont ${fr2(est.value)}).`);
  return {
    sport: "run", status: "garde_fou", statusLabel: NATIVE_STATUS_LABEL.garde_fou, value: est.value, envelope: down,
    envelopeNote: down ? `Enveloppe heuristique = intervalle aval seul (${fr2(down.low)}–${fr2(down.high)}) : l'estimateur amont de course ne fournit pas d'intervalle. Ce n'est pas un intervalle de confiance statistique.`
      : "Aucun intervalle natif disponible pour ces entrées.",
    scale: { min: 0.2, max: 0.9 }, formula: `Estimateur course (${est.sources.join(" + ")}) — ${SCALE_NOTE}. TTE, économie de course, puissance et vélo ne sont pas transmis.`,
    entries, reasons, nativeWarnings: est.details ? [est.details] : [], sprintMeanRatio:sprintRatio, lactateReference: lactate,
    comparison: NO_COMPARISON("Garde-fou de recherche : aucune comparaison aux repères, aucune priorité n'est tirée de cette sortie."),
  };
}

/** Lecture native du bilan pour une discipline. Le bilan reçu n'est jamais modifié. */
export function readNativeGIndex(snapshot: NativeSnapshot | null, sport: NativeSport, ctx: NativeContext = {}): NativeGIndex {
  if (sport === "swim") return base("swim", "non_applicable", ["Le G-Index n'est pas défini pour la natation."]);
  if (!snapshot) return base(sport, "indetermine", ["Aucun bilan enregistré."]);
  const today = isoDay(ctx.today) ?? new Date().toISOString().slice(0, 10);
  const native = sport === "bike" ? bike(snapshot, ctx, today) : run(snapshot, today);
  return {...native, mechanicalProfile:buildMechanicalProfile(snapshot,sport,native.entries.map(e=>sourceEntry(e)!),native.powerConflicts??[],resolveGoalFitContext(ctx).key,today,CRITICAL_POLICY)};
}

export const nativeDisplay = (g: NativeGIndex) => (g.value == null ? (g.status === "non_applicable" ? "—" : "Indéterminé") : fr2(g.value));
export const envelopeDisplay = (g: NativeGIndex) => (g.envelope ? `${fr2(g.envelope.low)}–${fr2(g.envelope.high)}` : "—");
