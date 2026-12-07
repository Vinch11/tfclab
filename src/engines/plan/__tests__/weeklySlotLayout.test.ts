import { describe, it, expect } from "vitest";
import { computeWeeklySessionQuota } from "@/engines/plan/sessionSizingMatrix";
import { buildWeeklySlotLayout, diffLayoutVsWeek, formatWeeklySlotLayoutLine } from "@/engines/plan/weeklySlotLayout";

function build(objective: string, ambition: string, hours: number, weekType: "load"|"recovery"|"taper"|"race", isLCW = false) {
  const r = computeWeeklySessionQuota(objective, ambition, hours, weekType, isLCW)!;
  return buildWeeklySlotLayout(r.quota, r.floors, weekType);
}

describe("weeklySlotLayout — buildWeeklySlotLayout", () => {
  it("703 age_group load : lundi repos, brick SL samedi (surrogate SL vélo), SL run dimanche", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load");
    const lundi = l.days.find(d => d.dayName === "lundi")!;
    const samedi = l.days.find(d => d.dayName === "samedi")!;
    const dimanche = l.days.find(d => d.dayName === "dimanche")!;
    expect(lundi.isRest).toBe(true);
    // PHASE 2A.4 : brick occupe samedi comme SL vélo surrogate (≥ 120+20=140min).
    expect(samedi.slots.some(s => s.sport === "brick" && s.isLongSession && (s.minDurationMin ?? 0) >= 140)).toBe(true);
    // Pas de SL vélo dédiée cette semaine-là (le brick tient ce rôle).
    expect(l.days.every(d => !d.slots.some(s => s.sport === "bike" && s.isLongSession))).toBe(true);
    expect(dimanche.slots.some(s => s.sport === "run" && s.isLongSession && s.minDurationMin === 90)).toBe(true);
  });

  it("703 age_group load : renfo JAMAIS le vendredi", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load");
    const ven = l.days.find(d => d.dayName === "vendredi")!;
    expect(ven.slots.some(s => s.sport === "strength")).toBe(false);
  });

  it("703 age_group load : nb total de slots dans la fourchette matrice", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load");
    const total = l.days.reduce((n, d) => n + d.slots.length, 0);
    expect(total).toBeGreaterThanOrEqual(9);
    expect(total).toBeLessThanOrEqual(12);
  });

  it("PHASE 2A.4 : brick et SL vélo JAMAIS le même jour (aucune semaine tri)", () => {
    for (const l of [
      build("IRONMAN 70.3", "age_group", 10, "load"),
      build("IRONMAN 70.3", "competitor", 12, "load"),
      build("IRONMAN", "age_group", 10, "load"),
      build("TRIATHLON SPRINT", "age_group", 8, "load"),
    ]) {
      for (const d of l.days) {
        const hasBrick = d.slots.some(s => s.sport === "brick");
        const hasBikeSL = d.slots.some(s => s.sport === "bike" && s.isLongSession);
        expect(hasBrick && hasBikeSL).toBe(false);
      }
    }
  });

  it("TRI_SPRINT finisher : brick SL samedi (surrogate ≥95min), SL run dimanche", () => {
    const l = build("TRIATHLON SPRINT", "finisher", 7, "load");
    const samedi = l.days.find(d => d.dayName === "samedi")!;
    const dimanche = l.days.find(d => d.dayName === "dimanche")!;
    // Sprint finisher : brick midpoint(0,1)=1 → brick tient le rôle SL vélo (75+20=95).
    expect(samedi.slots.some(s => s.sport === "brick" && s.isLongSession && (s.minDurationMin ?? 0) >= 95)).toBe(true);
    expect(dimanche.slots.some(s => s.sport === "run" && s.isLongSession && s.minDurationMin === 60)).toBe(true);
  });

  it("PHASE 2A.3 : brick et run JAMAIS le même jour (sprint & 70.3)", () => {
    for (const l of [
      build("TRIATHLON SPRINT", "age_group", 8, "load"),
      build("IRONMAN 70.3", "age_group", 10, "load"),
      build("IRONMAN 70.3", "competitor", 12, "load"),
    ]) {
      for (const d of l.days) {
        const hasBrick = d.slots.some(s => s.sport === "brick");
        const hasRun = d.slots.some(s => s.sport === "run");
        expect(hasBrick && hasRun).toBe(false);
      }
    }
  });

  it("PHASE 2A.3 : renfo jamais sur un jour déjà double", () => {
    for (const l of [
      build("IRONMAN 70.3", "age_group", 10, "load"),
      build("IRONMAN 70.3", "competitor", 12, "load"),
    ]) {
      for (const d of l.days) {
        const strengthHere = d.slots.some(s => s.sport === "strength");
        if (strengthHere) {
          expect(d.slots.length).toBeLessThanOrEqual(2);
        }
      }
    }
  });

  it("SEMI age_group : run SL dimanche (min 90min), pas de bike SL", () => {
    const l = build("SEMI-MARATHON", "age_group", 6, "load");
    const dim = l.days.find(d => d.dayName === "dimanche")!;
    expect(dim.slots.some(s => s.sport === "run" && s.isLongSession && s.minDurationMin === 90)).toBe(true);
    // pas de SL bike (SEMI n'a pas longRideWeekly)
    const hasBikeSL = l.days.some(d => d.slots.some(s => s.sport === "bike" && s.isLongSession));
    expect(hasBikeSL).toBe(false);
  });

  it("recovery week 70.3 : brick surrogate SL vélo (≥85+20=105min), SL run 65min", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "recovery");
    const sam = l.days.find(d => d.dayName === "samedi")!;
    const dim = l.days.find(d => d.dayName === "dimanche")!;
    // Brick prend samedi (surrogate SL vélo), min durée = 85+20=105.
    expect(sam.slots.some(s => s.sport === "brick" && s.isLongSession && (s.minDurationMin ?? 0) >= 105)).toBe(true);
    expect(dim.slots.find(s => s.isLongSession && s.sport === "run")?.minDurationMin).toBe(65);
  });

  it("format compact ligne : contient jours + sports", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load");
    const line = formatWeeklySlotLayoutLine(3, l);
    expect(line).toContain("Semaine 3");
    expect(line).toContain("Lun: repos");
    // Samedi contient soit VÉLO (SL bike) soit BRICK selon présence de brick au quota.
    expect(line).toMatch(/Sam.*(VÉLO|BRICK)/);
  });
});

describe("weeklySlotLayout — diffLayoutVsWeek", () => {
  it("no drift si observed matche exactement", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load");
    const observed = new Map<string, string[]>();
    for (const d of l.days) {
      if (d.isRest) continue;
      observed.set(d.dayName, d.slots.map(s => s.sport));
    }
    const drifts = diffLayoutVsWeek(l, observed);
    expect(drifts.length).toBe(0);
  });

  it("drift détecté si samedi bike SL absent (observed = run)", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load");
    const observed = new Map<string, string[]>();
    for (const d of l.days) {
      if (d.isRest) continue;
      observed.set(d.dayName, d.slots.map(s => s.sport));
    }
    observed.set("samedi", ["run"]);
    const drifts = diffLayoutVsWeek(l, observed);
    expect(drifts.some(d => d.dayName === "samedi")).toBe(true);
  });

  // Fix A5 (audit "génération de plan IA") : le signal isKeySession posé par
  // le layout (fillBike/fillRun, fix A3) n'était jusqu'ici jamais relu en
  // aval — diffLayoutVsWeek ne comparait que l'ensemble des sports présents
  // par jour. `observedKeyByDay` (3e paramètre optionnel) comble ce trou.
  describe("observedKeyByDay — signal isKeySession du layout (fix A5)", () => {
    it("drift détecté si un jour marqué qualité (isKeySession) n'a AUCUNE séance clé observée", () => {
      const l = build("IRONMAN 70.3", "age_group", 10, "load");
      const keyDay = l.days.find(d => d.slots.some(s => s.isKeySession));
      expect(keyDay).toBeDefined();
      const observed = new Map<string, string[]>();
      const observedKey = new Map<string, boolean>();
      for (const d of l.days) {
        if (d.isRest) continue;
        observed.set(d.dayName, d.slots.map(s => s.sport));
        // Aucun jour n'est observé comme "clé" — même sport, contenu diluée en récup.
      }
      const drifts = diffLayoutVsWeek(l, observed, observedKey);
      expect(drifts.some(d => d.dayName === keyDay!.dayName && d.observed === "séance non-clé")).toBe(true);
    });

    it("aucun drift qualité quand TOUS les jours marqués isKeySession ont bien une séance clé observée", () => {
      const l = build("IRONMAN 70.3", "age_group", 10, "load");
      expect(l.days.some(d => d.slots.some(s => s.isKeySession))).toBe(true);
      const observed = new Map<string, string[]>();
      const observedKey = new Map<string, boolean>();
      for (const d of l.days) {
        if (d.isRest) continue;
        observed.set(d.dayName, d.slots.map(s => s.sport));
        if (d.slots.some(s => s.isKeySession)) observedKey.set(d.dayName, true);
      }
      const drifts = diffLayoutVsWeek(l, observed, observedKey);
      expect(drifts.some(d => d.observed === "séance non-clé")).toBe(false);
    });

    it("sans observedKeyByDay (paramètre omis), comportement inchangé — pas de vérification qualité", () => {
      const l = build("IRONMAN 70.3", "age_group", 10, "load");
      const observed = new Map<string, string[]>();
      for (const d of l.days) {
        if (d.isRest) continue;
        observed.set(d.dayName, d.slots.map(s => s.sport));
      }
      const drifts = diffLayoutVsWeek(l, observed);
      expect(drifts.length).toBe(0);
    });

    it("ne double-compte pas : un jour déjà en drift de sport n'est pas aussi signalé en drift qualité", () => {
      const l = build("IRONMAN 70.3", "age_group", 10, "load");
      const keyDay = l.days.find(d => d.slots.some(s => s.isKeySession))!;
      const observed = new Map<string, string[]>();
      const observedKey = new Map<string, boolean>();
      for (const d of l.days) {
        if (d.isRest) continue;
        observed.set(d.dayName, d.slots.map(s => s.sport));
      }
      // Sport totalement différent de celui attendu ce jour-là — drift de sport.
      observed.set(keyDay.dayName, ["swim"]);
      const drifts = diffLayoutVsWeek(l, observed, observedKey);
      const dayDrifts = drifts.filter(d => d.dayName === keyDay.dayName);
      expect(dayDrifts.length).toBe(1);
      expect(dayDrifts[0].observed).not.toBe("séance non-clé");
    });
  });
});

describe("plancher fréquence course taper/race", () => {
  const quota = {
    swim: { min: 1, max: 2 }, bike: { min: 1, max: 2 }, run: { min: 0, max: 1 },
    brick: { min: 0, max: 0 }, strength: { min: 0, max: 0 },
    totalSessions: { min: 2, max: 5 },
    maxSessionsPerDay: 2, minFullRestDays: 1,
  } as any;
  const floors = { minSwimPerWeek: 1, minStrengthPerWeek: 0, longRideWeekly: false, longRunWeekly: false } as any;

  it("garantit ≥2 créneaux course en semaine de course", () => {
    const l = buildWeeklySlotLayout(quota, floors, "race", { finalStageSport: "run" });
    const runs = l.days.flatMap(d => d.slots).filter(s => s.sport === "run");
    expect(runs.length).toBeGreaterThanOrEqual(2);
    expect(runs.every(s => s.isActivation)).toBe(true);
  });

  it("ne change rien en semaine de charge", () => {
    const l = buildWeeklySlotLayout(quota, floors, "load");
    const runs = l.days.flatMap(d => d.slots).filter(s => s.sport === "run");
    expect(runs.every(s => !s.isActivation)).toBe(true);
  });
});

// Régression : le squelette hebdo IMPOSÉ plaçait un brick samedi pour tout
// 703/IM (age_group+), y compris en format LCW (course à étapes 3 jours) —
// contredisant directement les instructions "bricks interdits, back-to-back
// obligatoire" envoyées dans le même prompt (promptHelpers.ts). Signalé en
// conditions réelles : un plan LCW régénéré contenait toujours des bricks.
describe("weeklySlotLayout — format LCW (isLCW) : pas de brick, back-to-back samedi/dimanche", () => {
  it("703 age_group LCW : aucun brick dans la semaine, SL vélo samedi + SL run dimanche séparés", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load", true);
    expect(l.days.some(d => d.slots.some(s => s.sport === "brick"))).toBe(false);
    const samedi = l.days.find(d => d.dayName === "samedi")!;
    const dimanche = l.days.find(d => d.dayName === "dimanche")!;
    expect(samedi.slots.some(s => s.sport === "bike" && s.isLongSession)).toBe(true);
    expect(dimanche.slots.some(s => s.sport === "run" && s.isLongSession)).toBe(true);
  });

  it("IM competitor LCW : aucun brick, même structure back-to-back", () => {
    const l = build("IRONMAN", "competitor", 13, "load", true);
    expect(l.days.some(d => d.slots.some(s => s.sport === "brick"))).toBe(false);
    const samedi = l.days.find(d => d.dayName === "samedi")!;
    const dimanche = l.days.find(d => d.dayName === "dimanche")!;
    expect(samedi.slots.some(s => s.sport === "bike" && s.isLongSession)).toBe(true);
    expect(dimanche.slots.some(s => s.sport === "run" && s.isLongSession)).toBe(true);
  });

  it("703 age_group NON-LCW (isLCW=false) : comportement inchangé, brick toujours présent samedi", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load", false);
    const samedi = l.days.find(d => d.dayName === "samedi")!;
    expect(samedi.slots.some(s => s.sport === "brick")).toBe(true);
  });

  it("taper/race LCW : toujours aucun brick (le reset s'applique quel que soit weekType)", () => {
    for (const weekType of ["recovery", "taper", "race"] as const) {
      const l = build("IRONMAN 70.3", "age_group", 10, weekType, true);
      expect(l.days.some(d => d.slots.some(s => s.sport === "brick"))).toBe(false);
    }
  });
});

describe("weeklySlotLayout — fillSwim pose isKeySession (audit génération de plan IA)", () => {
  /**
   * Bug réel corrigé : contrairement à fillBike/fillRun, fillSwim ne posait
   * jamais `isKeySession` sur aucun créneau — la natation ne recevait donc
   * jamais la consigne "séance de qualité" (tag "(qualité)") dans le prompt
   * envoyé à l'IA, alors que bike/run la reçoivent déjà pour leur créneau
   * non partagé. Corrigé : le premier créneau natation placé dans la
   * semaine porte désormais isKeySession: true.
   */
  it("703 age_group load : au moins un créneau natation porte isKeySession: true", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load");
    const swimSlots = l.days.flatMap(d => d.slots.filter(s => s.sport === "swim"));
    expect(swimSlots.length).toBeGreaterThan(0);
    expect(swimSlots.some(s => s.isKeySession === true)).toBe(true);
  });

  it("IM competitor load : le premier créneau natation placé (round-robin mardi→dimanche) est la séance clé", () => {
    const l = build("IRONMAN", "competitor", 13, "load");
    const rrSwimOrder: Array<typeof l.days[number]["dayName"]> = ["mardi", "jeudi", "mercredi", "vendredi", "dimanche"];
    const firstSwimDay = rrSwimOrder.find(d => l.days.find(day => day.dayName === d)!.slots.some(s => s.sport === "swim"));
    expect(firstSwimDay).toBeDefined();
    const firstSlot = l.days.find(d => d.dayName === firstSwimDay)!.slots.find(s => s.sport === "swim")!;
    expect(firstSlot.isKeySession).toBe(true);
  });

  it("formatWeeklySlotLayoutLine affiche bien '(qualité)' pour la natation, pas seulement vélo/course", () => {
    const l = build("IRONMAN 70.3", "age_group", 10, "load");
    const line = formatWeeklySlotLayoutLine(1, l);
    const swimDay = l.days.find(d => d.slots.some(s => s.sport === "swim" && s.isKeySession))!;
    const dayLabelMap: Record<string, string> = { lundi: "Lun", mardi: "Mar", mercredi: "Mer", jeudi: "Jeu", vendredi: "Ven", samedi: "Sam", dimanche: "Dim" };
    const segment = line.split(" · ").find(s => s.startsWith(`${dayLabelMap[swimDay.dayName]}:`));
    expect(segment).toContain("(qualité)");
  });

  /**
   * Bug réel (audit "trop de séances empilées", ChatGPT sur le plan multi-
   * objectifs Séville→Sables d'Olonne) : chaque cible sport n'était clampée
   * qu'à SON PROPRE max (quota.swim.max, quota.bike.max, ...) — rien ne
   * vérifiait la SOMME contre `quota.totalSessions`, le plafond hebdo que la
   * matrice (sessionSizingMatrix.ts) déclare pourtant elle-même. Exemple
   * concret trouvé : palier IM "competitor" (swim 3-4, bike 3-4, run 3-4,
   * brick 1, strength 2, totalSessions déclaré {12,12}) produisait
   * 4+4+4+1+2=15 séances via les midpoints de chaque fourchette — 3 de plus
   * que le plafond déclaré par la matrice elle-même.
   */
  describe("plafond quota.totalSessions.max toujours respecté", () => {
    function totalSlots(l: ReturnType<typeof build>): number {
      return l.days.reduce((n, d) => n + d.slots.length, 0);
    }

    it("IM competitor load : ne dépasse plus le plafond déclaré (repro : 15 séances pour un plafond de 12 avant fix)", () => {
      const r = computeWeeklySessionQuota("IRONMAN", "competitor", 13, "load", false)!;
      const l = buildWeeklySlotLayout(r.quota, r.floors, "load");
      expect(totalSlots(l)).toBeLessThanOrEqual(r.quota.totalSessions.max);
    });

    it("IM elite load : ne dépasse plus le plafond déclaré (repro : 19 séances pour un plafond de 18 avant fix)", () => {
      const r = computeWeeklySessionQuota("IRONMAN", "elite", 20, "load", false)!;
      const l = buildWeeklySlotLayout(r.quota, r.floors, "load");
      expect(totalSlots(l)).toBeLessThanOrEqual(r.quota.totalSessions.max);
    });

    it("invariant général : pour une sélection large objectif × ambition (semaines de charge), le total de créneaux ne dépasse jamais quota.totalSessions.max", () => {
      // Seul "load" est testé ICI à dessein — c'est le weekType du bug ChatGPT
      // (semaines de développement/build empilant trop de séances, pas
      // l'affûtage). recovery/taper/race sont exclus car
      // `computeWeeklySessionQuota` (sessionSizingMatrix.ts) y recalcule déjà
      // `totalSessions` de façon indépendante des ajustements par sport (ex:
      // recovery applique un ×0.7 global au total ET des ajustements ad hoc
      // par sport séparément) — un mésalignement déclaratif distinct, propre à
      // ces branches, qui reste à corriger séparément dans
      // `computeWeeklySessionQuota` plutôt que dans `buildWeeklySlotLayout`
      // (qui ne peut pas retrancher sous un plancher par sport déjà atteint).
      const objectives = ["IRONMAN", "IRONMAN 70.3", "MARATHON", "TRIATHLON SPRINT"];
      const ambitions = ["finisher", "age_group", "competitor", "elite", "world_class"];
      const weekTypes: Array<"load"> = ["load"];
      for (const objective of objectives) {
        for (const ambition of ambitions) {
          for (const weekType of weekTypes) {
            const r = computeWeeklySessionQuota(objective, ambition, 15, weekType, false);
            if (!r) continue;
            const l = buildWeeklySlotLayout(r.quota, r.floors, weekType);
            expect(
              totalSlots(l),
              `${objective}/${ambition}/${weekType} : ${totalSlots(l)} séances pour un plafond de ${r.quota.totalSessions.max}`,
            ).toBeLessThanOrEqual(r.quota.totalSessions.max);
          }
        }
      }
    });

    it("le retrait respecte les planchers (min de chaque sport, planchers coach natation/renfo) même s'il ne suffit pas à atteindre le plafond", () => {
      // Cas dégénéré : min déjà au-dessus du plafond déclaré — le trim ne doit
      // jamais descendre sous les minimums individuels, même s'il ne peut pas
      // atteindre le plafond total.
      const r = computeWeeklySessionQuota("IRONMAN", "elite", 20, "load", false)!;
      const l = buildWeeklySlotLayout(r.quota, r.floors, "load");
      expect(l.targetsBySport.swim).toBeGreaterThanOrEqual(r.quota.swim.min);
      expect(l.targetsBySport.bike).toBeGreaterThanOrEqual(r.quota.bike.min);
      expect(l.targetsBySport.run).toBeGreaterThanOrEqual(r.quota.run.min);
      expect(l.targetsBySport.strength).toBeGreaterThanOrEqual(r.quota.strength.min);
    });
  });
});

describe("weeklySlotLayout — qualités course espacées de 48 h (plan semi 07/12/2026 : mardi + mercredi)", () => {
  const cases: Array<[string, string, number]> = [
    ["Semi-marathon", "perf", 6], ["Semi-marathon", "sub", 8], ["10K", "perf", 5], ["Marathon", "perf", 8],
    ["5K", "perf", 4], ["Marathon", "elite", 12], ["IRONMAN 70.3", "age_group", 10], ["IM", "competitor", 14],
  ];
  it.each(cases)("%s %s %sh : jamais deux créneaux qualité course (ou qualité + SL) sur deux jours consécutifs", (obj, amb, h) => {
    const l = build(obj, amb, h, "load");
    const keyRun = l.days.map(d => d.slots.some(s => (s.sport === "run" || s.sport === "brick") && (s.isKeySession || s.isLongSession) && !s.isActivation));
    // Triathlon : brick samedi + SL course dimanche est le week-end type (voie dédiée).
    const triWeekend = /iron|70\.3|\bim\b/i.test(obj);
    for (let i = 0; i < 7; i++) {
      const next = (i + 1) % 7;
      if (triWeekend && i === 5) continue;
      expect(keyRun[i] && keyRun[next]).toBe(false);
    }
  });
  it("le nombre de séances course ne change pas (seule la qualité est espacée)", () => {
    const l = build("Semi-marathon", "perf", 6, "load");
    const runs = l.days.reduce((n, d) => n + d.slots.filter(s => s.sport === "run").length, 0);
    expect(runs).toBe(l.targetsBySport.run);
  });
});

describe("weeklySlotLayout — sortie longue plafonnée en décharge (plan semi : 2h20 en S12)", () => {
  it.each([["Semi-marathon", "perf", 6], ["Marathon", "perf", 8], ["IRONMAN 70.3", "age_group", 10]] as const)("%s : plafond en décharge seulement", (obj, amb, h) => {
    const rec = build(obj, amb, h, "recovery");
    const load = build(obj, amb, h, "load");
    const recSl = rec.days.flatMap(d => d.slots).filter(s => s.isLongSession && (s.sport === "run" || s.sport === "bike"));
    const loadSl = load.days.flatMap(d => d.slots).filter(s => s.isLongSession && (s.sport === "run" || s.sport === "bike"));
    for (const s of recSl) {
      expect(s.maxDurationMin).toBeGreaterThanOrEqual(s.minDurationMin ?? 0);
      expect(s.maxDurationMin).toBeLessThanOrEqual(Math.round(((s.minDurationMin ?? 0) * 1.3) / 5) * 5);
    }
    for (const s of loadSl) expect(s.maxDurationMin).toBeUndefined();
    if (recSl.length) expect(formatWeeklySlotLayoutLine(12, rec)).toMatch(/SL \d+-\d+min \(décharge/);
  });
});
