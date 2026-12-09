import { describe, expect, it } from "vitest";
import { ageGroup, buildAiBrief, pickMainRace, readAiBriefOverrides, referenceSessions, renderAiBriefMarkdown, withAiBriefOverrides, type AiBriefInput } from "@/lib/aiBrief/aiBrief";
import { getEffectiveRefs } from "@/lib/effectiveRefs";
import type { DbAthlete, DbSnapshot } from "@/hooks/useCloudData";

const TODAY = "2026-12-07";

function triathlete(snapshot: Partial<DbSnapshot> = {}, refs: Record<string, unknown> = {}): AiBriefInput {
  const athlete = { id: "a1", coach_id: "c1", name: "Quentin", goal: "IM70.3", refs: { ambition: "qualifier", ...refs }, vo2max: null, sex: "M", active_snapshot_id: "s1", birth_date: "1975-03-02", is_hidden: false, created_at: "2025-01-01" } as unknown as DbAthlete;
  const snap = { id: "s1", athlete_id: "a1", coach_id: "c1", date: "2026-12-01", source: "manual", ftp: 260, css: 84, vma: 16, weight_kg: 73.4, fc_max: 182,
    field_sources: { ftp: { source: "watch", protocol: "Montre" } }, time_half_sec: 5686, time_half_date: "2026-04-19", ...snapshot } as DbSnapshot;
  const refsEff = getEffectiveRefs(athlete, [snap]);
  return {
    athleteName: "Quentin Grutman",
    athlete,
    refs: refsEff,
    snapshot: snap,
    raceGoals: [
      { id: "r-louvain", race_type: "Semi", race_name: "Semi de Louvain", race_date: "2027-04-18" },
      { id: "r-tours", race_type: "IM70.3", race_name: "IRONMAN 70.3 Tours", race_date: "2027-06-06" },
      { id: "r-kraichgau", race_type: "IM70.3", race_name: "Kraichgau", race_date: "2026-05-31" },
    ],
    limiters: [{ metric: "VLamax course", status: "limiting", value: 0.47, target: 0.4 }, { metric: "TTE vélo", status: "acceptable", value: null, target: null, note: "Estimation de terrain" }],
    raceAthlete: null,
    today: TODAY,
  };
}

describe("Brief IA — construction depuis les données TFCL", () => {
  it("retient la course A du type de l'objectif principal et la catégorie d'âge au 31/12 de l'année de course", () => {
    const b = buildAiBrief(triathlete());
    expect(b.raceKind).toBe("703");
    expect(b.frame.find(f => f.key === "race_a")?.value).toContain("IRONMAN 70.3 Tours — 06/06/2027");
    // Sans choix du coach, une course d'une autre distance n'est ni B ni C : elle est à classer.
    expect(b.frame.find(f => f.key === "races_b")?.value).toBeNull();
    const todo = b.frame.find(f => f.key === "races_todo")!;
    expect(todo.required).toBe(true);
    expect(todo.detail).toContain("Semi de Louvain (18/04/2027)");
    expect(b.completeness.missing).toContain("Courses à classer (A, B ou C)");
    expect(b.frame.find(f => f.key === "category")?.value).toBe("M50–54");
  });

  it("range les courses selon la priorité choisie par le coach : B préparation, C entraînement", () => {
    const b = buildAiBrief(triathlete({}, { racePriorities: { "r-louvain": "B" } }));
    expect(b.frame.find(f => f.key === "races_b")?.value).toBe("Semi de Louvain (18/04/2027)");
    expect(b.frame.find(f => f.key === "races_todo")).toBeUndefined();
    const c = buildAiBrief(triathlete({}, { racePriorities: { "r-louvain": "C" } }));
    expect(c.frame.find(f => f.key === "races_c")?.value).toBe("Semi de Louvain (18/04/2027)");
    const md = renderAiBriefMarkdown(c);
    expect(md).toContain("Une course C est une séance d'entraînement : ni affûtage ni activation la veille");
    expect(md).toContain("une course C n'est jamais une compétition");
    expect(md).toContain("ni affûtage ni activation avant une C");
  });

  it("une FTP de montre est marquée comme estimation, avec sa provenance", () => {
    const ftp = buildAiBrief(triathlete()).references.find(f => f.key === "ftp")!;
    expect(ftp.value).toBe("260 W");
    expect(ftp.source).toBe("estimate");
    expect(ftp.detail).toContain("Montre");
    expect(ftp.detail).toContain("à confirmer par un test");
  });

  it("la saisie du coach remplace la valeur TFCL, qui reste lisible", () => {
    const b = buildAiBrief(triathlete(), { fields: { ftp: "240 W (test 20 min du 05/12)" } });
    const ftp = b.references.find(f => f.key === "ftp")!;
    expect(ftp.value).toBe("240 W (test 20 min du 05/12)");
    expect(ftp.source).toBe("coach");
    expect(ftp.detail).toContain("TFCL : 260 W");
  });

  it("aucune valeur inventée : les champs absents restent à compléter et comptent dans la complétude", () => {
    const b = buildAiBrief(triathlete({ css: null }));
    expect(b.references.find(f => f.key === "css")?.value).toBeNull();
    expect(b.completeness.missing).toEqual(expect.arrayContaining(["CSS natation", "Heures disponibles par semaine", "Situation actuelle"]));
    expect(b.completeness.filled).toBeLessThan(b.completeness.total);
    const md = renderAiBriefMarkdown(b);
    expect(md).toContain("| CSS natation | [À compléter] |");
  });

  it("classe les limiteurs fournis et les écrit avec leur statut", () => {
    const b = buildAiBrief(triathlete());
    expect(b.limiters.value).toBe("1. VLamax course — limitant (valeur 0,47, cible TFCL 0,4). Plutôt en période générale.\n2. TTE vélo — sous-optimal (Estimation de terrain). Plutôt en période spécifique.");
  });

  it("donne la grille de zones ancrée vélo et course, et les règles adaptées à un triathlète de plus de 50 ans", () => {
    const b = buildAiBrief(triathlete());
    expect(b.zones.map(z => z.sport)).toEqual(["bike", "run"]);
    expect(b.zones[0].rows).toHaveLength(8);
    expect(b.rules.value).toContain("athlète de 50 ans et plus");
    expect(b.rules.value).toContain("Enchaînements");
  });

  it("un coureur n'a pas de zones vélo ni de règle d'enchaînement", () => {
    const input = triathlete();
    input.athlete.goal = "Marathon";
    input.raceGoals = [{ race_type: "Marathon", race_name: "Marathon de Paris", race_date: "2027-04-11" }];
    const b = buildAiBrief(input);
    expect(b.zones.map(z => z.sport)).toEqual(["run"]);
    expect(b.rules.value).not.toContain("Enchaînements");
  });

  it("impose variété, progression des séances clés et force périodisée", () => {
    const rules = buildAiBrief(triathlete()).rules.value!;
    expect(rules).toContain("Une même séance de qualité revient au plus 2 fois par bloc, jamais deux semaines de suite.");
    expect(rules).toContain("Progression des séances clés");
    expect(rules).toContain("lignes droites ou accélérations de 15 à 20 s (Z6)");
    expect(rules).toContain("2 à 3 semaines d'adaptation");
    expect(rules).toContain("Pas de force lourde la veille d'une séance clé");
    expect(rules).not.toMatch(/% ?VMA/);
    const md = renderAiBriefMarkdown(buildAiBrief(triathlete()));
    expect(md).toContain("- [ ] Aucune séance de qualité n'est répétée à l'identique plus de 2 fois par bloc");
  });

  it("propose des séances de référence norvégiennes, kényanes et Lorang selon les sports du plan", () => {
    const tri = buildAiBrief(triathlete()).rules.value!;
    expect(tri).toContain("sous-seuil norvégien (Z4, juste sous LT2/MLSS)");
    expect(tri).toContain("fartlek à la kényane");
    expect(tri).toContain("force-endurance à basse cadence à la Lorang");
    expect(tri).toContain("Natation : pull-buoy et plaquettes");
    const input = triathlete();
    input.athlete.goal = "Marathon";
    input.raceGoals = [{ race_type: "Marathon", race_name: "Marathon de Paris", race_date: "2027-04-11" }];
    const run = buildAiBrief(input).rules.value!;
    expect(run).toContain("fartlek à la kényane");
    expect(run).not.toContain("Lorang (50 à 60 tr/min");
    expect(run).not.toContain("Natation : pull-buoy");
    expect(referenceSessions({ triathlon: false, trail: true })).toContain("montées longues en marche active");
  });

  it("le texte final contient les règles de priorité des données et de mise à jour de la FTP dans Nolio", () => {
    const md = renderAiBriefMarkdown(buildAiBrief(triathlete(), { texts: { situation: "Reprise après 2 mois sans vélo." } }));
    expect(md).toContain("## 3. Situation actuelle\n\nReprise après 2 mois sans vélo.");
    expect(md).toContain("les valeurs TFCL de ce brief font foi");
    expect(md).toContain("inscrire d'abord dans Nolio les valeurs de travail");
    expect(md).toContain("course en % de la métrique « VMA », en % de « FCMAX » ou en zone Nolio");
    expect(md).toContain("natation en % de la métrique « VITESSECRITIQUENATATION » (CSS), ou en RPE seulement quand c'est justifié");
    expect(md).not.toContain("course en allure /km ;");
    expect(md).toContain("- [ ] Chaque étape a une cible lisible par la montre");
    expect(md).toContain("MODÈLE DE PLAN dans la bibliothèque");
    expect(md).toContain("- [ ] La somme des séances correspond au volume annoncé");
  });
});

describe("Brief IA — stockage des saisies", () => {
  it("garde toutes les autres clés de la fiche et relit ce qui est rangé", () => {
    const refs = { ambition: "qualifier", carbTolerance: { gh: 60, date: "2026-10-01" } };
    const next = withAiBriefOverrides(refs, { fields: { hours: "10 h", empty: "  " }, texts: { situation: "Reprise" } }, "2026-12-07T10:00:00Z") as Record<string, unknown>;
    expect(next.ambition).toBe("qualifier");
    expect(next.carbTolerance).toEqual({ gh: 60, date: "2026-10-01" });
    expect(readAiBriefOverrides(next)).toEqual({ fields: { hours: "10 h" }, texts: { situation: "Reprise" }, notes: undefined, updatedAt: "2026-12-07T10:00:00Z" });
  });
  it("la lecture Nolio remplit la situation actuelle, la saisie du coach la remplace", () => {
    const nolio = { athlete: "usr_HKqIdvx5Of2Xbea", text: "12 dernières semaines : 1 h 08 par semaine.", from: "2025-12-08", to: "2026-12-07", readAt: "2026-12-07T22:00:00Z" };
    const stored = readAiBriefOverrides(withAiBriefOverrides({}, { nolio }));
    expect(stored.nolio).toEqual(nolio);
    const fromNolio = buildAiBrief(triathlete(), stored).situation;
    expect(fromNolio).toMatchObject({ value: nolio.text, source: "nolio" });
    expect(buildAiBrief(triathlete(), { ...stored, texts: { situation: "Contexte du coach" } }).situation).toMatchObject({ value: "Contexte du coach", source: "coach", auto: nolio.text });
    expect(buildAiBrief(triathlete(), stored).completeness.missing).not.toContain("Situation actuelle");
  });
  it("refuse une lecture Nolio sans athlète valide", () => {
    expect(readAiBriefOverrides({ aiBrief: { nolio: { athlete: "Quentin", text: "x", from: "a", to: "b", readAt: "c" } } }).nolio).toBeUndefined();
  });
  it("ignore une entrée corrompue", () => {
    expect(readAiBriefOverrides({ aiBrief: "x" })).toEqual({ fields: {}, texts: {}, notes: undefined, updatedAt: undefined });
  });
});

describe("Brief IA — vélo et natation pendant le cycle course", () => {
  const sevilleThenSables = (): AiBriefInput => {
    const input = triathlete();
    input.athlete.goal = "IM";
    input.raceGoals = [
      { race_type: "Marathon", race_name: "Marathon de Séville", race_date: "2027-02-21" },
      { race_type: "IM", race_name: "IRONMAN Les Sables d'Olonne", race_date: "2027-06-27" },
    ];
    return input;
  };

  it("marathon avant un Ironman : vélo et natation en maintien réel cochés par défaut", () => {
    const c = buildAiBrief(sevilleThenSables()).crossTraining!;
    expect(c).toMatchObject({ beforeTriathlon: true, velo: true, natation: true, source: "default", runRaces: ["Marathon de Séville (21/02/2027)"] });
    const md = renderAiBriefMarkdown(buildAiBrief(sevilleThenSables()));
    expect(md).toContain("### Vélo et natation pendant le cycle course (par défaut)");
    expect(md).toContain("Vélo en maintien réel : 2 séances par semaine");
    expect(md).toContain("Natation en maintien réel : 2 séances par semaine");
    expect(md).toContain("- [ ] Le vélo et la natation du cycle course respectent la consigne de la section 5.");
  });

  it("le choix du coach remplace le défaut et est rangé dans la fiche", () => {
    const stored = readAiBriefOverrides(withAiBriefOverrides({}, { crossTraining: { velo: true, natation: false } }));
    expect(stored.crossTraining).toEqual({ velo: true, natation: false });
    const b = buildAiBrief(sevilleThenSables(), stored);
    expect(b.crossTraining).toMatchObject({ velo: true, natation: false, source: "coach" });
    const md = renderAiBriefMarkdown(b);
    expect(md).toContain("(choix du coach)");
    expect(md).toContain("Pas de natation pendant ce cycle.");
    expect(md).not.toContain("Natation en maintien réel");
  });

  it("marathon seul : vélo de récupération coché, natation décochée (mêmes défauts que les plans IA)", () => {
    const input = triathlete();
    input.athlete.goal = "Marathon";
    input.raceGoals = [{ race_type: "Marathon", race_name: "Marathon de Paris", race_date: "2027-04-11" }];
    expect(buildAiBrief(input).crossTraining).toMatchObject({ beforeTriathlon: false, velo: true, natation: false });
    expect(renderAiBriefMarkdown(buildAiBrief(input))).toContain("Vélo autorisé en récupération active uniquement");
  });

  it("plusieurs objectifs A : le plan vise le premier (Séville), la saison reste celle d'un triathlète", () => {
    const input = sevilleThenSables();
    input.raceGoals = [
      { id: "sp", race_type: "10K", race_name: "Corrida Sportcity", race_date: "2026-12-19" },
      { id: "sev", race_type: "Marathon", race_name: "Marathon de Séville", race_date: "2027-02-21" },
      { id: "sab", race_type: "IM", race_name: "IRONMAN Les Sables d'Olonne", race_date: "2027-06-27" },
    ];
    input.athlete.refs = { ...(input.athlete.refs as object), racePriorities: { sp: "C", sev: "A" } };
    const b = buildAiBrief(input);
    expect(b.raceKind).toBe("Marathon");
    expect(b.frame.find(f => f.key === "race_a")?.value).toContain("Marathon de Séville — 21/02/2027");
    expect(b.frame.find(f => f.key === "races_a_next")?.value).toBe("IRONMAN Les Sables d'Olonne (27/06/2027)");
    expect(b.frame.find(f => f.key === "races_c")?.value).toBe("Corrida Sportcity (19/12/2026)");
    // Ironman A plus tard : règles de triathlon et maintien vélo / natation ; la corrida C n'est pas une course du cycle.
    expect(b.rules.value).toContain("Enchaînements");
    expect(b.crossTraining).toMatchObject({ beforeTriathlon: true, runRaces: ["Marathon de Séville (21/02/2027)"] });
    expect(pickMainRace("IM", input.raceGoals, TODAY, input.athlete.refs)?.race_name).toBe("Marathon de Séville");
    expect(pickMainRace("IM", input.raceGoals, TODAY)?.race_name).toBe("IRONMAN Les Sables d'Olonne");
  });

  it("un triathlon sans course à pied avant lui n'affiche pas l'option", () => {
    const input = triathlete();
    input.raceGoals = [{ race_type: "IM70.3", race_name: "IRONMAN 70.3 Tours", race_date: "2027-06-06" }];
    expect(buildAiBrief(input).crossTraining).toBeNull();
    expect(renderAiBriefMarkdown(buildAiBrief(input))).not.toContain("pendant le cycle course");
  });
});

describe("Brief IA — utilitaires", () => {
  it("catégories d'âge", () => {
    expect(ageGroup("1975-03-02", "M", "2027-06-06")).toBe("M50–54");
    expect(ageGroup("2004-08-01", "F", "2027-06-06")).toBe("F18–24");
    expect(ageGroup("1990-01-01", null, "2027-06-06")).toBeNull();
  });
  it("course A : sans course du type de l'objectif, la prochaine course datée", () => {
    expect(pickMainRace("IM", [{ race_type: "Semi", race_name: null, race_date: "2027-03-01" }], TODAY)?.race_type).toBe("Semi");
    expect(pickMainRace("IM", [], TODAY)).toBeNull();
  });
});

describe("leviers des limiteurs", () => {
  it("donne la conséquence du moteur (interdiction de sprint) au limiteur VLamax", () => {
    const b = buildAiBrief({ ...triathlete(), sprintPolicy: "ban" });
    expect(b.limiters.value).toContain("1. VLamax course — limitant");
    expect(b.limiters.value).toContain("Conséquence : pas de sprints à fond");
    expect(b.limiters.value).toContain("lignes droites relâchées autorisées");
  });

  it("autorise les sprints pour un objectif court et ne dit rien quand rien ne s'applique", () => {
    expect(buildAiBrief({ ...triathlete(), sprintPolicy: "allowed" }).limiters.value).toContain("sprints et pliométrie autorisés");
    expect(buildAiBrief({ ...triathlete(), sprintPolicy: "none" }).limiters.value).toContain("pas d'interdiction de sprint");
  });

  it("garde la contrainte VLamax même si le coach a retiré ce limiteur du classement", () => {
    const base = triathlete();
    const b = buildAiBrief({ ...base, limiters: base.limiters.slice(1), sprintPolicy: "ban" });
    expect(b.limiters.value).toContain("Contrainte du profil (VLamax trop haute)");
  });

  it("organise les chantiers en blocs et les vérifie", () => {
    const md = renderAiBriefMarkdown(buildAiBrief(triathlete()));
    expect(md).toContain("Organisation des chantiers : blocs à dominante de 3 à 4 semaines");
    expect(md).toContain("un tableau des blocs");
    expect(md).toContain("Un test du limiteur dominant est prévu à la fin de chaque bloc.");
    expect(md).toContain("le limiteur qu'elle vise");
  });
});
