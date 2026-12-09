import { describe, expect, it } from "vitest";
import { racePriority, readRacePriorities, withRacePriority } from "@/lib/races/racePriority";

describe("Priorité des courses (A, B, C)", () => {
  it("lit et écrit le choix du coach sans toucher au reste de la fiche", () => {
    const refs = withRacePriority({ ambition: "competitor", racePriorities: { x: "B" } }, "y", "C");
    expect(refs.ambition).toBe("competitor");
    expect(readRacePriorities(refs)).toEqual({ x: "B", y: "C" });
    expect(readRacePriorities(withRacePriority(refs, "x", null))).toEqual({ y: "C" });
    expect(readRacePriorities({ racePriorities: { z: "D", w: "A" } })).toEqual({ w: "A" });
  });

  it("choix du coach, sinon A pour la distance de l'objectif principal, sinon à classer", () => {
    const refs = { racePriorities: { sev: "A", cor: "C" } };
    expect(racePriority({ id: "sev", race_type: "Marathon" }, refs, "IM")).toEqual({ priority: "A", explicit: true });
    expect(racePriority({ id: "cor", race_type: "IM" }, refs, "IM")).toEqual({ priority: "C", explicit: true });
    expect(racePriority({ id: "sab", race_type: "IM" }, refs, "IM")).toEqual({ priority: "A", explicit: false });
    expect(racePriority({ id: "hiv", race_type: "Semi" }, refs, "IM")).toEqual({ priority: null, explicit: false });
  });
});
