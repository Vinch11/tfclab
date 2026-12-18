import { describe, expect, it } from "vitest";
import { emptyResting, emptyResults } from "../model";
import { buildAssessmentReportHTML, restingLines } from "../reportHTML";
import { PROTOCOL_VERSION } from "../protocol";

const input = () => ({ athleteName: "Athlète exemple", date: "2026-12-18", status: "draft" as const, protocolVersion: PROTOCOL_VERSION, results: emptyResults(), resting: emptyResting(), coachNotes: "" });

describe("Bilan fonctionnel — rapport", () => {
  it("ne transforme pas un bilan vide en score nul ni les mesures manquantes en zéros", () => {
    const html = buildAssessmentReportHTML(input());
    expect(html).toContain("Score incomplet");
    expect(html).toContain("pas de total");
    expect(html).not.toContain("<b>0 / 21</b>");
    expect(html).not.toContain("0 bpm");
    expect(html).not.toContain("0 mmHg");
    expect(restingLines(emptyResting())).toEqual([]);
  });
  it("conserve une douleur explicite, les côtés et la cheville hors total", () => {
    const x = input();
    x.results.tests.hurdle_step = { left: 0, right: 3 };
    x.results.ankle.left = { result: "red", pain: true };
    const html = buildAssessmentReportHTML(x);
    expect(html).toContain("Douleur signalée");
    expect(html).toContain("G 0 · D 3");
    expect(html).toContain("Mobilité de cheville (hors total)");
    expect(html).toContain("Rouge · douleur");
    expect(html).not.toContain("<b>0 / 21</b>");
  });
  it("échappe les noms, commentaires et pistes dans le document imprimable", () => {
    const x = input();
    x.athleteName = '<script>alert("x")</script>';
    x.coachNotes = '<img src=x onerror=alert(1)>';
    x.results.ideas = '<b>piste</b>';
    const html = buildAssessmentReportHTML(x);
    expect(html).not.toContain("<script>");
    expect(html).not.toContain("<img src=x");
    expect(html).toContain("&lt;script&gt;");
    expect(html).toContain("&lt;b&gt;piste&lt;/b&gt;");
  });
  it("conserve la métrique de HRV et les mesures telles quelles", () => {
    const r = { ...emptyResting(), hr: 58, hrvValue: 42, hrvMetric: "rmssd_ms" as const, systolic: 118, diastolic: 74 };
    expect(restingLines(r)).toContainEqual(["Variabilité cardiaque", "42 ms (RMSSD)"]);
    const html = buildAssessmentReportHTML({ ...input(), resting: r });
    expect(html).toContain("58 bpm");
    expect(html).toContain("118/74 mmHg");
    expect(html).toContain("sans interprétation médicale");
  });
});
