/**
 * Bilan fonctionnel — protocole FMS, version conservée avec chaque bilan.
 *
 * Source des critères : « FMS Level 1 Manual », V2.9, novembre 2021 (Functional Movement Systems),
 * relu le 18/12/2026. Les formulations sont originales (paraphrases en français), jamais copiées.
 * Deux écarts volontaires avec les fiches courantes, parce que le manuel les fixe ainsi :
 *  - stabilité rotatoire : le score 2 reste le geste du même côté (main et genou non décollés
 *    ensemble ou sortie de l'axe), il n'existe plus de variante diagonale dans cette version ;
 *  - mobilité des épaules : un écart égal à la limite se cote au score inférieur.
 * Module d'affichage : jamais lu par le Compass, les limiteurs, les plans ou Nolio.
 */

export const PROTOCOL_VERSION = "FMS-L1-V2.9-2021-11";
export const PROTOCOL_LABEL = "FMS · manuel niveau 1, V2.9 (novembre 2021)";

export const PROTOCOL_SOURCES = [
  {
    label: "FMS Level 1 Manual V2.9, novembre 2021 (Functional Movement Systems)",
    url: "https://fmscontent.blob.core.windows.net/content/2022%20Manuals/FMS%20Level%201%20Manual%20V2.9%20-%20nov%202021.pdf",
    use: "Mise en place, critères de cotation, tests de dégagement, feuille de score",
  },
  {
    label: "Cook, Burton, Hoogenboom, Voight (2014) — Functional Movement Screening, partie 1",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4060319/",
    use: "Principes et trois premiers mouvements (version antérieure à 2020)",
  },
  {
    label: "Cook, Burton, Hoogenboom, Voight (2014) — Functional Movement Screening, partie 2",
    url: "https://pmc.ncbi.nlm.nih.gov/articles/PMC4127517/",
    use: "Quatre derniers mouvements (ancienne stabilité rotatoire coude-genou, non utilisée ici)",
  },
] as const;

export const PROTOCOL_RULES = [
  "Aucun échauffement ni étirement avant le bilan.",
  "Trois essais au maximum par mouvement ; le meilleur essai est retenu.",
  "Douleur pendant un mouvement ou son test de dégagement : score 0, on arrête ce mouvement.",
  "Une douleur s'oriente vers un professionnel de santé. Ce bilan ne pose aucun diagnostic.",
  "Passation de préférence par une personne formée au FMS.",
] as const;

export type TestId =
  | "deep_squat"
  | "hurdle_step"
  | "inline_lunge"
  | "shoulder_mobility"
  | "aslr"
  | "trunk_pushup"
  | "rotary_stability";

export const TEST_ORDER: TestId[] = [
  "deep_squat",
  "hurdle_step",
  "inline_lunge",
  "shoulder_mobility",
  "aslr",
  "trunk_pushup",
  "rotary_stability",
];

export type ClearingKind = "none" | "single" | "per_side";

export interface TestDefinition {
  id: TestId;
  name: string;
  short: string;
  pattern: string;
  bilateral: boolean;
  /** Ce que désigne « côté gauche / droit » pour ce mouvement. */
  sideRule?: string;
  equipment: string;
  goal: string;
  steps: string[];
  /** Critères par score, 3 → 1. Le 0 (douleur) est commun à tous les mouvements. */
  criteria: Record<1 | 2 | 3, string[]>;
  compensations: string[];
  clearing?: { kind: Exclude<ClearingKind, "none">; name: string; steps: string };
  manualPage: string;
}

export const TESTS: Record<TestId, TestDefinition> = {
  deep_squat: {
    id: "deep_squat",
    name: "Squat profond",
    short: "Squat",
    pattern: "Appui symétrique",
    bilateral: false,
    equipment: "Bâton, planche",
    goal: "Descendre en appui symétrique avec chevilles, genoux, hanches et épaules en amplitude complète.",
    steps: [
      "Pieds largeur d'épaules, pointes vers l'avant.",
      "Bâton sur la tête, coudes à 90°, puis bras tendus au-dessus de la tête.",
      "Descendre le plus bas possible, talons au sol, tenir 1 s, remonter.",
      "Si le 3 n'est pas atteint : refaire talons sur la planche.",
    ],
    criteria: {
      3: [
        "Cuisses sous l'horizontale",
        "Tronc parallèle aux tibias ou plus vertical",
        "Genoux dans l'axe des pieds",
        "Bâton au-dessus des pieds",
      ],
      2: ["Mêmes quatre critères, talons surélevés sur la planche"],
      1: ["Un critère manque encore avec la planche"],
    },
    compensations: ["Talons décollés", "Genoux vers l'intérieur", "Tronc penché", "Bâton en avant des pieds", "Pieds qui tournent"],
    manualPage: "p. 18–20",
  },
  hurdle_step: {
    id: "hurdle_step",
    name: "Franchissement de haie",
    short: "Haie",
    pattern: "Passage sur un appui",
    bilateral: true,
    sideRule: "Côté = jambe qui franchit",
    equipment: "Haie réglable, bâton",
    goal: "Tenir un appui stable pendant que l'autre jambe franchit un obstacle haut.",
    steps: [
      "Corde à la hauteur de la tubérosité tibiale.",
      "Pieds joints, orteils contre la base ; bâton sur les épaules, derrière la nuque.",
      "Lever la jambe, franchir, poser le talon au sol, revenir.",
      "Geste lent et contrôlé, les deux côtés.",
    ],
    criteria: {
      3: ["Hanche, genou et cheville restent alignés", "Bassin et bas du dos stables", "Bâton parallèle à la haie"],
      2: ["Franchit, mais avec une compensation : alignement perdu, bas du dos qui bouge ou bâton qui s'incline"],
      1: ["Corde touchée ou non franchie", "Perte d'équilibre"],
    },
    compensations: ["Pied ou genou qui s'ouvre", "Bassin qui bascule", "Bâton incliné", "Tronc penché"],
    manualPage: "p. 22–24",
  },
  inline_lunge: {
    id: "inline_lunge",
    name: "Fente en ligne",
    short: "Fente",
    pattern: "Appui décalé",
    bilateral: true,
    sideRule: "Côté = jambe avant",
    equipment: "Planche graduée, bâton",
    goal: "Descendre et remonter sur une base étroite, tronc stable.",
    steps: [
      "Orteils du pied arrière sur le repère ; talon avant à une longueur de tibia.",
      "Bâton vertical dans le dos : tête, haut du dos, sacrum. Main opposée au pied avant en haut.",
      "Descendre : le genou arrière touche la planche derrière le talon avant, puis remonter.",
    ],
    criteria: {
      3: [
        "Trois contacts du bâton conservés, bâton vertical",
        "Tronc immobile",
        "Bâton et pieds dans l'axe",
        "Genou posé au centre de la planche",
        "Pied avant inchangé",
      ],
      2: ["Mouvement terminé, mais avec une compensation sur l'un de ces critères"],
      1: ["Sortie de la planche (perte d'équilibre)", "Mouvement non terminé", "Mise en place impossible"],
    },
    compensations: ["Contact du bâton perdu", "Bâton incliné", "Tronc qui bouge", "Genou hors du centre", "Talon avant décollé"],
    manualPage: "p. 26–27",
  },
  shoulder_mobility: {
    id: "shoulder_mobility",
    name: "Mobilité des épaules",
    short: "Épaules",
    pattern: "Membres supérieurs en opposition",
    bilateral: true,
    sideRule: "Côté = bras du haut",
    equipment: "Règle ou bâton gradué",
    goal: "Rapprocher les deux poings dans le dos en un seul geste.",
    steps: [
      "Mesurer la main : du pli distal du poignet au bout du doigt le plus long.",
      "Debout, pieds joints, poings fermés, pouces à l'intérieur.",
      "En un geste : un poing par-dessus l'épaule, l'autre par le bas du dos. Ne pas « grignoter » ensuite.",
      "Mesurer l'écart entre les deux poings.",
    ],
    criteria: {
      3: ["Écart inférieur à une longueur de main"],
      2: ["Écart inférieur à une fois et demie la main"],
      1: ["Écart plus grand"],
    },
    compensations: ["Poings rapprochés après coup", "Tête ou cou qui avance", "Tronc qui s'incline"],
    clearing: {
      kind: "per_side",
      name: "Dégagement d'épaule",
      steps: "Paume sur l'épaule opposée, lever le coude le plus haut possible sans décoller la paume. Douleur = 0 pour le mouvement.",
    },
    manualPage: "p. 32–34",
  },
  aslr: {
    id: "aslr",
    name: "Élévation active jambe tendue",
    short: "Jambe tendue",
    pattern: "Membres inférieurs en opposition",
    bilateral: true,
    sideRule: "Côté = jambe levée",
    equipment: "Planche sous les genoux, bâton",
    goal: "Lever une jambe tendue en gardant l'autre jambe et le bassin immobiles : contrôle du bassin autant que souplesse.",
    steps: [
      "Sur le dos, bras le long du corps paumes vers le haut, creux des genoux sur la planche, pieds joints, orteils vers le haut.",
      "Bâton vertical à mi-cuisse (milieu entre l'épine iliaque antéro-supérieure et le milieu de la rotule).",
      "Lever la jambe tendue ; l'autre genou reste au contact de la planche.",
      "Lire où tombe la verticale de la malléole.",
    ],
    criteria: {
      3: ["Malléole à la verticale entre la mi-cuisse et l'épine iliaque", "Jambe au sol immobile"],
      2: ["Malléole entre la mi-cuisse et l'interligne du genou", "Jambe au sol immobile"],
      1: ["Malléole en dessous de l'interligne du genou"],
    },
    compensations: ["Genou au sol qui se décolle", "Pied au sol qui tourne", "Genou levé qui fléchit", "Bassin qui bascule"],
    manualPage: "p. 36–38",
  },
  trunk_pushup: {
    id: "trunk_pushup",
    name: "Pompe de stabilité du tronc",
    short: "Pompe",
    pattern: "Gainage dans le plan sagittal",
    bilateral: false,
    equipment: "Sol",
    goal: "Se soulever d'un bloc : le tronc résiste à l'extension pendant la poussée.",
    steps: [
      "À plat ventre, bras tendus devant, mains largeur d'épaules.",
      "Ramener les pouces au repère : haut du front (homme), menton (femme).",
      "Jambes jointes, orteils en appui, genoux tendus, coudes légèrement décollés.",
      "Une pompe d'un seul bloc. Sinon, descendre les mains : menton (homme), clavicules (femme).",
    ],
    criteria: {
      3: ["Homme : pouces au haut du front", "Femme : pouces au menton", "Corps soulevé d'un bloc"],
      2: ["Homme : pouces au menton", "Femme : pouces aux clavicules", "Corps soulevé d'un bloc"],
      1: ["Pas de pompe d'un bloc à la position basse"],
    },
    compensations: ["Bassin en retard", "Bas du dos qui se creuse", "Mains qui glissent vers le bas"],
    clearing: {
      kind: "single",
      name: "Dégagement en extension",
      steps: "À plat ventre, mains sous les épaules, redresser le haut du corps bras tendus, bassin au sol. Douleur = 0 pour le mouvement.",
    },
    manualPage: "p. 40–42",
  },
  rotary_stability: {
    id: "rotary_stability",
    name: "Stabilité rotatoire",
    short: "Rotation",
    pattern: "Gainage dans les trois plans",
    bilateral: true,
    sideRule: "Côté = bras et jambe qui bougent",
    equipment: "Planche au sol",
    goal: "Bouger bras et jambe du même côté sans perdre l'axe : résistance à la rotation.",
    steps: [
      "À quatre pattes, planche entre mains et genoux ; pouces, genoux et pieds au contact, orteils vers l'arrière.",
      "Décoller ensemble la main et le genou du même côté.",
      "Sans reposer : toucher l'extérieur de la cheville, tendre bras devant et jambe derrière dans l'axe de la planche.",
      "Retoucher la cheville, puis revenir.",
    ],
    criteria: {
      3: [
        "Main et genou décollent ensemble",
        "Bras et jambe restent dans l'axe de la planche",
        "Doigts sur la malléole externe",
        "Coude et genou complètement tendus",
      ],
      2: ["Geste terminé (cheville touchée, extension complète), mais main et genou non décollés ensemble ou sortie de l'axe"],
      1: ["Perte d'équilibre (main ou pied reposé)", "Cheville non touchée", "Extension incomplète", "Mise en place impossible"],
    },
    compensations: ["Main et genou décalés", "Sortie de l'axe", "Bassin qui tourne", "Appui repris en cours de geste"],
    clearing: {
      kind: "single",
      name: "Dégagement en flexion",
      steps: "À quatre pattes, reculer les fesses vers les talons, poitrine vers les cuisses, mains loin devant. Douleur = 0 pour le mouvement.",
    },
    manualPage: "p. 44–46",
  },
};

/** Mobilité de cheville : complément, jamais additionné au total. */
export const ANKLE = {
  name: "Mobilité de cheville",
  short: "Cheville",
  equipment: "Planche avec repère, bâton d'équilibre",
  sideRule: "Côté = pied arrière",
  goal: "Vérifier que la cheville ne freine pas les autres mouvements. Complément : hors total.",
  steps: [
    "Chaussures lacées. Pieds en ligne, talon du pied avant contre les orteils du pied arrière.",
    "Repère de départ au bord avant de la malléole interne du pied avant ; bâton pour l'équilibre.",
    "Fléchir et avancer le genou arrière le plus loin possible, talon arrière au sol.",
    "Trois essais par côté ; demander où l'athlète sent l'étirement.",
  ],
  results: {
    green: { label: "Vert", detail: "Le genou dépasse la malléole interne du pied avant" },
    yellow: { label: "Orange", detail: "Le genou s'arrête dans la largeur de la malléole" },
    red: { label: "Rouge", detail: "Le genou n'atteint pas la malléole" },
    not_tested: { label: "Non testé", detail: "Côté non évalué" },
  },
  manualPage: "p. 28–29, 47",
} as const;

/** Pistes génériques, non prescriptives, proposées au coach qui les édite. Jamais pour une douleur. */
export const GENERIC_IDEAS: Record<TestId | "ankle", string> = {
  deep_squat: "Squat : mobilité de cheville et de hanche, squat assisté avec appui, travail des bras au-dessus de la tête.",
  hurdle_step: "Haie : équilibre sur un appui, montée de genou contrôlée, stabilité du bassin en appui unipodal.",
  inline_lunge: "Fente : position demi-genou, fente arrière lente, contrôle du tronc sur base étroite.",
  shoulder_mobility: "Épaules : mobilité thoracique en rotation et extension, mouvements d'épaule lents en amplitude.",
  aslr: "Jambe tendue : abaissement de jambe contrôlé, mobilité de hanche, gainage du bassin jambe au sol.",
  trunk_pushup: "Pompe : gainage planche, pompe inclinée mains surélevées, descente lente.",
  rotary_stability: "Rotation : quadrupédie stable, appuis croisés lents, gainage anti-rotation.",
  ankle: "Cheville : mobilité en charge genou vers l'avant, mollets, vérifier les chaussures utilisées.",
};
