import { TRACK_VERSION, TRACK_REST, TRACK_SAFETY, TRACK_VMA, trackDistances, trackLaps, type TrackProfile } from './trackProtocol';
import { criticalGuide, separateDay } from "./durabilityDay";
import type { NolioStepLike, NolioRepStepLike, TestingWeekNolioSession } from './testingWeekNolioSessions';

/** Structured Track Day / Bike Day sessions, step-by-step from the printed protocols. Maximal efforts carry no target. */
const st = (intensity_type: NolioStepLike['intensity_type'], sec: number, notes: string): NolioStepLike =>
  ({ type: 'step', intensity_type, step_duration_type: 'duration', step_duration_value: sec, target_type: 'no_target', notes });
const dist = (intensity_type: NolioStepLike['intensity_type'], m: number, notes: string): NolioStepLike =>
  ({ type: 'step', intensity_type, step_duration_type: 'distance', step_duration_value: m, target_type: 'no_target', notes });
const rep = (value: number, steps: NolioStepLike[]): NolioRepStepLike => ({ type: 'repetition', intensity_type: 'repetition', value, steps });

const session = (sport: string, title: string, objectif: string, structuredWorkout: (NolioStepLike | NolioRepStepLike)[]): TestingWeekNolioSession =>
  ({ weekNumber: 1, dayIndex: 0, sessionIndex: 0, sport, title, objectif, details: objectif, isRest: false, structuredWorkout });

const warmup = () => [
  st('warmup', 1200, 'Footing progressif et éducatifs pendant 20 min.'),
  rep(3, [dist('active', 80, '80 m progressifs sans sprinter.'), st('rest', 60, 'Retour en marchant pendant 1 min.')]),
];
export function buildTrackDayNolioSession(): TestingWeekNolioSession {
  return session('run', 'TFCL Track Day™ · J1 · Sprints', [
    'Sur piste, note les deux chronos et la distance du 15 s. Garde 48 à 72 h avant le test de vitesse critique.',
    TRACK_SAFETY, TRACK_VERSION,
  ].join(' '), [
    ...warmup(),
    rep(2, [dist('active', 30, '30 m maximal, départ arrêté. Note le temps.'), st('rest', 180, 'Récupération complète de 3 min.')]),
    st('rest', 300, 'Marche 5 min puis prends 20 m d’élan pour franchir la ligne au bip.'),
    st('active', 15, '15 s au maximum, départ lancé. Mesure la distance en mètres.'),
    st('rest', 600, 'Récupère 10 min en marchant.'),
    st('cooldown', 600, 'Retour au calme de 10 min en Z1.'),
  ]);
}

export function buildVmaDay(): TestingWeekNolioSession {
  return session('run', 'TFCL Track Day™ · VMA · 6 min', TRACK_VMA + ' ' + TRACK_SAFETY, [
    ...warmup(),
    st('active', 360, 'Couvre la plus grande distance possible en 6 min, à allure régulière. Note les mètres exacts.'),
    st('cooldown', 600, 'Retour au calme de 10 min en Z1.'),
  ]);
}

export function buildTrackSeries(profile: TrackProfile = 'standard', express = false): TestingWeekNolioSession {
  const distances = trackDistances(profile, express);
  const title = 'TFCL Track Day™ · ' + (express ? 'CS Express' : 'J2 · Vitesse critique') + ' · ' + distances.join('/') + ' m';
  const notes = [
    'Piste de 400 m, couloir 1. Note chaque chrono, les passages, le ressenti sur 10, le vent et les incidents.',
    TRACK_REST,
    express ? 'Deux chronos donnent une estimation de suivi. Conserve tes zones jusqu’au bilan complet.'
      : 'Prévois 48 à 72 h après les sprints. Trois efforts maximaux dans les mêmes conditions. Validation par le coach dans le bloc 3.',
    TRACK_SAFETY, TRACK_VERSION,
  ];
  const steps: (NolioStepLike | NolioRepStepLike)[] = [...warmup()];
  for (const [i, metres] of distances.entries()) {
    if (i) steps.push(st('rest', 1200, 'Marche ou repose-toi pendant 20 min. Note ton chrono et ton ressenti.'),
      st('rest', 600, 'Trottine très lentement pendant 10 min. Rejoins la ligne avant le bip.'));
    steps.push(dist('active', metres, metres + ' m · ' + trackLaps(metres) + '. Vise ton meilleur chrono, départ maîtrisé et allure régulière.'));
  }
  steps.push(st('cooldown', express ? 600 : 900, 'Retour au calme en Z1 pendant ' + (express ? 10 : 15) + ' min.'));
  return session('run', title, notes.join(' '), steps);
}

export function buildTrackCampaign(profile: TrackProfile = 'standard') {
  return [buildTrackDayNolioSession(), { ...buildTrackSeries(profile), dayIndex: 2 }];
}

export function buildBikeDayNolioSession(): TestingWeekNolioSession {
  // Sprints seulement : les efforts de 5 et 20 min, faits ici après 8 à 10 min de récupération,
  // partaient avec une réserve W′ entamée (≈ 65–86 % reconstituée après 6–15 min, Ferguson 2010).
  // La puissance 5 min et la CP se mesurent dans le « Bike Day · Puissance critique », un autre jour.
  return session('bike', 'TFCL Bike Day™ · Sprints et 30 s', 'Capteur de puissance. Noter les puissances demandées. Efforts maximaux sans cible.' + ' ' + criticalGuide.bike, [
    st('warmup', 900, 'Échauffement progressif Z2 → ouvertures'),
    rep(3, [st('active', 10, 'Sprint maximal 10 s départ arrêté — noter puissance pic et moyenne'), st('rest', 180, 'Récupération')]),
    st('rest', 480, 'Récupération Z1'),
    st('active', 30, 'Effort maximal 30 s (Wingate adapté) — noter puissance moyenne et pic'),
    st('cooldown', 900, 'Retour au calme Z1'),
  ]);
}

/**
 * Days dédiés à la vitesse et à la puissance critiques.
 * Course : J2 ou suivi Express à deux points, du plus long au plus court.
 * Vélo : 12, 5 et 3 min dans la même séance, 30 min de récupération entre chaque — trois durées de
 * 2 à 15 min, rapport 4 (politique TFCL, voir criticalEfforts) ; 30 min de récupération donnent une
 * CP valide (Karsten 2017). Le 5 min sert aussi de PMA mesurée.
 */
export const CRITICAL_DAYS = {
  run: { version: TRACK_VERSION, distancesM: trackDistances('standard', true), restMin: 30, maxSec: 900 },
  bike: { version: 'tfcl-cp-day-v2', durationsSec: [720, 300, 180], restMin: 30, maxSec: 900 },
} as const;

export function buildCriticalTrackDayNolioSession(profile: TrackProfile = 'standard') {
  return buildTrackSeries(profile, true);
}

export function buildCriticalBikeDayNolioSession(): TestingWeekNolioSession {
  const [t1, t2, t3] = CRITICAL_DAYS.bike.durationsSec;
  const rest = st('rest', CRITICAL_DAYS.bike.restMin * 60, 'Récupération très facile complète (Z1), 30 min. Tu peux pédaler très léger ou t’arrêter.');
  return session('bike', 'TFCL Bike Day™ · Puissance critique (12, 5 et 3 min)', [
    'Capteur de puissance, même vélo, home-trainer de préférence (mode résistance fixe, ERG désactivé). Trois efforts maximaux continus, 30 min de récupération entre chacun. Noter la puissance moyenne de chaque effort.',
    'Les trois points donnent la puissance critique (CP) et W′. Le 5 min donne aussi la PMA. La FTP du bilan en découle (CP × 0,965) : le test 20 min n’est plus nécessaire.',
    'Validité : reposé (pas d’intensité la veille), puissance mesurée sans interruption, effort régulier et maximal, mêmes conditions pour les trois efforts. Ne pas partir trop fort : le dosage régulier compte plus que le pic.',
    'Faire les sprints (10 s et 30 s) un autre jour, ou après ce protocole seulement s’il reste du temps : jamais avant.',
    'Version du protocole : ' + CRITICAL_DAYS.bike.version + '.',
  ].join('\n\n'), [
    st('warmup', 900, 'Échauffement progressif Z2, puis 2 ouvertures de 1 min à allure soutenue'),
    st('active', t1, 'Effort maximal 12 min, puissance régulière, ne pars pas trop fort. Noter la puissance moyenne.'),
    rest,
    st('active', t2, 'Effort maximal 5 min, puissance la plus régulière possible. Noter la puissance moyenne.'),
    { ...rest },
    st('active', t3, 'Effort maximal 3 min, puissance la plus régulière possible. Noter la puissance moyenne.'),
    st('cooldown', 600, 'Retour au calme Z1.'),
  ]);
}
