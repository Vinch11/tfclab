/**
 * Textes pédagogiques du rapport athlète, écrits à partir des chiffres de l'athlète
 * (demande du coach du 04/12/2026 : les pages « priorités », « puissance par durée » et
 * « VMA / seuil » montraient des chiffres sans dire ce qu'ils signifient ni quoi en faire).
 * Chaque texte répond à : ce que montre le résultat, ce que ça veut dire pour la course,
 * ce qu'on va faire. Affichage seul : rien ici ne modifie les plans.
 */

import { thresholdProgression } from '@/lib/v2/thresholdProgression';

export type ObjectiveFamily = 'long-tri' | 'short-tri' | 'long-run' | 'short-run' | 'other';

/** Famille d'épreuve, depuis la clé ou le libellé de l'objectif (« IM », « Ironman », « Marathon »…). */
export function objectiveFamily(goal: string | null | undefined): ObjectiveFamily {
  const s = String(goal ?? '').toLowerCase();
  if (/ironman|\bim\b|^im$|703|70\.3|half|lcw/.test(s)) return 'long-tri';
  if (/sprint|olymp|\bod\b|triathlon|super/.test(s)) return 'short-tri';
  if (/marathon|trail|ultra/.test(s) && !/semi|half/.test(s)) return 'long-run';
  if (/semi|10k|10 ?km|5k|5 ?km|start/.test(s)) return 'short-run';
  return 'other';
}

const long = (f: ObjectiveFamily) => f === 'long-tri' || f === 'long-run';
const race = (f: ObjectiveFamily) => f === 'long-tri' ? 'un triathlon longue distance' : f === 'long-run' ? 'une course longue' : 'ton épreuve';

export interface Teaching { why: string; action: string; feel: string }

/**
 * Pour une priorité classée : pourquoi elle compte pour la course, ce qu'on va faire, comment
 * l'athlète le sentira. `state` = position du bilan face au repère ; `null` si rien d'utile à dire
 * (ex. une valeur déjà au-dessus d'un repère « plus c'est haut, mieux c'est »).
 */
export function priorityTeaching(key: string, state: string, family: ObjectiveFamily, sport?: string): Teaching | null {
  const below = state === 'below';
  switch (key) {
    case 'tte': {
      if (!below) return null;
      // Texte propre au sport : en triathlon, le TTE vélo et le TTE course sont deux priorités distinctes
      // (rapport du 04/12/2026 : la course reprenait le texte du vélo).
      const run = sport === 'run';
      return {
        why: run
          ? family === 'long-tri' ? 'Sur un triathlon longue distance, c’est ce qui te permet de tenir ton allure à pied jusqu’à la ligne, même après des heures de vélo.'
            : long(family) ? 'Sur une course longue, c’est ce qui te permet de garder ton allure jusqu’au bout sans exploser.'
            : 'C’est ce qui te permet de tenir ton allure de course jusqu’à la ligne.'
          : family === 'long-tri' ? 'Sur un triathlon longue distance, c’est ce qui te permet de garder ta puissance à vélo sans le payer ensuite à pied.'
            : 'C’est ce qui te permet de tenir ta puissance sur les efforts longs à vélo.',
        action: run
          ? 'En course à pied, on allonge progressivement tes blocs à l’allure seuil, de quelques minutes par semaine.'
          : 'À vélo, on allonge progressivement tes blocs au seuil, de quelques minutes par semaine.',
        feel: run
          ? 'Ton allure seuil te paraîtra plus facile à tenir, puis tu pourras la garder plus longtemps.'
          : 'Un même bloc au seuil te paraîtra plus facile, puis tu pourras le prolonger.',
      };
    }
    case 'vma':
      return below ? {
        why: 'C’est ton plafond en course à pied : plus il est haut, plus ton allure de course représente un effort modéré pour toi.',
        action: 'Des fractions courtes et rapides (30/30, 400 m) une fois par semaine, et un test VMA pour vérifier ta valeur.',
        feel: 'Tes allures habituelles te paraîtront plus faciles, à fréquence cardiaque égale.',
      } : null;
    case 'vo2max':
      return below ? {
        why: 'C’est ton plafond d’oxygène : il fixe la puissance et la vitesse que tu peux soutenir quelques minutes, et donne de la marge à toutes tes allures.',
        action: 'Des intervalles de 3 à 5 minutes à intensité élevée, une à deux fois par semaine selon la période.',
        feel: 'Les efforts intenses de quelques minutes deviendront plus soutenables.',
      } : null;
    case 'ftpkg':
      return below ? {
        why: long(family) ? 'C’est ce qui règle ta vitesse à vélo, surtout en montée, et la puissance que tu pourras tenir le jour de la course.' : 'C’est ce qui règle ta vitesse à vélo, surtout en montée et dans les relances.',
        action: 'Des blocs juste sous le seuil et au seuil, et du travail de force à basse cadence.',
        feel: 'Tes sorties à allure soutenue iront plus vite, pour le même ressenti.',
      } : null;
    case 'vlamax':
      if (state === 'above') return {
        why: long(family) ? `Une VLamax élevée brûle vite tes sucres : sur ${race(family)}, tu risques de manquer d’énergie avant la fin.` : 'Une VLamax élevée te donne de la puissance dans les relances, mais te coûte des sucres sur la durée.',
        action: 'Beaucoup d’endurance fondamentale, des blocs longs et réguliers, et peu de sprints pendant cette période.',
        feel: 'Tu finiras tes sorties longues avec plus d’énergie, et tu auras besoin de manger un peu moins pour le même effort.',
      };
      if (below) return {
        why: 'Une VLamax basse économise tes sucres, mais limite ta capacité à relancer et à changer de rythme.',
        action: 'Quelques sprints courts et des relances, en gardant l’essentiel du volume en endurance.',
        feel: 'Tu répondras plus facilement aux changements de rythme.',
      };
      return null;
    case 'csvma':
      return below ? {
        why: 'Ta vitesse critique, la plus haute allure que tu peux tenir sans t’emballer, reste loin de ta VMA : tu n’exploites qu’une partie de ta vitesse maximale.',
        action: 'Des blocs juste sous et autour de ta vitesse critique, et un volume régulier en endurance, plutôt que davantage de fractions VMA.',
        feel: 'Les allures soutenues te paraîtront plus stables, et tu pourras les tenir plus longtemps.',
      } : null;
    case 'fatmax':
      return below ? {
        why: 'Plus ton corps utilise les graisses à une puissance élevée, plus tu économises tes sucres sur une longue épreuve.',
        action: 'Des sorties longues et régulières en endurance fondamentale.',
        feel: 'Tu finiras tes sorties longues avec plus d’énergie.',
      } : null;
    default:
      return null;
  }
}

// Projection pédagogique : aucun dosage, type de séance, fréquence ou progression de charge.
export function athletePriorityTeaching(key: string, state: string, family: ObjectiveFamily, sport?: string): Teaching | null {
  const t = priorityTeaching(key, state, family, sport);
  if (!t) return null;
  if (key === 'tte') return {
    why: sport === 'run' ? 'Le TTE décrit le temps pendant lequel tu peux maintenir ton allure de seuil.' : 'Le TTE décrit le temps pendant lequel tu peux maintenir ta puissance de seuil.',
    action: 'Ton coach suivra ta capacité à soutenir cet effort. La résistance à la fatigue après un effort prolongé est un autre repère.',
    feel: 'On comparera ton aisance et ta stabilité lors de tests comparables.',
  };
  if (key === 'vlamax') return {
    why: 'Ce repère estime la capacité de production rapide d’énergie par la glycolyse. Il aide à comprendre le compromis entre relances et endurance.',
    action: 'Ton coach confrontera cette estimation aux observations de terrain avant de choisir une orientation.',
    feel: 'On suivra ton ressenti, la régularité des efforts et la capacité à les soutenir.',
  };
  return {...t, action: 'Ton coach choisira le travail adapté à ton profil, le fera évoluer et vérifiera ta progression.', feel: 'On vérifiera ensemble si tes efforts deviennent mieux maîtrisés.'};
}

const pct = (v: number) => Math.round(v * 100);
const watt = (v: number) => `${Math.round(v)} W`;
const paceTxt = (sec: number) => `${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, '0')}/km`;
const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v > 0;

/**
 * Lecture du profil vélo à partir de la puissance 5 min et du seuil. Repères habituels :
 * puissance 5 min ≈ 1,15 à 1,35 × seuil chez des athlètes entraînés ; en dessous, profil
 * d'endurance (ou test 5 min incomplet), au-dessus, profil explosif.
 */
export function bikeProfileReading(map5: number | null | undefined, ftp: number | null | undefined, family: ObjectiveFamily, tu: boolean): string | null {
  if (!ok(map5) || !ok(ftp)) return null;
  const r = map5 / ftp, above = pct(r - 1);
  const head = `${tu ? 'Ta' : 'La'} puissance sur 5 min (${watt(map5)}) est ${above} % au-dessus ${tu ? 'de ton' : 'du'} seuil (${watt(ftp)}).`;
  if (r < 1.15) return `${head} C’est peu : soit ${tu ? 'tu as' : 'l’athlète a'} un profil très endurant, soit le test de 5 min n’est pas allé au bout. ${tu ? 'On le vérifiera' : 'À vérifier'} au prochain Bike Day.`;
  if (r < 1.25) return `${head} ${tu ? 'Tu as' : 'C’est'} un profil d’endurance plutôt qu’explosif. ${long(family)
    ? `C’est un atout sur ${race(family)}, où l’on roule presque toujours sous le seuil. Les relances et les bosses courtes demanderont plus d’attention : ${tu ? 'garde ton' : 'garder un'} effort régulier.`
    : 'Sur une épreuve courte, travailler les efforts de 3 à 5 minutes aidera à mieux répondre aux changements de rythme.'}`;
  if (r <= 1.35) return `${head} ${tu ? 'Tu as' : 'C’est'} un profil polyvalent : ${tu ? 'tu tiens' : 'il tient'} bien le seuil et ${tu ? 'tu gardes' : 'garde'} de la réserve pour les relances.`;
  return `${head} ${tu ? 'Tu as' : 'C’est'} un profil explosif, avec beaucoup de réserve au-dessus du seuil. ${long(family)
    ? `Sur ${race(family)}, l’enjeu sera de rester régulier et de ne pas dépenser cette réserve trop tôt ; allonger le temps tenu au seuil est la meilleure progression.`
    : 'C’est un atout dans les relances ; allonger le temps tenu au seuil complétera ce profil.'}`;
}

/** Lecture VMA / allure au seuil (seuil habituellement à 82–90 % de la VMA) et usage à l'entraînement. */
export function runLandmarkReading(vma: number | null | undefined, thresholdSecPerKm: number | null | undefined, tu: boolean): string | null {
  if (!ok(vma) || !ok(thresholdSecPerKm)) return null;
  const ratio = 3600 / thresholdSecPerKm / vma, p = pct(ratio);
  const vmaPace = paceTxt(3600 / vma), thr = paceTxt(thresholdSecPerKm);
  const head = `${tu ? 'Ton allure' : 'L’allure'} au seuil (${thr}) représente ${p} % de ${tu ? 'ta' : 'la'} VMA (${vmaPace}).`;
  const meaning = ratio > 0.9
    ? ` C’est au-dessus de la plage habituelle (82–90 %) : soit ${tu ? 'ton endurance' : 'l’endurance'} est remarquable, soit ${tu ? 'ta' : 'la'} VMA est sous-estimée. Le prochain Track Day le dira.`
    : ratio >= 0.82
      ? ` C’est dans la plage habituelle (82–90 %) : ${tu ? 'ton endurance' : 'l’endurance'} tire bien parti de ${tu ? 'ta' : 'la'} vitesse maximale.`
      : ` C’est sous la plage habituelle (82–90 %) : il y a de la marge pour tenir plus longtemps une allure proche de ${tu ? 'ta' : 'la'} VMA. Les blocs au seuil sont ${tu ? 'ta' : 'la'} meilleure progression.`;
  return `${head}${meaning} À l’entraînement, l’allure VMA (${vmaPace}) sert aux fractions courtes (30/30, 400 m), l’allure au seuil (${thr}) aux blocs longs de 8 à 30 minutes.`;
}

// ── Exemples concrets « avec tes chiffres » (demande du coach du 04/12/2026) ─────────────

/** Plage d'une zone du plan pour un sport (ex. Z5 vélo → « 181–195 W »), ou null. */
export type ZoneLookup = (sport: string, zone: string) => string | null;

/** Une image simple pour chaque notion clé. */
export const IMAGE: Record<string, string> = {
  tte: 'Le TTE indique combien de temps tu peux tenir un effort de référence au seuil, pas combien de temps tu peux rouler ou courir en endurance.',
  vma: 'C’est ta vitesse de pointe tenable quelques minutes, comme le régime maximal d’une voiture.',
  vo2max: 'C’est comme la cylindrée d’une voiture : la quantité d’oxygène que ton corps peut utiliser.',
  vlamax: 'C’est la vitesse à laquelle tu vides ton réservoir de sucre quand tu accélères.',
  fatmax: 'C’est l’intensité où ton corps roule surtout aux graisses, un carburant dont tu as d’énormes réserves.',
  ftpkg: 'C’est le rapport poids/puissance, comme pour une voiture : à puissance égale, plus léger monte plus vite.',
};

const minutes = (v: number) => `${Math.round(v)} min`;
const lowerFirst = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/** Séance VMA type, unique pour tout le rapport (priorité VMA et page VMA / seuil). */
export function vmaSession(vma: number): string {
  return `Séance VMA type : 10 × 30 s à ${paceTxt(3600 / vma)} (ta VMA), avec 30 s de footing lent entre chaque.`;
}

/** Encadré « Concrètement pour toi » d'une priorité, avec les zones et valeurs de l'athlète. */
export function priorityExample(key: string, state: string, sport: string, value: number | null, target: number | null, zone: ZoneLookup): string | null {
  const below = state === 'below';
  const z = (id: string) => zone(sport, id);
  switch (key) {
    case 'tte': {
      const z5 = z('Z5');
      const prog = thresholdProgression(value);
      if (!below || !ok(value) || !z5 || !prog) return null;
      // Même progression que le plan (thresholdRepsForTte) : l'athlète lit une seule consigne.
      const next = prog.long
        ? 'Chaque semaine, ajoute 5 min par bloc, jusqu’à 2 × 30 min'
        : 'Chaque semaine, ajoute 2 à 3 min par bloc, jusqu’à 2 × 20 à 30 min';
      const rec = prog.long ? 5 : 3;
      return `Aujourd’hui, tu tiens ${minutes(value)} à ton seuil (${z5}). En séance : ${prog.reps} × ${prog.rep} min à ${z5}, avec ${rec} min faciles entre les blocs. ${next}${ok(target) ? ` : c’est ce qui te rapproche de ton repère de ${minutes(target)}` : ''}.`;
    }
    case 'vma': {
      if (!below || !ok(value)) return null;
      return `${vmaSession(value)} Ajoute 2 répétitions chaque semaine, jusqu’à 16.`;
    }
    case 'vo2max': {
      const z6 = z('Z6');
      if (!below || !z6) return null;
      return sport === 'run'
        ? `Séance type : 5 × 3 min à ${z6}, avec 2 min de footing entre chaque.`
        : `Séance type : 5 × 4 min à ${z6}, avec 3 min faciles entre chaque.`;
    }
    case 'ftpkg': {
      const z4 = z('Z4b') ?? z('Z4a');
      if (!below || !z4) return null;
      return `Séance type : 3 × 12 min à ${z4}, avec 4 min faciles entre chaque ; une fois par semaine, une montée de 10 min à basse cadence (60–70 tr/min) dans la même zone.`;
    }
    case 'vlamax': {
      const z2 = z('Z2');
      if (state !== 'above' || !z2) return null;
      return `Sortie type : 2 h 30 à 3 h à ${z2}, sans accélération au-dessus de cette plage, même dans les bosses.`;
    }
    case 'fatmax': {
      const z2 = z('Z2');
      if (!below || !z2) return null;
      return `Sortie longue type : 2 h 30 à ${z2}, en mangeant régulièrement dès la première heure.`;
    }
    default:
      return null;
  }
}

/** Exemple concret pour le profil vélo : quoi faire dans une bosse ou une relance. */
export function bikeProfileExample(map5: number | null | undefined, ftp: number | null | undefined, family: ObjectiveFamily, tu: boolean): string | null {
  if (!ok(map5) || !ok(ftp)) return null;
  const r = map5 / ftp;
  if (r < 1.15) return null;
  if (r < 1.25) return long(family)
    ? `Concrètement : sur une bosse de 2 km, ${tu ? 'reste autour de ' + watt(ftp) + ', même si tu as envie de pousser plus' : 'rester autour de ' + watt(ftp)}. La réserve au-dessus du seuil est petite : mieux vaut perdre 20 secondes dans la montée que plusieurs minutes à la fin de l’épreuve.`
    : `Concrètement : des séances de 6 × 3 min à ${watt(map5 * 0.95)}–${watt(map5)} aident à mieux répondre aux changements de rythme.`;
  return long(family)
    ? `Concrètement : dans une relance ou une bosse courte, ${tu ? 'ne dépasse pas' : 'ne pas dépasser'} ${watt(map5)} plus de 30 secondes, puis ${tu ? 'reviens' : 'revenir'} à ton allure de course.`
    : null;
}

/** Séances types avec les allures de l'athlète. */
export function runSessionExamples(vma: number | null | undefined, thresholdSecPerKm: number | null | undefined): string | null {
  if (!ok(vma) || !ok(thresholdSecPerKm)) return null;
  return `Concrètement, ${lowerFirst(vmaSession(vma))} Pour le seuil, des blocs de 8 à 30 min à ${paceTxt(thresholdSecPerKm)}, allongés de semaine en semaine.`;
}

/** Glucides à prévoir sur la durée d'un segment, en équivalent gels de 25 g. */
export function carbsExample(label: string, gh: [number, number], minutesOnCourse: number | null | undefined): string | null {
  if (!ok(minutesOnCourse) || minutesOnCourse < 60) return null;
  const h = minutesOnCourse / 60;
  const lo = Math.round(gh[0] * h / 5) * 5, hi = Math.round(gh[1] * h / 5) * 5;
  const total = lo === hi ? `${lo} g` : `${lo} à ${hi} g`;
  const gels = Math.round(((lo + hi) / 2) / 25);
  const dur = h >= 1.5 ? `${(Math.round(h * 2) / 2).toString().replace('.', ',')} h` : `${Math.round(minutesOnCourse)} min`;
  return `${label} : sur environ ${dur}, cela fait ${total} de glucides au total, l’équivalent d’environ ${gels} gels de 25 g (ou de boisson et de barres). Commence dès la première demi-heure et répartis toutes les 15 à 20 minutes.`;
}
