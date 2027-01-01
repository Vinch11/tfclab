import { syntheticBikePowerEvidence, syntheticFtpEvidence } from "../scenarios";
import { describe, expect, it } from "vitest";
import { buildCrossReading } from "../crossReading";
import { dossierInput, type DossierSnapshot } from "../fromDossier";

const ctx = { goal: "IM", ambition: "competitor", today: "2026-12-20" };
const bike: DossierSnapshot = {
  source: "bike_track_day", date: "2026-12-15",
  ftp: 250, map5min_w: 320, p30s_w: 620, p60s_w: 430, pmax_5s: 950,
  field_sources: { ...syntheticBikePowerEvidence("2026-12-15"), ftp: syntheticFtpEvidence("2026-12-15", 250) },
};
const run: DossierSnapshot = {
  source: "track_day", date: "2026-12-15", vma: 17,
  sprint_15s_distance: 110, pace_threshold_sec_per_km: 260,
  field_sources: { vma: { source: "vma_test" } },
  critical_metrics: { running: { critical: 4.1, reserve: 210, status: "confirmed",
    efforts: [], r2: 0.99, residualPct: 1, sensitivityPct: 1, warnings: [],
    savedAt: "2026-12-15", latestEffortDate: "2026-12-15" } },
};
const read = (s: DossierSnapshot, sport: "bike" | "run") => buildCrossReading(dossierInput(s, sport, ctx));
const row = (r: ReturnType<typeof read>, k: string) => r.rows.find(x => x.key === k)!;

describe("provenance des observations et propagation aux dérivés", () => {
  it("préserve une observation sprint et sa réserve mécanique malgré une exclusion numérique du G-Index", () => {
    const r=read({...bike,pmax_5s:1350},"bike");
    expect(r.gIndex.native.entries.find(x=>x.field==="pmax_5s")?.verdict).toBe("ecartee_natif");
    expect(r.gIndex.native.comparison.ranges).toEqual([]);
    expect(row(r,"sprint").state).toBe("mesure");
    expect(row(r,"sprint").display.replace(/\s/g,"")).toBe("1350W");
    expect(row(r,"reserve").display.replace(/\s/g,"")).toBe("1030W");
    expect(row(r,"reserve").provenance).toContain("Écartée du seul G-Index");
    const rejected=read({...bike,pmax_5s:1350,field_sources:{...bike.field_sources as object,pmax_5s:{source:"bike_track_day",nonMaximal:true}}},"bike");
    expect(rejected.gIndex.native.entries.find(x=>x.field==="pmax_5s")?.verdict).toBe("ecartee");
    expect(row(rejected,"sprint").state).toBe("indetermine");
    expect(row(rejected,"reserve").state).toBe("indetermine");
    const unknown=read({...bike,pmax_5s:1350,source:"manual",field_sources:{...bike.field_sources as object,pmax_5s:{}}},"bike");
    expect(row(unknown,"sprint").state).toBe("enregistre");
    expect(row(unknown,"reserve").gauge).toBeNull();
    expect(row(unknown,"reserve").limitations.length).toBeGreaterThan(0);
  });
  it("conserve la puissance 5 min et ses rapports sans valider le modèle",()=>{
    const r=read({...bike,map5min_w:390},"bike");
    expect(r.gIndex.native.entries.find(x=>x.field==="map5min_w")?.verdict).toBe("ecartee_natif");
    expect(row(r,"aerobic").state).toBe("mesure");
    expect(row(r,"aerobic").display).toBe("390 W");
    expect(row(r,"utilisation").display).toBe("64,1 %");
    expect(row(r,"reserve").display).toBe("560 W");
    expect(r.gIndex.native.comparison.ranges).toEqual([]);
    const conflict=read({...bike,p60s_w:300},"bike");
    expect(row(conflict,"utilisation").gauge).toBeNull();
    expect(row(conflict,"reserve").gauge).toBeNull();
    expect(row(conflict,"aerobic").limitations.join(" ")).toContain("Entrées incohérentes");
  });
  it("ne classe pas une valeur invalide comme un test manquant ou une couverture partielle",()=>{
    for(const power of [0,-5,NaN,Infinity,"950" as unknown as number]){
      const r=read({...bike,pmax_5s:power},"bike");
      expect(r.gIndex.native.entries.find(x=>x.field==="pmax_5s")?.verdict).toBe("ecartee");
      expect(r.gIndex.native.status).not.toBe("exploratoire");
      expect(row(r,"sprint").state).toBe("indetermine");
      expect(row(r,"sprint").provenance).toContain("non admissible");
      expect(row(r,"reserve").state).toBe("indetermine");
    }
    const absent=read({...bike,pmax_5s:null},"bike");
    expect(absent.gIndex.native.entries.find(x=>x.field==="pmax_5s")?.verdict).toBe("absente");
  });
  it("bloque une puissance déclarée dans deux dates incompatibles sans invalider la FTP indépendante",()=>{
    const source=syntheticBikePowerEvidence("2026-12-15");
    const r=read({...bike,field_sources:{...bike.field_sources as object,pmax_5s:{...source.pmax_5s,date:"2026-12-14"}}},"bike");
    expect(r.gIndex.native.entries.find(x=>x.field==="pmax_5s")?.verdict).toBe("ecartee");
    expect(row(r,"sprint").provenance).toContain("Dates de test déclarées contradictoires");
    expect(row(r,"reserve").state).toBe("indetermine");
    expect(row(r,"utilisation").display).toBe("78,1 %");
  });
  it("n'affiche pas un sprint 10 s sous le libellé 5 s ni dans la réserve", () => {
    const s = { ...bike, field_sources: { ...bike.field_sources as object, pmax_5s: { source: "bike_track_day", durationSec: 10 } } };
    const r = read(s, "bike");
    expect(r.gIndex.native.entries.find(x => x.field === "pmax_5s")?.verdict).toBe("ecartee");
    expect(row(r, "sprint").state).toBe("indetermine");
    expect(row(r, "sprint").provenance).toContain("10 s");
    expect(row(r, "reserve").state).toBe("indetermine");
    expect(row(r, "reserve").gauge).toBeNull();
    expect(row(r, "utilisation").display).toBe("78,1 %");
  });
  it("ne calcule ni réserve ni ratio à partir d'une puissance 5 min déclarée non maximale", () => {
    const r = read({ ...bike, field_sources: { ...bike.field_sources as object, map5min_w: { source: "bike_track_day", nonMaximal: true } } }, "bike");
    expect(row(r, "aerobic").state).toBe("indetermine");
    expect(row(r, "reserve").state).toBe("indetermine");
    expect(row(r, "utilisation").state).toBe("indetermine");
    expect(row(r, "utilisation").gauge).toBeNull();
  });
  it("n'utilise pas dans un ratio la FTP explicitement rejetée comme estimée", () => {
    const r = read({ ...bike, field_sources: { ...bike.field_sources as object, ftp: { source: "watch" } } }, "bike");
    expect(row(r, "utilisation").state).toBe("indetermine");
    expect(row(r, "aerobic").state).toBe("mesure");
    expect(row(r, "reserve").display).toBe("630 W");
  });
  it("ne dérive pas VC/VMA d'une VMA explicitement rejetée", () => {
    const r = read({ ...run, field_sources: { vma: { source: "watch" } } }, "run");
    expect(row(r, "aerobic").state).toBe("indetermine");
    expect(row(r, "utilisation").state).toBe("indetermine");
    expect(row(r, "utilisation").gauge).toBeNull();
  });
  it("distingue une valeur enregistrée sans provenance d'une estimation, sans masquer le nombre", () => {
    const r = read({ ...run, source: "manual", field_sources: {} }, "run");
    expect(row(r, "aerobic").display).toBe("17 km/h");
    expect(row(r, "aerobic").state).toBe("enregistre");
    expect(row(r, "aerobic").provenance).toContain("Provenance non vérifiée");
  });
  it("respecte la date spécifique de VMA pour une lecture du ratio VC/VMA", () => {
    const r = read({ ...run, field_sources: { vma: { source: "vma_test", testDate: "2026-08-01" } } }, "run");
    expect(row(r, "utilisation").provenance).toContain("de forme");
    expect(row(r, "utilisation").gauge).toBeNull();
  });
  it("ne présente pas la dérive de FC enregistrée comme un découplage vitesse/FC établi", () => {
    const r = read({ ...run, run_hr_drift_pct: 4.2 }, "run");
    expect(row(r, "durability").state).toBe("proxy");
    expect(row(r, "durability").label).toContain("dérive cardiaque");
    expect(row(r, "durability").provenance).toContain("protocole");
  });
});

it("la durée au seuil ne reçoit pas une date secondaire lorsque la date propre est déclarée inconnue",()=>{
  const s={...bike,tte_observed_min:38,field_sources:{...bike.field_sources as object,tte_observed_min:{testDate:null,date:"2026-12-15",refW:250}}};
  const r=row(read(s,"bike"),"tte");
  expect(r.display).toBe("38 min");
  expect(r.gauge).toBeNull();
  expect(r.limitations.join(" ")).toContain("Dates de durée au seuil contradictoires");
  expect(r.provenance).toContain("date propre non attestée");
});
