/**
 * Schémas originaux des positions de départ et d'arrivée (tracés à la main pour ce module, aucune
 * image reprise du manuel). Vue de profil sauf indication. Membres « far » = côté éloigné.
 * Repère : 200 × 160, sol à y = 140.
 */
import type { TestId } from "./protocol";

type P = [number, number];
export type Shape =
  | { t: "limb"; pts: P[]; far?: boolean }
  | { t: "head"; c: P }
  | { t: "stick"; a: P; b: P }
  | { t: "stickEnd"; c: P }
  | { t: "board"; x1: number; x2: number; y?: number; h?: number }
  | { t: "prop"; pts: P[] }
  | { t: "ref"; a: P; b: P }
  | { t: "arc"; a: P; c: P; b: P }
  | { t: "dot"; c: P }
  | { t: "zone"; x1: number; x2: number; tone: "good" | "mid" | "low"; label?: string }
  | { t: "text"; p: P; s: string; anchor?: "start" | "middle" | "end" };

export interface Figure {
  title: string;
  caption: string;
  shapes: Shape[];
}

const limb = (pts: P[], far = false): Shape => ({ t: "limb", pts, far });
const head = (x: number, y: number): Shape => ({ t: "head", c: [x, y] });
const text = (x: number, y: number, s: string, anchor: "start" | "middle" | "end" = "start"): Shape => ({ t: "text", p: [x, y], s, anchor });

export const FIGURES: Record<TestId | "ankle", Figure[]> = {
  deep_squat: [
    {
      title: "Départ",
      caption: "Pieds largeur d'épaules, bâton à bout de bras au-dessus de la tête.",
      shapes: [
        limb([[94, 140], [112, 140]]),
        limb([[100, 138], [100, 108], [100, 78], [100, 40]]),
        limb([[100, 40], [103, 21], [104, 3]]),
        head(101, 27),
        { t: "stickEnd", c: [104, 1] },
        text(112, 5, "bâton"),
      ],
    },
    {
      title: "Arrivée",
      caption: "Cuisses sous l'horizontale, tronc parallèle aux tibias, bâton au-dessus des pieds, talons au sol.",
      shapes: [
        { t: "ref", a: [100, 54], b: [100, 138] },
        limb([[88, 140], [108, 140]]),
        limb([[92, 138], [112, 112], [84, 120], [107, 90]]),
        limb([[107, 90], [103, 71], [100, 52]]),
        head(113, 78),
        { t: "stickEnd", c: [100, 50] },
        { t: "ref", a: [70, 112], b: [128, 112] },
        text(130, 115, "horizontale"),
        text(84, 155, "talons au sol", "end"),
      ],
    },
  ],
  hurdle_step: [
    {
      title: "Départ",
      caption: "Pieds joints, orteils contre la base, bâton sur les épaules. Corde à hauteur de la tubérosité tibiale.",
      shapes: [
        { t: "prop", pts: [[104, 140], [104, 112]] },
        { t: "dot", c: [104, 112] },
        text(110, 115, "corde"),
        limb([[84, 140], [102, 140]]),
        limb([[88, 138], [88, 108], [88, 78], [88, 40]]),
        limb([[88, 40], [97, 52], [86, 43]]),
        head(89, 27),
        { t: "stickEnd", c: [84, 42] },
      ],
    },
    {
      title: "Arrivée",
      caption: "La jambe franchit la corde, le talon touche le sol, puis retour. Bassin et bâton restent de niveau.",
      shapes: [
        { t: "prop", pts: [[104, 140], [104, 112]] },
        { t: "dot", c: [104, 112] },
        limb([[84, 140], [102, 140]], true),
        limb([[88, 138], [88, 108], [88, 78]], true),
        limb([[88, 78], [88, 40]]),
        limb([[88, 78], [105, 103], [121, 135]]),
        limb([[121, 135], [129, 126]]),
        { t: "arc", a: [96, 126], c: [106, 88], b: [122, 122] },
        limb([[88, 40], [97, 52], [86, 43]]),
        head(89, 27),
        { t: "stickEnd", c: [84, 42] },
        text(130, 150, "talon au sol", "middle"),
      ],
    },
  ],
  inline_lunge: [
    {
      title: "Départ",
      caption: "Pieds en ligne sur la planche, écartés d'une longueur de tibia. Bâton : tête, haut du dos, sacrum.",
      shapes: [
        { t: "board", x1: 40, x2: 160 },
        limb([[58, 140], [76, 140]], true),
        limb([[60, 138], [74, 110], [88, 84]], true),
        limb([[112, 140], [130, 140]]),
        limb([[114, 138], [102, 110], [88, 84], [88, 46]]),
        limb([[88, 46], [79, 62], [83, 78]], true),
        limb([[88, 46], [96, 53], [84, 42]]),
        head(89, 33),
        { t: "stick", a: [82, 20], b: [82, 92] },
        { t: "ref", a: [76, 150], b: [112, 150] },
        text(94, 158, "longueur du tibia", "middle"),
      ],
    },
    {
      title: "Arrivée",
      caption: "Le genou arrière touche la planche derrière le talon avant. Bâton vertical, trois contacts gardés.",
      shapes: [
        { t: "board", x1: 40, x2: 160 },
        limb([[100, 104], [106, 137], [78, 132], [76, 140]], true),
        limb([[112, 140], [130, 140]]),
        limb([[114, 138], [128, 110], [100, 104], [100, 66]]),
        limb([[100, 66], [91, 82], [95, 98]], true),
        limb([[100, 66], [108, 73], [96, 62]]),
        head(101, 53),
        { t: "stick", a: [94, 40], b: [94, 112] },
        { t: "dot", c: [106, 138] },
        text(104, 154, "genou derrière le talon", "middle"),
      ],
    },
  ],
  ankle: [
    {
      title: "Départ",
      caption: "Pieds en ligne, talon avant contre orteils arrière. Bâton pour l'équilibre. La cheville testée est celle du pied arrière.",
      shapes: [
        { t: "board", x1: 40, x2: 160 },
        limb([[86, 140], [106, 140]], true),
        limb([[90, 138], [86, 109], [80, 80]], true),
        limb([[66, 140], [86, 140]]),
        limb([[70, 138], [75, 109], [80, 80], [80, 42]]),
        limb([[80, 42], [98, 54], [115, 64]]),
        head(81, 29),
        { t: "stick", a: [116, 140], b: [116, 48] },
        { t: "dot", c: [90, 136] },
        text(90, 154, "malléole interne", "middle"),
      ],
    },
    {
      title: "Arrivée",
      caption: "Genou arrière le plus loin possible vers l'avant, talon au sol. Lecture par rapport à la malléole interne du pied avant.",
      shapes: [
        { t: "board", x1: 40, x2: 160 },
        { t: "zone", x1: 60, x2: 88.5, tone: "low", label: "rouge" },
        { t: "zone", x1: 88.5, x2: 92.5, tone: "mid" },
        { t: "zone", x1: 92.5, x2: 130, tone: "good", label: "vert" },
        limb([[86, 140], [106, 140]], true),
        limb([[90, 138], [102, 110], [80, 88]], true),
        limb([[66, 140], [86, 140]]),
        limb([[70, 138], [95, 114], [80, 88], [80, 50]]),
        limb([[80, 50], [98, 60], [115, 70]]),
        head(81, 37),
        { t: "stick", a: [116, 140], b: [116, 52] },
        { t: "ref", a: [95, 114], b: [95, 146] },
        { t: "dot", c: [95, 114] },
        text(60, 130, "talon au sol", "end"),
      ],
    },
  ],
  shoulder_mobility: [
    {
      title: "Départ · vue de dos",
      caption: "Debout, pieds joints, poings fermés, pouces à l'intérieur.",
      shapes: [
        limb([[80, 44], [120, 44]]),
        limb([[100, 44], [100, 100]]),
        limb([[88, 100], [112, 100]]),
        limb([[88, 100], [92, 140]]),
        limb([[112, 100], [108, 140]]),
        limb([[80, 44], [76, 70], [74, 94]]),
        limb([[120, 44], [124, 70], [126, 94]]),
        head(100, 26),
        { t: "dot", c: [74, 96] },
        { t: "dot", c: [126, 96] },
      ],
    },
    {
      title: "Arrivée · vue de dos",
      caption: "Un poing par-dessus l'épaule, l'autre par le bas du dos, en un seul geste. On mesure l'écart entre les poings.",
      shapes: [
        limb([[80, 44], [120, 44]]),
        limb([[100, 44], [100, 100]]),
        limb([[88, 100], [112, 100]]),
        limb([[88, 100], [92, 140]]),
        limb([[112, 100], [108, 140]]),
        limb([[120, 44], [117, 15], [104, 46]]),
        limb([[80, 44], [73, 74], [96, 66]]),
        head(100, 26),
        { t: "dot", c: [104, 47] },
        { t: "dot", c: [96, 66] },
        { t: "ref", a: [112, 50], b: [108, 64] },
        text(128, 60, "écart mesuré"),
        text(100, -3, "bras du haut = côté coté", "middle"),
      ],
    },
    {
      title: "Dégagement · vue de face",
      caption: "Paume sur l'épaule opposée, lever le coude sans décoller la paume.",
      shapes: [
        limb([[80, 44], [120, 44]]),
        limb([[100, 44], [100, 100]]),
        limb([[88, 100], [112, 100]]),
        limb([[88, 100], [92, 140]]),
        limb([[112, 100], [108, 140]]),
        limb([[120, 44], [124, 70], [126, 94]], true),
        limb([[80, 44], [99, 35], [118, 43]]),
        head(100, 20),
        { t: "arc", a: [84, 38], c: [78, 28], b: [84, 16] },
      ],
    },
  ],
  aslr: [
    {
      title: "Départ",
      caption: "Sur le dos, paumes vers le haut, planche sous les genoux. Bâton vertical à mi-cuisse.",
      shapes: [
        { t: "board", x1: 110, x2: 130, y: 135, h: 5 },
        limb([[40, 132], [88, 132], [120, 132], [152, 132]]),
        limb([[152, 132], [152, 120]]),
        limb([[44, 137], [84, 137]], true),
        head(28, 130),
        { t: "stick", a: [104, 132], b: [104, 60] },
        { t: "dot", c: [88, 127] },
        { t: "dot", c: [120, 127] },
        text(88, 120, "épine iliaque", "end"),
        text(108, 64, "mi-cuisse"),
        text(124, 122, "genou"),
      ],
    },
    {
      title: "Arrivée",
      caption: "Jambe levée tendue, l'autre genou au contact de la planche. On lit où tombe la verticale de la malléole.",
      shapes: [
        { t: "board", x1: 110, x2: 130, y: 135, h: 5 },
        { t: "zone", x1: 88, x2: 104, tone: "good", label: "3" },
        { t: "zone", x1: 104, x2: 120, tone: "mid", label: "2" },
        { t: "zone", x1: 120, x2: 152, tone: "low", label: "1" },
        limb([[88, 132], [120, 132], [152, 132]], true),
        limb([[152, 132], [152, 120]], true),
        limb([[40, 132], [88, 132]]),
        limb([[44, 137], [84, 137]], true),
        limb([[88, 132], [94, 100], [99, 68]]),
        limb([[99, 68], [88, 66]]),
        head(28, 130),
        { t: "stick", a: [104, 132], b: [104, 60] },
        { t: "ref", a: [99, 72], b: [99, 130] },
        { t: "dot", c: [99, 70] },
        text(94, 60, "malléole", "end"),
      ],
    },
  ],
  trunk_pushup: [
    {
      title: "Départ",
      caption: "À plat ventre, jambes jointes et tendues, orteils en appui, coudes légèrement décollés et regard au sol. Placer les pouces selon les repères de cotation ci-dessous.",
      shapes: [
        limb([[34, 133], [30, 140]]),
        limb([[34, 133], [64, 134], [94, 134], [142, 133]]),
        limb([[142, 131], [147, 121], [160, 139]]),
        head(154, 130),
        { t: "ref", a: [161, 144], b: [161, 152] },
        { t: "ref", a: [148, 144], b: [148, 152] },
        text(165, 152, "front (H)"),
        text(145, 152, "menton (F)", "end"),
      ],
    },
    {
      title: "Arrivée",
      caption: "Pousser sans déplacer les mains. Poitrine et bassin montent ensemble, coudes tendus à l’arrivée, sans creuser le dos.",
      shapes: [
        { t: "ref", a: [40, 124], b: [150, 88] },
        limb([[36, 133], [32, 140]]),
        limb([[36, 133], [74, 121], [102, 112], [150, 96]]),
        limb([[150, 96], [155, 117], [160, 139]]),
        head(162, 90),
        text(92, 96, "d'un bloc", "middle"),
      ],
    },
    {
      title: "Dégagement",
      caption: "Mains sous les épaules, redresser le haut du corps bras tendus, bassin au sol.",
      shapes: [
        limb([[30, 136], [92, 136]]),
        limb([[92, 136], [132, 102]]),
        limb([[132, 102], [135, 121], [137, 139]]),
        head(140, 90),
        { t: "arc", a: [112, 128], c: [112, 112], b: [124, 100] },
      ],
    },
  ],
  rotary_stability: [
    {
      title: "Départ",
      caption: "À quatre pattes : mains sous les épaules, genoux sous les hanches. Pouces, genoux et pieds touchent les côtés de la planche ; orteils vers l’arrière.",
      shapes: [
        { t: "board", x1: 30, x2: 170 },
        limb([[124, 96], [126, 139]]),
        limb([[124, 96], [76, 100], [76, 138], [40, 138]]),
        head(138, 90),
      ],
    },
    {
      title: "1 · Toucher la cheville",
      caption: "Décoller la main et le genou du même côté. En appui sur la main et le genou opposés, toucher avec les doigts la malléole externe de la cheville du côté levé.",
      shapes: [
        { t: "board", x1: 30, x2: 170 },
        limb([[124, 96], [126, 139]], true),
        limb([[76, 100], [76, 138], [40, 138]], true),
        limb([[124, 96], [76, 100]]),
        limb([[76, 100], [104, 116], [72, 128]]),
        limb([[124, 96], [102, 112], [76, 126]]),
        head(138, 92),
        { t: "dot", c: [74, 127] },
      ],
    },
    {
      title: "2 · Extension",
      caption: "Tendre le bras et la jambe levés du même côté, parallèlement à l’axe de la planche. Coude et genou tendus ; sans reposer, retoucher la cheville puis revenir.",
      shapes: [
        { t: "board", x1: 30, x2: 170 },
        { t: "ref", a: [8, 90], b: [180, 86] },
        limb([[124, 96], [126, 139]], true),
        limb([[76, 100], [76, 138], [40, 138]], true),
        limb([[124, 96], [76, 100]]),
        limb([[76, 100], [44, 101], [14, 102]]),
        limb([[124, 96], [148, 94], [172, 93]]),
        head(140, 84),
        text(100, 80, "dans l'axe", "middle"),
      ],
    },
    {
      title: "Dégagement",
      caption: "Reculer les fesses vers les talons, poitrine vers les cuisses, mains loin devant.",
      shapes: [
        limb([[50, 138], [90, 138], [56, 122], [104, 127]]),
        limb([[104, 127], [128, 134], [152, 138]]),
        head(115, 131),
        { t: "arc", a: [84, 112], c: [70, 106], b: [58, 112] },
      ],
    },
  ],
};
