import { ANKLE, PROTOCOL_LABEL, PROTOCOL_RULES, PROTOCOL_SOURCES, PROTOCOL_VERSION, TESTS } from "./protocol";
import { POSTURES, SIDES, SIDE_LABEL, hrvText, type Resting, type Results } from "./model";
import { priorities, summarize, type Comparison, type TestOutcome } from "./scoring";

export const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
export const frDate = (iso: string) => {
  const [y, m, d] = iso.slice(0, 10).split("-");
  return d && m && y ? `${d}/${m}/${y}` : iso;
};

export const stateText = (o: TestOutcome) => (o.state === "pain" ? "Douleur" : o.state === "incomplete" ? "Non finalisé" : `${o.final} / 3`);

/** Lignes des mesures au repos renseignées ; rien n'est interprété. */
export function restingLines(r: Resting): [string, string][] {
  const out: [string, string][] = [];
  const add = (label: string, value: string | null) => value && out.push([label, value]);
  const conditions = [r.restMinutes != null ? `${r.restMinutes} min de repos` : null, r.posture ? POSTURES[r.posture].toLowerCase() : null, r.device.trim() || null].filter(Boolean).join(" · ");
  add("Conditions", conditions || null);
  add("Fréquence cardiaque", r.hr != null ? `${r.hr} bpm` : null);
  add("Variabilité cardiaque", hrvText(r));
  add("Saturation (SpO₂)", r.spo2 != null ? `${r.spo2} %` : null);
  add("Tension artérielle", r.systolic != null && r.diastolic != null ? `${r.systolic}/${r.diastolic} mmHg` : null);
  add("Sommeil", r.sleepHours != null ? `${r.sleepHours} h` : null);
  add("Fatigue", r.fatigue != null ? `${r.fatigue}/10` : null);
  add("Stress", r.stress != null ? `${r.stress}/10` : null);
  add("Dernier repas", r.hoursSinceMeal != null ? `il y a ${r.hoursSinceMeal} h` : null);
  add("Notes", r.notes.trim() || null);
  return out;
}

export interface ReportInput {
  athleteName: string;
  date: string;
  status: "draft" | "completed";
  protocolVersion: string;
  results: Results;
  resting: Resting;
  coachNotes: string;
  comparison?: { beforeDate: string; data: Comparison };
}

/** Bilan imprimable (impression du navigateur → « Enregistrer en PDF »). */
export function buildAssessmentReportHTML(input: ReportInput): string {
  const s = summarize(input.results);
  const list = priorities(input.results);
  const rest = restingLines(input.resting);
  const tone = { pain: "#D0433A", score1: "#C8860D", asymmetry: "#7A56C2", score2: "#2269AD", ankle: "#5C5966" } as const;
  const bar = (o: TestOutcome) => {
    const def = TESTS[o.id];
    const width = o.final === null ? 0 : (o.final / 3) * 100;
    const sides = def.bilateral ? `G ${o.left ?? "–"} · D ${o.right ?? "–"}` : "";
    return `<tr><td class="name">${esc(def.name)}</td><td class="sides">${sides}</td>
      <td class="barcell"><div class="track"><div class="fill ${o.state}" style="width:${width}%"></div></div></td>
      <td class="score ${o.state}">${esc(stateText(o))}</td></tr>`;
  };
  const ankle = SIDES.map((side) => {
    const a = input.results.ankle[side];
    const label = a.result ? ANKLE.results[a.result].label : "Non renseigné";
    return `<span class="chip ${a.pain ? "pain" : a.result ?? "none"}">${SIDE_LABEL[side]} : ${esc(label)}${a.pain ? " · douleur" : ""}</span>`;
  }).join(" ");
  const cmp = input.comparison;
  const sign = (n: number | null) => (n === null ? "–" : n > 0 ? "+" + n : String(n));
  const notes = Object.entries(input.results.tests)
    .map(([id, r]) => [TESTS[id as keyof typeof TESTS].name, [...(r.compensations ?? []), r.note?.trim()].filter(Boolean).join(" · ")])
    .filter(([, t]) => t);

  return `<!doctype html><html lang="fr"><head><meta charset="utf-8"><title>Bilan fonctionnel — ${esc(input.athleteName)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  body { box-sizing: border-box; margin: 0 auto; max-width: 780px; padding: 16px; font-size: 13px; color: #152E47; }
  h1 { font-size: 22px; margin: 0; } h2 { font-size: 15px; margin: 20px 0 8px; }
  .meta { color: #5C5966; margin: 4px 0 0; }
  .total { display: flex; align-items: baseline; gap: 10px; margin: 16px 0 4px; }
  .total b { font-size: 34px; letter-spacing: -0.03em; } .total span { color: #5C5966; }
  table { width: 100%; border-collapse: collapse; table-layout: fixed; } td, th { padding: 6px 4px; border-bottom: 1px solid #D1DEE9; text-align: left; vertical-align: middle; }
  .name { width: 34%; font-weight: 600; } .sides { width: 16%; color: #5C5966; white-space: nowrap; } .score { width: 20%; text-align: right; font-weight: 600; white-space: nowrap; }
  .score.pain { color: #D0433A; } .score.incomplete { color: #5C5966; font-weight: 400; }
  .track { height: 10px; border-radius: 6px; background: #EAF1F7; overflow: hidden; } .fill { height: 100%; background: #2269AD; } .fill.pain { background: #D0433A; }
  .chip { display: inline-block; padding: 3px 10px; border-radius: 999px; border: 1px solid #D1DEE9; margin: 0 6px 6px 0; }
  .chip.green { background: #E4F5EE; } .chip.yellow { background: #FBF0DA; } .chip.red, .chip.pain { background: #FAE6E4; }
  ul { margin: 0; padding: 0; list-style: none; } li { padding: 6px 0; border-bottom: 1px solid #D1DEE9; break-inside: avoid; }
  .tag { display: inline-block; min-width: 190px; font-weight: 600; }
  .box { border: 1px solid #D1DEE9; border-radius: 12px; padding: 10px 12px; white-space: pre-wrap; break-inside: avoid; }
  .small { font-size: 11px; color: #5C5966; } .small a { color: #2269AD; }
  section { break-inside: avoid; }
  @media print { body { max-width: none !important; width: auto !important; padding: 0 !important; } td { overflow-wrap: anywhere; } }
</style></head><body>
<h1>Bilan fonctionnel</h1>
<p class="meta">${esc(input.athleteName)} · ${esc(frDate(input.date))} · ${input.status === "completed" ? "Bilan terminé" : "Brouillon"}</p>
<p class="meta">Protocole : ${esc(input.protocolVersion === PROTOCOL_VERSION ? PROTOCOL_LABEL : input.protocolVersion)}</p>

<div class="total">${s.complete ? `<b>${s.total} / 21</b><span>total des sept mouvements</span>` : `<b>Score incomplet</b><span>${s.finalized} mouvement${s.finalized > 1 ? "s" : ""} finalisé${s.finalized > 1 ? "s" : ""} sur 7 · pas de total</span>`}</div>
${s.hasPain ? `<p><strong style="color:#D0433A">Douleur signalée.</strong> Le mouvement concerné est coté 0 ; un avis d'un professionnel de santé est conseillé.</p>` : ""}

<section><h2>Scores par mouvement</h2><table>${s.outcomes.map(bar).join("")}</table>
<p class="small">Score retenu : le plus bas des deux côtés. 0 = douleur pendant le mouvement ou son test de dégagement.</p></section>

<section><h2>Mobilité de cheville (hors total)</h2><p>${ankle}</p></section>

<section><h2>Points relevés, par ordre de priorité</h2>${
    list.length
      ? `<ul>${list.map((p) => `<li><span class="tag" style="color:${tone[p.kind]}">${esc(p.label)}</span>${esc(p.title)} — ${esc(p.detail)}</li>`).join("")}</ul>`
      : `<p>Aucun point relevé sur les mouvements cotés.</p>`
  }</section>

${notes.length ? `<section><h2>Observations pendant la passation</h2><ul>${notes.map(([n, t]) => `<li><strong>${esc(n)}</strong> — ${esc(t)}</li>`).join("")}</ul></section>` : ""}
${input.coachNotes.trim() ? `<section><h2>Commentaire du coach</h2><div class="box">${esc(input.coachNotes.trim())}</div></section>` : ""}
${input.results.ideas?.trim() ? `<section><h2>Pistes de travail (génériques, à adapter)</h2><div class="box">${esc(input.results.ideas.trim())}</div><p class="small">Pistes indicatives, non prescriptives. Elles ne concernent jamais un mouvement douloureux.</p></section>` : ""}

${cmp ? `<section><h2>Comparaison avec le bilan du ${esc(frDate(cmp.beforeDate))}</h2>${
    cmp.data.comparable
      ? `<table><tr><th>Mouvement</th><th>${esc(frDate(cmp.beforeDate))}</th><th>${esc(frDate(input.date))}</th><th>Écart</th></tr>${cmp.data.rows
          .map((r) => `<tr><td>${esc(TESTS[r.id].name)}</td><td>${r.before ?? "–"}</td><td>${r.after ?? "–"}</td><td>${sign(r.delta)}</td></tr>`)
          .join("")}<tr><td><strong>Total</strong></td><td>${cmp.data.totalBefore ?? "incomplet"}</td><td>${cmp.data.totalAfter ?? "incomplet"}</td><td>${sign(cmp.data.totalDelta)}</td></tr></table><p class="small">Écarts bruts entre deux dates, sans extrapolation.</p>`
      : `<p>${esc(cmp.data.reason)}</p>`
  }</section>` : ""}

${rest.length ? `<section><h2>Mesures au repos</h2><table>${rest.map(([k, v]) => `<tr><td class="name">${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table><p class="small">Valeurs relevées telles quelles, sans interprétation médicale.</p></section>` : ""}

<section><h2>Cadre du bilan</h2>
<p class="small">${PROTOCOL_RULES.map(esc).join(" ")} Ce bilan décrit des mouvements ; il n'évalue pas un risque et n'établit aucune cause.</p>
<p class="small">Sources : ${PROTOCOL_SOURCES.map((x) => `<a href="${esc(x.url)}">${esc(x.label)}</a>`).join(" ; ")}.</p></section>
</body></html>`;
}
