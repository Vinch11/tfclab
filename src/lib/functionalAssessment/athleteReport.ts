/**
 * Bilan fonctionnel dans les rapports existants : chapitre « Comment ton corps bouge » du rapport athlète
 * et annexe factuelle du rapport coach. Projection en lecture seule d'un bilan enregistré : règles
 * déterministes, aucune inférence médicale, aucune prédiction, jamais d'exercice pour une douleur.
 */
import { ANKLE, GENERIC_IDEAS, PROTOCOL_LABEL, PROTOCOL_SOURCES, PROTOCOL_VERSION, TEST_ORDER, TESTS, type TestId } from "./protocol";
import { FIGURES } from "./figures";
import { figureSVG } from "./figureSVG";
import { POSTURES, SHARED_RESTING, SIDES, SIDE_LABEL, SIDE_SHORT, readShared, sharedRestingValue, type Resting, type Results, type SharedResting } from "./model";
import { compareAssessments, priorities, summarize, type PriorityKind, type Summary, type TestOutcome } from "./scoring";
import { esc, frDate, restingLines, stateText } from "./reportHTML";
import type { Assessment } from "./storage";

// ───────── Choix du bilan ─────────

const newestFirst = (a: Assessment, b: Assessment) =>
  b.date.localeCompare(a.date) || Date.parse(b.createdAt) - Date.parse(a.createdAt) || b.id.localeCompare(a.id);

/** Bilans terminés de cet athlète, du plus récent au plus ancien : date du test, puis création, puis identifiant. */
export function completedNewestFirst(list: Assessment[], athleteId: string): Assessment[] {
  return list.filter((a) => a.athleteId === athleteId && a.status === "completed").sort(newestFirst);
}

export interface ReportPick {
  /** ok = publiable ; incomplete = dernier bilan terminé sans total ; none = aucun bilan terminé. */
  status: "ok" | "incomplete" | "none";
  assessment: Assessment | null;
}

/**
 * Bilan du rapport athlète : le dernier bilan terminé, quelle que soit la sélection à l'écran. Un brouillon
 * n'est jamais retenu, même plus récent ; un dernier bilan terminé sans les sept mouvements n'est pas publié
 * (on ne remonte pas à un bilan plus ancien, qui ne décrirait plus l'athlète).
 */
export function pickAthleteAssessment(list: Assessment[], athleteId: string): ReportPick {
  const latest = completedNewestFirst(list, athleteId)[0];
  if (!latest) return { status: "none", assessment: null };
  return { status: summarize(latest.results).complete ? "ok" : "incomplete", assessment: latest };
}

/** Ce que le rapport athlète reçoit : ni commentaire interne, ni notes de passation, ni pistes du coach. */
export interface AthleteFunctionalInput {
  date: string;
  protocolVersion: string;
  results: Results;
  resting: Resting;
  sharedResting: SharedResting[];
  athleteNote: string;
  nextReviewDate: string | null;
}

export function toAthleteFunctional(pick: ReportPick): AthleteFunctionalInput | null {
  const a = pick.assessment;
  if (pick.status !== "ok" || !a) return null;
  const tests = Object.fromEntries(TEST_ORDER.map((id) => {
    const { note: _note, ...rest } = a.results.tests[id];
    return [id, rest];
  })) as Results["tests"];
  const { note: _ankleNote, ...ankle } = a.results.ankle;
  return {
    date: a.date,
    protocolVersion: a.protocolVersion,
    results: { schema: 1, tests, ankle },
    resting: { ...a.resting, notes: "" },
    sharedResting: readShared(a.sharedResting),
    athleteNote: a.athleteNote.trim(),
    nextReviewDate: a.nextReviewDate,
  };
}

// ───────── Textes pour l'athlète ─────────

/** Pourquoi on observe ce mouvement dans la pratique sportive : description du geste, jamais une cause. */
const WHY: Record<TestId | "ankle", string> = {
  deep_squat: "Ce mouvement demande à tes chevilles, tes genoux, tes hanches et tes épaules de travailler ensemble. Tu retrouves cette coordination quand tu pousses sur les pédales, que tu te relèves ou que tu portes une charge en renforcement.",
  hurdle_step: "À chaque foulée, tu es en appui sur une seule jambe pendant que l’autre passe devant. Ce mouvement montre comment tu tiens cet appui.",
  inline_lunge: "Courir, relancer ou monter une marche se fait sur une base étroite, un pied devant l’autre. Ce mouvement montre comment ton tronc reste stable dans cette position.",
  shoulder_mobility: "En natation ou pour tenir ta position sur le vélo, tes épaules et le haut de ton dos doivent bouger librement. Ce mouvement décrit cette amplitude.",
  aslr: "Lever une jambe pendant que l’autre reste immobile, c’est ce que tu fais à chaque foulée et à chaque tour de pédale. Ce mouvement montre l’amplitude disponible et le contrôle de ton bassin.",
  trunk_pushup: "Quand tu pousses, ton tronc doit rester d’un seul bloc pour transmettre la force. Tu retrouves cela en position sur le vélo, en natation et en renforcement.",
  rotary_stability: "Courir et nager font bouger tes bras et tes jambes pendant que ton tronc résiste à la rotation. Ce mouvement montre ce contrôle à vitesse lente.",
  ankle: "Ta cheville plie à chaque appui en course et à chaque squat. Ce repère dit si elle laisse ton genou avancer librement.",
};

/** Score 2 : compensation, ou adaptation prévue par le protocole pour certains mouvements. */
const TWO: Partial<Record<TestId, string>> = {
  deep_squat: "Tu descends en respectant les critères une fois les talons surélevés sur la cale.",
  shoulder_mobility: "Tes poings se rapprochent à moins d’une fois et demie la longueur de ta main.",
  aslr: "Ta jambe monte jusqu’à la zone située entre le genou et le milieu de la cuisse de l’autre jambe.",
  trunk_pushup: "Tu te soulèves d’un seul bloc avec les mains placées plus bas que la première position.",
};

const POINT_LABEL: Record<PriorityKind, string> = {
  pain: "À montrer à un professionnel de santé",
  score1: "À approfondir",
  asymmetry: "Différence entre tes deux côtés",
  score2: "Compensation ou adaptation à observer",
  ankle: "Mobilité à examiner",
};
const RANK: PriorityKind[] = ["pain", "score1", "asymmetry", "score2", "ankle"];
const lower = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);
const focus = (id: TestId | "ankle") => lower(GENERIC_IDEAS[id].split(" : ").slice(1).join(" : ").replace(/\.$/, ""));

export interface AthletePoint {
  kind: PriorityKind;
  test: TestId | "ankle";
  title: string;
  shows: string;
  /** Vide pour une douleur : on n'explique pas un mouvement arrêté. */
  why: string;
  next: string;
}

const PAIN_NEXT = "On ne cherche pas à faire disparaître une douleur avec un exercice. Montre-la à un professionnel de santé (médecin ou kinésithérapeute) et préviens ton coach si elle revient à l’entraînement. Ce bilan ne pose aucun diagnostic.";

/** Points à retenir, un par mouvement : douleur, puis score 1, asymétrie, score 2, cheville. */
export function athletePoints(results: Results): AthletePoint[] {
  const out: AthletePoint[] = [];
  for (const o of summarize(results).outcomes) {
    const def = TESTS[o.id];
    const scores = def.bilateral ? [o.left, o.right] : [o.final];
    const kind: PriorityKind | null = o.state === "pain" ? "pain" : scores.includes(1) ? "score1" : o.asymmetry ? "asymmetry" : scores.includes(2) ? "score2" : null;
    if (!kind) continue;
    const sides = def.bilateral ? ` Gauche ${o.left}, droite ${o.right} (${lower(def.sideRule ?? "")}).` : "";
    const seen = (results.tests[o.id].compensations ?? []).map(lower).join(", ");
    const observed = seen ? ` Observé pendant le mouvement : ${seen}.` : "";
    const shows =
      kind === "pain" ? `Tu as signalé une douleur (${o.painSources.map(lower).join(" ; ")}). On a arrêté ce mouvement et il est coté 0 : ce chiffre signale la douleur, il ne décrit pas ta façon de bouger.`
      : kind === "score1" ? `Aujourd’hui, tu ne réalises pas ce mouvement selon les critères du protocole${def.bilateral ? (o.left === 1 && o.right === 1 ? ", des deux côtés" : o.left === 1 ? ", côté gauche" : ", côté droit") : ""}.${o.asymmetry ? sides : ""}${observed}`
      : kind === "asymmetry" ? `Le résultat n’est pas le même des deux côtés.${sides}${observed}`
      : `${TWO[o.id] ?? "Tu réalises le mouvement en entier, avec une compensation relevée par ton coach."}${observed}`;
    out.push({
      kind, test: o.id, title: def.name, shows,
      why: kind === "pain" ? "" : WHY[o.id],
      next: kind === "pain" ? PAIN_NEXT : `En renforcement et en mobilité, on regardera de plus près : ${focus(o.id)}. Ce sont des pistes de travail, que ton coach adaptera avec toi.`,
    });
  }
  const limited = SIDES.filter((s) => !results.ankle[s].pain && (results.ankle[s].result === "red" || results.ankle[s].result === "yellow"));
  if (limited.length)
    out.push({
      kind: "ankle", test: "ankle", title: ANKLE.name,
      shows: limited.map((s) => {
        const r = ANKLE.results[results.ankle[s].result as "red" | "yellow"];
        return `Cheville ${SIDE_LABEL[s].toLowerCase()} : ${r.label.toLowerCase()}, ${lower(r.detail)}.`;
      }).join(" "),
      why: WHY.ankle,
      next: `En mobilité, on regardera de plus près : ${focus("ankle")}.`,
    });
  return out.sort((a, b) => RANK.indexOf(a.kind) - RANK.indexOf(b.kind));
}

/** Une à trois priorités ; toutes les douleurs restent affichées. */
export function shownPoints(points: AthletePoint[]): AthletePoint[] {
  const pain = points.filter((p) => p.kind === "pain").length;
  return points.slice(0, Math.max(3, pain));
}

export function athleteStrengths(results: Results, s: Summary = summarize(results)): string[] {
  const out = s.outcomes.filter((o) => o.state === "final" && o.final === 3).map((o) => `${TESTS[o.id].name} : tu respectes tous les critères${TESTS[o.id].bilateral ? ", des deux côtés" : ""}.`);
  if (SIDES.every((side) => results.ankle[side].result === "green" && !results.ankle[side].pain)) out.push("Chevilles : ton genou dépasse le repère des deux côtés.");
  if (!out.length) {
    const even = s.outcomes.filter((o) => TESTS[o.id].bilateral && o.state === "final" && !o.asymmetry).map((o) => TESTS[o.id].name.toLowerCase());
    if (even.length) out.push(`Même résultat à gauche et à droite : ${even.join(", ")}.`);
  }
  return out;
}

// ───────── Chapitre du rapport athlète ─────────

export const FUNCTIONAL_NAV: [string, string] = ["mouvement", "Ton corps en mouvement"];

const LEGEND: [number, string][] = [
  [3, "Tu réalises le mouvement en respectant tous les critères."],
  [2, "Tu le réalises avec une compensation ou une adaptation (selon le mouvement : cale sous les talons, mains placées plus bas…)."],
  [1, "Tu ne le réalises pas selon les critères, même avec l’adaptation."],
  [0, "Tu as signalé une douleur : on arrête le mouvement."],
];

/** Position d'arrivée de chaque mouvement, utilisée comme vignette. */
const THUMB: Record<TestId, number> = { deep_squat: 1, hurdle_step: 1, inline_lunge: 1, shoulder_mobility: 1, aslr: 1, trunk_pushup: 1, rotary_stability: 2 };

const cells = (v: number | null) =>
  `<span class="fms-cells${v === 0 ? " pain" : ""}">${[1, 2, 3].map((n) => `<i${v !== null && n <= v ? ' class="on"' : ""}></i>`).join("")}</span>`;

function chartRow(o: TestOutcome): string {
  const def = TESTS[o.id];
  const line = (label: string, v: number | null) => `<div class="fms-bar"><span>${label}</span>${cells(v)}<b>${v ?? "–"}</b></div>`;
  const bars = def.bilateral ? SIDES.map((s) => line(SIDE_SHORT[s], s === "left" ? o.left : o.right)).join("") : line("", o.final);
  const tag = o.state === "pain" ? '<span class="fms-tag pain">Douleur</span>' : o.asymmetry ? '<span class="fms-tag">Côtés différents</span>' : "";
  return `<div class="fms-row" data-test="${o.id}"><div class="fms-thumb">${figureSVG(FIGURES[o.id][THUMB[o.id]], { fit: true })}</div>
    <div class="fms-name"><b>${esc(def.name)}</b><small>${esc(def.bilateral ? def.sideRule : def.pattern)}</small></div>
    <div class="fms-bars">${bars}</div>
    <div class="fms-final"><strong>${o.final} / 3</strong>${tag}</div></div>`;
}

const pointHTML = (p: AthletePoint) => `<article class="fms-point${p.kind === "pain" ? " pain" : ""}" data-kind="${p.kind}">
  <p class="fms-point-label">${esc(POINT_LABEL[p.kind])}</p><h3>${esc(p.title)}</h3>
  <dl><dt>Ce que montre ton résultat</dt><dd>${esc(p.shows)}</dd>
  ${p.why ? `<dt>Pourquoi on l’observe dans ta pratique</dt><dd>${esc(p.why)}</dd>` : ""}
  <dt>${p.kind === "pain" ? "La suite" : "Ce qu’on approfondira"}</dt><dd>${esc(p.next)}</dd></dl></article>`;

/**
 * Chapitre « Comment ton corps bouge ». Rend une chaîne vide sans bilan publiable : le rapport reste complet
 * sans lui et n'affiche aucun chiffre de remplacement.
 */
export function functionalChapterHTML(f: AthleteFunctionalInput | null | undefined, athleteName: string): string {
  if (!f) return "";
  const s = summarize(f.results);
  if (!s.complete || s.total === null) return "";
  const firstName = athleteName.trim().split(/\s+/)[0] ?? "";
  const count = (n: number) => s.outcomes.filter((o) => o.final === n).length;
  const mix = [3, 2, 1, 0].filter((n) => count(n)).map((n) => `${count(n)} mouvement${count(n) > 1 ? "s" : ""} à ${n}`).join(", ");
  const points = athletePoints(f.results);
  const shown = shownPoints(points);
  const strengths = athleteStrengths(f.results, s);
  const ankle = SIDES.map((side) => {
    const a = f.results.ankle[side];
    const key = a.pain ? "pain" : a.result ?? "none";
    const label = a.result ? ANKLE.results[a.result].label : "Non renseigné";
    const detail = a.pain ? "douleur signalée" : a.result && a.result !== "not_tested" ? lower(ANKLE.results[a.result].detail) : "";
    return `<div class="fms-ankle ${key}"><b>${SIDE_LABEL[side]} · ${esc(label)}</b>${detail ? `<small>${esc(detail)}</small>` : ""}</div>`;
  }).join("");
  const anyAnkle = SIDES.some((side) => f.results.ankle[side].result || f.results.ankle[side].pain);
  const shared = f.sharedResting.map((k): [string, string | null] => [SHARED_RESTING[k], sharedRestingValue(f.resting, k)]).filter((x): x is [string, string] => !!x[1]);
  const conditions = [f.resting.restMinutes != null ? `après ${f.resting.restMinutes} min de repos` : "", f.resting.posture ? POSTURES[f.resting.posture].toLowerCase() : ""].filter(Boolean).join(", ");
  const source = PROTOCOL_SOURCES[0];
  return `<section class="edition-section fms-chapter" id="${FUNCTIONAL_NAV[0]}"><h2>Comment ton corps bouge</h2>
    <p class="edition-deck">${esc(firstName)}, le ${esc(frDate(f.date))}, tu as réalisé sept mouvements simples avec ton coach, sans échauffement. Ils décrivent ta façon de bouger ce jour-là : la mobilité, l’équilibre et le contrôle dont tu disposes pour t’entraîner.</p>
    <dl class="edition-meta"><div><dt>Date du bilan</dt><dd>${esc(frDate(f.date))}</dd></div>
      <div><dt>Protocole</dt><dd>${esc(f.protocolVersion === PROTOCOL_VERSION ? PROTOCOL_LABEL : f.protocolVersion)}</dd></div>
      <div><dt>Réalisé par</dt><dd>Ton coach, en séance</dd></div></dl>
    <div class="fms-score keep-together"><p class="fms-total"><b>${s.total}</b><span> / 21</span><small>${esc(mix)}</small></p>
      <ul class="fms-legend">${LEGEND.map(([n, t]) => `<li><i class="s${n}">${n}</i><span>${esc(t)}</span></li>`).join("")}</ul></div>
    <p>Chaque mouvement est coté de 0 à 3. Quand il se fait des deux côtés, on retient le côté le plus bas. Ton total additionne les sept mouvements${s.hasPain ? " ; un mouvement arrêté pour une douleur y compte pour 0" : ""}. Il décrit ce que ton coach a observé ce jour-là : il ne prédit ni une blessure ni une performance.</p>
    <figure class="fms-chart"><figcaption>Tes sept mouvements</figcaption>${s.outcomes.map(chartRow).join("")}
      <p class="edition-caption">Les vignettes illustrent les mouvements, pas ta propre exécution. Chaque case vaut 1 point. G = gauche, D = droite. Le chiffre de droite est le score retenu pour le total.</p></figure>
    ${anyAnkle ? `<div class="keep-together"><h3>Mobilité de tes chevilles</h3><div class="fms-ankles">${ankle}</div>
      <p class="edition-caption">Repère à part, qui ne compte pas dans le total sur 21. Vert : le genou dépasse la malléole ; orange : il s’arrête à sa hauteur ; rouge : il ne l’atteint pas.</p></div>` : ""}
    ${strengths.length ? `<div class="keep-together"><h3>Tes points forts</h3><ul>${strengths.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : ""}
    ${shown.length ? `<h3>${shown.length > 1 ? `Les ${shown.length} points à retenir` : "Le point à retenir"}</h3><div class="fms-points">${shown.map(pointHTML).join("")}</div>
      ${points.length > shown.length ? `<p class="edition-caption">Ton coach a noté ${points.length - shown.length} autre${points.length - shown.length > 1 ? "s" : ""} point${points.length - shown.length > 1 ? "s" : ""} de moindre priorité ; il t’en parlera en séance.</p>` : ""}`
      : `<p>Aucun point particulier n’a été relevé sur ces sept mouvements.</p>`}
    ${shared.length ? `<div class="keep-together"><h3>Tes mesures au repos</h3><dl class="edition-meta fms-rest">${shared.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join("")}</dl>
      <p class="edition-caption">Valeurs relevées ${esc(conditions || "au repos")} le jour du bilan, notées telles quelles. Elles ne constituent pas un avis médical.</p></div>` : ""}
    ${f.athleteNote ? `<div class="note keep-together"><b>Le mot de ton coach</b><p class="fms-note">${esc(f.athleteNote)}</p></div>` : ""}
    <div class="note next-step keep-together"><b>Prochaine réévaluation</b><p>${f.nextReviewDate ? `Prévue le ${esc(frDate(f.nextReviewDate))}.` : "Ton coach fixera la date avec toi."} On refera les mêmes mouvements, dans les mêmes conditions et sans échauffement, pour décrire où tu en es à ce moment-là.</p></div>
    <p class="edition-caption">Source du protocole : <a href="${esc(source.url)}">${esc(source.label)}</a>. Ce bilan décrit des mouvements. Il ne remplace pas l’avis d’un professionnel de santé.</p>
  </section>`;
}

export const FUNCTIONAL_CSS = `
.fms-chapter .edition-meta{margin:16px 0}
.fms-score{display:grid;grid-template-columns:auto minmax(0,1fr);gap:16px 28px;align-items:center;margin:18px 0 14px;padding:18px 20px;background:var(--mist);border-radius:16px}
.edition .fms-total{margin:0;white-space:nowrap}.fms-total b{font-size:58px;line-height:1;letter-spacing:-.045em;color:var(--navy)}
.fms-total span{font-size:22px;font-weight:650;color:var(--quiet)}.fms-total small{display:block;margin-top:6px;white-space:normal;max-width:17ch;font-size:12px;line-height:1.4;color:var(--quiet)}
.edition .fms-legend{list-style:none;margin:0;padding:0;display:grid;gap:7px}
.edition .fms-legend li{display:grid;grid-template-columns:26px minmax(0,1fr);gap:10px;align-items:start;font-size:13px;line-height:1.4}
.fms-legend i{font-style:normal;font-weight:700;font-size:13px;width:26px;height:22px;border-radius:7px;display:grid;place-items:center;color:#fff;background:#135caa}
.fms-legend i.s2{background:#4c8dcb}.fms-legend i.s1{background:#7e97ad}.fms-legend i.s0{background:#d0433a}
.edition .fms-chart{margin:18px 0}.fms-chart>figcaption{font-weight:650;font-size:19px;margin-bottom:8px}
.fms-row{display:grid;grid-template-columns:112px minmax(0,1fr) minmax(0,1.25fr) 96px;gap:16px;align-items:center;padding:9px 0;border-top:1px solid var(--line);break-inside:avoid;page-break-inside:avoid}
.fms-thumb svg{display:block;width:112px;height:78px;background:#f2f8fd;border-radius:12px}
.fms-name b{display:block;font-size:15px;line-height:1.3}.fms-name small{display:block;color:var(--quiet);font-size:12px;line-height:1.4}
.fms-bars{display:grid;gap:6px}.fms-bar{display:grid;grid-template-columns:14px minmax(0,1fr) 14px;gap:8px;align-items:center;font-size:12px;color:var(--quiet)}
.fms-bar b{color:var(--navy);font-variant-numeric:tabular-nums}
.fms-cells{display:grid;grid-template-columns:repeat(3,1fr);gap:4px}.fms-cells i{height:11px;border-radius:6px;background:#e1ebf4}
.fms-cells i.on{background:#135caa}.fms-cells.pain i{background:#f3c9c5}
.fms-final{text-align:right}.fms-final strong{display:block;font-size:19px;white-space:nowrap;font-variant-numeric:tabular-nums}
.fms-tag{display:inline-block;margin-top:3px;padding:2px 8px;border-radius:999px;background:#ede7f8;color:#5a3f9e;font-size:11px;font-weight:650;line-height:1.5}
.fms-tag.pain{background:#fae6e4;color:#b0312a}
.fms-ankles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:8px 0}
.fms-ankle{padding:10px 14px;border-radius:12px;border:1px solid var(--line);border-left-width:6px}.fms-ankle b{display:block;font-size:14px}
.fms-ankle small{display:block;font-size:12px;line-height:1.4;color:var(--quiet)}
.fms-ankle.green{border-left-color:#2f9e75}.fms-ankle.yellow{border-left-color:#d9951a}.fms-ankle.red,.fms-ankle.pain{border-left-color:#d0433a}
.fms-points{display:grid;gap:12px;margin:10px 0 16px}
.fms-point{padding:14px 16px;border:1px solid var(--line);border-left:5px solid #135caa;border-radius:14px;break-inside:avoid;page-break-inside:avoid}
.fms-point.pain{border-left-color:#d0433a;background:#fdf5f4}
.edition .fms-point-label{margin:0;color:var(--blue);font-size:12px;font-weight:650;letter-spacing:.04em;text-transform:uppercase}
.fms-point.pain .fms-point-label{color:#b0312a}.edition .fms-point h3{margin:2px 0 8px;font-size:17px}
.fms-point dl{margin:0}.fms-point dt{font-size:12px;font-weight:650;color:var(--quiet);margin-top:8px}.fms-point dd{margin:2px 0 0;font-size:14px;line-height:1.55}
.edition .fms-note{white-space:pre-wrap}.fms-chapter .note{margin:14px 0}
@media screen and (max-width:640px){
  .fms-score{grid-template-columns:1fr;padding:14px}.fms-total small{max-width:none}
  .fms-row{grid-template-columns:84px minmax(0,1fr) auto;gap:8px 12px}.fms-thumb svg{width:84px;height:60px}
  .fms-bars{grid-column:1/-1;grid-row:2}.fms-ankles{grid-template-columns:1fr}
}
@media print{
  .fms-score{padding:4mm;margin:4mm 0 3mm}.fms-total b{font-size:40pt}.edition .fms-legend li,.fms-point dd{font-size:10pt}
  .fms-row{padding:1.5mm 0;grid-template-columns:27mm minmax(0,1fr) minmax(0,1.25fr) 24mm}.fms-thumb svg{width:27mm;height:19mm}
  .fms-point{padding:3mm 4mm}.fms-points{gap:3mm}
}`;

// ───────── Annexe du rapport coach ─────────

const yesNo = (c: boolean | null | undefined) => (c == null ? "non fait" : c ? "douleur" : "indolore");

function rawRow(results: Results, o: TestOutcome): string {
  const def = TESTS[o.id];
  const r = results.tests[o.id];
  const clearing = def.clearing?.kind === "single" ? yesNo(r.clearing) : def.clearing?.kind === "per_side" ? `G ${yesNo(r.clearingLeft)} · D ${yesNo(r.clearingRight)}` : "–";
  const notes = [...(r.compensations ?? []), r.note?.trim()].filter(Boolean).join(" · ");
  return `<tr><td>${esc(def.name)}</td><td>${def.bilateral ? o.left ?? "–" : ""}</td><td>${def.bilateral ? o.right ?? "–" : ""}</td><td>${esc(clearing)}</td><td><b>${esc(stateText(o))}</b></td><td>${esc(notes)}</td></tr>`;
}

/**
 * Annexe factuelle du rapport coach : dernier bilan terminé en résultats bruts, comparaison avec le précédent
 * de même protocole et historique complet. Chaîne vide sans bilan.
 */
export function functionalCoachSectionHTML(list: Assessment[], athleteId: string): string {
  const all = list.filter((a) => a.athleteId === athleteId).sort(newestFirst);
  if (!all.length) return "";
  const done = completedNewestFirst(all, athleteId);
  const last = done[0];
  const previous = last ? done.slice(1).find((a) => a.protocolVersion === last.protocolVersion) : undefined;
  const sign = (n: number | null) => (n === null ? "–" : n > 0 ? "+" + n : String(n));
  let detail = `<p>Aucun bilan terminé : seuls des brouillons sont enregistrés.</p>`;
  if (last) {
    const s = summarize(last.results);
    const list2 = priorities(last.results);
    const rest = restingLines(last.resting);
    const cmp = previous ? compareAssessments({ protocolVersion: previous.protocolVersion, results: previous.results }, { protocolVersion: last.protocolVersion, results: last.results }) : null;
    const shared = last.sharedResting.map((k) => SHARED_RESTING[k].toLowerCase());
    detail = `<h3>Dernier bilan terminé · ${esc(frDate(last.date))} · ${s.complete ? `${s.total} / 21` : `score incomplet (${s.finalized} / 7 mouvements)`}</h3>
      <p class="edition-caption">Protocole : ${esc(last.protocolVersion === PROTOCOL_VERSION ? PROTOCOL_LABEL : last.protocolVersion)}. Score retenu : le plus bas des deux côtés ; 0 = douleur au mouvement ou à son test de dégagement.${s.complete ? "" : " Sans total, ce bilan n’est pas publié dans le rapport athlète."}</p>
      <table><thead><tr><th>Mouvement</th><th>G</th><th>D</th><th>Dégagement</th><th>Retenu</th><th>Observations</th></tr></thead><tbody>${s.outcomes.map((o) => rawRow(last.results, o)).join("")}</tbody></table>
      <p><b>Cheville (hors total)</b> · ${SIDES.map((side) => { const a = last.results.ankle[side]; return `${SIDE_LABEL[side]} : ${esc(a.result ? ANKLE.results[a.result].label : "non renseigné")}${a.pain ? " · douleur" : ""}`; }).join(" · ")}${last.results.ankle.note?.trim() ? ` — ${esc(last.results.ankle.note.trim())}` : ""}</p>
      ${list2.length ? `<h3>Points relevés, par ordre de priorité</h3><ul>${list2.map((p) => `<li><b>${esc(p.label)}</b> · ${esc(p.title)} — ${esc(p.detail)}</li>`).join("")}</ul>` : ""}
      ${last.coachNotes.trim() ? `<h3>Commentaire du coach (interne)</h3><p style="white-space:pre-wrap">${esc(last.coachNotes.trim())}</p>` : ""}
      ${last.results.ideas?.trim() ? `<h3>Pistes de travail (génériques, à adapter)</h3><p style="white-space:pre-wrap">${esc(last.results.ideas.trim())}</p>` : ""}
      ${rest.length ? `<h3>Mesures au repos</h3><table><tbody>${rest.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</tbody></table><p class="edition-caption">Valeurs relevées telles quelles, sans interprétation médicale. Partagées avec l’athlète : ${shared.length ? esc(shared.join(", ")) : "aucune"}.</p>` : ""}
      ${last.athleteNote.trim() ? `<h3>Mot destiné à l’athlète</h3><p style="white-space:pre-wrap">${esc(last.athleteNote.trim())}</p>` : ""}
      ${cmp && previous ? `<h3>Comparaison avec le bilan du ${esc(frDate(previous.date))}</h3>${cmp.comparable
        ? `<table><thead><tr><th>Mouvement</th><th>${esc(frDate(previous.date))}</th><th>${esc(frDate(last.date))}</th><th>Écart</th></tr></thead><tbody>${cmp.rows.map((r) => `<tr><td>${esc(TESTS[r.id].name)}</td><td>${r.before ?? "–"}</td><td>${r.after ?? "–"}</td><td>${sign(r.delta)}</td></tr>`).join("")}<tr><td><b>Total</b></td><td>${cmp.totalBefore ?? "incomplet"}</td><td>${cmp.totalAfter ?? "incomplet"}</td><td>${sign(cmp.totalDelta)}</td></tr></tbody></table><p class="edition-caption">Écarts bruts entre deux dates, même version de protocole, sans extrapolation.</p>`
        : `<p>${esc(cmp.reason)}</p>`}` : ""}`;
  }
  const history = `<h3>Historique des bilans</h3><table><thead><tr><th>Date</th><th>État</th><th>Total</th><th>Douleur</th><th>Protocole</th></tr></thead><tbody>${all.map((a) => {
    const s = summarize(a.results);
    return `<tr><td>${esc(frDate(a.date))}</td><td>${a.status === "completed" ? "Terminé" : "Brouillon"}</td><td>${s.complete ? `${s.total} / 21` : `incomplet (${s.finalized} / 7)`}</td><td>${s.hasPain ? "oui" : "non"}</td><td>${esc(a.protocolVersion)}</td></tr>`;
  }).join("")}</tbody></table>`;
  return `<section class="edition-section" id="bilan-fonctionnel"><h2>Bilan fonctionnel</h2>
    <p class="edition-caption">Observations de mouvement (FMS), séparées du Compass : elles n’entrent ni dans les limiteurs ni dans les plans, n’évaluent pas un risque et n’établissent aucune cause.</p>
    ${detail}${history}</section>`;
}
