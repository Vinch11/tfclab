import { syntheticBikePowerEvidence, syntheticFtpEvidence } from "../scenarios";
import { describe, expect, it } from "vitest";
import { RANK_TO_CONFIRM, betaBriefMarkdown, betaReportChapterHTML, buildBetaProjection, withBetaChapter } from "../betaProjection";

// Bilan fictif : aucune donnée d'athlète réel.
const snapshot = { id: "s", date: "2026-11-02", ftp: 250, map5min_w: 320, tte_observed_min: 38, tte_observed_min_run: 44, vma: 17 };
const ctx = { goal: "IM", ambition: "competitor", age: 40, stableHierarchy: ["Endurance spécifique", "Moteur aérobie"], today: "2026-11-10" };
const p = buildBetaProjection(snapshot, ctx);

describe("projection bêta du dossier", () => {
  it("reprend les rangs de TFCL 2.1 sans les changer et garde toujours le G-Index, rang à confirmer", () => {
    expect(p.hierarchy.map((r) => [r.kind, r.rankLabel, r.label])).toEqual([
      ["stable", "Rang 1", "Endurance spécifique"], ["stable", "Rang 2", "Moteur aérobie"],
      ["gindex", RANK_TO_CONFIRM, "G-Index · Vélo"], ["piste", "À préciser", "Durée au seuil · Vélo"],
      ["gindex", RANK_TO_CONFIRM, "G-Index · Course à pied"], ["piste", "À préciser", "Durée au seuil · Course à pied"],
    ]);
    expect(p.hierarchy.filter((r) => r.kind !== "stable").every((r) => r.rank === null)).toBe(true);
    expect(p.rerankNote).toContain("Aucun reclassement");
    const empty = buildBetaProjection(null, { goal: null, ambition: "finisher" });
    expect(empty.hierarchy.map((r) => r.label)).toEqual(["G-Index · Vélo", "G-Index · Course à pied"]);
    expect(empty.hierarchy.every((r) => r.rank === null)).toBe(true);
  });

  it("écrit un Brief bêta distinct : base stable mot pour mot, conclusions expérimentales à part", () => {
    const stable = "# Brief de prescription IA — Test\n\n## 3. Limiteurs\n\n1. Endurance spécifique";
    const md = betaBriefMarkdown(stable, p, "Test");
    expect(md).not.toBe(stable);
    expect(md.startsWith("# Brief BÊTA (expérimental)")).toBe(true);
    const a = md.indexOf("# Partie A"), b = md.indexOf("# Partie B");
    expect(a).toBeGreaterThan(0);
    expect(b).toBeGreaterThan(a);
    expect(md.slice(a, b)).toContain(stable);
    // Rien d'expérimental dans la base prescriptive.
    expect(md.slice(a, b)).not.toContain("G-Index");
    expect(md.slice(b)).toContain("G-Index");
    expect(md.slice(b)).toContain("Ne tire de cette partie aucune séance");
    expect(md.slice(b)).toContain(`${RANK_TO_CONFIRM} — G-Index · Vélo`);
    expect(md.slice(b)).toContain("Rangs stables de référence");
    expect(md.slice(b)).toContain("Nouvelles pistes à examiner");
  });

  it("ajoute aux rapports un chapitre marqué bêta, technique pour le coach, au tutoiement pour l'athlète", () => {
    const coach = betaReportChapterHTML(p, "coach"), athlete = betaReportChapterHTML(p, "athlete");
    for (const html of [coach, athlete]) expect(html).toContain("Bêta scientifique · lecture expérimentale non validée");
    expect(coach).toContain("Hiérarchie bêta des limiteurs");
    expect(coach).toContain(RANK_TO_CONFIRM);
    expect(athlete).toContain("Ton coach");
    expect(athlete).not.toMatch(/\bvous\b|\bvotre\b/i);
    expect(athlete).not.toContain("Rang");
    const report = "<html><body><h1>Rapport</h1></body></html>";
    const out = withBetaChapter(report, p, "coach");
    expect(out.startsWith("<html><body><h1>Rapport</h1>")).toBe(true);
    expect(out.endsWith("</body></html>")).toBe(true);
    expect(out.replace(coach, "")).toBe(report);
  });
});

describe("cohérence des quatre surfaces", () => {
  const snap = { id: "s", date: "2026-12-20", source: "bike_track_day", field_sources: { ...syntheticBikePowerEvidence("2026-12-20"), ftp: syntheticFtpEvidence("2026-12-20", 270) }, ftp: 270, map5min_w: 310, p60s_w: 500, p30s_w: 760, pmax_5s: 1050, tte_observed_min: 38 };
  const q = buildBetaProjection(snap, { goal: "IM", ambition: "competitor", stableHierarchy: ["TTE"], today: "2026-12-30" });
  const bike = q.readings[0].reading;

  it("montre la même sortie native, la même enveloppe et le même statut dans la hiérarchie, le Brief et les deux rapports", () => {
    const md = betaBriefMarkdown("# Brief", q, "Test").split("# Partie B")[1];
    const coach = betaReportChapterHTML(q, "coach");
    const row = q.hierarchy.find((r) => r.kind === "gindex")!;
    for (const text of [md, coach, row.detail]) {
      expect(text).toContain(bike.gIndex.display);
      expect(text).toContain(bike.gIndex.envelope);
      expect(text).toContain("Piste directionnelle expérimentale");
    }
    for (const text of [md, coach]) {
      expect(text).toContain("Puissance 30 s : 760 W · utilisée");
      expect(text).toContain("Repère canonique par objectif");
      expect(text).toContain("38 min");
      expect(text).toContain("Durée enregistrée · arrêt inconnu");
    }
    const athlete = betaReportChapterHTML(q, "athlete");
    expect(athlete).toContain("pas un verdict");
    expect(athlete).not.toMatch(/VLamax|Rang \d/);
  });

  it("ne change aucun rang stable quand la piste du G-Index change", () => {
    const low = buildBetaProjection({ ...snap, p60s_w: 420, p30s_w: 550, pmax_5s: 850 }, { goal: "IM", ambition: "competitor", stableHierarchy: ["TTE"], today: "2026-12-30" });
    const stable = (x: typeof q) => x.hierarchy.filter((r) => r.kind === "stable");
    expect(stable(low)).toEqual(stable(q));
    expect(low.readings[0].reading.gIndex.display).not.toBe(bike.gIndex.display);
  });
});

describe("lecture contextualisée des rangs existants et des hypothèses", () => {
  it("transmet les valeurs et cibles exactes du rang stable sans qualifier une mesure ni inventer d'unité", () => {
    const q = buildBetaProjection(snapshot, {...ctx, stableHierarchy:["FTP/kg"], stableLimiterDetails:[{metric:"FTP/kg",value:2.9,target:3.8,note:"Repère ajusté natif"}]});
    const row=q.hierarchy[0];
    expect(row.rank).toBe(1);
    expect(row.detail).toContain("2,9");
    expect(row.detail).toContain("3,8");
    expect(row.detail).toContain("Repère ajusté natif");
    expect(row.detail).toContain("pas une validation scientifique");
  });
  it("ne qualifie pas le G-Index d'indépendant des entrées communes et distingue non admissible et direction expérimentale", () => {
    const missing=buildBetaProjection(snapshot,ctx);
    expect(missing.hierarchy.find(h=>h.kind==="gindex")?.detail).toContain("Non admissible au classement");
    expect(missing.hierarchy.find(h=>h.kind==="gindex")?.detail).not.toContain("Limiteur potentiel indépendant");
    expect(missing.rerankNote).toContain("même premier");
    const swim=buildBetaProjection(null,{goal:"Natation",ambition:"competitor"});
    expect(swim.hierarchy.find(h=>h.kind==="gindex")).toMatchObject({rank:null,rankLabel:"Sans objet"});
    const q=buildBetaProjection({date:"2026-12-20",source:"bike_track_day",field_sources:{...syntheticBikePowerEvidence("2026-12-20"),ftp:syntheticFtpEvidence("2026-12-20",270)},ftp:270,map5min_w:310,p60s_w:500,p30s_w:760,pmax_5s:1050},{...ctx,today:"2026-12-30"});
    expect(q.hierarchy.find(h=>h.kind==="gindex")?.detail).toContain("Hypothèse directionnelle");
    expect(q.hierarchy.find(h=>h.kind==="gindex")?.detail).toContain("entrées communes");
    expect(q.hierarchy.find(h=>h.kind==="gindex")?.rank).toBeNull();
  });
  it("propose des vérifications coach non prescriptives communes au rapport et au Brief, sans prétendre une progression", () => {
    const q=buildBetaProjection(snapshot,ctx);
    expect(q.reviewLines.length).toBeGreaterThan(2);
    for(const text of [betaBriefMarkdown("PARTIE A EXACTE",q,"Fictif").split("# Partie B")[1],betaReportChapterHTML(q,"coach")]){
      expect(text).toContain("Avant de décider du plan");
      expect(text).toContain("Potentiel de progression et phase de saison");
      expect(text).toContain("aucune séance");
    }
    expect(betaReportChapterHTML(q,"athlete")).toContain("Aucune nouvelle priorité");
  });
});
