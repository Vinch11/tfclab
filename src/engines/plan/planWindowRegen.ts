import { cycleStartDate } from "../../../supabase/functions/_shared/planWindowContext";
/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * PLAN WINDOW REGEN — Option 2 : Régénération partielle ciblée (IA légère)
 *
 * Régénère une fenêtre de N semaines (typ. 3-4) au sein d'un plan existant.
 * Stratégie « zero-edge-change » : on réutilise l'edge function `ai-training-plan`
 * tel quel en :
 *  1. Passant `weeksAvailable = windowSize`
 *  2. Injectant le résumé du passé + l'ancrage du futur dans `constraints`
 *  3. Renumérotant les semaines générées (1..N → fromWeek..toWeek) avant merge
 *  4. Reconcaténant past + window + future en une seule ParsedPlan
 *
 * ⚠ Le coach valide via le dialog avant que le résultat ne soit persisté.
 * ═══════════════════════════════════════════════════════════════════════════════
 */

import type { ParsedPlan, ParsedWeek } from "@/lib/aiPlanParser";
import { summarizePastWeeks } from "./planPatcher";
import type { PlanConfig, PlanAthleteData } from "@/hooks/useAITrainingPlan";
import { inferWeekType } from "./sessionSizingMatrix";
import { buildPeriodizationCalendar } from "@/lib/plan/periodizationCalendar";
import { extractCatalogId } from "@/lib/catalogIdExtractor";

/** IDs signature du bloc LCW (Long Course Weekend) — cf. promptHelpers.ts
 *  "FORMAT LONG COURSE WEEKEND", checklist déclarée "bloquante". */
const LCW_SIGNATURE_IDS = ["B_LCW_BIKE_LONG_RACE_SAT", "B_LCW_RUN_OFF_LEGS_SUN", "B_LCW_BACK_TO_BACK_PEAK"];

/**
 * Fix D4 (audit "génération de plan IA") : décompte des occurrences des 2
 * fiches signature LCW à quota dur (B_LCW_BIKE_LONG_RACE_SAT/RUN_OFF_LEGS_SUN,
 * ≥3 chacune côté edge — cf. LCW_HARD_ENFORCED_TARGETS, jsonPlanHandler.ts)
 * présentes dans les semaines données — utilisé pour compter ce qui existe
 * DÉJÀ HORS de la fenêtre régénérée, seule visibilité que le filet dur ne
 * possède pas par lui-même (il ne voit que les chunks régénérés).
 */
function countLcwSignatureIdsInWeeks(weeks: ParsedWeek[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const week of weeks) {
    for (const s of week.sessions) {
      if (s.isRest) continue;
      const id = extractCatalogId(s.title, s.details, s.catalogId)?.toUpperCase();
      if (id === "B_LCW_BIKE_LONG_RACE_SAT" || id === "B_LCW_RUN_OFF_LEGS_SUN") {
        counts[id] = (counts[id] ?? 0) + 1;
      }
    }
  }
  return counts;
}

/** Le plan entier (pas seulement la fenêtre régénérée) contient-il déjà au
 *  moins une occurrence de chaque fiche signature LCW ? Bug réel (coach) :
 *  régénérer une fenêtre ne changeait rien à l'absence du week-end LCW,
 *  parce que rien ne rappelait explicitement à l'IA que cette checklist
 *  multi-semaines n'était pas encore satisfaite ailleurs dans le plan. */
function planHasLcwSignature(plan: ParsedPlan): { hasBikeSat: boolean; hasRunSun: boolean; hasBackToBack: boolean } {
  const present = new Set<string>();
  for (const week of plan.weeks) {
    for (const s of week.sessions) {
      if (s.isRest) continue;
      const id = extractCatalogId(s.title, s.details, s.catalogId)?.toUpperCase();
      if (id) present.add(id);
    }
  }
  return {
    hasBikeSat: present.has("B_LCW_BIKE_LONG_RACE_SAT"),
    hasRunSun: present.has("B_LCW_RUN_OFF_LEGS_SUN"),
    hasBackToBack: present.has("B_LCW_BACK_TO_BACK_PEAK"),
  };
}

/**
 * Phase catalogue ("base"|"build"|"peak"|"taper") pour une semaine GLOBALE
 * donnée, avec les mêmes seuils que `inferPhaseFromWeek` côté edge
 * (jsonPlanHandler.ts) — utilisé pour garder cohérente la sélection du
 * catalogue envoyé à l'IA avec la résolution faite côté serveur.
 */
function catalogPhaseForGlobalWeek(
  globalWeek: number,
  globalTotalWeeks: number,
  objective?: string | null,
  athleteAge?: number | null,
  cadenceOverride?: 3 | 4 | null,
): "base" | "build" | "peak" | "taper" {
  // Fix C2 (audit "génération de plan IA") : seuil fixe (92%) remplacé par
  // le même calcul objectif-aware que le serveur de référence
  // (inferPhaseFromWeek, jsonPlanHandler.ts — taperWeeksForObjective : IM=3
  // semaines, 70.3=2, Semi/Sprint/Olympique=1...). Pour un objectif à taper
  // court, un seuil fixe pouvait classer "Peak" (travail à allure course)
  // une semaine déjà dans la fenêtre de taper réelle de l'objectif — et
  // `windowRegenPhase`, calculé ici, prime sur la version corrigée côté
  // serveur. `inferWeekType` (déjà importé dans ce fichier, déjà
  // objectif-aware) fait ce même calcul côté client.
  const weekType = inferWeekType(globalWeek, globalTotalWeeks, objective, athleteAge, cadenceOverride);
  if (weekType === "taper" || weekType === "race") return "taper";
  const pct = globalWeek / Math.max(globalTotalWeeks, 1);
  if (pct <= 0.30) return "base";
  if (pct <= 0.70) return "build";
  return "peak";
}

export interface WindowRegenRequest {
  fromWeek: number;
  toWeek: number;
  /** Plan complet existant (servira au merge) */
  currentPlan: ParsedPlan;
  /** Snapshot physiologique courant pour brief IA */
  athleteData: PlanAthleteData;
  /** Config originale du plan (objective, weeklyHours, etc.) */
  baseConfig: PlanConfig;
  reason?: string;
  /**
   * Cycle objectif-conscient (plan multi-objectifs, cf.
   * `computeObjectiveCycleSegments`, multiObjectiveClassification.ts) : quand
   * fourni, la phase catalogue (base/build/peak/taper) et le taper de CETTE
   * fenêtre sont calculés relativement à CE cycle (sa propre longueur, son
   * propre objectif) plutôt qu'au plan entier vers l'objectif final — sinon
   * une course intermédiaire (ex. Marathon en S22 d'un plan de 39 sem vers
   * l'Ironman) tombe en plein "build" au lieu de recevoir son propre taper
   * (bug réel constaté sur un plan coach réel, audit "structure d'un plan
   * multi-objectifs long" — cf. `computeMultiObjectiveSegments`,
   * promptHelpers.ts, pour l'équivalent côté génération non-fenêtrée).
   * N'affecte PAS `windowConfig.objective` (verrou sport / catalogue
   * d'exclusions) : le plan reste, par ex., un plan triathlon tout du long.
   */
  cycle?: { objective: string; startWeek: number; endWeek: number };
}

/**
 * Construit la PlanConfig à passer à `useAITrainingPlan.generatePlan` pour
 * régénérer uniquement la fenêtre demandée.
 *
 * Le hook orchestrateur (`usePlanAdaptation`) appelle ensuite `generatePlan`
 * avec cette config puis fusionne le résultat via `mergeWindowIntoPlan`.
 */
export function buildWindowRegenConfig(req: WindowRegenRequest): {
  config: PlanConfig;
  athleteData: PlanAthleteData;
  expectedWeeks: number;
} {
  const windowSize = req.toWeek - req.fromWeek + 1;
  const pastWeeks = req.currentPlan.weeks.filter((w) => w.weekNumber < req.fromWeek);
  const futureWeeks = req.currentPlan.weeks.filter((w) => w.weekNumber > req.toWeek);

  const pastSummary = summarizePastWeeks(pastWeeks);
  const futureAnchor = futureWeeks[0]
    ? `Sem ${futureWeeks[0].weekNumber} qui suit = ${futureWeeks[0].phase || futureWeeks[0].theme}.`
    : "Pas de semaines après la fenêtre — la dernière semaine régénérée doit clôturer le bloc.";

  // ─── Position GLOBALE réelle de la fenêtre dans le plan complet ───────────
  // Sans ça, le pipeline traiterait la fenêtre comme un mini-plan frais de
  // `windowSize` semaines avec son propre cycle base/build/peak/taper — ex.
  // la dernière semaine de la fenêtre serait vue comme "taper" (>80% d'un
  // cycle de 4 sem) alors qu'elle est en plein bloc Build dans le plan réel.
  const cycle = req.cycle;
  const globalTotalWeeks = cycle ? (cycle.endWeek - cycle.startWeek + 1) : req.currentPlan.totalWeeks;
  const globalWeekOffset = cycle ? (req.fromWeek - cycle.startWeek) : (req.fromWeek - 1);
  const periodizationObjective = cycle ? cycle.objective : req.baseConfig.objective;
  // A window is a slice of the existing full calendar, not a new cycle.
  // Clear previous window coordinates when a partial regeneration is nested.
  const fullCalendar = buildPeriodizationCalendar({ ...req.baseConfig,
    weeksAvailable: req.currentPlan.totalWeeks, globalTotalWeeks: undefined,
    globalWeekOffset: undefined, windowRegenPhase: undefined, windowWeekPhases: undefined });
  const perWeekPhase: string[] = [];
  const phaseCounts: Record<string, number> = {};
  const periodizationLines: string[] = [];
  for (let i = 1; i <= windowSize; i++) {
    const globalWeek = i + globalWeekOffset;
    const phase = fullCalendar?.[req.fromWeek + i - 1]
      ?? catalogPhaseForGlobalWeek(globalWeek, globalTotalWeeks, periodizationObjective, req.athleteData.age, req.baseConfig.deloadCadenceWeeks);
    const weekType = inferWeekType(globalWeek, globalTotalWeeks, periodizationObjective || "", req.athleteData.age, req.baseConfig.deloadCadenceWeeks);
    perWeekPhase.push(phase);
    phaseCounts[phase] = (phaseCounts[phase] ?? 0) + 1;
    const planWeek = req.fromWeek + (i - 1);
    const globalLabel = cycle
      ? `S${planWeek} du plan (cycle "${cycle.objective}" S${cycle.startWeek}-S${cycle.endWeek}, position ${globalWeek}/${globalTotalWeeks} du cycle)`
      : `S${globalWeek} globale`;
    periodizationLines.push(
      `  - Sem locale ${i} (= ${globalLabel}) : phase "${phase}", type de semaine "${weekType}".`
    );
  }
  // Phase dominante de la fenêtre (majorité ; égalité → dernière semaine),
  // indicateur de fallback pour les anciens consommateurs seulement.
  // Elle ne remplace jamais les phases hebdomadaires d'une fenêtre mixte.
  let dominantPhase = perWeekPhase[perWeekPhase.length - 1];
  let dominantCount = 0;
  for (const [phase, count] of Object.entries(phaseCounts)) {
    if (count > dominantCount) { dominantPhase = phase; dominantCount = count; }
  }

  // Rappel LCW explicite — bug réel (coach) : régénérer une fenêtre ne
  // suffisait pas à faire apparaître le week-end signature LCW parce que rien
  // ne signalait explicitement à l'IA que cette checklist multi-semaines
  // (promptHelpers.ts, "FORMAT LONG COURSE WEEKEND") n'était pas déjà
  // satisfaite ailleurs dans le plan. Ici on a la visibilité complète sur le
  // plan (passé + fenêtre), donc on peut vérifier réellement — pas deviner.
  const isLCWPlan = (req.baseConfig.raceGoals || []).some((g) => g?.raceFormat === "lcw_3day");
  let lcwReminderLines: string[] = [];
  if (isLCWPlan) {
    const existing = planHasLcwSignature(req.currentPlan);
    const missing: string[] = [];
    if (!existing.hasBikeSat) missing.push("`B_LCW_BIKE_LONG_RACE_SAT` (long ride race-pace samedi)");
    if (!existing.hasRunSun) missing.push("`B_LCW_RUN_OFF_LEGS_SUN` (long run jambes fatiguées dimanche)");
    // Bug réel corrigé (audit "dashboard/plan/export", passe 6) : `existing.hasBackToBack`
    // était calculé par planHasLcwSignature() mais jamais lu ici — planValidator.ts
    // (validateLcwSignaturePresence) traite B_LCW_BACK_TO_BACK_PEAK comme la 3e fiche
    // "bloquante" au même titre que les deux autres, mais seul ce rappel de régénération
    // ciblée décidait explicitement à l'IA ce qui manque encore. Un coach utilisant
    // cette régénération spécifiquement pour corriger un échec du validateur sur cette
    // 3e fiche ne recevait donc aucun signal, et le même échec pouvait se reproduire.
    if (!existing.hasBackToBack) missing.push("`B_LCW_BACK_TO_BACK_PEAK` (simulation complète week-end Peak, J-21 à J-28)");
    if (missing.length > 0) {
      lcwReminderLines = [
        "",
        `🏴 FORMAT LCW — checklist "bloquante" ENCORE NON SATISFAITE sur le plan entier (passé + cette fenêtre) : ${missing.join(" et ")} n'apparaissent nulle part. Cette fenêtre DOIT inclure au moins un week-end concerné avec ${missing.length > 1 ? "ces IDs catalogue exacts" : "cet ID catalogue exact"} — ne les remplace pas par des fiches génériques (brick T2 immédiat interdit).`,
      ];
    }
  }

  const scopeLabel = cycle
    ? `dans le plan global de ${req.currentPlan.totalWeeks} semaines`
    : `dans le plan global de ${globalTotalWeeks} semaines`;
  const scopeReminder = cycle
    ? `c'est un extrait du cycle "${cycle.objective}" (${globalTotalWeeks} semaines, S${cycle.startWeek}-S${cycle.endWeek} du plan complet)`
    : `c'est un extrait d'un plan de ${globalTotalWeeks} semaines`;
  const cycleReminderLines = cycle
    ? [
        "",
        `🎯 CYCLE OBJECTIF DE CETTE FENÊTRE : "${cycle.objective}" (S${cycle.startWeek}-S${cycle.endWeek} du plan, ${globalTotalWeeks} semaines) — plan multi-objectifs, ce cycle a SON PROPRE taper avant SA course, indépendant de l'objectif final du plan.`,
      ]
    : [];

  const constraintsBlock = [
    req.baseConfig.constraints ?? "",
    "",
    `🔄 RÉGÉNÉRATION PARTIELLE — Fenêtre ${windowSize} semaines (S${req.fromWeek}→S${req.toWeek} ${scopeLabel}).`,
    `Génère ces ${windowSize} semaines numérotées 1 à ${windowSize} (elles seront renumérotées).`,
    ...cycleReminderLines,
    "",
    cycle
      ? `📅 PÉRIODISATION RÉELLE DE CHAQUE SEMAINE DE LA FENÊTRE (position dans le cycle "${cycle.objective}", pas dans un mini-plan isolé) :`
      : `📅 PÉRIODISATION RÉELLE DE CHAQUE SEMAINE DE LA FENÊTRE (position dans le plan GLOBAL, pas un cycle isolé) :`,
    ...periodizationLines,
    ...lcwReminderLines,
    "",
    pastSummary,
    "",
    `🎯 ANCRAGE FUTUR : ${futureAnchor}`,
    "",
    `⚠️ Contraintes de continuité :`,
    `- Sem 1 doit raccorder progressivement avec ce qui précède (pas de saut brutal de charge)`,
    `- Dernière sem doit préparer la transition vers le futur`,
    `- Respecte STRICTEMENT la phase/type indiqués ci-dessus pour chaque semaine locale — ce n'est PAS un mini-plan autonome, ${scopeReminder}.`,
    req.reason ? `- Motif de la régénération : ${req.reason}` : "",
  ]
    .filter(Boolean)
    .join("\n");

  const windowConfig: PlanConfig = {
    ...req.baseConfig,
    // globalWeekOffset is relative to the cycle. Dated quotas, race protections
    // and the prompt must all resolve the same day. Never mutate the parent.
    planStartDate: cycleStartDate(req.baseConfig.planStartDate, cycle?.startWeek ?? 1),
    weeksAvailable: windowSize,
    constraints: constraintsBlock,
    // On désactive la rampe initiale : on n'est PAS en début de prépa
    volumeRamp: undefined,
    // Position globale pour la périodisation côté client (catalogues, quotas)
    // et côté edge (sélection du catalogue de phase) — cf. PlanConfig doc.
    globalTotalWeeks,
    globalWeekOffset,
    windowRegenPhase: dominantPhase,
    windowWeekPhases: Object.fromEntries(perWeekPhase.map((phase,i)=>[i+1,phase as "base"|"build"|"peak"|"taper"])),
    // Audit "bibliothèque de séances" : le catalogue de séances de cette
    // fenêtre doit être scoré/filtré sur l'objectif du CYCLE (ex. "Marathon"),
    // pas sur l'objectif final du plan (ex. "Ironman") — sans quoi le taper
    // avant une course intermédiaire pioche des séances calibrées pour
    // l'objectif final. N'affecte PAS `objective` lui-même (verrou sport,
    // exclusions catalogue, texte de prompt) — cf. PlanConfig.catalogObjective.
    catalogObjective: cycle?.objective,
    // Fix D4 (audit "génération de plan IA") : donne au filet dur côté edge
    // (applyLcwSignatureEnforcement) la même visibilité plan-entier que ce
    // rappel de prompt — cf. countLcwSignatureIdsInWeeks ci-dessus.
    lcwSignatureCountsElsewhere: isLCWPlan ? countLcwSignatureIdsInWeeks([...pastWeeks, ...futureWeeks]) : null,
  };

  return { config: windowConfig, athleteData: req.athleteData, expectedWeeks: windowSize };
}

/**
 * Fusionne les semaines régénérées dans le plan existant.
 * - Renumérote les semaines IA (1..N) vers (fromWeek..toWeek)
 * - Remplace les semaines de la fenêtre dans `currentPlan`
 * - Préserve passé et futur intacts
 */
export function mergeWindowIntoPlan(
  currentPlan: ParsedPlan,
  windowPlan: ParsedPlan,
  fromWeek: number,
  toWeek: number
): ParsedPlan {
  const windowSize = toWeek - fromWeek + 1;
  // Map sem 1..N → fromWeek..toWeek
  const renumbered: ParsedWeek[] = windowPlan.weeks
    .slice(0, windowSize)
    .map((w, i) => {
      const targetNum = fromWeek + i;
      return {
        ...w,
        weekNumber: targetNum,
        sessions: w.sessions.map((s) => ({ ...s, weekNumber: targetNum })),
      };
    });

  const past = currentPlan.weeks.filter((w) => w.weekNumber < fromWeek);
  const future = currentPlan.weeks.filter((w) => w.weekNumber > toWeek);
  const weeklyQuotas = { ...currentPlan.weeklyQuotas };
  // Les entrées du résultat de fenêtre sont locales, comme ses semaines.
  // Retirer aussi l'ancien quota si le remplacement n'en fournit pas.
  for (let w = fromWeek; w <= toWeek; w++) delete weeklyQuotas[w];
  windowPlan.weeks.slice(0, windowSize).forEach((w, i) => {
    const entry = windowPlan.weeklyQuotas?.[w.weekNumber];
    if (entry) weeklyQuotas[fromWeek + i] = entry;
  });
  const globalWeekByLocal = new Map(windowPlan.weeks.slice(0, windowSize)
    .map((w, i) => [w.weekNumber, fromWeek + i]));
  const weeklyQuotaIssues = [
    ...(currentPlan.weeklyQuotaIssues ?? []).filter(i =>
      windowPlan.weeklyQuotaIssues == null || i.weekNumber < fromWeek || i.weekNumber > toWeek),
    ...(windowPlan.weeklyQuotaIssues ?? []).flatMap(issue => {
      const weekNumber = globalWeekByLocal.get(issue.weekNumber);
      return weekNumber === undefined ? [] : [{ ...issue, weekNumber }];
    }),
  ].sort((a, b) => a.weekNumber - b.weekNumber);

  return {
    ...currentPlan,
    ...(currentPlan.weeklyQuotas || windowPlan.weeklyQuotas ? { weeklyQuotas } : {}),
    ...(currentPlan.weeklyQuotaIssues || windowPlan.weeklyQuotaIssues ? { weeklyQuotaIssues } : {}),
    weeks: [...past, ...renumbered, ...future].sort((a, b) => a.weekNumber - b.weekNumber),
  };
}
