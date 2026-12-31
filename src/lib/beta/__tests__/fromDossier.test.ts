import { describe, expect, it } from "vitest";
import { buildCrossReading } from "../crossReading";
import { dossierInput, sportsForGoal, type DossierSnapshot } from "../fromDossier";

const freeze = <T,>(o: T): T => {
  if (o && typeof o === "object") { Object.values(o).forEach(freeze); Object.freeze(o); }
  return o;
};

// Bilan fictif : aucune donnée d'athlète réel.
const snapshot: DossierSnapshot = freeze({
  id: "snap-fictif", date: "2026-11-02", ftp: 250, map5min_w: 320, pmax_5s: 900, vma: 17,
  tte_observed_min: 38, tte_observed_min_run: 0, run_hr_drift_pct: 4.2,
  critical_metrics: {
    cycling: { critical: 255, reserve: 18500, status: "confirmed", efforts: [], r2: 0.99, residualPct: 1, sensitivityPct: 1, warnings: [], savedAt: "2026-11-02", latestEffortDate: "2026-11-01" },
    running: { critical: 4.1, reserve: 210, status: "estimate", efforts: [], r2: 0.98, residualPct: 1, sensitivityPct: 1, warnings: [], savedAt: "2026-11-02", latestEffortDate: "2026-11-01" },
  },
  field_sources: {},
});
const ctx = { goal: "IM", ambition: "competitor", age: 40, stableHierarchy: ["VO₂max"], today: "2026-11-10" };

describe("lecture bêta du dossier", () => {
  it("lit le bilan reçu sans le modifier ; sans puissances courtes vérifiées, G-Index indéterminé et hors classement", () => {
    const before = JSON.stringify(snapshot);
    const r = buildCrossReading(dossierInput(snapshot, "bike", ctx));
    expect(JSON.stringify(snapshot)).toBe(before);
    expect(r.gIndex.status).toBe("indetermine");
    expect(r.gIndex.rank).toBeNull();
    expect(r.stableHierarchy).toEqual(["VO₂max"]);
  });

  it("garde les mesures vélo et course séparées", () => {
    const bike = buildCrossReading(dossierInput(snapshot, "bike", ctx));
    const run = buildCrossReading(dossierInput(snapshot, "run", ctx));
    const at = (r: typeof bike, k: string) => r.rows.find((x) => x.key === k)!;
    expect(at(bike, "tte").display).toBe("38 min");
    expect(at(bike, "tte").state).toBe("duree_observee");
    expect(at(bike, "utilisation").display).toBe("78,1 %");
    expect(at(bike, "reserve").display).toBe("580 W");
    expect(at(bike, "capacity").display).toBe("18,5 kJ");
    expect(at(bike, "durability").state).toBe("indetermine");
    // Un vrai 0 enregistré reste 0, jamais « absent ».
    expect(at(run, "tte").display).toBe("0 min");
    expect(at(run, "utilisation").display).toBe("86,8 %");
    expect(at(run, "utilisation").state).toBe("estimation");
    expect(run.gIndex.status).toBe("indetermine");
    expect(at(run, "durability").state).toBe("proxy");
    expect(at(run, "capacity").display).toBe("210 m");
    expect(at(run, "reserve").state).toBe("indetermine");
  });

  it("laisse tout indéterminé sans bilan, sans valeur inventée", () => {
    const r = buildCrossReading(dossierInput(null, "run", { goal: null, ambition: "finisher" }));
    expect(r.rows.every((x) => x.state === "indetermine" && x.gap === null)).toBe(true);
    expect(r.independentCount).toBe(0);
  });

  it("choisit les disciplines selon l'objectif, les deux quand il n'est pas reconnu", () => {
    expect(sportsForGoal("IM")).toEqual(["bike", "run"]);
    expect(sportsForGoal("Préparer un 70.3 en 2026")).toEqual(["bike", "run"]);
    expect(sportsForGoal("Améliorer son temps sur 10 km")).toEqual(["run"]);
    expect(sportsForGoal("Marathon")).toEqual(["run"]);
    expect(sportsForGoal("")).toEqual(["bike", "run"]);
    expect(sportsForGoal("Natation")).toEqual(["swim"]);
  });
});

describe("garde-fous de provenance et repères", () => {
  it("ne propose aucun repère de TTE pour un objectif ou une ambition inconnus", () => {
    for(const c of [{...ctx,goal:"objectif inconnu"},{...ctx,ambition:"inconnue"}]){
      const input=dossierInput(snapshot,"bike",c);
      expect(input.tte.reference).toBeNull();
      expect(input.tte.gauge?.marker ?? null).toBeNull();
    }
  });
  it("ne montre pas de rapport d'utilisation quand FTP dépasse la puissance 5 min", () => {
    const input=dossierInput({...snapshot,ftp:330},"bike",ctx);
    expect(input.utilisation.value).toBeNull();
    expect(input.utilisation.provenance).toContain("incohérentes");
  });
  it("un ajustement confirmé mais périmé n'est pas marqué comme mesure", () => {
    const input=dossierInput(snapshot,"bike",{...ctx,today:"2027-01-30"});
    expect(input.capacity.quality).toBe("estimation");
    expect(input.capacity.provenance).toContain("non admissible");
  });
});

describe("qualité des observations", () => {
  it("n'appelle pas une puissance de source inconnue une mesure vérifiée", () => {
    const input=dossierInput({...snapshot,field_sources:{map5min_w:{source:"unknown"}}},"bike",ctx);
    expect(input.aerobic.quality).toBe("enregistre");
    expect(input.aerobic.provenance).toContain("Provenance non vérifiée");
  });
  it("une réserve issue d'un ajustement est une estimation, même confirmée", () => {
    expect(dossierInput(snapshot,"bike",ctx).capacity.quality).toBe("estimation");
  });
});
