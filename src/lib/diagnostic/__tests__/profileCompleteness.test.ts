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
    expect(completenessLine(p)).toMatch(/^date de naissance · sexe · poids · .*Track Day \(/);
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
