import { syntheticBikePowerEvidence, syntheticFtpEvidence } from "../scenarios";
import { describe, expect, it } from "vitest";
import { readNativeGIndex, type NativeSnapshot } from "../nativeGIndex";
import { betaBriefMarkdown, betaReportChapterHTML, buildBetaProjection } from "../betaProjection";

const context = { goal: "703", ambition: "competitor", today: "2026-12-30" };
const complete: NativeSnapshot = {
  source: "bike_track_day", date: "2026-12-20", ftp: 270, map5min_w: 310,
  p30s_w: 760, p60s_w: 500, pmax_5s: 1050,
  field_sources: { ...syntheticBikePowerEvidence("2026-12-20"), ftp: syntheticFtpEvidence("2026-12-20", 270) },
};
const read = (s: NativeSnapshot) => readNativeGIndex(s, "bike", context);
describe("comparabilité de la couverture du G-Index", () => {
  it("sans puissance 5 s la sortie reste lisible mais ne reçoit pas le même statut que la couverture complète", () => {
    const full = read(complete), partial = read({ ...complete, pmax_5s: null });
    expect(full.status).toBe("rejeu_strict");
    expect(partial.value).not.toBeNull();
    expect(partial.value).not.toBe(full.value);
    expect(partial.status).toBe("exploratoire");
    expect(partial.comparison.relation).toBe("non_evalue");
    expect(partial.reasons.join(" ")).toContain("Puissance 5 s");
    expect(partial.comparison.line).toContain("couverture différente");
  });
  it("sans 5 s et 60 s le lecteur cite les deux absences, sans imposer de nouveaux tests", () => {
    const partial = read({ ...complete, pmax_5s: null, p60s_w: null });
    expect(partial.status).toBe("exploratoire");
    expect(partial.reasons.join(" ")).toContain("Puissance 5 s");
    expect(partial.reasons.join(" ")).toContain("Puissance 60 s");
    expect(partial.reasons.join(" ")).toContain("test de 60 s n'est pas exigé");
    expect(partial.comparison.relation).toBe("non_evalue");
  });
  it("le Brief et rapport coach expliquent la même couverture et n'ouvrent aucune piste directionnelle", () => {
    const p = buildBetaProjection({ ...complete, pmax_5s: null }, context);
    expect(p.readings[0].reading.gIndex.status).toBe("exploratoire");
    expect(p.readings[0].reading.gIndex.rank).toBeNull();
    for (const rendered of [betaBriefMarkdown("STABLE", p, "Synthétique"), betaReportChapterHTML(p, "coach")]) {
      expect(rendered).toContain("Puissance 5 s");
      expect(rendered).toContain("couverture différente");
    }
  });
});
