import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { G_INDEX_PROJECTION_VALIDATED, athleteInterpretation, buildCrossReading, coachInterpretation, type BetaInput } from "../crossReading";
import { dossierInput } from "../fromDossier";
import { BETA_SCENARIOS, SCENARIO_TODAY } from "../scenarios";

const scenario = (id: string) => BETA_SCENARIOS.find((s) => s.id === id)!;
const read = (id: string, sport: "bike" | "run" | "swim" = "bike", patch?: (i: BetaInput) => void) => {
  const s = scenario(id);
  const input = dossierInput(s.snapshot, sport, { goal: s.goal, ambition: s.ambition, stableHierarchy: s.stableHierarchy, today: SCENARIO_TODAY });
  patch?.(input);
  return buildCrossReading(input);
};
const obs = (r: ReturnType<typeof buildCrossReading>, key: string) => r.rows.find((x) => x.key === key)!;

describe("lecture croisée bêta", () => {
  it("laisse tout indéterminé quand les données manquent, sans 0 inventé", () => {
    const r = read("missing");
    expect(r.gIndex.status).toBe("indetermine");
    expect(r.rows.every((x) => x.state === "indetermine" && x.display === "Indéterminé" && x.gauge === null)).toBe(true);
    expect(r.independentCount).toBe(0);
  });

  it("donne un G-Index natif distinct à deux profils de mêmes FTP et 5 min, sans jamais le classer", () => {
    const low = read("bike-low-sprint"), high = read("bike-high-sprint");
    expect(low.gIndex.status).toBe("caracteristique");
    expect(high.gIndex.status).toBe("piste");
    expect(high.gIndex.statusLabel).toBe("Piste directionnelle expérimentale");
    expect(low.gIndex.display).not.toBe(high.gIndex.display);
    expect([low.gIndex.rank, high.gIndex.rank]).toEqual([null, null]);
    expect(G_INDEX_PROJECTION_VALIDATED).toBe(false);
    expect(obs(low, "utilisation").display).toBe(obs(high, "utilisation").display);
    expect(high.stableHierarchy).toEqual(["TTE", "VO₂max"]);
  });

  it("ne déduit pas le G-Index de la durée au seuil", () => {
    const ref = read("bike-high-sprint");
    for (const value of [10, 90, null]) {
      const s = scenario("bike-high-sprint");
      const input = dossierInput({ ...s.snapshot!, tte_observed_min: value }, "bike", { goal: s.goal, ambition: s.ambition, today: SCENARIO_TODAY });
      expect(buildCrossReading(input).gIndex.native).toEqual(ref.gIndex.native);
    }
  });

  it("lit une durée à arrêt inconnu comme une durée observée, sans écart concluant", () => {
    const tte = obs(read("bike-low-sprint"), "tte");
    expect(tte.state).toBe("duree_observee");
    expect(tte.stateLabel).toBe("Durée enregistrée · arrêt inconnu");
    expect(tte.display).toBe("38 min");
    expect(tte.gap).toContain("non concluant");
    expect(tte.notes.join(" ")).toContain("pas une mesure de TTE");
  });

  it("arrêt prévu connu : borne inférieure ; épuisement connu : écart au repère non calibré", () => {
    const bound = obs(read("bike-low-sprint", "bike", (i) => { i.tte.plannedStop = true; i.tte.reference = 50; }), "tte");
    expect([bound.state, bound.display]).toEqual(["borne", "≥ 38 min"]);
    expect(bound.gap).toContain("non concluant");
    const done = obs(read("bike-low-sprint", "bike", (i) => { i.tte.plannedStop = false; i.tte.reference = 50; i.tte.quality = "mesure"; }), "tte");
    expect(done.state).toBe("mesure");
    expect(done.gap).toContain("−12 min");
    expect(done.gap).toContain("non calibré");
  });

  it("ne compte pas deux fois des rapports qui reposent sur la même entrée", () => {
    const r = read("bike-high-sprint");
    expect(obs(r, "aerobic").independent).toBe(true);
    expect(obs(r, "utilisation").independent).toBe(false);
    expect(obs(r, "utilisation").inputs).toEqual(["FTP", "puissance 5 min"]);
    expect(obs(r, "reserve").independent).toBe(false);
    expect(obs(r, "reserve").display).toBe("740 W");
    expect(r.independentCount).toBe(3); // puissance 5 min, durée au seuil, puissance 5 s
    expect(obs(r, "aerobic").notes.join(" ")).toContain("n'est pas une PMA mesurée");
    expect(obs(r, "reserve").notes.join(" ")).toContain("ne mesure pas la glycolyse");
    expect(obs(r, "utilisation").notes.join(" ")).toContain("pas une fraction directe de VO₂max");
  });

  it("garde la course distincte : sprint lu à part, pas d'ASR tirée d'une moyenne sur 15 s", () => {
    const r = read("run", "run");
    expect(r.gIndex.status).toBe("garde_fou");
    expect(obs(r, "sprint").display).toBe("110 m");
    expect(obs(r, "sprint").notes.join(" ")).toContain("pas une vitesse maximale");
    expect(obs(r, "reserve").state).toBe("indetermine");
    expect(obs(r, "durability").state).toBe("proxy");
    expect(obs(r, "aerobic").label).toBe("VMA");
    // Aucune valeur vélo n'entre dans la lecture course, et inversement.
    expect(read("run", "bike").gIndex.status).toBe("indetermine");
  });

  it("déclare la natation non applicable", () => {
    const r = read("swim", "swim");
    expect(r.applicable).toBe(false);
    expect(r.rows).toEqual([]);
    expect(r.gIndex.status).toBe("non_applicable");
    expect(athleteInterpretation(r)).toHaveLength(1);
  });

  it("écrit des textes sans score, sans prescription et au tutoiement pour l'athlète", () => {
    for (const s of BETA_SCENARIOS) for (const sport of ["bike", "run"] as const) {
      const r = read(s.id, sport);
      const coach = coachInterpretation(r).join(" ");
      const athlete = athleteInterpretation(r).join(" ");
      expect(`${coach} ${athlete}`).not.toMatch(/\/\s?100|\bscore\b|\bvous\b|\bvotre\b/i);
      expect(athlete).not.toMatch(/limitant|limiteur|VLamax/i);
      expect(athlete).toMatch(/\b(ton|ta|tes|tu)\b/i);
    }
  });
});

describe("isolation de la bêta", () => {
  const root = join(__dirname, "../../..");
  const files = [
    ...readdirSync(join(root, "lib/beta")).filter((f) => f.endsWith(".ts")).map((f) => join(root, "lib/beta", f)),
    ...readdirSync(join(root, "components/beta")).map((f) => join(root, "components/beta", f)),
    join(root, "pages/BetaPage.tsx"),
  ];

  it("n'importe ni backend, ni Nolio, ni fiche athlète, ni moteur de diagnostic ou de plan", () => {
    // Seuls lecteurs et estimateurs purs existants : jamais @/engines, @/integrations, @/hooks de données ni Nolio.
    const allowed = /^(react|react-router-dom|lucide-react|@\/components\/ui\/[\w-]+|@\/components\/beta\/\w+|@\/lib\/beta\/\w+|@\/lib\/utils|@\/types\/(athlete|ambitionLevel)|@\/hooks\/useIsStaffCoach|@\/contexts\/AuthContext|@\/lib\/coachingCompass\/performanceComparison|@\/lib\/criticalMetrics|@\/lib\/criticalSpeedVma|@\/lib\/criticalSpeedVmaReference|@\/lib\/targetCalibration|@\/lib\/criticalEfforts|@\/lib\/testMeasurementReview|@\/lib\/snapshotTestDays|@\/lib\/runningEconomySnapshot|@\/lib\/zones\/anchoredZoneGrid|@\/lib\/durability\/longSessionDurability|@\/lib\/diagnostic\/(durabilityDay|fieldHold|testInventory)|@\/lib\/physiologicalTargets|@\/lib\/vlamaxEffectif|@\/lib\/vlamaxEvidence|@\/lib\/v2\/(vlamaxBikeV2Enhanced|vlamaxCapEstimator|vlamaxTargets)|\.\/\w+)$/;
    for (const file of files) {
      const src = readFileSync(file, "utf8");
      for (const m of src.matchAll(/from\s+"([^"]+)"/g)) expect(`${file}: ${m[1]}`).toMatch(new RegExp(`: ${allowed.source.slice(1, -1)}$`));
    }
  });

  it("n'écrit dans aucun stockage et n'appelle aucun réseau", () => {
    for (const file of files) {
      const src = readFileSync(file, "utf8");
      // Seule exception : l'état d'affichage de l'onglet, qui ne garde que la valeur "beta".
      if (file.endsWith("versionMode.ts")) {
        expect(/localStorage|document\.cookie|\bfetch\(|XMLHttpRequest|supabase|athlete|snapshot/i.test(src)).toBe(false);
        expect([...src.matchAll(/setItem\(([^)]*)\)/g)].map((m) => m[1])).toEqual(['KEY, "beta"']);
        continue;
      }
      expect(`${file}: ${/localStorage|sessionStorage|document\.cookie|\bfetch\(|XMLHttpRequest|supabase/.test(src)}`).toBe(`${file}: false`);
    }
  });

  it("les estimateurs rejoués n'ouvrent eux-mêmes aucun accès aux données", () => {
    for (const f of ["lib/runningEconomySnapshot.ts", "lib/targetCalibration.ts", "lib/criticalSpeedVmaReference.ts", "lib/vlamaxEffectif.ts", "lib/v2/vlamaxBikeV2Enhanced.ts", "lib/v2/vlamaxCapEstimator.ts", "lib/v2/vlamaxTargets.ts", "lib/vlamaxEvidence.ts"]) {
      // A comment mentioning Nolio is not a network call. Inspect import targets and executable access patterns.
      const source = readFileSync(join(root, f), "utf8").replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, "");
      expect(`${f}: ${/from\s*["'][^"']*(?:integrations\/supabase|nolio)|\b(?:fetch|XMLHttpRequest)\s*\(|\b(?:supabase|nolio)\s*\./i.test(source)}`).toBe(`${f}: false`);
    }
  });
});
