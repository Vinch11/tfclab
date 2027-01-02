import { syntheticBikePowerEvidence, syntheticFtpEvidence } from "@/lib/beta/scenarios";
import { describe, expect, it, vi } from "vitest";
import { readBetaDossierContext } from "../betaDossierContext";
import { buildBetaProjection, betaBriefMarkdown, betaReportChapterHTML } from "@/lib/beta/betaProjection";
import type { DbAthlete, DbSnapshot, DbTest, DbCheckin } from "@/hooks/useCloudData";
const reader = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("@/lib/aiBrief/briefLimiters", () => ({ briefLimiters: reader.read }));
const athlete = { id: "fictif-a", name: "Fictif", goal: "IM", active_snapshot_id: "old", refs: null, birth_date: null } as DbAthlete;
const old = { id: "old", athlete_id: athlete.id, date: "2026-11-02", ftp: 250, map5min_w: 320 } as DbSnapshot;
const recent = { ...old, id: "new", date: "2026-11-10", ftp: 270 };
const other = { ...recent, id: "other", athlete_id: "fictif-b" };
const tests = [{ athlete_id: athlete.id }, { athlete_id: "fictif-b" }] as DbTest[];
const checkins = [{ athlete_id: athlete.id }, { athlete_id: "fictif-b" }] as DbCheckin[];
const storage = { getItem: vi.fn(() => null) };

describe("contexte canonique en lecture seule", () => {
  it("même athlète et bilan actif brut, références structurées dans l'ordre retourné par le Brief", () => {
    reader.read.mockReturnValue({ limiters: [{ metric: "TTE", status: "limiting" }, { metric: "VMA", status: "acceptable" }, { metric: "VO₂max", status: "limiting" }] });
    const context = readBetaDossierContext(athlete, [other, recent, old], tests, checkins, storage)!;
    expect(context.snapshot).toBe(old);
    expect(context.comparisonSnapshots).toEqual([recent,old]);
    expect(context.comparisonSnapshots[1]).toBe(old);
    expect(context.stableHierarchy).toEqual(["TTE", "VMA", "VO₂max"]);
    expect(reader.read).toHaveBeenLastCalledWith({ athlete, snapshots: [recent, old], tests: [tests[0]], checkins: [checkins[0]] }, storage);
    const p = buildBetaProjection(context.snapshot, { ...context, today: "2026-11-12" });
    expect(p.hierarchy.filter(r => r.kind === "stable").map(r => r.label)).toEqual(context.stableHierarchy);
    const brief = betaBriefMarkdown("Aucun changement du Brief stable", p, "Fictif");
    const report = betaReportChapterHTML(p, "coach");
    expect(brief).toContain("Rang 1 — TTE");
    expect(brief).toContain("Rang 2 — VMA");
    expect(brief).toContain("Statut du Brief Stable : sous-optimal");
    expect(brief).toContain("Rang 3 — VO₂max");
    expect(p.hierarchy.filter(r=>r.kind==="stable").map(r=>r.stableStatusLabel)).toEqual(["limitant","sous-optimal","limitant"]);
    expect(report).toContain("sous-optimal");
    expect(report.indexOf("TTE")).toBeLessThan(report.indexOf("VO₂max"));
  });
  it("nouvelle référence ou nouvel objectif visibles sans modifier les bilans; aucune contamination autre athlète", () => {
    reader.read.mockReturnValue({ limiters: [] });
    const updated = { ...athlete, active_snapshot_id: "new", goal: "Marathon" };
    const context = readBetaDossierContext(updated, [other, old, recent], tests, checkins, storage)!;
    expect(context.snapshot).toBe(recent);
    expect(context.goal).toBe("Marathon");
    expect(context.stableHierarchy).toEqual([]);
    expect(old.ftp).toBe(250);
    expect(readBetaDossierContext(null, [other], tests, checkins, storage)).toBeNull();
    expect(readBetaDossierContext(updated, [other], tests, checkins, storage)?.snapshot).toBeNull();
  });
});

// A complete fictitious Bike Day: the underlying native calculation must not change with ambition.
const complete = { ...recent, date: "2026-12-20", source: "bike_track_day", field_sources: { ...syntheticBikePowerEvidence("2026-12-20"), ftp: syntheticFtpEvidence("2026-12-20", 270) }, ftp: 270, map5min_w: 310, p60s_w: 500, p30s_w: 760, pmax_5s: 1050, tte_observed_min: 38 } as DbSnapshot;
const read = (refs: DbAthlete["refs"]) => {
  reader.read.mockReturnValue({ limiters: [{ metric: "TTE", status: "limiting" }] });
  const context = readBetaDossierContext({ ...athlete, active_snapshot_id: complete.id, refs }, [complete], [], [], storage)!;
  return { context, projection: buildBetaProjection(context.snapshot, { ...context, today: "2026-12-30" }) };
};

describe("ambition déclarée et contexte de course", () => {
  it.each([null, {}, { ambition: "" }, { ambition: "inconnue" }, { ambition: "constructor" }] as DbAthlete["refs"][])("ne transforme pas l'ambition absente ou non reconnue en Confirmé : %j", refs => {
    const known = read({ ambition: "Confirmé" });
    const missing = read(refs);
    expect(known.context.ambition).toBe("age_group");
    const validBike = known.projection.readings[0].reading;
    const bike = missing.projection.readings[0].reading;
    expect(validBike.gIndex.native.value).not.toBeNull();
    expect(validBike.gIndex.native.comparison.ranges).toHaveLength(2);
    expect(missing.context.ambition).toBe("");
    expect(bike.gIndex.native.value).toBe(validBike.gIndex.native.value);
    expect(bike.gIndex.native.envelope).toEqual(validBike.gIndex.native.envelope);
    expect(bike.gIndex.native.comparison.relation).toBe("non_evalue");
    expect(bike.gIndex.native.comparison.ranges).toEqual([]);
    expect(bike.rows.find(r => r.key === "tte")?.gap).toBeNull();
    expect(missing.projection.hierarchy.filter(r => r.kind === "stable")).toEqual(known.projection.hierarchy.filter(r => r.kind === "stable"));
  });
  it("distingue l'objectif du profil de la course A du Brief, sans toucher à la partie prescriptive", () => {
    const { projection } = read({ ambition: "competitor" });
    const stable = "# Brief stable\nCourse A : Marathon — 2027-04-04";
    const md = betaBriefMarkdown(stable, projection, "Fictif");
    const partB = md.split("# Partie B")[1];
    expect(md).toContain(stable);
    expect(partB).toContain("Objectif du profil : Ironman · Ambition : Compétiteur");
    expect(partB).toContain("peut différer de la course A datée");
    expect(partB).not.toContain("mêmes repères que la partie A");
    for (const audience of ["coach", "athlete"] as const) {
      expect(betaReportChapterHTML(projection, audience)).toContain("Objectif du profil : Ironman · Ambition : Compétiteur");
    }
  });
});

it("transmet uniquement les tests pairés déjà chargés du dossier sélectionné",()=>{
 reader.read.mockReturnValue({limiters:[]});
 const t={athlete_id:athlete.id,type:"tfcl-durability-paired-v1"} as DbTest;
 const c=readBetaDossierContext(athlete,[old],[t,{...t,athlete_id:"other"},{...t,type:"autre"}],[],storage)!;
 expect(c.durabilityTests).toEqual([t]);
 expect(c.durabilityTests[0]).toBe(t);
});

it("la CSS profil reste une référence distincte et suit le dossier sélectionné",()=>{
 reader.read.mockReturnValue({limiters:[]});
 const first=readBetaDossierContext({...athlete,refs:{css:96}},[other,recent,old],[],[],storage)!;
 const next=readBetaDossierContext({...athlete,refs:{css:89}},[other,recent,old],[],[],storage)!;
 expect(first.snapshot).toBe(old);
 expect(next.snapshot).toBe(old);
 expect(first.profileCss).toBe(96);
 expect(next.profileCss).toBe(89);
 expect(buildBetaProjection(first.snapshot,first).otherNativeEvidence.find(e=>e.id==="css")?.display).toContain("96 s/100 m (profil, hors bilan)");
 expect(buildBetaProjection(next.snapshot,next).otherNativeEvidence.find(e=>e.id==="css")?.display).toContain("89 s/100 m (profil, hors bilan)");
});

it("transmet les seules familles de tests historiques du dossier sans les fusionner",()=>{
 reader.read.mockReturnValue({limiters:[]});
 const t={athlete_id:athlete.id,type:"TTE"} as DbTest;
 const u={...t,type:"VLAMAX"};
 const c=readBetaDossierContext(athlete,[old],[t,u,{...t,athlete_id:"other"},{...t,type:"autre"}],[],storage)!;
 expect(c.archiveTests).toEqual([t,u]);
 expect(c.archiveTests[0]).toBe(t);
 expect(c.snapshot).toBe(old);
});

it("lit uniquement le chrono du couple objectif et ambition déclarés, sans défaut Ironman ni autre athlète",()=>{
  reader.read.mockReturnValue({limiters:[]});
  const refs={ambition:"Confirmé",compassPerformance:{"IM:age_group":{minutes:600},"Semi:age_group":{minutes:90},"Semi:elite":{minutes:75}}};
  const get=(goal:string|null,r:unknown)=>readBetaDossierContext({...athlete,goal,refs:r as DbAthlete["refs"]},[old],[],[],storage)!;
  expect(get("Semi",refs).performanceGoal).toEqual({minutes:90});
  expect(get("IM",refs).performanceGoal).toEqual({minutes:600});
  expect(get(null,refs).performanceGoal).toBeUndefined();
  expect(get("Semi",{...refs,ambition:null}).performanceGoal).toBeUndefined();
  expect(get("Semi",{...refs,ambition:"elite"}).performanceGoal).toEqual({minutes:75});
  expect(get("Semi",{ambition:"Confirmé"}).performanceGoal).toBeUndefined();
  expect(refs.compassPerformance["Semi:age_group"].minutes).toBe(90);
});

it("ne transmet que les fiches de tenue de l'athlète actif",()=>{
  reader.read.mockReturnValue({limiters:[]});
  const t={id:"fictif",athlete_id:athlete.id,type:"tfcl-continuous-hold-v1",sport:"bike",date:"2026-11-01",raw:{}} as DbTest;
  const c=readBetaDossierContext(athlete,[old],[t,{...t,athlete_id:"other"},{...t,type:"TTE"}],[],storage)!;
  expect(c.holdTests).toEqual([t]);
});
