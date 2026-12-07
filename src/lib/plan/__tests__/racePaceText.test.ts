import { describe, expect, it } from "vitest";
import { buildTargetTable } from "@/lib/plan/targetTable";
import { enrichWithAbsoluteValues } from "@/lib/plan/renderIntensities";
import { annotateRacePaces, racePaceForDistance, raceTargetCoherence, roadRunObjectiveDistanceKm } from "@/lib/plan/racePaceText";

/** Plan semi de Vince (07/12/2026) : objectif 1h37 = 4:36/km, allure semi affichée 4:50-4:59/km (Z4b). */
const semi = buildTargetTable({ vma: 16.7, paceThresholdSecPerKm: 272, fcMax: 190, objective: "Semi-marathon", ambition: "perf", targetTimeMinutes: 97,
  snapshot: { date: "2026-12-01", vma: 16.7, pace_threshold_sec_per_km: 272, fc_max: 190 } as never });
const tenK = buildTargetTable({ vma: 16.7, paceThresholdSecPerKm: 272, fcMax: 190, objective: "10K", ambition: "perf", targetTimeMinutes: 44,
  snapshot: { date: "2026-12-01", vma: 16.7, pace_threshold_sec_per_km: 272, fc_max: 190 } as never });
const im = buildTargetTable({ ftp: 250, vma: 16.7, paceThresholdSecPerKm: 272, fcMax: 190, objective: "IM", ambition: "perf",
  snapshot: { date: "2026-12-01", ftp: 250, vma: 16.7, pace_threshold_sec_per_km: 272, fc_max: 190 } as never });

describe("allure de course : lue sur l'objectif, jamais sur l'étiquette de zone", () => {
  it("objectif 1h37 → 4:36/km", () => {
    expect(semi.racePaceSecPerKm).toBe(276);
  });
  it.each([
    ["Main: 3x10min Z4b (Allure Semi) r=2min trot Z1.", "Allure Semi (4:36/km)"],
    ["Main: 12km allure semi Z4a. Chaussures race", "12km allure semi (4:36/km). Chaussures"],
    ["Main: 4x8 min à allure semi Z4b R:2 min trot.", "à allure semi (4:36/km) R:2"],
    ["2 × 5000m à Z4b (Allure Semi) R:3'", "2 × 5000m à Allure Semi (4:36/km) R:3'"],
    ["Objectif 1h37 (@ allure course).", "Objectif 1h37 (allure course : 4:36/km)."],
    ["Pacing : allure cible @ allure course régulière.", "allure cible à allure course (4:36/km) régulière"],
    ["4x30s allure course (Z4a/Z4b) r=2'", "4x30s allure course (4:36/km) r=2'"],
  ])("%s", (raw, expected) => {
    const out = enrichWithAbsoluteValues(raw, semi, "run");
    expect(out).toContain(expected);
    expect(out).not.toMatch(/4:5\d-4:5\d\/km|4:59-5:1\d\/km/);
  });
  it("les autres zones de la séance restent annotées sur la grille de l'athlète", () => {
    const out = enrichWithAbsoluteValues("Main: 3x10min Z4b (Allure Semi) r=2min trot Z1.", semi, "run");
    expect(out).toMatch(/trot Z1 \(plus lent que \d:\d{2}\/km\)/);
  });
  it("allure marathon dans un plan semi : dérivée du même temps cible (Riegel), plus lente", () => {
    const m = racePaceForDistance(semi, 42.195)!;
    expect(m).toBeGreaterThan(276);
    expect(m).toBeLessThan(276 * 1.06);
    const out = enrichWithAbsoluteValues("4 inserts de 5' Z3 tempo (allure marathon +10\"/km)", semi, "run");
    expect(out).toContain(`allure marathon +10"/km (${Math.floor((m + 10) / 60)}:${String((m + 10) % 60).padStart(2, "0")}/km)`);
  });
  it("objectif 10 km : allure 10 km = allure de l'objectif", () => {
    expect(enrichWithAbsoluteValues("6x1km allure 10km Z5 r=1'", tenK, "run")).toContain(`allure 10km (${Math.floor(tenK.racePaceSecPerKm! / 60)}:`);
  });
  it("idempotent : un texte déjà rendu n'est pas ré-annoté", () => {
    const once = enrichWithAbsoluteValues("Main: 3x10min Z4b (Allure Semi) r=2min. Objectif 1h37 (@ allure course).", semi, "run");
    expect(enrichWithAbsoluteValues(once, semi, "run")).toBe(once);
  });
  it("triathlon : voie dédiée, texte inchangé", () => {
    expect(roadRunObjectiveDistanceKm("IM")).toBeNull();
    expect(roadRunObjectiveDistanceKm("Half Ironman")).toBeNull();
    expect(roadRunObjectiveDistanceKm("Trail 30km")).toBeNull();
    expect(annotateRacePaces("3 x 10' Z4b (Allure Semi) R:2'", im)).toBe("3 x 10' Z4b (Allure Semi) R:2'");
  });
  it("vélo : jamais d'allure", () => {
    expect(enrichWithAbsoluteValues("2x20' allure course", semi, "bike")).not.toContain("/km");
  });
});

describe("cohérence objectif ↔ vitesse critique (signal coach)", () => {
  it("objectif 1h37 avec une vitesse critique ~4:29/km : signalé comme ambitieux", () => {
    const c = raceTargetCoherence(semi, "perf")!;
    expect(c).not.toBeNull();
    expect(c.fractionOfCs).toBeGreaterThan(0.95);
    expect(c.predictedTimeMin).toBeGreaterThan(c.objectiveTimeMin);
    expect(c.message).toMatch(/plus rapide que la prédiction/);
  });
  it("triathlon : pas de signal (voie dédiée)", () => {
    expect(raceTargetCoherence(im, "perf")).toBeNull();
  });
});
