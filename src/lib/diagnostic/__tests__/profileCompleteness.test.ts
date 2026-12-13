import { describe, expect, it } from "vitest";
import type { DbAthlete, DbSnapshot, DbTest } from "@/hooks/useCloudData";
import { buildProfileCompleteness, completenessLine } from "../profileCompleteness";

const athlete = (over: Partial<DbAthlete> = {}) => ({ id: "a1", nom: "Test", goal: "IM", birth_date: "1980-05-01", sex: "F", refs: {}, active_snapshot_id: "s1", vo2max: null, ...over }) as unknown as DbAthlete;
const snapshot = (over: Record<string, unknown> = {}) => ({ id: "s1", athlete_id: "a1", date: "2026-11-20", weight_kg: 58, vo2max: 48, ftp: 210, vma: null, ...over }) as unknown as DbSnapshot;
const today = "2026-12-03";

describe("profil : ce qui manque, en mots simples", () => {
  it("nomme les champs manquants de la fiche et les tests à faire, groupés par Day", () => {
    const p = buildProfileCompleteness(athlete({ sex: null, birth_date: null }), [snapshot({ weight_kg: null })], [], today);
    expect(p.fiche).toEqual(["date de naissance", "sexe", "poids"]);
    const track = p.toDo.find(g => g.label === "Track Day")!;
    expect(track.tests).toEqual(expect.arrayContaining(["VMA", "allure seuil", "CS"]));
    // CP à faire : la FTP (déduite de la CP) n'est pas demandée à part.
    const cpDay = p.toDo.find(g => g.label === "Bike Day · Puissance critique")!;
    expect(cpDay.tests).toEqual(expect.arrayContaining(["PMA 5 min", "CP"]));
    expect(cpDay.tests).not.toContain("seuil");
    expect(p.count).toBe(3 + p.toDo.reduce((n, g) => n + g.tests.length, 0) + p.toRedo.length);
    expect(completenessLine(p)).toMatch(/^date de naissance · sexe · poids · /);
    // Chaque test dit quel bloc de quel Day faire (numéros des pages de saisie).
    expect(track.blocks).toEqual([
      { n: 1, what: "2 sprints de 30 m et un 15 s maximal", tests: ["sprint"] },
      { n: 3, what: "6 min sur une journée indépendante · seuil estimé après validation de la CS ou référence indépendante · 3 chronos décroissants, 30 min de récupération", tests: ["VMA", "allure seuil", "CS"] },
    ]);
    expect(cpDay.blocks).toEqual([{ n: 2, what: "12, 5 et 3 min maximaux", tests: ["PMA 5 min", "CP"] }]);
    expect(completenessLine(p)).toContain("Track Day : bloc 1 (sprint), bloc 3 (VMA, allure seuil, CS)");
    expect(completenessLine(p)).toContain("Bike Day · Puissance critique : bloc 2 (PMA 5 min, CP)");
  });

  it("une valeur ancienne est « à refaire », pas « à faire »", () => {
    const p = buildProfileCompleteness(athlete(), [snapshot({ date: "2026-05-01" })], [], today);
    expect(p.toRedo.map(r => r.label)).toContain("VO₂max");
    expect(p.toRedo.find(r => r.label === "VO₂max")!.since).toBe("7 mois");
    expect(p.toDo.flatMap(g => g.tests)).not.toContain("VO₂max");
  });

  it("sans bilan : le premier bilan est demandé, la fiche reste lue", () => {
    const p = buildProfileCompleteness(athlete({ sex: null }), [], [] as DbTest[], today);
    expect(p).toMatchObject({ noBilan: true, fiche: ["sexe", "poids"], toDo: [] });
    expect(completenessLine(p)).toBe("sexe · poids · premier bilan");
  });
});

import { consistencyChecks } from "../profileCompleteness";

describe("valeurs récentes mais incohérentes : à vérifier (04/12/2026)", () => {
  it("seuil course au-delà de 90 % de la VMA, seuil vélo au-delà de 90 % de la puissance à VO₂max", () => {
    // Cas d'Emanuela : VMA 13 km/h, seuil 5:05/km (91 %) ; VO₂max 48, FTP 188 W pour 52 kg (95 %).
    const checks = consistencyChecks({ vma: 13, paceThresholdSecPerKm: 305, vo2max: 48, ftp: 188, poids: 52 } as never);
    expect(checks.map(c => c.label)).toEqual(["VMA course", "VO₂max"]);
    expect(checks[0].reason).toMatch(/91 % de la VMA/);
    expect(checks[1].reason).toMatch(/95 % de la puissance attendue/);
  });
  it("profil cohérent : rien à vérifier", () => {
    expect(consistencyChecks({ vma: 16, paceThresholdSecPerKm: 270, vo2max: 58, ftp: 240, poids: 60 } as never)).toEqual([]);
  });
});
