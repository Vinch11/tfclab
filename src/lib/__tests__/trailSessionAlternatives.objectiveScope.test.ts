import { describe, it, expect } from "vitest";
import { getTrailSessionAlternatives } from "../trailSessionAlternatives";

// Export du plan « Semi de Namur » (modèle Nolio) : des séances route avec
// côtes ou parcours vallonné recevaient « Montagne (référence) », « Hérisson »
// et « ≥ 2 h outdoor ». Les alternatives terrain sont réservées aux plans trail.
const hills = { sport: "run", title: "Côtes longues 5 × 2′30", details: "Côte de 4 à 6 %, effort 8/10 régulier." };
const rolling = { sport: "run", title: "Sortie longue 45′ vallonnée", details: "Parcours légèrement vallonné : rester en Z2 dans les montées." };

describe("getTrailSessionAlternatives — réservé aux plans trail", () => {
  it.each(["Semi", "Marathon", "10K", "5K", "703", "IM", "Olympic", "Sprint"])("plan %s : aucune alternative", (objective) => {
    expect(getTrailSessionAlternatives({ ...hills, objective })).toEqual([]);
    expect(getTrailSessionAlternatives({ ...rolling, objective })).toEqual([]);
  });

  it("objectif inconnu (modèle Nolio sans objectif) : aucune alternative", () => {
    expect(getTrailSessionAlternatives(hills)).toEqual([]);
    expect(getTrailSessionAlternatives({ ...hills, objective: null })).toEqual([]);
  });

  it.each(["Trail", "TrailShort", "TrailMountain", "TrailUltra"])("plan %s : alternatives proposées", (objective) => {
    expect(getTrailSessionAlternatives({ ...hills, objective }).length).toBeGreaterThan(0);
  });

  it("séance au sport trail : alternatives proposées même sans objectif", () => {
    expect(getTrailSessionAlternatives({ ...hills, sport: "trail" }).length).toBeGreaterThan(0);
  });
});
