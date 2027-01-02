/**
 * Lecture bêta du dossier réel : projection pure du bilan de référence déjà choisi par l'écran stable.
 * Elle ne lit aucune autre source, ne modifie pas l'objet reçu, n'enregistre rien et ne produit aucune
 * entrée pour le diagnostic, les plans, le Brief ou Nolio. Voir AGENTS.md du dossier.
 */
import { parseStoredCriticalMetrics, criticalForSessions, criticalEnvelope } from "@/lib/criticalMetrics";
import { CRITICAL_POLICY } from "@/lib/criticalEfforts";
import { dateLimits, reviewCriticalFit, readEvidenceDate } from "./criticalFitReview";
import { MANUAL_TTE_CAPTURE,reviewManualTte,validTestDate } from "@/lib/testMeasurementReview";
import { TTE_THRESHOLD_TOLERANCE } from "@/lib/snapshotTestDays";
import { readRunningCriticalSpeed } from "@/lib/criticalSpeedVma";
import { existingTteReference, resolveGoalFitContext } from "./goalFitContext";
import { known, type BetaInput, type ObsInput } from "./crossReading";
import { readNativeGIndex, sourceEntry, type NativeSnapshot } from "./nativeGIndex";

/** Champs du bilan lus par la bêta (sous-ensemble de la ligne `snapshots`). */
export interface DossierSnapshot extends NativeSnapshot {
  id?: string;
  athlete_id?: string;
  vo2max?: number | null;
  /** Same-distance declared records already carried by the selected snapshot. */
  time_5k_sec?: number | null; time_5k_date?: string | null;
  time_10k_sec?: number | null; time_10k_date?: string | null;
  time_half_sec?: number | null; time_half_date?: string | null;
  time_marathon_sec?: number | null; time_marathon_date?: string | null;
  css?: number | null;
  run_economy_score?: number | null;
  /** In-memory provenance marker from useCloudData; not proof of a measurement. */
  run_economy_score_source?: string | null;
  run_pace_ref_sec_per_km?: number | null;
  run_hr_ref_bpm?: number | null;
  run_duration_min?: number | null;
  fc_max?: number | null;
  weight_kg?: number | null;
  tte_observed_min?: number | null;
  tte_observed_min_run?: number | null;
  run_hr_drift_pct?: number | null;
  critical_metrics?: unknown;
}

export type DossierSport = "bike" | "run" | "swim";

/** Disciplines lues pour l'objectif ; un objectif non reconnu affiche les deux, sans rien supposer. */
export function sportsForGoal(goal: string | null | undefined): DossierSport[] {
  const g = (goal ?? "").toLowerCase();
  if (/natation|swim|\bnage\b/.test(g)) return ["swim"];
  if (/ironman|\bim\b|70[.,]?3|triathl|sprint|olymp|lcw/.test(g)) return ["bike", "run"];
  if (/v[ée]lo|cycl|bike|fondo/.test(g)) return ["bike"];
  if (/marathon|semi|\b\d+ ?k(m)?\b|trail|course|run/.test(g)) return ["run"];
  return ["bike", "run"];
}

const num = (v: unknown): number | null => (known(v as number) ? (v as number) : null);
const round1 = (v: number) => Math.round(v * 10) / 10;
const dayLabel = (iso?: string | null) => validTestDate(iso) ? iso.split("-").reverse().join("/") : null;
const object = (v: unknown): Record<string, unknown> => v && typeof v === "object" && !Array.isArray(v) ? v as Record<string, unknown> : {};
const fieldMeta = (s: DossierSnapshot, field: string) => object(object(s.field_sources)[field]);
const ageDays = (later: string, earlier: string) => (Date.parse(later) - Date.parse(earlier)) / 86400000;
const unique = (values: string[]) => [...new Set(values)];

function sourceOf(snapshot: DossierSnapshot, field: string): string | null {
  const map = snapshot.field_sources;
  if (!map || typeof map !== "object" || Array.isArray(map)) return null;
  const v = (map as Record<string, unknown>)[field];
  if (typeof v === "string" && v.trim()) return v.trim();
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    const label = o.label ?? o.origin ?? o.source;
    if (typeof label === "string" && label.trim()) return label.trim();
  }
  return null;
}


const absent = (provenance: string, missingInput = false): ObsInput => ({ value: null, provenance, missingInput });

export type StableLimiterDetail = {metric:string;value:number|null;target:number|null;note?:string|null;status?:"limiting"|"acceptable"|"optimal"|"unknown"};

export interface DossierContext {
  goal: string | null | undefined;
  ambition: string;
  age?: number | null;
  /** Raw exact profile goal/ambition chrono entry, never a forecast or inferred target. */
  performanceGoal?: unknown;
  /** Reference CSS in athlete.refs, separate from the selected snapshot. */
  profileCss?: number | null;
  /** Priorités affichées par TFCL 2.1, reprises telles quelles. */
  stableHierarchy?: string[];
  stableLimiterDetails?: readonly StableLimiterDetail[];
  today?: string;
  athleteId?: string;
  holdTests?: readonly import("./holdEvidence").HoldTestRecord[];
  durabilityTests?: readonly import("./durabilityEvidence").DurabilityTestRecord[];
  /** Historical test inventory only; no links or values inferred for the reference. */
  archiveTests?: readonly import("./testArchiveReview").ArchiveTestRecord[];
  /** Other already loaded athlete-scoped bilans: presence inventory only, never merged into the reference. */
  comparisonSnapshots?: readonly import("./testingDayPair").PairSnapshot[];
}

export function dossierInput(snapshot: DossierSnapshot | null, sport: DossierSport, ctx: DossierContext): BetaInput {
  if (sport === "swim") {
    const none = absent("Natation : non applicable");
    return { sport, objective: ctx.goal?.trim() || "Objectif non renseigné", ambition: ctx.ambition, stableHierarchy: ctx.stableHierarchy ?? [],
      gIndex: readNativeGIndex(snapshot, "swim"), aerobic: none, sprint: none, tte: none, utilisation: none, durability: none, reserve: none, capacity: none };
  }
  const s: DossierSnapshot = snapshot ?? {};
  const today = validTestDate(ctx.today) ? ctx.today : new Date().toISOString().slice(0, 10);
  const bilan = dayLabel(s.date) ? `Bilan du ${dayLabel(s.date)}` : "Bilan";
  const metrics = parseStoredCriticalMetrics(s.critical_metrics);
  const gIndex = readNativeGIndex(snapshot, sport, { goal: ctx.goal, ambition: ctx.ambition, today, age: ctx.age });
  // Source/protocol rejection propagates to dependent observations. A historical
  // estimator's numerical guard does not invalidate an otherwise documented
  // power window or its purely mechanical relations.
  const nativeEntryOf = (field:string) => gIndex.entries.find(e => e.field === field);
  const entryOf = (field: string) => sourceEntry(nativeEntryOf(field));
  const rawQuality = (field: string): NonNullable<ObsInput["quality"]> => {
    const entry = entryOf(field);
    if (entry?.verdict === "utilisee" && entry.calculated) return "calcul";
    if (entry?.verdict === "utilisee" && (entry.provenance.startsWith("Provenance déclarée :") || /^(Bike Day|Track Day|Tri Day) du bilan/.test(entry.provenance))) return "mesure";
    if (entry?.provenance.startsWith("Valeur estimée")) return "estimation";
    return "enregistre";
  };
  const inputLimits = (field: string): string[] => {
    const entry = entryOf(field);
    if (!entry || entry.verdict !== "utilisee")
      return [`${entry?.label ?? field} : ${entry?.reason ?? "entrée non admissible"}`];
    return [
      ...(rawQuality(field) === "enregistre" ? [`${entry.label} : provenance non vérifiée.`, ...(entry.reason ? [entry.reason] : [])] : []),
      ...(rawQuality(field) === "estimation" ? [`${entry.label} : valeur dérivée, non indépendante du test d'origine.`] : []),
      ...dateLimits(entry.date, today, entry.label),
      ...(gIndex.powerConflicts??[]).filter(c=>c.fields.includes(field)).map(c=>c.detail),
    ];
  };
  const pairLimits = (...fields: string[]): string[] => {
    const limits = fields.flatMap(inputLimits);
    const dates = fields.map(field => entryOf(field)?.date).filter(validTestDate).sort();
    if (dates.length === fields.length && ageDays(dates[dates.length - 1], dates[0]) > CRITICAL_POLICY.maxDateSpanDays)
      limits.push(`Entrées à plus de ${CRITICAL_POLICY.maxDateSpanDays} jours d'écart : lecture croisée non comparable (garde technique existante).`);
    return unique(limits);
  };
  const rawSource = (field: string, label: string): string => {
    const entry = entryOf(field), native=nativeEntryOf(field);
    const modelNote=native?.verdict==="ecartee_natif"&&native.sourceBeforeNativeGuard?` · Écartée du seul G-Index : ${native.reason??"garde numérique historique"}. L'observation mécanique garde ses propres conditions de lecture.`:"";
    return entry ? `${bilan} · ${label} · ${entry.provenance}${entry.reason ? " · " + entry.reason : ""}${modelNote}` : `${bilan} · ${label} · provenance non vérifiée`;
  };
  const rejected = (field: string) => {
    const verdict = entryOf(field)?.verdict;
    return verdict === "ecartee" || verdict === "absente";
  };
  const blockedDerived = (field: string) => rejected(field) || entryOf(field)?.verdict === "ecartee_natif";
  const rawObservation = (field: string, value: number | null, label: string, input: string, missing: string): ObsInput =>
    entryOf(field)?.verdict==="ecartee" ? absent(`${rawSource(field, label)} · valeur enregistrée : ${entryOf(field)?.display ?? value} · non admissible`)
      : value == null ? absent(missing, snapshot?.[field as keyof DossierSnapshot] == null)
      : rejected(field) ? absent(`${rawSource(field, label)} · valeur enregistrée : ${entryOf(field)?.display ?? value} · non admissible`)
      : { value, quality: rawQuality(field), provenance: rawSource(field, label), inputs: [input], limitations: inputLimits(field) };
  const blockedBy = (...fields: string[]) => fields.filter(blockedDerived).map(field => {
    const e = entryOf(field);
    return `${e?.label ?? field} : ${e?.reason ?? e?.provenance ?? "entrée non admissible"}`;
  }).join(" ; ");

  const reference = existingTteReference(resolveGoalFitContext(ctx), sport);

  const tteField = sport === "bike" ? "tte_observed_min" : "tte_observed_min_run";
  const tteRecord = fieldMeta(s, tteField + "_record");
  const tteActive = num(s[tteField]);
  const archived = tteActive == null && num(tteRecord.value) != null;
  const tteValue = archived ? num(tteRecord.value) : tteActive;
  const tteMeta = archived ? tteRecord : fieldMeta(s, tteField);
  const tteDeclaration = readEvidenceDate(tteMeta);
  const tteDate = tteDeclaration.date;
  // A carried duration does not necessarily have the date of the current bilan.
  const tteLimits = tteValue == null ? [] : [...dateLimits(tteDate, today, "de durée au seuil"),...(tteDeclaration.conflict?["Dates de durée au seuil contradictoires."]:[])];
  const ref = num(sport === "bike" ? tteMeta.refW : tteMeta.refPaceSec);
  const thresholdField = sport === "bike" ? "ftp" : "pace_threshold_sec_per_km";
  const threshold = num(s[thresholdField]);
  const structured=tteMeta.captureProtocol===MANUAL_TTE_CAPTURE||tteMeta.source==="manual_tte";
  const declared=structured?reviewManualTte({...tteMeta,tte_minutes:tteMeta.value,
    ftp_target:tteMeta.refW,power_avg:tteMeta.actualW,pace_target:tteMeta.refPaceSec,pace_avg:tteMeta.actualPaceSec},sport,today):null;
  const checkDeclaration=declared?.ok===true&&typeof tteMeta.testId==="string"&&!!tteMeta.testId&&declared.minutes===tteValue&&declared.testDate===tteDate;
  if (tteValue != null) {
    if(structured){
      if(!checkDeclaration)tteLimits.push("Métadonnées de la nouvelle fiche TTE non concordantes avec la durée enregistrée.");
      if(declared?.ok&&(!(threshold===declared.reference)||entryOf(thresholdField)?.date!==declared.thresholdDate))
        tteLimits.push("Seuil daté de la fiche TTE différent du seuil actuel : aucun rattachement, même à intensité numérique égale.");
    }
    if (tteValue <= 0) tteLimits.push("Durée non positive enregistrée : non interprétable.");
    if (tteMeta.referenceInferred===true) tteLimits.push("Ancien seuil du bilan utilisé pour l’exclusion ; intensité réellement tenue non documentée.");
    if (archived || (ref != null && ref > 0 && threshold != null && threshold > 0 && Math.abs(ref - threshold) / threshold > TTE_THRESHOLD_TOLERANCE))
      tteLimits.push("Durée tenue à un autre seuil : hors comparaison avec le seuil actuel (tolérance TFCL existante).");
    else if (ref == null || ref <= 0 || threshold == null || threshold <= 0)
      tteLimits.push("Seuil de référence du test ou seuil actuel non documenté : lien non établi.");
    else {
      tteLimits.push(...inputLimits(thresholdField));
      const thresholdDate = entryOf(thresholdField)?.date;
      if (validTestDate(tteDate) && validTestDate(thresholdDate) && thresholdDate > tteDate)
        tteLimits.push("Seuil de référence daté après la durée enregistrée : lien temporel non établi.");
    }
    if (tteMeta.estimate === true || /^(calculator|watch|estimation|estimated|estimate|inferred|provisional|model)$/i.test(typeof tteMeta.source === "string" ? tteMeta.source.trim() : sourceOf(s, tteField) ?? ""))
      tteLimits.push("Durée estimée, pas une durée observée vérifiée.");
  }
  const eligibleReference = tteLimits.length||structured ? null : reference;
  const tte: BetaInput["tte"] = tteValue == null
    ? { value: null, provenance: "Aucune durée au seuil enregistrée dans le bilan", reference, missingInput: s[tteField] == null && tteRecord.value == null }
    // The versioned capture can document declared exhaustion; never a certified TTE.
    : { value: tteValue, quality: "enregistre", reference: eligibleReference, plannedStop: null, declaredExhaustion:checkDeclaration, inputs: [tteField],
        limitations: unique(tteLimits),
        ...(!tteLimits.length&&!structured ? { gauge: { min: 0, max: Math.max(tteValue, eligibleReference ?? 0) * 1.25, value: tteValue, caption: "Minutes enregistrées au seuil déclaré",
          ...(eligibleReference != null ? { marker: { value: eligibleReference, label: `Repère existant ${eligibleReference} min (non calibré)` } } : {}) } } : {}),
        provenance: `${bilan} · ${archived ? "ancienne durée conservée hors calculs" : sourceOf(s, tteField) ?? "durée enregistrée"}${validTestDate(tteDate) ? " · test du " + dayLabel(tteDate) : " · date propre non attestée"}${ref != null ? ` · ${tteMeta.referenceInferred===true?"ancien seuil du bilan (référence déduite)":"seuil déclaré"} ${ref} ${sport === "bike" ? "W" : "s/km"}` : ""}${checkDeclaration&&declared?.ok?` · moyenne réelle déclarée ${declared.actual} ${sport==="bike"?"W":"s/km"} · seuil du ${dayLabel(declared.thresholdDate)} · épuisement déclaré`:""}` };

  const critical = sport === "bike" ? metrics.cycling : metrics.running;
  // parseStoredCriticalMetrics intentionally drops invalid fits. Distinguish such
  // an archive from no archive before compacting an unavailable observation.
  const rawCritical = criticalEnvelope(s.critical_metrics)[sport==="bike"?"cycling":"running"];
  const rawReserve = object(rawCritical).reserve;
  const rejectedFit = rawCritical != null && !critical;
  const archivedReserve = typeof rawReserve === "number" && known(rawReserve) ? ` · valeur de réserve enregistrée : ${sport==="bike" ? round1(rawReserve/1000)+" kJ" : rawReserve+" m"}` : "";
  const criticalOk = critical && critical.coachReview?.verdict !== "reject" ? critical : null;
  const criticalIssues = criticalOk ? reviewCriticalFit(criticalOk, today, sport).limits : [];
  // Do not call existing pure readers with malformed legacy JSON; retain the raw estimate for transparency.
  const validCritical = criticalOk && validTestDate(criticalOk.latestEffortDate) && !criticalOk.efforts.some(e => !e || typeof e !== "object" || Array.isArray(e));
  const admissibility = validCritical
    ? criticalForSessions(metrics, sport === "bike" ? "cycling" : "running", today)
    : { value: null, reason: criticalIssues[0] ?? "Données critiques insuffisantes" };
  const capLimits = unique([...criticalIssues, ...(!admissibility.value && admissibility.reason ? [admissibility.reason] : [])]);
  // A 5-min effort also used in the CP fit is a shared observation, not a second independent signal.
  const sharedFiveMin = sport === "bike" && criticalOk?.efforts.some(e => e?.durationSec===300 && e.value===s.map5min_w && e.date===entryOf("map5min_w")?.date);
  const capacity: ObsInput = !criticalOk || !known(criticalOk.reserve)
    ? absent(critical?.coachReview?.verdict === "reject" ? "Réserve écartée par le coach"+archivedReserve : rejectedFit ? "Archive du fit critique non admissible"+archivedReserve : sport === "bike" ? "W′ non enregistré dans le bilan" : "D′ non enregistré dans le bilan", rawCritical == null && !critical)
    : { value: sport === "bike" ? round1(criticalOk.reserve / 1000) : Math.round(criticalOk.reserve),
        quality: "estimation", inputs: [sport === "bike" ? "efforts de puissance critique" : "efforts de vitesse critique", ...(sharedFiveMin ? ["puissance 5 min"] : [])], limitations: capLimits,
        provenance: `${bilan} · ajustement critique · ${validTestDate(criticalOk.latestEffortDate) ? "dernier effort du " + dayLabel(criticalOk.latestEffortDate) : "date de dernier effort invalide"} · ${admissibility.value && !capLimits.length ? "confirmé et admissible" : "non admissible : " + capLimits.join(" ; ")}` };

  let utilisation: ObsInput, durability: ObsInput, reserve: ObsInput, aerobic: ObsInput, sprint: ObsInput;
  if (sport === "bike") {
    const ftp = num(s.ftp), p5min = num(s.map5min_w), p5s = num(s.pmax_5s);
    aerobic = rawObservation("map5min_w", p5min, "puissance tenue 5 min", "puissance 5 min", "Puissance sur 5 min absente du bilan");
    sprint = rawObservation("pmax_5s", p5s, "puissance sur 5 s", "puissance 5 s", "Puissance sur 5 s absente du bilan");
    const invalidUtilisation = blockedBy("ftp", "map5min_w");
    utilisation = ftp != null && p5min != null && !invalidUtilisation && ftp > 0 && p5min > ftp
      ? { value: round1(ftp / p5min * 100), quality: "calcul", limitations: pairLimits("ftp", "map5min_w"), provenance: `${bilan} · FTP ÷ puissance sur 5 min · ${rawSource("ftp", "FTP")} ; ${rawSource("map5min_w", "puissance 5 min")}`, inputs: ["FTP", "puissance 5 min", ...(entryOf("ftp")?.calculationSource?.kind==="cp_fit"?["efforts de puissance critique"]:[])],
          caveat: "La puissance 5 min n'est pas une PMA mesurée : ce rapport approche seulement FTP / PMA.",
          gauge: { min: 50, max: 100, value: round1(ftp / p5min * 100), caption: "FTP en % de la puissance 5 min (fenêtre d'affichage 50–100 %)" } }
      : absent(ftp != null && p5min != null ? invalidUtilisation ? `Rapport non admissible : ${invalidUtilisation}` : "FTP et puissance sur 5 min incohérentes : rapport non interprétable" : "FTP ou puissance sur 5 min absente du bilan", (s.ftp == null || s.map5min_w == null) && ![s.ftp,s.map5min_w].some(v=>v!=null&&(!known(v)||v<=0)));
    durability = absent("Découplage puissance / FC non enregistré dans le bilan", true);
    const invalidReserve = blockedBy("pmax_5s", "map5min_w");
    reserve = p5s != null && p5min != null && !invalidReserve && p5s > p5min
      ? { value: Math.round(p5s - p5min), quality: "calcul", limitations: pairLimits("pmax_5s", "map5min_w"), provenance: `${bilan} · puissance sur 5 s − puissance sur 5 min · ${rawSource("pmax_5s", "puissance 5 s")} ; ${rawSource("map5min_w", "puissance 5 min")}`, inputs: ["puissance 5 s", "puissance 5 min"],
          gauge: { min: 0, max: p5s, value: p5min, caption: "Puissance 5 min dans la puissance 5 s : la réserve est la partie restante" } }
      : absent(p5s != null && p5min != null ? invalidReserve ? `Réserve non admissible : ${invalidReserve}` : "Puissance sur 5 s et sur 5 min incohérentes" : "Puissance sur 5 s ou sur 5 min absente du bilan", (s.pmax_5s == null || s.map5min_w == null) && ![s.pmax_5s,s.map5min_w].some(v=>v!=null&&(!known(v)||v<=0)));
  } else {
    const vma = num(s.vma), dist = num(s.sprint_15s_distance);
    aerobic = rawObservation("vma", vma, "VMA du bilan", "VMA", "VMA absente du bilan");
    sprint = rawObservation("sprint_15s_distance", dist, "distance parcourue en 15 s", "sprint 15 s", "Sprint 15 s absent du bilan");
    const invalidVma = blockedBy("vma");
    const cs = invalidVma || !validCritical ? null : readRunningCriticalSpeed(s.critical_metrics, vma, entryOf("vma")?.date ?? s.date ?? null, today, sourceOf(s, "vma"));
    const csLimits = unique([...inputLimits("vma"), ...criticalIssues, ...(cs?.blocking ?? [])]);
    utilisation = cs
      ? { value: cs.ratioPct, quality: cs.status === "estimate" ? "estimation" : "calcul", limitations: csLimits, inputs: ["efforts de vitesse critique", "VMA"],
          provenance: `${bilan} · vitesse critique ÷ VMA${validTestDate(cs.latestEffortDate) ? " · VC du " + dayLabel(cs.latestEffortDate) : ""} · ${rawSource("vma", "VMA")}${csLimits.length ? ` · non admissible : ${csLimits.join(" ; ")}` : ""}`,
          ...(cs.usable && !csLimits.length ? { gauge: { min: 50, max: 100, value: cs.ratioPct, caption: "Vitesse critique en % de la VMA (fenêtre d'affichage 50–100 %)" } } : {}) }
      : absent(vma != null && invalidVma ? `Rapport non admissible : ${invalidVma}` : criticalIssues.length ? `Rapport non admissible : ${criticalIssues.join(" ; ")}` : rejectedFit ? "Archive du fit critique non admissible : rapport non interprétable" : critical?.coachReview?.verdict==="reject" ? "Fit critique écarté par le coach : rapport non interprétable" : "Vitesse critique ou VMA absente du bilan", rawCritical == null && !critical && s.vma == null);
    const drift = num(s.run_hr_drift_pct);
    const driftDate = readEvidenceDate(fieldMeta(s, "run_hr_drift_pct"));
    durability = drift != null
      ? { value: drift, quality: "enregistre", limitations: [...dateLimits(driftDate.date, today, "de dérive cardiaque"), ...(driftDate.conflict?["Dates de dérive cardiaque contradictoires."]:[]), "Dérive cardiaque : protocole de découplage non établi."], provenance: `${bilan} · dérive cardiaque en course · ${sourceOf(s, "run_hr_drift_pct") ?? "protocole non documenté dans cette lecture"}`, inputs: ["dérive cardiaque"], caveat: "Ne démontre pas à elle seule un découplage vitesse / FC." }
      : absent("Dérive cardiaque en course non enregistrée dans le bilan", s.run_hr_drift_pct == null);
    reserve = absent("Vitesse maximale de sprint non enregistrée : la moyenne sur 15 s ne la remplace pas", s.sprint_15s_distance == null);
  }

  return {
    sport,
    objective: ctx.goal?.trim() || "Objectif non renseigné",
    ambition: ctx.ambition,
    stableHierarchy: ctx.stableHierarchy ?? [],
    // Seule source du G-Index : le lecteur natif, sur ce même bilan. Objectif et ambition ne servent qu'à la comparaison.
    gIndex,
    aerobic, sprint, tte, utilisation, durability, reserve, capacity,
  };
}
