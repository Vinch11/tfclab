import { AMBITION_DEFINITIONS } from "@/types/ambitionLevel";
import { getVLamaxRange, isKnownPhysiologicalObjective, normalizeObjective } from '@/lib/physiologicalTargets';
import type { AmbitionLevel } from '@/types/ambitionLevel';
import type { CoachingCompassInput, RadarAxis, TFCLCoachingCompassResult } from './types';
import { comparePerformance, goalDistance, publishedRunningGroup, readPerformanceGoal } from './performanceComparison';
import { publishedRaceStatistics } from './raceStatistics';
import { CS_VMA_ZONE, CS_VMA_REFERENCE_NOTE, csVmaReferenceBand } from "@/lib/criticalSpeedVmaReference";
import { criticalSpeedFractionRow } from "./criticalSpeedFraction";
import { getVmaReference } from './vmaReference';
import { compassDisplaySport } from './sportPresentation';
import { contextualTriathlonCohort } from './referenceRegistry';
import { idealReference, type IdealFactor, type IdealReference } from './idealReferences';

/** Demi-largeur de la zone VLamax affichée (mmol/L/s) : marge de base d'une estimation (±0,06 → 0,05 arrondi bas). */
const VLAMAX_ZONE_HALF_WIDTH = 0.05;

export interface ProfileComparison {
  key: string; label: string; value: number | null; unit: string; source: string;
  observationLabel?: string;
  detail?: string;
  provisionalComparison?: boolean;
  csVmaReading?: string;
  reference: { low: number; high: number; kind: 'coaching' | 'cohort' | 'goal' | 'ideal'; evidence: 'extrapolation' | 'observed_mean' | 'race_speed' | 'ideal_reference'; note?: string } | null;
  /** Cible interne du moteur de plans (repère TFCL). */
  engineTarget?: number | null;
  /** Idéal tiré des études, affiché pour comparaison à côté du repère TFCL. */
  ideal?: IdealReference | null;
  status: 'below' | 'inside' | 'above' | 'unavailable' | 'missing';
  position: number | null; lowPosition: number | null; highPosition: number | null;
  scaleMin: number; scaleMax: number;
}

const IDEAL_AXES = new Set(['vo2max', 'vma', 'ftpkg']);
const labels: Record<string, string> = { raceSpeed: 'Allure course', vo2max: 'VO₂max', vma: 'VMA', vlamax: 'VLamax', ftpkg: 'Seuil / poids', tte: 'TTE', fatmax: 'FatMax', threshold: 'Allure au seuil' };
const positive = (n: number | null | undefined) => n != null && Number.isFinite(n) && n > 0 ? n : null;

export function compareProfileAxis(axis: RadarAxis, sport: 'run' | 'bike', input: CoachingCompassInput, contextualReference?: NonNullable<ProfileComparison['reference']>): ProfileComparison {
  const isTte = axis.key === 'tte';
  const diagnosisSport = compassDisplaySport(input) === 'run' || input.sportFocus === 'run' ? 'run' : 'bike';
  const hold = isTte && sport === diagnosisSport ? input.limiterResult?.gapAnalysis.find(g => g.metric === 'TTE') : undefined;
  const bounds = hold?.fieldBounds;
  const observationLabel = hold?.fieldBoundsConflict ? 'Essais contradictoires'
    : bounds && (bounds.low != null || bounds.high != null) ? (bounds.low != null && bounds.high != null
      ? bounds.low + '–' + bounds.high : bounds.low != null ? '≥ ' + bounds.low : '≤ ' + bounds.high) + ' min'
    : undefined;
  const fromTrainingLoad = isTte && !['observed', 'records', 'test_labo', 'test', 'test_terrain'].includes(axis.source ?? '');
  const value = fromTrainingLoad || observationLabel ? null : positive(axis.value);
  const applicable = isKnownPhysiologicalObjective(input.objectif) && normalizeObjective(input.objectif) !== 'StartToRun' &&
    Object.prototype.hasOwnProperty.call(AMBITION_DEFINITIONS, input.ambition) &&
    (input.athleteAge == null || (Number.isFinite(input.athleteAge) && input.athleteAge >= 18 && input.athleteAge <= 100));
  const target = applicable ? positive(axis.target) : null;
  // The current matrices are coaching constructions; a bibliography does not validate each cell.
  const range = axis.key === 'vlamax' && target != null
    ? getVLamaxRange(input.objectif, (input.ambition || 'age_group') as AmbitionLevel, sport === 'run' ? 'run' : 'bike') : null;
  // La plage tolérée par le moteur (ex. 0,35–0,60 en 10 km) couvre presque tous les profils d'endurance :
  // pour l'affichage, la zone est resserrée autour du repère optimal, de ± l'incertitude d'une estimation.
  const vlamaxZone = range ? {
    low: Math.max(range.min, Number((range.optimal - VLAMAX_ZONE_HALF_WIDTH).toFixed(2))),
    high: Math.min(range.max, Number((range.optimal + VLAMAX_ZONE_HALF_WIDTH).toFixed(2))),
    note: `Zone = repère optimal ${range.optimal.toLocaleString('fr-BE')} ± ${VLAMAX_ZONE_HALF_WIDTH.toLocaleString('fr-BE')} mmol/L/s (≈ l’incertitude d’une estimation de VLamax). Valeur de coaching, non issue d’études. Plage tolérée par le moteur de plans : ${range.min.toLocaleString('fr-BE')}–${range.max.toLocaleString('fr-BE')}.`,
  } : null;
  const reference: ProfileComparison['reference'] = (applicable ? contextualReference : undefined) ?? (target == null ? null : {
    low: vlamaxZone?.low ?? target, high: vlamaxZone?.high ?? target, kind: 'coaching', evidence: 'extrapolation', note: vlamaxZone?.note,
  });
  const numbers = [value, reference?.low, reference?.high].filter((n): n is number => n != null);
  const min = numbers.length ? Math.min(...numbers) : 0;
  const max = numbers.length ? Math.max(...numbers) : 1;
  const span = Math.max(max - min, max * .3, .1);
  const scaleMin = Math.max(0, min - span * .35);
  const scaleMax = max + span * .35;
  const position = (n: number) => (n - scaleMin) / (scaleMax - scaleMin) * 100;
  return {
    key: axis.key, observationLabel, label: labels[axis.key] ?? axis.shortLabel, value, unit: axis.unit, source: axis.source ?? 'unknown', reference, engineTarget: target,
    status: value == null ? 'missing' : !reference ? 'unavailable' : value < reference.low ? 'below' : value > reference.high ? 'above' : 'inside',
    position: value == null || !reference ? null : position(value),
    lowPosition: reference ? position(reference.low) : null, highPosition: reference ? position(reference.high) : null,
    scaleMin, scaleMax,
  };
}

export function buildProfileComparisons(input: CoachingCompassInput, compass: TFCLCoachingCompassResult, today = new Date().toISOString().slice(0, 10)) {
  const view = compass.presentation;
  if (!view) return [];
  const sports: Array<'run' | 'bike'> = view.sport === 'triathlon' ? ['bike', 'run'] : [view.sport];
  const goal = readPerformanceGoal(input.performanceGoal);
  const performance = comparePerformance(input, goal);
  const stats = publishedRaceStatistics(input);
  const scenario = goal ? null : stats?.scenario;
  const { cohort, cohortSource } = scenario ? publishedRunningGroup(input, scenario.minutes) : performance;
  return sports.map(sport => {
    const axes = view.disciplineAxes?.[sport] ?? (sport === 'run' ? view.runningDiagnostic?.axes : undefined) ?? view.axes;
    const metrics = axes.map(axis => {
      // Un seul repère par facteur sur toute la page, le même que le moteur de plans : la cible TFCL
      // (décision du coach, 03/12/2026). L'idéal des études l'accompagne pour comparaison ; il ne sert
      // de repère que si le moteur n'a pas de cible pour ce facteur.
      if (IDEAL_AXES.has(axis.key)) {
        const ideal = idealReference(axis.key as IdealFactor, { objective: input.objectif, ambition: input.ambition, sport, age: input.athleteAge, sex: input.athleteSex });
        const engine = compareProfileAxis(axis, sport, input);
        if (engine.reference?.kind === 'coaching') return { ...engine, ideal };
        if (ideal) return { ...compareProfileAxis(axis, sport, input, {
          kind: 'ideal', evidence: 'ideal_reference', low: ideal.low, high: ideal.high, note: ideal.basis,
        }), ideal };
      }
      if (sport === 'run' && axis.key === 'vo2max' && cohort) {
        const population = performance.distance?.km === 42.195 ? 'Groupe mixte, sans ajustement par âge.' : 'Hommes ayant déjà terminé un marathon, sans ajustement par âge.';
        const origin = scenario ? `Comparaison indirecte. TFCL retient « ${scenario.label} » pour cette ambition (${stats?.category}). Les deux études suivent des athlètes différents.` : 'Groupe correspondant au chrono personnel.';
        return compareProfileAxis(axis, sport, input, {
          kind: 'cohort', evidence: 'observed_mean', low: cohort.vo2, high: cohort.vo2,
          note: `${origin} ${cohortSource} · ${cohort.label} · VO₂max sur tapis (moyenne ± écart-type) ${cohort.vo2} ± ${cohort.vo2Sd} ml/kg/min. ${population} Comparer les protocoles. Cette moyenne ne définit pas un seuil de réussite.`,
        });
      }
      if (axis.key === 'vma' && input.ambition === 'competitor' && input.athleteAge != null && input.athleteAge >= 26 && input.athleteAge <= 60) {
        const triathletes = contextualCohortFor(sport, input.objectif);
        if (triathletes) {
          const { mean, sd } = triathletes.metrics.vma;
          return compareProfileAxis(axis, sport, input, {
            kind: 'cohort', evidence: 'observed_mean', low: mean, high: mean,
            note: `Assis et al., 2024 · 13 amateurs compétitifs préparant un Ironman ou un 70.3. Vitesse maximale aérobie sur tapis à frais, ${mean} ± ${sd} km/h. Comparaison indicative selon le protocole VMA. Classements inconnus.`,
          });
        }
      }
      if (axis.key === 'vma' && axis.target == null && sport === 'run') {
        const scenario = getVmaReference(input.objectif, input.ambition);
        if (scenario) return compareProfileAxis(axis, sport, input, {
          low: scenario.low, high: scenario.high, kind: 'coaching', evidence: 'extrapolation',
          note: scenario.context + ' · estimation à partir de la cohorte de Gordon et al. (2017). Le graphique utilise le bas du scénario.',
        });
      }
      return compareProfileAxis(axis, sport, input);
    });
    if (sport === 'run' && performance.speed && performance.distance && !performance.distance.tri) {
      const observed = positive(input.performanceObservation?.seconds);
      metrics.push(compareProfileAxis({ key: 'raceSpeed', label: 'Vitesse de course', shortLabel: 'Course', unit: 'km/h',
        value: observed ? performance.distance.km * 3600 / observed : null, source: 'snapshot', target: performance.speed,
        score: 0, icon: '', color: '' }, sport, input, { low: performance.speed, high: performance.speed, kind: 'goal', evidence: 'race_speed',
          note: 'Distance officielle divisée par le chrono visé. Le point du bilan utilise le chrono enregistré sur la même distance.' }));
    }
    // Keep the stored running threshold visible, without inferring a triathlon race pace or target.
    const pace = positive(input.paceThresholdSecPerKm);
    if (sport === 'run' && pace) metrics.push(compareProfileAxis({ key: 'threshold', label: '', shortLabel: '', value: pace, target: null, score: 0, unit: 's/km', source: 'snapshot', icon: '', color: '' }, sport, input));
    let csFraction = sport === 'run' ? criticalSpeedFractionRow(input, metrics.some(m => m.key === 'vma' && m.status === 'below'), today) : null;
    if (csFraction) {
      const { key, unit, value, zone, caption, reliability } = csFraction;
      const displayZone = zone ?? (csFraction.provisionalComparison ? CS_VMA_ZONE : null);
      const comparison = compareProfileAxis({ key, shortLabel: 'CS / VMA', label: csFraction.label, value, unit,
        target: null, score: 0, icon: '', color: '', source: csFraction.source }, sport, input,
        displayZone ? { low: displayZone.low, high: displayZone.high, kind: 'coaching', evidence: 'extrapolation',
          note: CS_VMA_REFERENCE_NOTE } : undefined);
      if (displayZone && !comparison.reference) {
        csFraction = { ...csFraction, zone: null, state: 'none', engineNote: 'Repère de comparaison non établi pour ce profil.' };
      }
      metrics.push({ ...comparison, provisionalComparison: Boolean(comparison.reference && csFraction.provisionalComparison), csVmaReading: comparison.reference && value != null ? csVmaReferenceBand(value).label : undefined, detail: [caption, ...(reliability?.notes ?? []), csFraction.engineNote].filter(Boolean).join(' ') });
    }
    return { sport, metrics, csFraction };
  });
}

export function contextualCohortFor(sport: 'run' | 'bike', objective: string) {
  // Explicitly limited to triathlon contexts; not matched to an ambition or a field protocol.
  const distance = goalDistance(objective);
  return sport === 'run' && distance?.tri && distance.km >= 21 ? contextualTriathlonCohort : null;
}