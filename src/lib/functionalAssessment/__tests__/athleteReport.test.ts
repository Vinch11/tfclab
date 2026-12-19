import { describe, expect, it } from "vitest";
import { emptyResting, emptyResults, type Results, type Score } from "../model";
import { PROTOCOL_LABEL, PROTOCOL_VERSION } from "../protocol";
import { summarize } from "../scoring";
import type { Assessment } from "../storage";
import {
  athletePoints, completedNewestFirst, functionalChapterHTML, functionalCoachSectionHTML, pickAthleteAssessment, shownPoints, toAthleteFunctional,
} from "../athleteReport";
import { buildAthleteProfileReportHTML } from "../../athleteProfileReport/buildAthleteProfileReportHTML";
import type { AthleteProfileReportInput } from "../../athleteProfileReport/types";

const ATHLETE = "10000000-0000-4000-8000-000000000001";
const OTHER = "20000000-0000-4000-8000-000000000002";

/** Exemple synthétique : 2, 2, 2, 2, 1, 2, 3 = 14 / 21. */
function results(scores: [Score, Score, Score, Score, Score, Score, Score] = [2, 2, 2, 2, 1, 2, 3]): Results {
  const r = emptyResults();
  const [squat, hurdle, lunge, shoulder, aslr, pushup, rotary] = scores;
  r.tests.deep_squat.score = squat;
  Object.assign(r.tests.hurdle_step, { left: hurdle, right: hurdle });
  Object.assign(r.tests.inline_lunge, { left: lunge, right: lunge });
  Object.assign(r.tests.shoulder_mobility, { left: shoulder, right: shoulder, clearingLeft: false, clearingRight: false });
  Object.assign(r.tests.aslr, { left: aslr, right: aslr });
  Object.assign(r.tests.trunk_pushup, { score: pushup, clearing: false });
  Object.assign(r.tests.rotary_stability, { left: rotary, right: rotary, clearing: false });
  r.ankle = { left: { result: "green", pain: false }, right: { result: "green", pain: false } };
  return r;
}

let n = 0;
function bilan(patch: Partial<Assessment> = {}): Assessment {
  n += 1;
  return {
    id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`, athleteId: ATHLETE, date: "2026-12-01", status: "completed",
    protocolVersion: PROTOCOL_VERSION, results: results(), resting: emptyResting(), coachNotes: "", athleteNote: "", sharedResting: [],
    nextReviewDate: null, createdAt: "2026-12-01T10:00:00+00:00", updatedAt: "2026-12-01T10:00:00+00:00", ...patch,
  };
}
const chapter = (a: Assessment, list: Assessment[] = [a]) => functionalChapterHTML(toAthleteFunctional(pickAthleteAssessment(list, ATHLETE)), "Camille Exemple");

const base: AthleteProfileReportInput = {
  athleteName: "Camille Exemple", objectifLabel: "Marathon", ambitionLabel: "Finisher", age: 40, generatedAt: "18/12/2026", snapshotDate: "2026-11-01",
  dataCompleteness: 80, readiness: { score: 70, label: "Frais", confidence: 0.8, message: "" }, profileNarrative: "Ton moteur aérobie est solide.",
  metrics: [], radar: [], economyAxis: null, targetProgress: [], limiters: [], levers: [], decision: null, zoneSets: [], roadmap: null,
  nextSteps: ["Refaire un test de seuil."], glossary: [], sports: ["run"],
};

describe("Rapport athlète — choix du bilan fonctionnel", () => {
  it("aucun bilan : pas de chapitre, pas d'entrée de sommaire, aucun chiffre, et le rapport se construit", () => {
    expect(pickAthleteAssessment([], ATHLETE)).toEqual({ status: "none", assessment: null });
    expect(functionalChapterHTML(null, "Camille")).toBe("");
    const html = buildAthleteProfileReportHTML({ ...base, functional: toAthleteFunctional(pickAthleteAssessment([], ATHLETE)) });
    expect(html).toContain("Ton prochain bilan");
    expect(html).not.toContain("Comment ton corps bouge");
    expect(html).not.toContain('href="#mouvement"');
    expect(html).not.toContain("/ 21");
    expect(html).not.toContain("fms-row");
  });

  it("un bilan terminé : chapitre et sommaire présents dans le rapport existant, juste avant le prochain bilan", () => {
    const a = bilan();
    const html = buildAthleteProfileReportHTML({ ...base, functional: toAthleteFunctional(pickAthleteAssessment([a], ATHLETE)) });
    expect(html).toContain('<a href="#mouvement">Ton corps en mouvement</a>');
    expect(html.match(/id="mouvement"/g)).toHaveLength(1);
    expect(html.indexOf('id="mouvement"')).toBeLessThan(html.indexOf('id="suivi"'));
    expect(html.indexOf('id="mouvement"')).toBeGreaterThan(html.indexOf('id="preparation"'));
  });

  it("plusieurs bilans terminés : le plus récent par date de test, puis création, puis identifiant, quel que soit l'ordre reçu", () => {
    const old = bilan({ date: "2026-10-01", results: results([3, 3, 3, 3, 3, 3, 3]) });
    const newer = bilan({ date: "2026-12-10", createdAt: "2026-12-10T09:00:00+00:00" });
    const sameDayEarlier = bilan({ date: "2026-12-10", createdAt: "2026-12-10T08:00:00+00:00", results: results([1, 1, 1, 1, 1, 1, 1]) });
    const twin = bilan({ date: "2026-12-10", createdAt: newer.createdAt });
    for (const list of [[old, newer, sameDayEarlier], [sameDayEarlier, newer, old], [newer, old, sameDayEarlier]])
      expect(pickAthleteAssessment(list, ATHLETE).assessment?.id).toBe(newer.id);
    expect(pickAthleteAssessment([newer, twin], ATHLETE).assessment?.id).toBe(pickAthleteAssessment([twin, newer], ATHLETE).assessment?.id);
    expect(completedNewestFirst([old, sameDayEarlier, newer], ATHLETE).map((a) => a.id)).toEqual([newer.id, sameDayEarlier.id, old.id]);
    expect(chapter(newer, [old, newer])).toContain("10/12/2026");
  });

  it("un brouillon plus récent n'est jamais publié : le dernier bilan terminé reste retenu", () => {
    const done = bilan({ date: "2026-11-01" });
    const draft = bilan({ date: "2026-12-15", status: "draft", results: results([3, 3, 3, 3, 3, 3, 3]) });
    const pick = pickAthleteAssessment([draft, done], ATHLETE);
    expect(pick).toMatchObject({ status: "ok", assessment: { id: done.id } });
    const html = functionalChapterHTML(toAthleteFunctional(pick), "Camille");
    expect(html).toContain("01/11/2026");
    expect(html).not.toContain("15/12/2026");
    expect(html).toContain("<b>14</b>");
  });

  it("un dernier bilan terminé sans total n'est pas publié, sans remonter à un bilan plus ancien", () => {
    const old = bilan({ date: "2026-09-01" });
    const partial = results();
    partial.tests.rotary_stability.left = null;
    const last = bilan({ date: "2026-12-12", results: partial });
    const pick = pickAthleteAssessment([old, last], ATHLETE);
    expect(pick).toMatchObject({ status: "incomplete", assessment: { id: last.id } });
    expect(toAthleteFunctional(pick)).toBeNull();
    expect(buildAthleteProfileReportHTML({ ...base, functional: toAthleteFunctional(pick) })).not.toContain("Comment ton corps bouge");
  });

  it("isolation : le bilan d'un autre athlète n'est jamais retenu ni affiché", () => {
    const mine = bilan({ date: "2026-11-01" });
    const theirs = bilan({ athleteId: OTHER, date: "2026-12-17", coachNotes: "AUTRE-ATHLETE", results: results([3, 3, 3, 3, 3, 3, 3]) });
    expect(pickAthleteAssessment([theirs, mine], ATHLETE).assessment?.id).toBe(mine.id);
    expect(pickAthleteAssessment([theirs], ATHLETE).status).toBe("none");
    const coach = functionalCoachSectionHTML([theirs, mine], ATHLETE);
    expect(coach).not.toContain("17/12/2026");
    expect(coach).not.toContain("AUTRE-ATHLETE");
    expect(functionalCoachSectionHTML([theirs], ATHLETE)).toBe("");
  });
});

describe("Rapport athlète — chapitre « Comment ton corps bouge »", () => {
  it("exemple synthétique 2, 2, 2, 2, 1, 2, 3 : 14 / 21, date, protocole, légende et sept mouvements", () => {
    const html = chapter(bilan({ date: "2026-12-18" }));
    expect(html).toContain("<h2>Comment ton corps bouge</h2>");
    expect(html).toContain("<b>14</b><span> / 21</span>");
    expect(html).toContain("18/12/2026");
    expect(html).toContain(PROTOCOL_LABEL);
    expect(html).toContain("FMS Level 1 Manual V2.9");
    expect(html.match(/class="fms-row"/g)).toHaveLength(7);
    expect(html.match(/<svg /g)).toHaveLength(7);
    for (const text of ["en respectant tous les critères", "une compensation ou une adaptation", "Tu ne le réalises pas selon les critères", "Tu as signalé une douleur"])
      expect(html).toContain(text);
    expect(html).toContain("1 mouvement à 3, 5 mouvements à 2, 1 mouvement à 1");
    expect(html).toContain("Camille, le 18/12/2026");
  });

  it("points forts et une à trois priorités factuelles, score 1 avant score 2, avec les trois explications", () => {
    const a = bilan();
    const points = athletePoints(a.results);
    expect(points.map((p) => p.kind)).toEqual(["score1", "score2", "score2", "score2", "score2", "score2"]);
    expect(shownPoints(points)).toHaveLength(3);
    const html = chapter(a);
    expect(html.match(/<article class="fms-point/g)).toHaveLength(3);
    expect(html).toContain("Stabilité rotatoire : tu respectes tous les critères, des deux côtés.");
    expect(html).toContain("Chevilles : ton genou dépasse le repère des deux côtés.");
    expect(html.indexOf("Élévation active jambe tendue</h3>")).toBeLessThan(html.indexOf("Squat profond</h3>"));
    expect(html).toContain("Ce que montre ton résultat");
    expect(html).toContain("Pourquoi on l’observe dans ta pratique");
    expect(html).toContain("Ce qu’on approfondira");
    expect(html).toContain("3 autres points de moindre priorité");
    expect(html).toContain("Ton coach fixera la date avec toi.");
  });

  it("score 0 : la douleur passe en premier, oriente vers un professionnel de santé et ne reçoit aucun exercice", () => {
    const r = results();
    r.tests.deep_squat.score = 0;
    const a = bilan({ results: r });
    expect(summarize(r).total).toBe(12);
    const html = chapter(a);
    expect(html).toContain("<b>12</b>");
    expect(html).toContain("<strong>0 / 3</strong>");
    expect(html).toContain('class="fms-tag pain">Douleur');
    expect(html).toContain("un mouvement arrêté pour une douleur y compte pour 0");
    const pain = html.slice(html.indexOf('data-kind="pain"'), html.indexOf("</article>", html.indexOf('data-kind="pain"')));
    expect(pain).toContain("À montrer à un professionnel de santé");
    expect(pain).toContain("Squat profond");
    expect(pain).toContain("On ne cherche pas à faire disparaître une douleur avec un exercice");
    expect(pain).not.toContain("on regardera de plus près");
    expect(pain).not.toContain("Pourquoi on l’observe");
    expect(html.indexOf('data-kind="pain"')).toBeLessThan(html.indexOf('data-kind="score1"'));
  });

  it("toutes les douleurs restent affichées, même au-delà de trois points", () => {
    const r = results([0, 0, 0, 2, 2, 0, 2]);
    expect(shownPoints(athletePoints(r)).filter((p) => p.kind === "pain")).toHaveLength(4);
  });

  it("asymétrie : scores gauche et droite, côté le plus bas retenu, point dédié", () => {
    const r = results([3, 3, 3, 3, 3, 3, 3]);
    Object.assign(r.tests.hurdle_step, { left: 3, right: 2 });
    const html = chapter(bilan({ results: r }));
    expect(html).toContain("<b>20</b>");
    const row = html.slice(html.indexOf('data-test="hurdle_step"'), html.indexOf('data-test="inline_lunge"'));
    expect(row).toContain("<strong>2 / 3</strong>");
    expect(row).toContain("Côtés différents");
    expect(row).toMatch(/<span>G<\/span>.*<b>3<\/b>/s);
    expect(row).toMatch(/<span>D<\/span>.*<b>2<\/b>/s);
    expect(html).toContain("Différence entre tes deux côtés");
    expect(html).toContain("Gauche 3, droite 2 (côté = jambe qui franchit).");
    expect(html.match(/<article class="fms-point/g)).toHaveLength(1);
  });

  it("cheville : présentée à part et exclue du total ; seule une douleur à ce test met la fente à 0", () => {
    const limited = results();
    limited.ankle = { left: { result: "red", pain: false }, right: { result: "yellow", pain: false } };
    expect(summarize(limited).total).toBe(14);
    const html = chapter(bilan({ results: limited }));
    expect(html).toContain("<b>14</b>");
    expect(html).toContain("Mobilité de tes chevilles");
    expect(html).toContain("ne compte pas dans le total sur 21");
    expect(html).toContain("Gauche · Rouge");
    expect(html).toContain("Droite · Orange");
    expect(html.match(/class="fms-row"/g)).toHaveLength(7);

    const painful = results();
    painful.ankle.left.pain = true;
    expect(summarize(painful).total).toBe(12);
    const withPain = chapter(bilan({ results: painful }));
    expect(withPain).toContain("douleur au test de cheville gauche");
    expect(withPain.slice(withPain.indexOf('data-test="inline_lunge"'), withPain.indexOf('data-test="shoulder_mobility"'))).toContain("<strong>0 / 3</strong>");
  });

  it("ne montre ni note interne ni mesure au repos non cochée ; les mesures cochées apparaissent telles quelles", () => {
    const r = results();
    r.tests.deep_squat.note = "NOTE-PASSATION";
    r.ankle.note = "NOTE-CHEVILLE";
    r.ideas = "PISTE-INTERNE";
    const resting = { ...emptyResting(), restMinutes: 5, posture: "supine" as const, hr: 52, spo2: 98, systolic: 118, diastolic: 76, hrvValue: 61, hrvMetric: "rmssd_ms" as const, notes: "NOTE-REPOS", fatigue: 7 };
    const hidden = chapter(bilan({ results: r, resting, coachNotes: "SECRET-COACH" }));
    for (const secret of ["NOTE-PASSATION", "NOTE-CHEVILLE", "PISTE-INTERNE", "NOTE-REPOS", "SECRET-COACH", "52 bpm", "98 %", "118/76", "Tes mesures au repos", "7/10"])
      expect(hidden).not.toContain(secret);
    const shared = chapter(bilan({ results: r, resting, coachNotes: "SECRET-COACH", sharedResting: ["hr", "hrv"], athleteNote: "Beau travail sur le gainage.", nextReviewDate: "2027-03-15" }));
    expect(shared).toContain("Tes mesures au repos");
    expect(shared).toContain("52 bpm");
    expect(shared).toContain("61 ms (RMSSD)");
    expect(shared).toContain("après 5 min de repos, allongé");
    expect(shared).toContain("Elles ne constituent pas un avis médical");
    for (const secret of ["98 %", "118/76", "NOTE-REPOS", "SECRET-COACH", "7/10"]) expect(shared).not.toContain(secret);
    expect(shared).toContain("Le mot de ton coach");
    expect(shared).toContain("Beau travail sur le gainage.");
    expect(shared).toContain("Prévue le 15/03/2027.");
  });

  it("échappe le texte saisi et n'emploie aucun vocabulaire de prédiction, de risque ou de progression", () => {
    const html = chapter(bilan({ athleteNote: '<script>alert("x")</script> & <b>gras</b>' }));
    expect(html).not.toContain("<script>");
    expect(html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &lt;b&gt;gras&lt;/b&gt;");
    const pain = results();
    pain.tests.trunk_pushup.clearing = true;
    for (const text of [html, chapter(bilan({ results: pain }))]) {
      const lower = text.toLowerCase();
      for (const word of ["progression", "progrès", "risque", "tu vas", "garanti", "diagnostic de", "à risque"]) expect(lower).not.toContain(word);
      expect(lower).toContain("il ne prédit ni une blessure ni une performance");
    }
  });
});

describe("Rapport coach — annexe du bilan fonctionnel", () => {
  it("résultats bruts, commentaire interne, historique terminé sans brouillons et comparaison datée", () => {
    const before = bilan({ date: "2026-09-01", results: results([3, 2, 2, 2, 1, 2, 3]) });
    const r = results();
    r.tests.deep_squat.note = "NOTE-PASSATION";
    const last = bilan({ date: "2026-12-10", results: r, coachNotes: "SECRET-COACH" });
    const draft = bilan({ date: "2026-12-16", status: "draft", results: emptyResults() });
    const html = functionalCoachSectionHTML([before, draft, last], ATHLETE);
    expect(html).toContain('id="bilan-fonctionnel"');
    expect(html).toContain("Dernier bilan terminé · 10/12/2026 · 14 / 21");
    expect(html).toContain("NOTE-PASSATION");
    expect(html).toContain("SECRET-COACH");
    expect(html).toContain("Comparaison avec le bilan du 01/09/2026");
    expect(html).toMatch(/Squat profond<\/td><td>3<\/td><td>2<\/td><td>-1<\/td>/);
    expect(html).toMatch(/<b>Total<\/b><\/td><td>15<\/td><td>14<\/td><td>-1<\/td>/);
    expect(html).not.toContain("16/12/2026");
    expect(functionalCoachSectionHTML([draft], ATHLETE)).toBe("");
    expect(html.match(/<td>Terminé<\/td>/g)).toHaveLength(2);
  });

  it("ne compare pas deux versions de protocole différentes", () => {
    const before = bilan({ date: "2026-09-01", protocolVersion: "FMS-ANCIEN" });
    const last = bilan({ date: "2026-12-10" });
    expect(functionalCoachSectionHTML([before, last], ATHLETE)).not.toContain("Comparaison avec le bilan");
  });
});
