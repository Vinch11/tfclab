import { describe, expect, it } from "vitest";
import { knownIds, mergeSteps, readStepsCache, writeStepsCache, type StepsCache } from "@/lib/nolioPlan/stepsCache";
import { planTargetKeys, targetCheck } from "@/lib/nolioPlan/athleteTargets";
import { templateCover, type TemplateContent, type TemplateSession } from "@/lib/nolioPlan/templateToPlan";

const session = (id: string, extra: Partial<TemplateSession> = {}): TemplateSession => ({
  id, week: 1, day: 2, kind: "training", name: "Vélo", sport: "bike", sportName: "Vélo", description: "Endurance.",
  durationSec: 3600, distanceKm: null, rpe: 3, goalType: null, steps: "", parts: [], ...extra,
});
const content = (sessions: TemplateSession[]): TemplateContent => ({ id: "pfr_x", name: "Plan", description: "", nbWeeks: 1, sessions, cycles: [], notes: [] });
const memory = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), m }; };

describe("Cache des déroulés d'un modèle Nolio", () => {
  const ftp = { sec: 3600, m: 0, metric: "FTP", lo: 60, hi: 70, rest: false };
  const cached: StepsCache = { updatedAt: "2026-12-10T15:12:57+01:00", details: { ptrn_a: { steps: "60' à 60–70 % FTP", parts: [ftp] } } };

  it("reprend les déroulés gardés quand Nolio confirme que le modèle n'a pas changé", () => {
    const r = mergeSteps(content([session("ptrn_a"), session("ptrn_b", { steps: "30' à 55 % FTP" })]), cached.updatedAt, cached, true);
    expect(r.content.sessions[0].steps).toBe("60' à 60–70 % FTP");
    expect(r.content.sessions[0].parts).toEqual([ftp]);
    expect(Object.keys(r.cache!.details).sort()).toEqual(["ptrn_a", "ptrn_b"]);
  });

  it("ignore le cache d'une version antérieure du modèle", () => {
    const r = mergeSteps(content([session("ptrn_a")]), "2026-12-11T09:00:00+01:00", cached, false);
    expect(r.content.sessions[0].steps).toBe("");
    expect(r.cache).toEqual({ updatedAt: "2026-12-11T09:00:00+01:00", details: {} });
  });

  it("ne garde rien sans date de modification connue", () => {
    expect(mergeSteps(content([session("ptrn_a", { steps: "x" })]), null, cached, true).cache).toBeNull();
  });

  it("lit et écrit le cache par modèle, et résiste à un stockage illisible", () => {
    const s = memory();
    writeStepsCache(s, "pfr_x", cached);
    expect(readStepsCache(s, "pfr_x")).toEqual(cached);
    expect(knownIds(readStepsCache(s, "pfr_x"))).toEqual(["ptrn_a"]);
    s.m.set("tfcl.nolioPlanSteps.v1.pfr_y", "{pas du json");
    expect(readStepsCache(s, "pfr_y")).toBeNull();
    expect(readStepsCache(s, "../pfr")).toBeNull();
    expect(readStepsCache(null, "pfr_x")).toBeNull();
  });
});

describe("Valeurs Nolio des cibles en %", () => {
  const plan = content([
    session("ptrn_1", { parts: [{ sec: 600, m: 0, metric: "FTP", lo: 50, hi: 60, rest: false }, { sec: 60, m: 0, metric: "RPE", lo: 1, hi: 1, rest: true }] }),
    session("ptrn_2", { sport: "run", parts: [{ sec: 3000, m: 0, metric: "VMA", lo: 62, hi: 71, rest: false }] }),
    session("ptrn_3", { sport: "bike", parts: [{ sec: 1200, m: 0, metric: "FTP", lo: 65, hi: 72, rest: false }] }),
  ]);

  it("liste les métriques citées par le plan, la plus utilisée d'abord, sans le RPE", () => {
    expect(planTargetKeys(plan)).toEqual(["FTP", "VMA"]);
    expect(planTargetKeys(null)).toEqual([]);
  });

  it("prévient quand une valeur manque : la montre aura les étapes sans cible chiffrée", () => {
    const c = targetCheck("Céline Durieux", [{ key: "FTP", status: "missing" }, { key: "VMA", status: "set", value: 12, date: "2026-11-02", unit: "km/h" }]);
    expect(c.ok).toBe(false);
    expect(c.lines[0]).toBe("Dans Nolio : VMA 12 km/h (02/11/2026).");
    expect(c.lines[1]).toBe("Céline Durieux n'a pas de FTP vélo dans Nolio : sa montre recevra les étapes des séances, sans cible chiffrée pour cette valeur. Inscrivez-la dans Nolio avant d'appliquer le plan.");
  });

  it("toutes les valeurs présentes : rien à signaler ; Nolio muet : valeur non vérifiée", () => {
    expect(targetCheck("Céline", [{ key: "FTP", status: "set", value: 174, date: "2026-12-10", unit: "W" }]).ok).toBe(true);
    const c = targetCheck("Céline", [{ key: "VITESSECRITIQUENATATION", status: "rate_limited" }]);
    expect(c.ok).toBe(false);
    expect(c.lines).toEqual(["Valeur non vérifiée (Nolio n'a pas répondu) : vitesse critique en natation."]);
  });
});

describe("Page de garde : déroulés manquants signalés", () => {
  it("le PDF ne prétend pas garder un déroulé que Nolio n'a pas transmis", () => {
    const t = content([session("ptrn_a")]);
    expect(templateCover(t, { start: null, edition: "10/12/2026" }).intro).toContain("Chaque séance garde sa prescription et son déroulé");
    const c = templateCover(t, { start: null, edition: "10/12/2026", stepsMissing: 235 });
    expect(c.intro).toContain("235 séances sont imprimées sans leur déroulé (étapes et cibles)");
    expect(templateCover(t, { start: null, edition: "10/12/2026", stepsMissing: 1 }).intro).toContain("1 séance est imprimée sans son déroulé");
  });
});

describe("Lecture Bêta de l'unité CSS Nolio (données brutes conservées)", () => {
  const css = (value: number, unit: string) => ({ status: "set" as const, key: "VITESSECRITIQUENATATION", value, unit, date: "2026-12-09" });
  it.each([[80, "1:20"], [115, "1:55"]] as const)("affiche %s avec unité catalogue discordante, sans certifier la conversion", (value, pace) => {
    const row = css(value, "min/100m");
    const result = targetCheck("Athlète", [row], true);
    expect(result.ok).toBe(false);
    expect(result.lines[0]).toContain(`${pace} /100 m (lecture en secondes à confirmer ; brut Nolio : ${value} min/100m)`);
    expect(result.lines[1]).toContain("Ni la donnée, ni les cibles du plan ne sont modifiées");
    expect(row).toEqual(css(value, "min/100m"));
    expect(targetCheck("Athlète", [row])).toEqual({ ok: true, lines: [`Dans Nolio : vitesse critique en natation ${value} min/100m (09/12/2026).`] });
  });
  it("affiche une unité en secondes explicite sans alerte et ne réinterprète pas les minutes décimales", () => {
    expect(targetCheck("Athlète", [css(90, "s/100m")], true)).toEqual({ ok: true, lines: ["Dans Nolio : vitesse critique en natation 1:30 /100 m (09/12/2026)."] });
    expect(targetCheck("Athlète", [css(1.33, "min/100m")], true)).toEqual(targetCheck("Athlète", [css(1.33, "min/100m")]));
  });
  it("ne convertit pas une valeur hors plage, un autre sport ou une valeur manquante", () => {
    for (const row of [css(450, "min/100m"), { ...css(250, "W"), key: "FTP" }, { key: "VITESSECRITIQUENATATION", status: "missing" as const }]) {
      expect(targetCheck("Athlète", [row], true)).toEqual(targetCheck("Athlète", [row]));
    }
  });
});
