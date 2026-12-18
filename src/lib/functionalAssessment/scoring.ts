import { ANKLE, GENERIC_IDEAS, TEST_ORDER, TESTS, type TestId } from "./protocol";
import { SIDES, SIDE_LABEL, type Results, type Score, type Side } from "./model";

export type TestState = "final" | "pain" | "incomplete";

export interface TestOutcome {
  id: TestId;
  state: TestState;
  /** Score retenu pour le total ; null tant que le mouvement n'est pas finalisé. */
  final: Score | null;
  left: Score | null;
  right: Score | null;
  /** Écart gauche/droite quand les deux côtés sont cotés et différents. */
  asymmetry: number | null;
  painSources: string[];
  missing: string[];
}

const isScore = (v: unknown): v is Score => v === 0 || v === 1 || v === 2 || v === 3;

/**
 * Score d'un mouvement. Règles du manuel : le plus bas des deux côtés ; une douleur, pendant le
 * mouvement ou son test de dégagement, donne 0. Une douleur connue finalise le mouvement à 0 même
 * si un côté manque ; sinon un côté ou un dégagement manquant le laisse « non finalisé ».
 * Une douleur au test de cheville met la fente en ligne à 0 ; la couleur de cheville ne compte jamais.
 */
export function scoreTest(results: Results, id: TestId): TestOutcome {
  const def = TESTS[id];
  const r = results.tests[id];
  const left = def.bilateral && isScore(r.left) ? r.left : null;
  const right = def.bilateral && isScore(r.right) ? r.right : null;
  const single = !def.bilateral && isScore(r.score) ? r.score : null;
  const painSources: string[] = [];
  const missing: string[] = [];

  if (def.bilateral) {
    for (const side of SIDES) {
      const v = side === "left" ? left : right;
      if (v === 0) painSources.push(`Douleur côté ${SIDE_LABEL[side].toLowerCase()}`);
      if (v === null) missing.push(`Côté ${SIDE_LABEL[side].toLowerCase()}`);
    }
  } else {
    if (single === 0) painSources.push("Douleur pendant le mouvement");
    if (single === null) missing.push("Score");
  }

  if (def.clearing?.kind === "single") {
    if (r.clearing === true) painSources.push(`${def.clearing.name} douloureux`);
    else if (r.clearing == null) missing.push(def.clearing.name);
  }
  if (def.clearing?.kind === "per_side") {
    for (const side of SIDES) {
      const c = side === "left" ? r.clearingLeft : r.clearingRight;
      if (c === true) painSources.push(`${def.clearing.name} douloureux à ${SIDE_LABEL[side].toLowerCase()}`);
      else if (c == null) missing.push(`${def.clearing.name} ${SIDE_LABEL[side].toLowerCase()}`);
    }
  }
  if (id === "inline_lunge") {
    for (const side of SIDES)
      if (results.ankle[side].pain) painSources.push(`Douleur au test de cheville ${SIDE_LABEL[side].toLowerCase()}`);
  }

  const asymmetry = left !== null && right !== null && left !== right ? Math.abs(left - right) : null;
  const base = { id, left, right, asymmetry, painSources, missing };
  if (painSources.length) return { ...base, state: "pain", final: 0 };
  if (missing.length) return { ...base, state: "incomplete", final: null };
  const final = def.bilateral ? (Math.min(left as number, right as number) as Score) : (single as Score);
  return { ...base, state: "final", final };
}

export interface Summary {
  outcomes: TestOutcome[];
  /** Somme des scores finalisés (sur les mouvements finalisés seulement). */
  partial: number;
  finalized: number;
  /** Total /21, uniquement quand les sept mouvements sont finalisés. */
  total: number | null;
  complete: boolean;
  hasPain: boolean;
}

export function summarize(results: Results): Summary {
  const outcomes = TEST_ORDER.map((id) => scoreTest(results, id));
  const done = outcomes.filter((o) => o.final !== null);
  const partial = done.reduce((s, o) => s + (o.final as number), 0);
  const complete = done.length === outcomes.length;
  const anklePain = SIDES.some((s) => results.ankle[s].pain);
  return {
    outcomes,
    partial,
    finalized: done.length,
    total: complete ? partial : null,
    complete,
    hasPain: anklePain || outcomes.some((o) => o.state === "pain"),
  };
}

/** Score proposé pour les épaules à partir des mesures ; à égalité avec une limite, le score inférieur. */
export function suggestShoulderScore(handLengthCm: number | null | undefined, gapCm: number | null | undefined): 1 | 2 | 3 | null {
  if (handLengthCm == null || gapCm == null || !(handLengthCm > 0) || gapCm < 0) return null;
  if (gapCm < handLengthCm) return 3;
  if (gapCm < handLengthCm * 1.5) return 2;
  return 1;
}

export type PriorityKind = "pain" | "score1" | "asymmetry" | "score2" | "ankle";
export interface Priority {
  kind: PriorityKind;
  label: string;
  title: string;
  detail: string;
  test: TestId | "ankle";
}

export const PRIORITY_LABEL: Record<PriorityKind, string> = {
  pain: "Avis d'un professionnel de santé",
  score1: "À approfondir",
  asymmetry: "Asymétrie à examiner",
  score2: "Compensation à observer",
  ankle: "Mobilité à examiner",
};
const RANK: PriorityKind[] = ["pain", "score1", "asymmetry", "score2", "ankle"];

/** Liste factuelle, dans l'ordre : douleur, score 1, asymétrie, score 2, cheville. Aucune cause n'est déduite. */
export function priorities(results: Results): Priority[] {
  const out: Priority[] = [];
  const push = (kind: PriorityKind, test: TestId | "ankle", title: string, detail: string) =>
    out.push({ kind, label: PRIORITY_LABEL[kind], title, detail, test });
  const sideText = (o: TestOutcome) => (o.left !== null || o.right !== null ? ` (G ${o.left ?? "–"} · D ${o.right ?? "–"})` : "");

  for (const o of summarize(results).outcomes) {
    const name = TESTS[o.id].name;
    if (o.state === "pain") {
      push("pain", o.id, name, o.painSources.join(" · ") + ". Mouvement arrêté, score 0.");
      continue;
    }
    const scores = TESTS[o.id].bilateral ? [o.left, o.right] : [o.final];
    if (scores.includes(1)) push("score1", o.id, name, "Score 1" + sideText(o) + ".");
    if (o.asymmetry) push("asymmetry", o.id, name, `Gauche ${o.left} · droite ${o.right}.`);
    if (!scores.includes(1) && scores.includes(2)) push("score2", o.id, name, "Score 2" + sideText(o) + ".");
  }
  for (const side of SIDES) {
    const a = results.ankle[side];
    const where = `${ANKLE.name} ${SIDE_LABEL[side].toLowerCase()}`;
    if (a.pain) push("pain", "ankle", where, "Douleur au test de cheville.");
    else if (a.result === "red" || a.result === "yellow")
      push("ankle", "ankle", where, `${ANKLE.results[a.result].label} : ${ANKLE.results[a.result].detail.toLowerCase()}.`);
  }
  return out.sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind));
}

/** Pistes génériques pour les points relevés, hors douleur : texte de départ que le coach édite. */
export function genericIdeas(results: Results): string {
  const seen = new Set<string>();
  return priorities(results)
    .filter((p) => p.kind !== "pain" && !seen.has(p.test) && seen.add(p.test))
    .map((p) => "• " + GENERIC_IDEAS[p.test])
    .join("\n");
}

export interface Comparison {
  comparable: boolean;
  reason?: string;
  rows: { id: TestId; before: Score | null; after: Score | null; delta: number | null }[];
  totalBefore: number | null;
  totalAfter: number | null;
  totalDelta: number | null;
}

/** Écarts bruts entre deux bilans de même version de protocole ; rien n'est extrapolé. */
export function compareAssessments(
  before: { protocolVersion: string; results: Results },
  after: { protocolVersion: string; results: Results },
): Comparison {
  if (before.protocolVersion !== after.protocolVersion)
    return {
      comparable: false,
      reason: "Ces deux bilans n'utilisent pas la même version du protocole : les scores ne sont pas comparés.",
      rows: [], totalBefore: null, totalAfter: null, totalDelta: null,
    };
  const a = summarize(before.results);
  const b = summarize(after.results);
  const rows = TEST_ORDER.map((id, i) => {
    const x = a.outcomes[i].final;
    const y = b.outcomes[i].final;
    return { id, before: x, after: y, delta: x !== null && y !== null ? y - x : null };
  });
  return {
    comparable: true,
    rows,
    totalBefore: a.total,
    totalAfter: b.total,
    totalDelta: a.total !== null && b.total !== null ? b.total - a.total : null,
  };
}

export const sideOf = (results: Results, id: TestId, side: Side): Score | null => {
  const v = results.tests[id][side];
  return isScore(v) ? v : null;
};
