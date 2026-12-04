/**
 * Textes pédagogiques du rapport athlète, écrits à partir des chiffres de l'athlète
 * (demande du coach du 04/12/2026 : les pages « priorités », « puissance par durée » et
 * « VMA / seuil » montraient des chiffres sans dire ce qu'ils signifient ni quoi en faire).
 * Chaque texte répond à : ce que montre le résultat, ce que ça veut dire pour la course,
 * ce qu'on va faire. Affichage seul : rien ici ne modifie les plans.
 */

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
        why: 'C’est la taille de ton moteur aérobie : elle fixe la puissance et la vitesse que tu peux soutenir quelques minutes, et donne de la marge à toutes tes allures.',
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
  return `${head}${meaning} À l’entraînement, l’allure VMA (${vmaPace}) sert aux fractions courtes (30/30, 400 m), l’allure au seuil (${thr}) aux blocs longs de 8 à 20 minutes.`;
}
