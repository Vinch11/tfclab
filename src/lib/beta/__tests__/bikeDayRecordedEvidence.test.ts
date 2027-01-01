import { syntheticFtpEvidence } from "../scenarios";
import { describe, expect, it } from "vitest";
import { readNativeGIndex, type NativeSnapshot } from "../nativeGIndex";
import { dossierInput } from "../fromDossier";
import { buildCrossReading } from "../crossReading";

const ctx = {goal: "703", ambition: "competitor", today: "2026-12-30"};
// Based on the actual legacy Bike Day save shape (only FTP source persisted).
const legacy: NativeSnapshot = {source: "bike_track_day", date: "2026-12-20",
  ftp: 270, pmax_5s: 1050, p30s_w: 760, p60s_w: 500, map5min_w: 310,
  field_sources: {ftp:{source:"cp_test"}}};
const read = (s: NativeSnapshot) => readNativeGIndex(s, "bike", ctx);
const evidence = (durationSec: number, source="bike_track_day") => ({
  source, testDate:"2026-12-20", durationSec, measurement:"power", estimate:false, maximal:true,
});
const documented = {ftp:syntheticFtpEvidence("2026-12-20",270),pmax_5s:evidence(5),p30s_w:evidence(30),p60s_w:evidence(60),map5min_w:evidence(300)};

describe("preuve champ par champ du Bike Day", () => {
  it("le nom du bilan ne prouve ni le capteur ni la durée maximale", () => {
    const g=read(legacy);
    expect(g.value).not.toBeNull();
    expect(g.status).toBe("technique");
    expect(g.comparison.relation).toBe("non_evalue");
    expect(g.entries.find(e=>e.field==="p30s_w")?.provenance).toContain("Provenance non vérifiée");
    expect(g.entries.find(e=>e.field==="p30s_w")?.date).toBeNull();
    expect(g.entries.find(e=>e.field==="p30s_w")?.provenance).toContain("bilan du");
    const rows=buildCrossReading(dossierInput(legacy, "bike",ctx)).rows;
    expect(rows.find(r=>r.key==="reserve")?.gauge).toBeNull();
    expect(rows.find(r=>r.key==="aerobic")?.state).toBe("enregistre");
  });
  it("une source Bike Day déclarée pour un champ sans mesure ni maximalité ne suffit pas", () => {
    const g=read({...legacy,field_sources:{...documented,p30s_w:{source:"bike_track_day",testDate:"2026-12-20",durationSec:30}}});
    expect(g.status).toBe("technique");
    expect(g.comparison.relation).toBe("non_evalue");
  });
  it("un record Nolio daté et extrait à la bonne durée reste non vérifié sans maximalité déclarée", () => {
    const g=read({...legacy,field_sources:{...documented,p30s_w:{source:"nolio",testDate:"2026-12-20",durationSec:30,measurement:"power"}}});
    expect(g.status).toBe("technique");
    expect(g.entries.find(e=>e.field==="p30s_w")?.provenance).toContain("Provenance non vérifiée");
  });
  it("la preuve individuelle admissible rétablit le rejeu strict sans changer l'arithmétique", () => {
    const g=read({...legacy,field_sources:documented});
    expect(g.status).toBe("rejeu_strict");
    expect(g.value).toBe(read(legacy).value);
    expect(g.entries.find(e=>e.field==="p30s_w")?.provenance).toContain("effort maximal déclaré");
    const imported=read({...legacy,field_sources:{...documented,p30s_w:evidence(30,"nolio")}});
    expect(imported.status).toBe("rejeu_strict");
    expect(imported.value).toBe(g.value);
  });
  it("une puissance issue explicitement d'une estimation est écartée, même avec les autres métadonnées", () => {
    const g=read({...legacy,field_sources:{...documented,p30s_w:{...evidence(30),estimate:true}}});
    expect(g.entries.find(e=>e.field==="p30s_w")?.verdict).toBe("ecartee");
    expect(g.comparison.relation).toBe("non_evalue");
    const nonMax=read({...legacy,field_sources:{...documented,p30s_w:{...evidence(30),maximal:false}}});
    expect(nonMax.entries.find(e=>e.field==="p30s_w")?.verdict).toBe("ecartee");
  });
});

it("la capture versionnée exige une concordance exacte des watts et de l'enregistrement importé",()=>{
  const declared={...evidence(30,"nolio"),captureProtocol:"tfcl-bike-power-v1",unit:"W",valueW:760,recordValueW:760.2,recordOrigin:"nolio",conditions:"home-trainer"};
  const snapshot={...legacy,field_sources:{...documented,p30s_w:declared}};
  expect(read(snapshot).status).toBe("rejeu_strict");
  for(const changed of [{valueW:759},{recordValueW:765},{durationSec:60},{recordOrigin:undefined},{conditions:undefined},{unit:"kW"},{source:"bike_track_day"},{captureProtocol:"tfcl-bike-power-v2"}]){
    const reading=read({...snapshot,field_sources:{...documented,p30s_w:{...declared,...changed}}});
    expect(reading.entries.find(e=>e.field==="p30s_w")?.verdict).toBe("ecartee");
    expect(reading.comparison.relation).toBe("non_evalue");
  }
  expect(read({...snapshot,p30s_w:761}).entries.find(e=>e.field==="p30s_w")?.verdict).toBe("ecartee");
});
