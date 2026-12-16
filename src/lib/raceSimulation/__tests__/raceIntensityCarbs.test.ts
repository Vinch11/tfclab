import { describe, expect, it } from "vitest";
import { buildRaceCard, FUEL_TOTAL_UNKNOWN_NOTE, type RaceCard, type RaceCardAthlete } from "@/lib/raceSimulation/raceCard";
import { carbBurnGH } from "@/lib/raceSimulation/raceFuel";
import { INTENSITY_CARBS_COLUMNS, INTENSITY_CARBS_TITLE, INTAKE_UNDETERMINED, raceIntensityCarbs, SWIM_BURN_STATE, SWIM_INTAKE_STATE, TO_COMPLETE } from "@/lib/raceSimulation/raceIntensityCarbs";
import { intensityCarbsHTML } from "@/lib/raceSimulation/raceIntensityCarbsHTML";
import { buildRaceCardHTML } from "@/lib/raceSimulation/buildRaceCardHTML";
import { reportRaceIntensity } from "@/lib/raceSimulation/raceCardData";
import { buildAthleteProfileReportHTML } from "@/lib/athleteProfileReport/buildAthleteProfileReportHTML";
import { buildExpressEdition } from "@/lib/reportKit/expressEdition";

const athlete: RaceCardAthlete = {
  ambition: "competitor", weightKg: 52, ftpW: 188, cssSecPer100: 110, vo2max: 48, tteBikeMin: null, fcMax: 192,
  vlamaxBike: { value: 0.2, measured: false }, vlamaxRun: { value: 0.3, measured: false }, carbToleranceGH: 75,
  snapshot: { date: "2026-11-25", ftp: 188, vma: 13, pace_threshold_sec_per_km: 305, fc_max: 192, fc_repos: 58, weight_kg: 52 },
};
const today = "2026-11-26";
const card = (kind: RaceCard["kind"], a: RaceCardAthlete = athlete, lcw = false) => buildRaceCard({ kind, lcw, athlete: a, today });
const seg = (c: RaceCard, sport: string) => c.segments.find(s => s.sport === sport)!;
const clone = (c: RaceCard): RaceCard => JSON.parse(JSON.stringify(c));
const reportBase = {
  athleteName: "Athlète test", objectifLabel: "Marathon", ambitionLabel: "Compétiteur", age: 40, generatedAt: "15/12/2026", snapshotDate: "2026-11-25",
  dataCompleteness: 80, readiness: null, profileNarrative: "Profil.", metrics: [], radar: [], economyAxis: null, targetProgress: [], limiters: [], levers: [],
  decision: null, zoneSets: [], roadmap: null, nextSteps: [], glossary: [], sports: ["run"],
};

describe("récapitulatif « Intensité et glucides en course »", () => {
  it("triathlon : une ligne par discipline dans l'ordre, sans transitions, avec les chiffres de la carte", () => {
    const c = card("IM"), s = raceIntensityCarbs(c);
    expect(s.title).toBe("Intensité et glucides en course");
    expect(s.rows.map(r => r.discipline)).toEqual(["Natation", "Vélo", "Course à pied"]);
    expect(s.runOnly).toBe(false);
    const bike = seg(c, "bike"), run = seg(c, "run"), swim = seg(c, "swim");
    expect(s.rows[1].intensity.text).toBe(bike.target!.text);
    expect(s.rows[1].intensity.text).toMatch(/^\d+–\d+ W$/);
    expect(s.rows[1].burn).toMatchObject({ text: `≈ ${Math.round(bike.carbs!.burnGH!)} g/h`, known: true });
    expect(s.rows[1].intake.text).toBe(bike.carbs!.text);
    expect(s.rows[1].gh).toEqual(bike.carbs!.gh);
    expect(s.rows[2].intensity.text).toBe(run.target!.text.replace("/km", " min/km"));
    expect(s.rows[2].burn.text).toBe(`≈ ${Math.round(run.carbs!.burnGH!)} g/h`);
    expect(s.rows[2].intake.text).toBe(run.carbs!.text);
    // Natation : allure connue, dépense non modélisée, pas d'apport pendant la nage.
    expect(s.rows[0].intensity.text).toBe(swim.target!.text.replace("/100 m", " min/100\u00a0m"));
    expect(s.rows[0].intensity.text).toMatch(/^\d:\d\d min\/100\sm$/);
    expect(s.rows[0].burn).toEqual({ text: SWIM_BURN_STATE, known: false });
    expect(s.rows[0].intake).toEqual({ text: SWIM_INTAKE_STATE, known: false });
    expect(s.notes.join(" ")).toMatch(/estimation/);
    expect(s.notes.join(" ")).toMatch(/manger et de boire/);
  });

  it("marathon : une seule ligne course à pied, allure en min/km", () => {
    const c = card("Marathon"), s = raceIntensityCarbs(c, "Séville · 21/02/2027");
    expect(s.rows.map(r => r.discipline)).toEqual(["Course à pied"]);
    expect(s.runOnly).toBe(true);
    expect(s.raceLabel).toBe("Séville · 21/02/2027");
    expect(s.rows[0].intensity.text).toMatch(/^\d:\d\d–\d:\d\d min\/km$/);
    expect(s.rows[0].burn.known).toBe(true);
    expect(s.rows[0].gh).toEqual(seg(c, "run").carbs!.gh);
  });

  it("données partielles : l'état manquant est affiché, jamais 0", () => {
    const s = raceIntensityCarbs(card("IM", { ...athlete, ftpW: null, cssSecPer100: null, snapshot: { ...athlete.snapshot!, ftp: null } }));
    expect(s.rows[0].intensity).toMatchObject({ text: TO_COMPLETE, known: false });
    expect(s.rows[0].burn.text).toBe(SWIM_BURN_STATE);
    expect(s.rows[1].intensity.text).toBe(TO_COMPLETE);
    expect(s.rows[1].burn).toMatchObject({ text: TO_COMPLETE, known: false });
    expect(s.rows[1].intake).toMatchObject({ text: TO_COMPLETE, known: false });
    expect(s.rows[1].burnGH).toBeNull(); expect(s.rows[1].gh).toBeNull();
    expect(s.rows[2].intensity.known).toBe(true);
    expect(s.hasRaceData).toBe(true);
    expect(intensityCarbsHTML(s)).not.toMatch(/(?<![\d,.])0 g\/h/);
  });

  it("dépense non calculable (VLamax absente) : l'apport du repère général reste affiché", () => {
    const c = card("IM", { ...athlete, vlamaxBike: null, vlamaxRun: null }), s = raceIntensityCarbs(c);
    expect(s.rows[1].burn).toMatchObject({ text: "Non calculable", known: false });
    expect(s.rows[1].burnGH).toBeNull();
    expect(s.rows[1].intake).toMatchObject({ text: seg(c, "bike").carbs!.text, known: true });
  });

  it("valeurs nulles et 0 : une absence reste un état, un 0 calculé reste 0", () => {
    const c = clone(card("IM"));
    seg(c, "bike").burnGH = null;
    seg(c, "run").burnGH = 0;
    let s = raceIntensityCarbs(c);
    expect(s.rows[1].burn).toMatchObject({ text: "Non calculable", known: false });
    expect(s.rows[2].burn).toMatchObject({ text: "≈ 0 g/h", known: true });
    // Fourchette vide ou illisible : pas d'« apport de 0 g/h ».
    seg(c, "bike").carbs!.gh = [0, 0];
    seg(c, "run").carbs!.gh = [NaN, NaN] as [number, number];
    seg(c, "run").burnGH = NaN;
    s = raceIntensityCarbs(c);
    expect(s.rows[1].intake).toMatchObject({ text: "Non calculable", known: false });
    expect(s.rows[2].intake.known).toBe(false);
    expect(s.rows[2].burn.known).toBe(false);
    expect(s.rows[1].gh).toBeNull();
    // Segment sans glucides sur la carte (carbs null) avec une cible : état, pas 0.
    seg(c, "run").carbs = null;
    expect(raceIntensityCarbs(c).rows[2].intake.text).not.toMatch(/\d/);
  });

  it("course courte : la nuance « moins d'une heure » est conservée", () => {
    const c = card("10K"), s = raceIntensityCarbs(c);
    expect(seg(c, "run").timeMin!).toBeLessThan(60);
    expect(s.rows[0].intensity.known).toBe(true);
    expect(s.rows[0].intake).toMatchObject({ text: "Pas besoin de manger", known: false });
    expect(s.notes.join(" ")).toContain("Moins d'une heure");
  });

  it("10 km de 45–55 min avec tous les repères : dépense chiffrée, sans apport prescrit", () => {
    // Allure seuil 4:45/km → 10 km entre 45 et 55 min.
    const a = { ...athlete, snapshot: { ...athlete.snapshot!, vma: 14, pace_threshold_sec_per_km: 285 } };
    const c = card("10K", a), run = seg(c, "run"), s = raceIntensityCarbs(c);
    expect(run.timeMin!).toBeGreaterThanOrEqual(45); expect(run.timeMin!).toBeLessThanOrEqual(55);
    // Même fonction, même cible centrale, même profil que le plan de ravitaillement.
    const expected = carbBurnGH("run", run.target!.value, { weightKg: a.weightKg, vo2max: a.vo2max, vlamaxBike: a.vlamaxBike, vlamaxRun: a.vlamaxRun, toleranceGH: a.carbToleranceGH, heat: false });
    expect(expected).toBeGreaterThan(0);
    expect(run.burnGH).toBe(expected);
    expect(run.carbs).toBeNull();
    expect(s.rows[0].burn).toMatchObject({ text: `≈ ${Math.round(expected!)} g/h`, known: true });
    expect(s.rows[0].burnGH).toBe(expected);
    expect(s.rows[0].gh).toBeNull();
    expect(s.rows[0].intake).toMatchObject({ text: "Pas besoin de manger", known: false });
    expect(intensityCarbsHTML(s)).toContain(`≈ ${Math.round(expected!)} g/h`);
    // Chaleur : même facteur que le plan ; profil incomplet : absence, pas 0.
    expect(seg(buildRaceCard({ kind: "10K", lcw: false, athlete: a, today, heat: true }), "run").burnGH!).toBeGreaterThan(expected!);
    const noVo2 = raceIntensityCarbs(card("10K", { ...a, vo2max: null }));
    expect(noVo2.rows[0].burn).toMatchObject({ text: "Non calculable", known: false });
    expect(noVo2.rows[0].burnGH).toBeNull();
  });

  it("segment de moins de 30 min (triathlon Sprint) : dépense chiffrée, apport non prescrit", () => {
    const c = card("Sprint"), run = seg(c, "run"), s = raceIntensityCarbs(c);
    expect(run.timeMin!).toBeLessThan(30);
    expect(run.carbs).toBeNull();
    expect(s.rows[2].burn.known).toBe(true);
    expect(s.rows[2].burnGH).toBe(run.burnGH);
    expect(s.rows[2].intake.known).toBe(false);
    // Les segments avec apport gardent la dépense du plan de ravitaillement, sans changement de dose.
    const im = card("IM");
    expect(seg(im, "bike").burnGH).toBe(seg(im, "bike").carbs!.burnGH);
    expect(seg(im, "run").burnGH).toBe(seg(im, "run").carbs!.burnGH);
  });

  it("triathlon incomplet : pas de conclusion « moins d'une heure » sur les seuls segments connus", () => {
    // Sprint sans FTP : seules la natation et la course sont connues, leur somme fait moins d'une heure.
    const a = { ...athlete, ftpW: null, snapshot: { ...athlete.snapshot!, ftp: null } };
    const c = card("Sprint", a), s = raceIntensityCarbs(c);
    expect(c.partial).toBe(true);
    expect(c.segments.reduce((t, x) => t + (x.timeMin ?? 0), 0)).toBeLessThan(60);
    expect(s.rows[1].burn).toMatchObject({ text: TO_COMPLETE, known: false });
    expect(s.rows[1].intake).toMatchObject({ text: TO_COMPLETE, known: false });
    expect(s.rows[1].burnGH).toBeNull();
    // Course : cible et profil connus → dépense chiffrée ; apport laissé indéterminé.
    expect(s.rows[2].burn.known).toBe(true);
    expect(s.rows[2].intake).toMatchObject({ text: INTAKE_UNDETERMINED, known: false });
    const text = `${s.notes.join(" ")} ${intensityCarbsHTML(s)}`;
    expect(text).not.toContain("Pas besoin de manger");
    expect(text).not.toMatch(/Moins d'une heure/i);
    expect(c.fuel.notes).toEqual([FUEL_TOTAL_UNKNOWN_NOTE]);
    expect(intensityCarbsHTML(s)).not.toMatch(/(?<![\d,.])0 g\/h/);
    // Même épreuve complète : la conclusion normale revient.
    expect(card("Sprint").fuel.notes).not.toContain(FUEL_TOTAL_UNKNOWN_NOTE);
  });

  it("Long Course Weekend : une ligne par jour", () => {
    expect(raceIntensityCarbs(card("IM", athlete, true)).rows.map(r => r.discipline)).toEqual(["Jour 1 · Natation", "Jour 2 · Vélo", "Jour 3 · Course à pied"]);
  });
});

describe("mêmes chiffres dans la carte exportée et les rapports", () => {
  it("carte exportée : un seul tableau de glucides, quatre colonnes", () => {
    const c = card("IM");
    const html = buildRaceCardHTML({ card: c, athleteName: "Emanuela", raceLabel: "Ironman", athlete, generatedAt: "15/12/2026" });
    expect(html.split(INTENSITY_CARBS_TITLE).length - 1).toBe(1);
    for (const col of INTENSITY_CARBS_COLUMNS) expect(html).toContain(`<th>${col}</th>`);
    expect(html).not.toContain("<th>Glucides</th>");
    expect(html).toContain(`≈ ${Math.round(seg(c, "bike").carbs!.burnGH!)} g/h`);
    expect(html).toContain(seg(c, "bike").carbs!.text);
    expect(html).toContain(SWIM_INTAKE_STATE);
    expect(html).not.toMatch(/>T1<\/b>|<b>T2<\/b>/);
  });

  it("rapport athlète, marathon : le chapitre n'est plus un chapitre vélo", () => {
    const summary = raceIntensityCarbs(card("Marathon"));
    const html = buildAthleteProfileReportHTML({ ...reportBase, raceIntensity: { summary, limit: null } } as never);
    expect(html).toContain("Ce qui alimente ton effort en course à pied");
    expect(html).not.toContain("Ce qui alimente ton effort à vélo");
    expect(html).not.toMatch(/selon les watts/);
    expect(html).toContain(summary.rows[0].intensity.text);
    expect(html).toContain(summary.rows[0].intake.text);
    expect(html.split("<table class=\"icr-table\"").length - 1).toBe(1);
    expect(html).not.toContain("À prévoir en course");
    // Exemple chiffré conservé (total sur la durée, équivalent gels).
    expect(html).toMatch(/gels de 25 g/);
  });

  it("rapport athlète, triathlon : trois disciplines dans le même tableau", () => {
    const summary = raceIntensityCarbs(card("IM"));
    const html = buildAthleteProfileReportHTML({ ...reportBase, objectifLabel: "Ironman", sports: ["bike", "run"], raceIntensity: { summary, limit: null } } as never);
    expect(html).toContain("Ce qui alimente ton effort en course");
    for (const r of summary.rows) expect(html).toContain(`<b>${r.discipline}</b>`);
    expect(html).toContain(SWIM_BURN_STATE);
  });

  it("choix de l'épreuve du rapport : objectif principal, format enregistré, objectifs non simulés", () => {
    expect(reportRaceIntensity({ goal: "StartToRun" } as never, [], [], [])).toMatchObject({ summary: null, limit: expect.stringContaining("StartToRun") });
    expect(reportRaceIntensity({ goal: "Trail" } as never, [], [], []).limit).toContain("trail");
    const a = { id: "a1", goal: "IM", refs: null } as never;
    const goals = [{ id: "g1", race_type: "Marathon", race_name: "Séville", race_date: "2027-02-21", race_format: null },
      { id: "g2", race_type: "IM", race_name: "Sables", race_date: "2027-06-27", race_format: "lcw_3day" }];
    const r = reportRaceIntensity(a, [], [], goals, { today });
    expect(r.summary!.raceLabel).toBe("Sables · 27/06/2027");
    expect(r.summary!.rows.map(x => x.discipline)).toEqual(["Jour 1 · Natation", "Jour 2 · Vélo", "Jour 3 · Course à pied"]);
    // Aucun bilan : pas de chiffre inventé, la limite est dite.
    expect(r.summary!.hasRaceData).toBe(false);
    expect(r.limit).toMatch(/à compléter/);
    expect(r.summary!.rows.every(x => !x.intensity.known && !x.burn.known && !x.intake.known)).toBe(true);
  });

  it("édition Express : récapitulatif si des données de course existent, sinon ses limites", () => {
    const express = { name: "Camille", goal: "Marathon", ambition: "Finisher", date: "2026-11-17", logo: "", sport: "run" as const,
      snapshot: { fc_max: 185, weight_kg: null }, calendar: [], evidence: "", coach: false };
    const withData = buildExpressEdition({ ...express, race: { summary: raceIntensityCarbs(card("Marathon")), limit: null } });
    expect(withData).toContain("<table class=\"icr-table\"");
    expect(withData).toMatch(/\d:\d\d–\d:\d\d min\/km/);
    const empty = raceIntensityCarbs(card("Marathon", { ...athlete, snapshot: null }));
    const without = buildExpressEdition({ ...express, race: { summary: empty, limit: "Le bilan ne contient pas encore de repère de course." } });
    expect(without).toContain(INTENSITY_CARBS_TITLE);
    expect(without).toContain("Le bilan ne contient pas encore de repère de course.");
    expect(without).not.toContain("<table class=\"icr-table\"");
    expect(without).not.toMatch(/\d+ g\/h/);
    expect(buildExpressEdition(express)).not.toContain(INTENSITY_CARBS_TITLE);
  });
});

// ── Deux scénarios : « Prévision TFCL » et « Objectif du coach » (profil fictif) ──
import { planRaceFuel } from "@/lib/raceSimulation/raceFuel";
import { COACH_BIKE_STATE, COACH_LABEL, COACH_NOT_SET, FORECAST_LABEL } from "@/lib/raceSimulation/raceIntensityCarbs";
import { coachGoalForRace } from "@/lib/raceSimulation/raceCardData";

describe("objectif du coach à côté de la prévision TFCL", () => {
  const goal = { minutes: 700, swimMinutes: 76, bikeMinutes: 350, runMinutes: 240, bikeWatts: 150 };
  const profile = { weightKg: 52, vo2max: 48, vlamaxBike: { value: 0.2, measured: false }, vlamaxRun: { value: 0.3, measured: false }, toleranceGH: 75, heat: false };

  it("sans objectif : prévision seule, libellée « Prévision TFCL », chiffres inchangés", () => {
    const c = card("IM"), s = raceIntensityCarbs(c), again = raceIntensityCarbs(c, undefined, null);
    expect(s.coach).toBeNull();
    expect(s.rows.every(r => r.coach === undefined)).toBe(true);
    expect(again).toEqual(s);
    expect(s.notes[0]).toContain(FORECAST_LABEL);
    const html = intensityCarbsHTML(s);
    expect(html).toContain(FORECAST_LABEL);
    expect(html).not.toContain(COACH_LABEL);
  });

  it("triathlon complet : chaque scénario a sa propre intensité, sa dépense et son apport", () => {
    const c = card("IM"), s = raceIntensityCarbs(c, undefined, goal), plain = raceIntensityCarbs(c);
    // La prévision n'est pas modifiée par la présence de l'objectif.
    s.rows.forEach((r, i) => { const { coach, ...forecast } = r; expect(coach).toBeDefined(); expect(forecast).toEqual(plain.rows[i]); });
    const [swim, bike, run] = s.rows.map(r => r.coach!);
    // Natation : 76 min sur 3,8 km = 2:00 min/100 m ; dépense non modélisée, pas d'apport.
    expect(swim.intensity).toMatchObject({ text: "2:00 min/100\u00a0m", known: true });
    expect(swim.burn.text).toBe(SWIM_BURN_STATE);
    expect(swim.intake.text).toBe(SWIM_INTAKE_STATE);
    // Vélo : watts saisis, jamais une consigne validée ; durée saisie rappelée.
    expect(bike.intensity.text).toBe("150 W");
    expect(bike.intensity.hint).toContain(COACH_BIKE_STATE);
    expect(bike.intensity.hint).toContain("5 h 50");
    expect(bike.minutes).toBe(350);
    // Course : 4 h sur 42,195 km = 5:41 min/km.
    expect(run.intensity.text).toBe("5:41 min/km");
    expect(run.minutes).toBe(240);
    // Dépense à CETTE intensité et apport du scénario : mêmes fonctions, même profil, durées du scénario.
    const pace = 240 * 60 / 42.195;
    expect(bike.burnGH).toBeCloseTo(carbBurnGH("bike", 150, profile)!, 6);
    expect(run.burnGH).toBeCloseTo(carbBurnGH("run", pace, profile)!, 6);
    const plan = planRaceFuel([{ sport: "swim", minutes: 76, target: 120 }, { sport: "bike", minutes: 350, target: 150 }, { sport: "run", minutes: 240, target: pace }], 700, profile);
    expect(bike.gh).toEqual(plan.segments.bike!.intake);
    expect(run.gh).toEqual(plan.segments.run!.intake);
    // Jamais fusionnés : la dépense de l'objectif diffère de celle de la prévision quand l'intensité diffère.
    expect(bike.burnGH).not.toBeCloseTo(s.rows[1].burnGH!, 3);
    expect(s.coach).toMatchObject({ partial: false, bikeToValidate: true });
    const notes = s.notes.join(" ");
    expect(notes).toContain("ni une consigne validée ni un résultat de test");
    expect(notes).toContain(COACH_BIKE_STATE);
  });

  it("marathon : le chrono saisi devient une allure sur la distance de la carte", () => {
    const s = raceIntensityCarbs(card("Marathon"), undefined, { minutes: 240 });
    expect(s.rows).toHaveLength(1);
    expect(s.rows[0].coach!.intensity.text).toBe("5:41 min/km");
    expect(s.rows[0].coach!.burnGH).toBeCloseTo(carbBurnGH("run", 240 * 60 / 42.195, profile)!, 6);
    expect(s.rows[0].coach!.gh).toEqual(planRaceFuel([{ sport: "run", minutes: 240, target: 240 * 60 / 42.195 }], 240, profile).segments.run!.intake);
    expect(s.coach!.bikeToValidate).toBe(false);
  });

  it("objectif partiel : les disciplines non saisies restent « Non renseigné », sans 0 ni split inventé", () => {
    // Seul le split course est saisi : ni la natation ni le vélo ne sont déduits du temps total.
    const s = raceIntensityCarbs(card("IM"), undefined, { minutes: 700, runMinutes: 240 });
    const [swim, bike, run] = s.rows.map(r => r.coach!);
    expect(swim.intensity).toMatchObject({ text: COACH_NOT_SET, known: false });
    expect(bike.intensity).toMatchObject({ text: COACH_NOT_SET, known: false });
    expect(bike.burn).toMatchObject({ text: COACH_NOT_SET, known: false });
    expect(bike.intake).toMatchObject({ text: COACH_NOT_SET, known: false });
    expect(bike.burnGH).toBeNull(); expect(bike.gh).toBeNull(); expect(bike.minutes).toBeNull();
    expect(run.intensity.text).toBe("5:41 min/km");
    expect(run.gh).not.toBeNull();
    expect(s.coach!.partial).toBe(true);
    expect(s.notes.join(" ")).toMatch(/partiel \(natation, vélo : non renseigné\).*sans bilan de glycogène/);
    expect(intensityCarbsHTML(s)).not.toMatch(/(?<![\d,.])0 g\/h/);
    // Watts sans durée : la durée de la prévision est reprise et l'hypothèse est écrite.
    const c = card("IM"), w = raceIntensityCarbs(c, undefined, { minutes: 700, bikeWatts: 150 });
    expect(w.rows[1].coach!.minutes).toBe(seg(c, "bike").timeMin);
    expect(w.notes.join(" ")).toContain("Durée vélo du coach non saisie");
    // Durée sans watts : aucune puissance ni dépense inventée.
    const d = raceIntensityCarbs(c, undefined, { minutes: 700, bikeMinutes: 350, runMinutes: 240 });
    expect(d.rows[1].coach!.intensity).toMatchObject({ text: COACH_NOT_SET, known: false });
    expect(d.rows[1].coach!.burnGH).toBeNull();
    expect(d.coach!.bikeToValidate).toBe(false);
  });

  it("aucun scénario affiché sans intensité saisie, pour un autre parcours, une autre distance ou une autre ambition", () => {
    expect(raceIntensityCarbs(card("IM"), undefined, { minutes: 700 }).coach).toBeNull();
    expect(raceIntensityCarbs(card("Marathon"), undefined, { minutes: 240, distanceKm: 30 }).coach).toBeNull();
    const refs = { ambition: "competitor", compassPerformance: { "IM:competitor": goal, "Marathon:finisher": { minutes: 240 } } };
    expect(coachGoalForRace({ goal: "IM", refs }, "IM")).toEqual(goal);
    expect(coachGoalForRace({ goal: "IM", refs }, "Marathon")).toBeNull();
    expect(coachGoalForRace({ goal: "IM", refs }, "703")).toBeNull();
    expect(coachGoalForRace({ goal: "IM", refs: { ...refs, ambition: "finisher" } }, "IM")).toBeNull();
    expect(coachGoalForRace({ goal: "Marathon", refs }, "Marathon")).toBeNull();
    expect(coachGoalForRace({ goal: "IM", refs: { ambition: "competitor" } }, "IM")).toBeNull();
    expect(coachGoalForRace({ goal: "IM", refs: { ambition: "competitor", compassPerformance: { "IM:competitor": { minutes: -5 } } } }, "IM")).toBeNull();
    expect(coachGoalForRace(null, "IM")).toBeNull();
  });

  it("10 km sous l'heure et Long Course Weekend : mêmes états que la prévision, par scénario", () => {
    const short = raceIntensityCarbs(card("10K"), undefined, { minutes: 50 }).rows[0].coach!;
    expect(short.intensity.text).toBe("5:00 min/km");
    expect(short.burn.known).toBe(true);
    expect(short.intake).toMatchObject({ text: "Pas besoin de manger", known: false });
    expect(short.gh).toBeNull();
    const c = card("IM", athlete, true), s = raceIntensityCarbs(c, undefined, goal);
    expect(s.rows.map(r => r.discipline)).toEqual(["Jour 1 · Natation", "Jour 2 · Vélo", "Jour 3 · Course à pied"]);
    // Chaque jour est une épreuve à part, comme sur la carte.
    expect(s.rows[1].coach!.gh).toEqual(planRaceFuel([{ sport: "bike", minutes: 350, target: 150 }], 350, profile).segments.bike!.intake);
    expect(s.rows[2].coach!.gh).toEqual(planRaceFuel([{ sport: "run", minutes: 240, target: 240 * 60 / 42.195 }], 240, profile).segments.run!.intake);
  });

  it("chaleur : la dépense de l'objectif suit le même réglage que la carte", () => {
    const hot = buildRaceCard({ kind: "IM", athlete, today, heat: true });
    expect(raceIntensityCarbs(hot, undefined, goal).rows[1].coach!.burnGH).toBeCloseTo(carbBurnGH("bike", 150, { ...profile, heat: true })!, 6);
  });

  it("carte exportée et rapports : deux lignes par discipline, la puissance du coach n'est pas une consigne", () => {
    const c = card("IM");
    const html = buildRaceCardHTML({ card: c, athleteName: "Athlète test", raceLabel: "Ironman", athlete, generatedAt: "16/12/2026", coachGoal: goal });
    expect(html.split("icr-forecast\"").length - 1).toBe(3);
    expect(html.split("icr-coach\"").length - 1).toBe(3);
    expect(html).toContain(COACH_BIKE_STATE);
    expect(html).toContain("150 W");
    expect(html.split("<table class=\"icr-table").length - 1).toBe(1);
    const summary = raceIntensityCarbs(c, "Ironman", goal);
    const report = buildAthleteProfileReportHTML({ ...reportBase, objectifLabel: "Ironman", sports: ["swim", "bike", "run"], raceIntensity: { summary, limit: null } } as never);
    expect(report).toContain(`${FORECAST_LABEL} · Vélo`);
    expect(report).toContain(`${COACH_LABEL} · Vélo`);
    expect(report).toContain("pas des consignes validées");
    expect(report).toContain("à valider en sortie longue");
    const express = buildExpressEdition({ coach: false, name: "Athlète test", goal: "Ironman", ambition: "Compétiteur", date: "2026-11-25", logo: "", snapshot: { fc_max: 190, weight_kg: 52 }, evidence: "", race: { summary, limit: null } } as never);
    expect(express).toContain(COACH_LABEL);
    expect(express).toContain(COACH_BIKE_STATE);
  });
});
