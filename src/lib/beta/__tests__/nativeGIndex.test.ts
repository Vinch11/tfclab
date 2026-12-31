import { syntheticBikePowerEvidence, syntheticFtpEvidence } from "../scenarios";
import { describe, expect, it } from "vitest";
import { computeVLamaxBikeV2Enhanced } from "@/lib/v2/vlamaxBikeV2Enhanced";
import { fitCriticalEfforts, type CriticalEffort } from "@/lib/criticalEfforts";
import { toStoredCritical } from "@/lib/criticalMetrics";
import { estimateVLamaxCap } from "@/lib/v2/vlamaxCapEstimator";
import { compareToHistoricalReferences, readNativeGIndex, type NativeSnapshot } from "../nativeGIndex";

// Bilans fictifs : aucune donnée d'athlète réel, aucune valeur de G-Index saisie.
const TODAY = "2026-12-30";
const ctx = { goal: "IM", ambition: "competitor", today: TODAY };
const bikeDay = (o: Partial<NativeSnapshot>): NativeSnapshot => ({ date: "2026-12-20", source: "bike_track_day", field_sources: { ...syntheticBikePowerEvidence("2026-12-20"), ftp: syntheticFtpEvidence("2026-12-20", o.ftp ?? 0) }, ...o });
const trackDay = (o: Partial<NativeSnapshot>): NativeSnapshot => ({ date: "2026-12-20", source: "track_day", vma: 17, pace_threshold_sec_per_km: 250, ...o });
const LOW = bikeDay({ ftp: 270, map5min_w: 310, p60s_w: 420, p30s_w: 550, pmax_5s: 850 });
const HIGH = bikeDay({ ftp: 270, map5min_w: 310, p60s_w: 500, p30s_w: 760, pmax_5s: 1050 });
const verdict = (g: ReturnType<typeof readNativeGIndex>, field: string) => g.entries.find((e) => e.field === field)!.verdict;

describe("lecteur natif du G-Index — vélo", () => {
  it("rejoue l'estimateur existant sans changer sa sortie, sur les seules puissances du bilan", () => {
    const g = readNativeGIndex(LOW, "bike", ctx);
    const direct = computeVLamaxBikeV2Enhanced({ ftp: 270, map5min_w: 310, p60s_w: 420, p30s_w: 550, pmax_5s: 850 });
    expect(g.status).toBe("rejeu_strict");
    expect(g.value).toBe(direct.value);
    expect(g.envelope!.low).toBeLessThanOrEqual(direct.rangeMin);
    expect(g.envelope!.high).toBeGreaterThanOrEqual(direct.rangeMax);
    expect(g.envelopeNote).toContain("pas un intervalle de confiance");
    expect(g.entries.every((e) => e.verdict === "utilisee")).toBe(true);
  });

  it("différencie deux profils à FTP et 5 min identiques mais sprints distincts", () => {
    const low = readNativeGIndex(LOW, "bike", ctx), high = readNativeGIndex(HIGH, "bike", ctx);
    expect([low.status, high.status]).toEqual(["rejeu_strict", "rejeu_strict"]);
    expect(high.value!).toBeGreaterThan(low.value!);
    expect(high.envelope!.low).toBeGreaterThan(low.envelope!.high);
  });

  it("ne dépend ni de l'objectif ni de l'ambition : seule la comparaison change", () => {
    const ref = readNativeGIndex(HIGH, "bike", ctx);
    for (const [goal, ambition] of [["703", "finisher"], ["Sprint", "elite"], ["Marathon", "competitor"], ["inconnu", "age_group"], [null, "world_class"]] as const) {
      const g = readNativeGIndex(HIGH, "bike", { goal, ambition, today: TODAY });
      expect([g.value, g.envelope, g.status, g.entries]).toEqual([ref.value, ref.envelope, ref.status, ref.entries]);
    }
  });

  it("ne lit ni la VLamax pré-calculée du bilan, ni le poids, ni la TTE, ni la VO₂max", () => {
    const ref = readNativeGIndex(HIGH, "bike", ctx);
    const noisy = readNativeGIndex({ ...HIGH, vlamax: 0.9, vlamax_source: "estimated", ...({ weight_kg: 50, vo2max: 80, tte_observed_min: 12 } as object) }, "bike", ctx);
    expect(noisy.value).toBe(ref.value);
    expect(noisy.lactateReference).toBeNull();
  });

  it("garde une mesure lactate déclarée comme référence séparée, jamais comme G-Index", () => {
    const g = readNativeGIndex({ ...LOW, vlamax: 0.61, vlamax_source: "test_labo", vlamax_protocol: "sprint lactate vélo" }, "bike", ctx);
    expect(g.value).toBe(readNativeGIndex(LOW, "bike", ctx).value);
    expect(g.lactateReference).toContain("0,61");
    expect(g.lactateReference).toContain("référence séparée");
  });

  it("60 s absent : estimation exploratoire à couverture partielle, sans comparaison, sans inventer P60", () => {
    const g = readNativeGIndex(bikeDay({ ftp: 270, map5min_w: 310, p30s_w: 600, pmax_5s: 850 }), "bike", ctx);
    expect(g.status).toBe("exploratoire");
    expect(g.value).toBeGreaterThan(0);
    expect(verdict(g, "p60s_w")).toBe("absente");
    expect(g.comparison.relation).toBe("non_evalue");
    expect(g.reasons.join(" ")).toContain("n'est pas exigé");
  });

  it("entrées incohérentes : rien n'est calculé", () => {
    const g = readNativeGIndex(bikeDay({ ftp: 270, map5min_w: 310, p60s_w: 640, p30s_w: 600 }), "bike", ctx);
    expect([g.status, g.value, g.envelope]).toEqual(["indetermine", null, null]);
    expect(g.reasons[0]).toContain("incohérentes");
    expect(readNativeGIndex(bikeDay({ ftp: 320, map5min_w: 310, p30s_w: 600 }), "bike", ctx).status).toBe("indetermine");
  });

  it("30 s retiré par l'estimateur (puissance critique implausible) : sortie technique, non interprétable", () => {
    const g = readNativeGIndex(bikeDay({ ftp: 250, map5min_w: 310, p60s_w: 380, p30s_w: 400, pmax_5s: 800 }), "bike", ctx);
    expect(g.status).toBe("technique");
    expect(verdict(g, "p30s_w")).toBe("ecartee_natif");
    expect(g.comparison.relation).toBe("non_evalue");
  });

  it("5 s écartée par l'estimateur : jamais silencieusement", () => {
    const g = readNativeGIndex(bikeDay({ ftp: 270, map5min_w: 310, p60s_w: 500, p30s_w: 760, pmax_5s: 1150 }), "bike", ctx);
    expect(g.status).toBe("technique");
    expect(verdict(g, "pmax_5s")).toBe("ecartee_natif");
    expect(g.reasons.join(" ")).toContain("Puissance 5 s");
  });

  it("provenance inconnue ou estimation non testée : pas de rejeu strict", () => {
    const unknown = readNativeGIndex({ ...HIGH, source: "manual", field_sources: {} }, "bike", ctx);
    expect(unknown.status).toBe("technique");
    expect(unknown.reasons.join(" ")).toContain("Provenance non vérifiée");
    const watch = readNativeGIndex({ ...HIGH, field_sources: { ftp: { source: "watch" } } }, "bike", ctx);
    expect([watch.status, watch.value]).toEqual(["indetermine", null]);
    expect(verdict(watch, "ftp")).toBe("ecartee");
  });

  it("bilan ancien, daté dans le futur ou absent : jamais de valeur par défaut", () => {
    expect(readNativeGIndex({ ...HIGH, date: "2026-09-01", field_sources:{...syntheticBikePowerEvidence("2026-09-01"),ftp:syntheticFtpEvidence("2026-09-01",270)} }, "bike", ctx).status).toBe("technique");
    expect(readNativeGIndex({ ...HIGH, date: "2027-02-01",field_sources:{...syntheticBikePowerEvidence("2027-02-01"),ftp:syntheticFtpEvidence("2027-02-01",270)} }, "bike", ctx).status).toBe("indetermine");
    expect(readNativeGIndex(null, "bike", ctx).value).toBeNull();
    // FTP seule, ou FTP + une seule puissance : rien (pas de FTP/kg, pas de repli).
    expect(readNativeGIndex(bikeDay({ ftp: 270 }), "bike", ctx).status).toBe("indetermine");
    expect(readNativeGIndex(bikeDay({ ftp: 270, map5min_w: 310 }), "bike", ctx).status).toBe("indetermine");
  });

  it("une étiquette de provenance arbitraire ne suffit jamais à rendre le rejeu strict", () => {
    const g = readNativeGIndex({ ...HIGH, source: "manual", field_sources: Object.fromEntries(["ftp","p30s_w","p60s_w","map5min_w","pmax_5s"].map(k => [k,{source:"unknown"}])) }, "bike", ctx);
    expect(g.status).toBe("technique");
    expect(g.comparison.relation).toBe("non_evalue");
  });
  it("écarte les records Nolio marqués non maximaux ou estimés, même avec un bilan consolidé", () => {
    const g = readNativeGIndex({ ...HIGH, source:"testing_week_consolidated",field_sources:{ftp:{source:"cp_test"},p30s_w:{source:"nolio",nonMaximal:true},p60s_w:{source:"nolio",nonMaximal:true},map5min_w:{source:"nolio",estimate:true},pmax_5s:{source:"nolio",nonMaximal:true}} }, "bike", ctx);
    expect([g.status,g.value,g.comparison.relation]).toEqual(["indetermine",null,"non_evalue"]);
    expect(verdict(g,"p30s_w")).toBe("ecartee");
    expect(verdict(g,"map5min_w")).toBe("ecartee");
  });
  it("un sprint 10 s explicitement déclaré n'est pas une puissance 5 s", () => {
    const g = readNativeGIndex({ ...HIGH, field_sources:{ftp:{source:"cp_test"},pmax_5s:{source:"bike_track_day",protocol:"max 10 s"}} }, "bike", ctx);
    expect(g.status).toBe("technique");
    expect(verdict(g,"pmax_5s")).toBe("ecartee");
    expect(g.comparison.relation).toBe("non_evalue");
  });
  it("ne remplace pas une date de test explicitement invalide par la date du bilan", () => {
    const g = readNativeGIndex({ ...HIGH, field_sources:{ftp:{source:"cp_test"},p30s_w:{source:"bike_track_day",testDate:"2026-02-31"}} }, "bike", ctx);
    expect(g.status).toBe("indetermine");
    expect(verdict(g,"p30s_w")).toBe("ecartee");
  });
  it("ne transforme pas une date explicitement inconnue en date du bilan", () => {
    const g = readNativeGIndex({ ...HIGH, field_sources:{...syntheticBikePowerEvidence("2026-12-20"),ftp:{...syntheticFtpEvidence("2026-12-20",270),testDate:null}} }, "bike", ctx);
    expect(verdict(g,"ftp")).toBe("ecartee");
    expect(g.entries.find(e=>e.field==="ftp")?.date).toBeNull();
    expect(g.value).toBeNull();
    const r = readNativeGIndex(trackDay({sprint_15s_distance:100,field_sources:{sprint_15s_distance:{source:"track_day",testDate:null}}}),"run",ctx);
    expect(verdict(r,"sprint_15s_distance")).toBe("ecartee");
    expect(r.entries.find(e=>e.field==="sprint_15s_distance")?.date).toBeNull();
  });
  it("une date de champ reprise d'une autre journée ne prouve pas sa source", () => {
    const g = readNativeGIndex({ ...HIGH, field_sources:{ftp:{source:"cp_test"},p30s_w:{testDate:"2026-12-19"}} }, "bike", ctx);
    expect(g.status).toBe("technique");
    expect(g.comparison.relation).toBe("non_evalue");
  });

  it("ne modifie pas le bilan reçu", () => {
    const frozen = Object.freeze({ ...HIGH, field_sources: Object.freeze({ ftp: Object.freeze({ source: "cp_test" }) }) });
    const before = JSON.stringify(frozen);
    readNativeGIndex(frozen, "bike", ctx);
    expect(JSON.stringify(frozen)).toBe(before);
  });
});

describe("comparaison aux deux repères historiques", () => {
  const cmp = (v: number, half: number, goal: string | null, ambition: string, sport: "bike" | "run" = "bike") =>
    compareToHistoricalReferences(sport, v, { low: v - half, high: v + half }, { goal, ambition });

  it("dépassement des deux repères : piste directionnelle expérimentale", () => {
    const c = cmp(0.7, 0.05, "IM", "competitor");
    expect(c.relation).toBe("au_dessus");
    expect(c.ranges).toHaveLength(2);
    expect(c.ranges.every((r) => r.gap > 0)).toBe(true);
    expect(readNativeGIndex(HIGH, "bike", ctx).comparison.relation).toBe("au_dessus");
  });

  it("recouvrement d'une borne ou repères contradictoires : indéterminé", () => {
    const [legacy, canonical] = cmp(0.3, 0.01, "IM", "finisher").ranges;
    // Dans le repère canonique mais sous le repère historique par ambition : les deux repères divergent.
    expect(legacy.min).toBeGreaterThan(canonical.max - 0.001 > 0.3 ? 0 : 0.3);
    expect(cmp(0.3, 0.01, "IM", "finisher").relation).toBe("indetermine");
    expect(cmp(canonical.max, 0.03, "IM", "finisher").relation).toBe("indetermine");
    expect(readNativeGIndex(LOW, "bike", ctx).comparison.relation).toBe("indetermine");
  });

  it("dans les deux repères : aucune piste, et pas une compatibilité validée", () => {
    const base = cmp(0.3, 0, "Sprint", "age_group").ranges;
    const lo = Math.max(...base.map((r) => r.min)), hi = Math.min(...base.map((r) => r.max));
    if (hi - lo > 0.02) {
      const c = cmp((lo + hi) / 2, 0.005, "Sprint", "age_group");
      expect(c.relation).toBe("dans");
      expect(c.line).toContain("pas une compatibilité validée");
      expect(c.ranges.every((r) => r.gap === 0)).toBe(true);
    }
    expect(cmp(0.05, 0.01, "IM", "elite").relation).toBe("en_dessous");
  });

  it("n'invente aucun repère : ambition hors table, objectif inconnu, transfert vélo → course", () => {
    expect(cmp(0.5, 0.05, "IM", "world_class").relation).toBe("non_evalue");
    expect(cmp(0.5, 0.05, "objectif inconnu", "elite").relation).toBe("non_evalue");
    expect(cmp(0.5, 0.05, null, "elite").relation).toBe("non_evalue");
    expect(cmp(0.5, 0.05, "Trail", "elite", "run").relation).toBe("non_evalue");
    expect(cmp(0.5, 0.05, "IM", "elite", "run").relation).toBe("non_evalue");
    expect(cmp(0.5, 0.05, "Marathon", "elite", "bike").relation).toBe("non_evalue");
    for (const goal of ["5K", "10km", "Semi", "Marathon"]) expect(cmp(0.5, 0.05, goal, "elite", "run").ranges).toHaveLength(2);
    for (const goal of ["Sprint", "Olympic", "703", "IM"]) for (const a of ["finisher", "age_group", "competitor", "elite"]) expect(cmp(0.5, 0.05, goal, a).ranges).toHaveLength(2);
  });
});

describe("lecteur natif du G-Index — course", () => {
  it("rejoue l'estimateur course sur sprint, VMA et allure soutenue, sous garde-fou, sans comparaison", () => {
    const g = readNativeGIndex(trackDay({ sprint_15s_distance: 110 }), "run", { goal: "Marathon", ambition: "competitor", today: TODAY });
    expect(g.status).toBe("garde_fou");
    expect(g.value).toBe(estimateVLamaxCap({ vma: 17, paceThresholdSecPerKm: 250, sprint15sDistance: 110 }).value);
    expect(g.statusLabel).toContain("Non interprétable comme dominante glycolytique");
    expect(g.comparison.relation).toBe("non_evalue");
    expect(g.envelope).not.toBeNull();
  });

  it("répond à un sprint distinct, mais s'inverse artificiellement à 140 m : échec montré, coefficients inchangés", () => {
    const at = (d: number) => readNativeGIndex(trackDay({ sprint_15s_distance: d }), "run", ctx).value!;
    expect(at(120)).toBeGreaterThan(at(95));
    // Défaut connu de l'estimateur existant : un sprint plus long donne une sortie plus basse.
    expect(at(140)).toBeLessThan(at(139.99));
    expect(readNativeGIndex(trackDay({ sprint_15s_distance: 140 }), "run", ctx).reasons.join(" ")).toContain("139,99 m à 140 m");
  });

  it("n'admet pas un seuil dérivé d'une VC périmée, absente ou différente de celle du bilan", () => {
    const fields = { sprint_15s_distance: 110, pace_threshold_sec_per_km: 253,
      field_sources: { vma: { source: "vma_test" }, pace_threshold_sec_per_km: { source: "track_day_cs" } } };
    const critical = (latestEffortDate: string) => {
      const efforts:CriticalEffort[] = [720,300,180].map((durationSec,i)=>({id:"fictif-"+i,sport:"running",durationSec,value:4*durationSec+200,date:"2026-12-20",session:"Protocole fictif",conditions:"piste",source:"manual",confirmed:true,measurement:"distance"}));
      return { running: {...toStoredCritical(fitCriticalEfforts(efforts,"running",TODAY),efforts,true,TODAY)!,latestEffortDate} };
    };
    const good = readNativeGIndex(trackDay({ ...fields, critical_metrics: critical("2026-12-20") }), "run", ctx);
    expect(good.status).toBe("garde_fou");
    for (const snapshot of [
      trackDay(fields),
      trackDay({ ...fields, critical_metrics: critical("2026-08-20") }),
      trackDay({ ...fields, critical_metrics: critical("2026-11-31") }),
      trackDay({ ...fields, critical_metrics: { running: { ...critical("2026-12-20").running, latestEffortDate: 123 } } }),
      trackDay({ ...fields, critical_metrics: { running: { ...critical("2026-12-20").running, efforts: [null] } } }),
      trackDay({ ...fields, pace_threshold_sec_per_km: 260, critical_metrics: critical("2026-12-20") }),
    ]) {
      const reading = readNativeGIndex(snapshot, "run", ctx);
      expect([reading.status, reading.value]).toEqual(["indetermine", null]);
      expect(verdict(reading, "pace_threshold_sec_per_km")).toBe("ecartee");
      expect(reading.comparison.relation).toBe("non_evalue");
    }
  });

  it("exige les trois entrées cohérentes du même bilan ; ni CMJ, ni puissance vélo, ni TTE", () => {
    expect(readNativeGIndex(trackDay({}), "run", ctx).status).toBe("indetermine");
    expect(readNativeGIndex(trackDay({ sprint_15s_distance: 110, vma: null }), "run", ctx).status).toBe("indetermine");
    // Allure soutenue plus rapide que la VMA : incohérent.
    expect(readNativeGIndex(trackDay({ sprint_15s_distance: 110, pace_threshold_sec_per_km: 200 }), "run", ctx).status).toBe("indetermine");
    const ref = readNativeGIndex(trackDay({ sprint_15s_distance: 110 }), "run", ctx);
    const withBike = readNativeGIndex(trackDay({ sprint_15s_distance: 110, ftp: 300, pmax_5s: 1200, p30s_w: 700, ...({ tte_observed_min_run: 20 } as object) }), "run", ctx);
    expect(withBike.value).toBe(ref.value);
    expect(readNativeGIndex(trackDay({ sprint_15s_distance: 110, field_sources: { vma: { source: "calculator" } } }), "run", ctx).status).toBe("indetermine");
  });
});

describe("natation", () => {
  it("non applicable", () => {
    expect(readNativeGIndex({ date: "2026-12-20" }, "swim", ctx).status).toBe("non_applicable");
  });
});
