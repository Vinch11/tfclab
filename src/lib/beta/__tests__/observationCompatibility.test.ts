import { syntheticBikePowerEvidence, syntheticFtpEvidence } from "../scenarios";
import { describe, expect, it } from "vitest";
import { athleteInterpretation, buildCrossReading, coachInterpretation } from "../crossReading";
import { dossierInput, type DossierSnapshot } from "../fromDossier";
import { betaBriefMarkdown, betaReportChapterHTML, buildBetaProjection } from "../betaProjection";

const ctx = { goal: "IM", ambition: "competitor", today: "2026-12-30" };
const bike: DossierSnapshot = {
  source: "bike_track_day", date: "2026-12-20",
  ftp: 270, map5min_w: 310, p30s_w: 760, p60s_w: 500, pmax_5s: 1050,
  field_sources: { ...syntheticBikePowerEvidence("2026-12-20"), ftp: syntheticFtpEvidence("2026-12-20", 270) },
};
const run: DossierSnapshot = { date: "2026-12-20", source: "track_day", vma: 17,
  sprint_15s_distance: 110, pace_threshold_sec_per_km: 250,
  field_sources: { vma: { source: "vma_test" } },
};
const read = (s: DossierSnapshot, sport: "bike" | "run" = "bike") => buildCrossReading(dossierInput(s, sport, ctx));
const row = (r: ReturnType<typeof read>, k: string) => r.rows.find(x => x.key === k)!;

describe("fraîcheur et compatibilité des observations enregistrées", () => {
  it("une puissance ancienne reste visible mais ne porte plus de jauge ni de lecture contemporaine", () => {
    const r = read({ ...bike, field_sources: { ...bike.field_sources as object, map5min_w: { ...syntheticBikePowerEvidence("2026-10-10").map5min_w } } });
    expect(row(r, "aerobic").display).toBe("310 W");
    expect(row(r, "aerobic").limitations.join(" ")).toContain("42 jours");
    expect(row(r, "utilisation").gauge).toBeNull();
    expect(row(r, "reserve").gauge).toBeNull();
    expect(row(r, "utilisation").limitations.join(" ")).toContain("28 jours");
    expect(r.gIndex.native.comparison.relation).toBe("non_evalue");
  });
  it("des valeurs rapprochées mais sans provenance déclarée ne donnent pas une jauge interprétable", () => {
    const r = read({ ...bike, source: "manual", field_sources: {} });
    expect(row(r, "utilisation").display).toBe("87,1 %");
    expect(row(r, "utilisation").gauge).toBeNull();
    expect(row(r, "utilisation").limitations.join(" ")).toContain("provenance");
    expect(row(r, "reserve").gauge).toBeNull();
    expect(r.independentCount).toBe(0);
  });
  it("une TTE archivée à un autre seuil n'est ni perdue ni comparée au seuil courant", () => {
    const s = { ...bike, tte_observed_min: null, field_sources: { ...bike.field_sources as object,
      tte_observed_min_record: { value: 38, refW: 210, threshold: 270, date: "2026-12-10" } } };
    const r = read(s);
    const tte = row(r, "tte");
    expect(tte.display).toBe("38 min");
    expect(tte.limitations.join(" ")).toContain("autre seuil");
    expect(tte.gauge).toBeNull();
    expect(tte.gap).toBeNull();
    expect(athleteInterpretation(r).join(" ")).not.toContain("Tu as tenu ton intensité seuil");
  });
  it("un seuil explicite incompatible dans la colonne active ne devient pas une TTE au seuil actuel", () => {
    const r = read({ ...bike, tte_observed_min: 38, field_sources: { ...bike.field_sources as object,
      tte_observed_min: { refW: 210, testDate: "2026-12-20" } } });
    expect(row(r, "tte").limitations.join(" ")).toContain("autre seuil");
    expect(row(r, "tte").gap).toBeNull();
    expect(row(r, "tte").gauge).toBeNull();
  });
  it("une durée sans seuil ni date propre ne prétend pas avoir documenté l'effort au seuil", () => {
    const r = read({ ...bike, tte_observed_min: 38 });
    expect(row(r, "tte").limitations.join(" ")).toContain("Date du test");
    expect(row(r, "tte").limitations.join(" ")).toContain("Seuil");
    expect(row(r, "tte").gauge).toBeNull();
    expect(athleteInterpretation(r).join(" ")).not.toContain("Tu as tenu ton intensité seuil");
  });
  it("une durée datée et au seuil déclaré garde le repère mais jamais une TTE mesurée", () => {
    const r = read({ ...bike, tte_observed_min: 38, field_sources: { ...bike.field_sources as object,
      tte_observed_min: { refW: 270, testDate: "2026-12-20" } } });
    expect(row(r, "tte").limitations).toEqual([]);
    expect(row(r, "tte").state).toBe("duree_observee");
    expect(row(r, "tte").gap).toContain("non concluant");
  });
  it("une réserve critique non admissible et une date impossible ne sont pas un résultat utilisable", () => {
    const r = read({ ...run, critical_metrics: { running: { critical: 4.1, reserve: 210, status: "confirmed",
      efforts: [], latestEffortDate: "2026-11-31", savedAt: "2026-12-01" } } }, "run");
    expect(row(r, "capacity").display).toBe("210 m");
    expect(row(r, "capacity").limitations.join(" ")).toContain("Date");
    expect(row(r, "utilisation").gauge).toBeNull();
  });
  it("une entrée critique malformée n'interrompt pas tout le dossier", () => {
    expect(() => read({ ...run, critical_metrics: { running: { critical: 4.1, reserve: 210, status: "confirmed",
      efforts: [null], latestEffortDate: 123, savedAt: "2026-12-01" } } }, "run")).not.toThrow();
  });
  it("les limites de comparaison et la cause voyagent dans le rapport coach, le Brief et la hiérarchie", () => {
    const p = buildBetaProjection({ ...bike, tte_observed_min: 38, field_sources: { ...bike.field_sources as object,
      tte_observed_min: { refW: 210, testDate: "2026-12-20" } } }, ctx);
    const r = p.readings[0].reading;
    const why = row(r, "tte").limitations.find(l => l.includes("autre seuil"))!;
    expect(why).toBeTruthy();
    for (const text of [coachInterpretation(r).join(" "), betaBriefMarkdown("STABLE", p, "Test"), betaReportChapterHTML(p, "coach"), p.hierarchy.find(h => h.kind === "piste")!.detail]) expect(text).toContain(why);
    expect(betaReportChapterHTML(p, "athlete")).not.toContain("Tu as tenu ton intensité seuil");
  });
});

describe("protocoles natifs et réserves de calcul", () => {
  it("CP jugée suspecte par l'estimateur : garde la sortie mais suspend la comparaison", () => {
    const s = { ...bike, p30s_w: 520, p60s_w: 380 };
    const r = read(s);
    expect(r.gIndex.native.value).not.toBeNull();
    expect(r.gIndex.native.reasons.join(" ")).toContain("à vérifier");
    expect(r.gIndex.native.status).toBe("technique");
    expect(r.gIndex.native.comparison.relation).toBe("non_evalue");
    expect(r.gIndex.rank).toBeNull();
  });
  it("une durée explicite malformée ou deux durées contradictoires ne prouve pas une puissance 5 s", () => {
    for (const meta of [{ durationSec: "10" }, { durationSec: 5, duration_s: 10 }]) {
      const r = read({ ...bike, field_sources: { ...bike.field_sources as object, pmax_5s: { source: "bike_track_day", ...meta } } });
      expect(r.gIndex.native.entries.find(e => e.field === "pmax_5s")?.verdict).toBe("ecartee");
      expect(row(r, "sprint").state).toBe("indetermine");
    }
  });
  it("une unité explicitement incompatible n'est pas réinterprétée", () => {
    const r = read({ ...bike, field_sources: { ...bike.field_sources as object, pmax_5s: { source: "bike_track_day", unit: "kW" } } });
    expect(r.gIndex.native.entries.find(e => e.field === "pmax_5s")?.verdict).toBe("ecartee");
    expect(row(r, "reserve").gauge).toBeNull();
  });
  it("date explicite malformée : pas de correction silencieuse par troncature", () => {
    const r = read({ ...bike, field_sources: { ...bike.field_sources as object, pmax_5s: { source: "bike_track_day", testDate: "2026-12-20invalide" } } });
    expect(r.gIndex.native.entries.find(e => e.field === "pmax_5s")?.verdict).toBe("ecartee");
  });
});

describe("décompte des observations qualifiables", () => {
  it("une lecture bloquée ne consomme pas la preuve indépendante d'une autre lecture", () => {
    const input = dossierInput({...run,field_sources:{...run.field_sources as object,sprint_15s_distance:{source:"track_day",protocol:"Sprint 15 s maximal déclaré",durationSec:15,testDate:run.date,measurement:"distance",estimate:false,maximal:true}}}, "run", ctx);
    input.aerobic = { value: null };
    input.utilisation = { value: 85, quality: "calcul", inputs: ["efforts de vitesse critique", "VMA"], limitations: ["VMA ancienne"] };
    input.capacity = { value: 200, quality: "estimation", inputs: ["efforts de vitesse critique"] };
    const r = buildCrossReading(input);
    expect(row(r, "capacity").independent).toBe(true);
    expect(r.independentCount).toBe(2); // sprint et réserve ; pas le rapport bloqué.
  });
});

it("une provenance arbitraire héritée de l’objet ne donne jamais une preuve déclarée", () => {
  for (const source of ["constructor", "__proto__"]) {
    const r = read({ ...bike, field_sources: { ...bike.field_sources as object, pmax_5s: { source } } });
    expect(r.gIndex.native.status).toBe("technique");
    expect(r.gIndex.native.comparison.relation).toBe("non_evalue");
    expect(r.gIndex.native.entries.find(e => e.field === "pmax_5s")?.provenance).toContain("Provenance non vérifiée");
  }
});
