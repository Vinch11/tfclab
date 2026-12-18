import { describe, expect, it } from "vitest";
import { emptyResults, emptyResting, hrvText, readResults, readResting, restingErrors, type Results } from "../model";
import { PROTOCOL_VERSION } from "../protocol";
import { compareAssessments, genericIdeas, priorities, scoreTest, suggestShoulderScore, summarize } from "../scoring";

/** Profil synthétique : squat 2, haie 2, fente 2, épaules 2, jambe tendue 1, pompe 2, rotation 3 → 14. */
function synthetic(): Results {
  const r = emptyResults();
  r.tests.deep_squat.score = 2;
  Object.assign(r.tests.hurdle_step, { left: 2, right: 2 });
  Object.assign(r.tests.inline_lunge, { left: 2, right: 2 });
  Object.assign(r.tests.shoulder_mobility, { left: 2, right: 2, clearingLeft: false, clearingRight: false });
  Object.assign(r.tests.aslr, { left: 1, right: 1 });
  Object.assign(r.tests.trunk_pushup, { score: 2, clearing: false });
  Object.assign(r.tests.rotary_stability, { left: 3, right: 3, clearing: false });
  return r;
}

describe("Bilan fonctionnel — total /21", () => {
  it("additionne les sept mouvements : 2,2,2,2,1,2,3 = 14", () => {
    const s = summarize(synthetic());
    expect(s.outcomes.map((o) => o.final)).toEqual([2, 2, 2, 2, 1, 2, 3]);
    expect(s.total).toBe(14);
    expect(s.complete).toBe(true);
    expect(s.hasPain).toBe(false);
  });

  it("retient le plus bas des deux côtés et signale l'asymétrie", () => {
    const r = synthetic();
    Object.assign(r.tests.hurdle_step, { left: 3, right: 1 });
    const o = scoreTest(r, "hurdle_step");
    expect(o.final).toBe(1);
    expect(o.asymmetry).toBe(2);
    expect(summarize(r).total).toBe(13);
  });

  it("une douleur donne 0, même avec un côté non coté", () => {
    const r = synthetic();
    Object.assign(r.tests.aslr, { left: 0, right: null });
    const o = scoreTest(r, "aslr");
    expect(o.state).toBe("pain");
    expect(o.final).toBe(0);
    expect(summarize(r).total).toBe(13);
    expect(summarize(r).hasPain).toBe(true);
  });

  it("un test de dégagement douloureux met le mouvement à 0 en gardant les scores bruts", () => {
    const r = synthetic();
    r.tests.trunk_pushup.clearing = true;
    expect(scoreTest(r, "trunk_pushup")).toMatchObject({ state: "pain", final: 0 });
    r.tests.shoulder_mobility.clearingRight = true;
    const sm = scoreTest(r, "shoulder_mobility");
    expect(sm).toMatchObject({ state: "pain", final: 0, left: 2, right: 2 });
    r.tests.rotary_stability.clearing = true;
    expect(summarize(r).total).toBe(14 - 2 - 2 - 3);
  });

  it("un côté ou un dégagement manquant laisse le mouvement non finalisé et aucun total", () => {
    const r = synthetic();
    r.tests.inline_lunge.right = null;
    const s = summarize(r);
    expect(scoreTest(r, "inline_lunge")).toMatchObject({ state: "incomplete", final: null });
    expect(s.total).toBeNull();
    expect(s.complete).toBe(false);
    expect(s.finalized).toBe(6);
    expect(s.partial).toBe(12);

    const c = synthetic();
    c.tests.rotary_stability.clearing = null;
    expect(scoreTest(c, "rotary_stability").state).toBe("incomplete");
    expect(summarize(c).total).toBeNull();
  });

  it("un bilan vide n'a ni total ni zéro inventé", () => {
    const s = summarize(emptyResults());
    expect(s.total).toBeNull();
    expect(s.finalized).toBe(0);
    expect(s.outcomes.every((o) => o.final === null)).toBe(true);
  });

  it("la mobilité de cheville ne compte jamais dans le total", () => {
    for (const result of ["green", "yellow", "red", "not_tested", null] as const) {
      const r = synthetic();
      r.ankle.left.result = result;
      r.ankle.right.result = result;
      expect(summarize(r).total).toBe(14);
    }
  });

  it("une douleur au test de cheville met la fente en ligne à 0 et s'affiche comme douleur", () => {
    const r = synthetic();
    r.ankle.right = { result: "green", pain: true };
    expect(scoreTest(r, "inline_lunge")).toMatchObject({ state: "pain", final: 0 });
    expect(summarize(r).total).toBe(12);
    expect(priorities(r)[0].kind).toBe("pain");
  });
});

describe("Bilan fonctionnel — lecture et priorités", () => {
  it("classe douleur, score 1, asymétrie, score 2, puis cheville", () => {
    const r = synthetic();
    Object.assign(r.tests.hurdle_step, { left: 3, right: 2 });
    r.tests.trunk_pushup.clearing = true;
    r.ankle.left.result = "red";
    const kinds = priorities(r).map((p) => p.kind);
    expect(kinds[0]).toBe("pain");
    expect(kinds).toEqual([...kinds].sort((a, b) => ["pain", "score1", "asymmetry", "score2", "ankle"].indexOf(a) - ["pain", "score1", "asymmetry", "score2", "ankle"].indexOf(b)));
    expect(kinds).toContain("score1");
    expect(kinds).toContain("asymmetry");
    expect(kinds).toContain("score2");
    expect(kinds.at(-1)).toBe("ankle");
  });

  it("ne propose aucune piste d'exercice pour un mouvement douloureux", () => {
    const r = synthetic();
    r.tests.deep_squat.score = 0;
    const ideas = genericIdeas(r);
    expect(ideas).not.toMatch(/^• Squat/m);
    expect(ideas).toMatch(/Jambe tendue/);
  });

  it("n'emploie aucun vocabulaire de risque ou de diagnostic", () => {
    const text = JSON.stringify(priorities(synthetic())) + genericIdeas(synthetic());
    expect(text).not.toMatch(/risque|blessure|diagnostic|% de santé/i);
  });

  it("propose un score d'épaules seulement avec les deux mesures, l'égalité allant au score inférieur", () => {
    expect(suggestShoulderScore(null, 10)).toBeNull();
    expect(suggestShoulderScore(19, null)).toBeNull();
    expect(suggestShoulderScore(19, 0)).toBe(3);
    expect(suggestShoulderScore(19, 18.5)).toBe(3);
    expect(suggestShoulderScore(19, 19)).toBe(2);
    expect(suggestShoulderScore(20, 29)).toBe(2);
    expect(suggestShoulderScore(20, 30)).toBe(1);
  });

  it("compare deux bilans de même version, sans total si l'un est incomplet", () => {
    const before = synthetic();
    const after = synthetic();
    Object.assign(after.tests.aslr, { left: 2, right: 2 });
    const c = compareAssessments({ protocolVersion: PROTOCOL_VERSION, results: before }, { protocolVersion: PROTOCOL_VERSION, results: after });
    expect(c.comparable).toBe(true);
    expect(c.rows.find((r) => r.id === "aslr")?.delta).toBe(1);
    expect(c.totalDelta).toBe(1);

    after.tests.deep_squat.score = null;
    const partial = compareAssessments({ protocolVersion: PROTOCOL_VERSION, results: before }, { protocolVersion: PROTOCOL_VERSION, results: after });
    expect(partial.totalDelta).toBeNull();
    expect(partial.rows.find((r) => r.id === "deep_squat")?.delta).toBeNull();
  });

  it("refuse de comparer deux versions de protocole différentes", () => {
    const c = compareAssessments({ protocolVersion: "FMS-2014", results: synthetic() }, { protocolVersion: PROTOCOL_VERSION, results: synthetic() });
    expect(c.comparable).toBe(false);
    expect(c.rows).toEqual([]);
    expect(c.totalDelta).toBeNull();
  });
});

describe("Bilan fonctionnel — stockage et mesures au repos", () => {
  it("relit un bilan enregistré et repart d'un bilan vide si la forme est invalide", () => {
    const saved = JSON.parse(JSON.stringify(synthetic()));
    expect(summarize(readResults(saved)).total).toBe(14);
    expect(summarize(readResults({ tests: { deep_squat: { score: 7 } } })).finalized).toBe(0);
    expect(summarize(readResults(null)).total).toBeNull();
    expect(readResults({ tests: { deep_squat: { score: 3 } } }).tests.hurdle_step.left).toBeNull();
  });

  it("garde les mesures absentes à null, jamais 0", () => {
    const r = readResting({ hr: 52 });
    expect(r.hr).toBe(52);
    expect(r.spo2).toBeNull();
    expect(r.systolic).toBeNull();
    expect(restingErrors(r)).toEqual({});
    expect(restingErrors(emptyResting())).toEqual({});
  });

  it("exige la métrique de variabilité cardiaque et ne confond pas les métriques", () => {
    const r = { ...emptyResting(), hrvValue: 62 };
    expect(restingErrors(r).hrvMetric).toBeTruthy();
    expect(hrvText(r)).toBeNull();
    expect(hrvText({ ...r, hrvMetric: "rmssd_ms" })).toBe("62 ms (RMSSD)");
    expect(hrvText({ ...r, hrvMetric: "sdnn_ms" })).toBe("62 ms (SDNN)");
    expect(restingErrors({ ...r, hrvMetric: "proprietary" }).hrvUnit).toBeTruthy();
    expect(restingErrors({ ...r, hrvMetric: "proprietary", hrvUnit: "score Garmin" })).toEqual({});
  });

  it("valide les plages numériques et la cohérence de la tension", () => {
    expect(restingErrors({ ...emptyResting(), hr: 400 }).hr).toBeTruthy();
    expect(restingErrors({ ...emptyResting(), spo2: 101 }).spo2).toBeTruthy();
    expect(restingErrors({ ...emptyResting(), systolic: 120 }).diastolic).toBeTruthy();
    expect(restingErrors({ ...emptyResting(), systolic: 80, diastolic: 90 }).diastolic).toBeTruthy();
    expect(restingErrors({ ...emptyResting(), systolic: 118, diastolic: 74 })).toEqual({});
    expect(restingErrors({ ...emptyResting(), fatigue: 11 }).fatigue).toBeTruthy();
    expect(restingErrors({ ...emptyResting(), stress: 4.5 }).stress).toBeTruthy();
  });
});
