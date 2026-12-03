import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { DashboardFactorStates } from "../DashboardFactorStates";
import type { CoachingCompassInput, RadarAxis, TFCLCoachingCompassResult } from "@/lib/coachingCompass/types";

afterEach(cleanup);
const axis = (key: string, value: number | null, target: number | null, unit: string, source = "snapshot"): RadarAxis =>
  ({ key, label: key, shortLabel: key, value, target, score: 0, unit, source, icon: "", color: "" });

function show(objectif: string, ambition: string, compass: unknown) {
  const input = { objectif, ambition } as CoachingCompassInput;
  render(<DashboardFactorStates input={input} compass={compass as TFCLCoachingCompassResult} />);
}
const triathlon = {
  presentation: {
    sport: "triathlon",
    disciplineAxes: {
      bike: [axis("vo2max", 52, 62, "ml/kg/min"), axis("ftpkg", 3.1, 4, "W/kg"), axis("tte", 41, 50, "min", "observed")],
      run: [axis("vo2max", 52, 52, "ml/kg/min"), axis("vma", 14.2, null, "km/h")],
    },
  },
};

describe("État des facteurs face aux repères", () => {
  it("nomme l'objectif et l'ambition, et sépare les disciplines", () => {
    show("IM", "competitor", triathlon);
    const section = screen.getByRole("region", { name: "État des facteurs face aux repères" });
    expect(section).toHaveTextContent("ambition Compétiteur");
    expect(within(section).getByRole("heading", { name: "Vélo" })).toBeVisible();
    expect(within(section).getByRole("heading", { name: "Course à pied" })).toBeVisible();
  });

  it("compare au repère TFCL du moteur, comme le radar, et rappelle l'idéal des études", () => {
    show("IM", "competitor", triathlon);
    const items = Array.from(document.querySelectorAll("ul > li"));
    const byLabel = (label: string, sport: "Vélo" | "Course") => {
      const group = screen.getByRole("heading", { name: sport === "Vélo" ? "Vélo" : "Course à pied" }).parentElement!;
      return Array.from(group.querySelectorAll("ul > li")).find(li => li.textContent?.includes(label))!;
    };
    expect(items.length).toBeGreaterThanOrEqual(5);
    // Cible du moteur présente : c'est elle le repère (décision du coach, 03/12/2026).
    const bikeVo2 = byLabel("VO₂max", "Vélo");
    expect(bikeVo2).toHaveTextContent("Sous la zone");
    expect(bikeVo2).toHaveTextContent("Repère TFCL 62 ml/kg/min");
    expect(bikeVo2).toHaveTextContent("Pour comparaison, idéal des études : 48,7–53,7 ml/kg/min");
    const bikeFtp = byLabel("Seuil / poids", "Vélo");
    expect(bikeFtp).toHaveTextContent("Sous la zone");
    expect(bikeFtp).toHaveTextContent("Repère TFCL 4 W/kg");
    expect(byLabel("VO₂max", "Course")).toHaveTextContent("Dans la zone");
    // Sans cible du moteur, l'idéal des études sert de repère (triathlètes compétitifs mesurés).
    const vma = byLabel("VMA", "Course");
    expect(vma).toHaveTextContent("Sous la zone");
    expect(vma).toHaveTextContent("Idéal 15,9–17,5 km/h");
    expect(vma).toHaveTextContent("Mesuré");
  });

  it("garde le repère de coaching, étiqueté, quand aucune cohorte ne couvre le facteur", () => {
    show("IM", "competitor", triathlon);
    const bike = screen.getByRole("heading", { name: "Vélo" }).parentElement!;
    const tte = Array.from(bike.querySelectorAll("ul > li")).find(li => li.textContent?.includes("TTE"))!;
    expect(tte).toHaveTextContent("Repère TFCL");
  });

  it("explique d'où vient la valeur et cite des sources PMC", () => {
    show("IM", "competitor", triathlon);
    const links = Array.from(document.querySelectorAll("a")).map(a => a.getAttribute("href"));
    expect(links.some(h => h?.startsWith("https://pmc.ncbi.nlm.nih.gov/articles/PMC"))).toBe(true);
    expect(screen.getAllByText("D’où vient cette valeur").length).toBeGreaterThan(0);
  });

  it("n'invente rien pour un facteur sans valeur : « À mesurer », repère tout de même affiché", () => {
    show("Marathon", "age_group", { presentation: { sport: "run", axes: [axis("vo2max", null, 50, "ml/kg/min"), axis("vma", 15, null, "km/h")] } });
    const vo2 = Array.from(document.querySelectorAll("ul > li")).find(li => li.textContent?.includes("VO₂max"))!;
    expect(vo2).toHaveTextContent("À mesurer");
    expect(vo2).toHaveTextContent("non renseigné");
    expect(vo2).toHaveTextContent("Repère TFCL 50");
    expect(vo2).toHaveTextContent("Pour comparaison, idéal des études");
  });

  it("compare l'exigence du chrono visé à ce que soutiennent les élites sur la distance", () => {
    const compass = { presentation: { sport: "run", axes: [axis("vma", 16, null, "km/h")] } };
    const input = { objectif: "Marathon", ambition: "competitor", performanceGoal: { minutes: 180 } } as unknown as CoachingCompassInput;
    render(<DashboardFactorStates input={input} compass={compass as unknown as TFCLCoachingCompassResult} />);
    const demand = Array.from(document.querySelectorAll("ul > li")).find(li => li.textContent?.includes("Exigence du chrono visé"));
    // 42,195 km en 3 h = 14,06 km/h, soit 87,9 % d'une VMA de 16 : au-dessus des 80–84 % des élites.
    expect(demand).toBeDefined();
    expect(demand).toHaveTextContent("87,9");
    expect(demand).toHaveTextContent("Plus que les élites");
    expect(demand).toHaveTextContent("80–84");
  });

  it("l'exigence suit la distance : le même chrono relatif est lu contre 85–89 % sur 10 km", () => {
    const compass = { presentation: { sport: "run", axes: [axis("vma", 20, null, "km/h")] } };
    const input = { objectif: "10K", ambition: "competitor", performanceGoal: { minutes: 40 } } as unknown as CoachingCompassInput;
    render(<DashboardFactorStates input={input} compass={compass as unknown as TFCLCoachingCompassResult} />);
    const demand = Array.from(document.querySelectorAll("ul > li")).find(li => li.textContent?.includes("Exigence du chrono visé"));
    // 10 km en 40 min = 15 km/h, soit 75 % d'une VMA de 20 : sous la fourchette 85–89 %.
    expect(demand).toHaveTextContent("75");
    expect(demand).toHaveTextContent("Marge");
    expect(demand).toHaveTextContent("85–89");
  });

  it("sans chrono visé ou sans VMA, pas d'exigence affichée", () => {
    show("Marathon", "competitor", { presentation: { sport: "run", axes: [axis("vma", 16, null, "km/h")] } });
    expect(document.body.textContent).not.toContain("Exigence du chrono visé");
  });

  it("n'affiche rien sans profil (pas de bloc vide)", () => {
    const input = { objectif: "Marathon", ambition: "competitor" } as CoachingCompassInput;
    const { container } = render(<DashboardFactorStates input={input} compass={{ presentation: undefined } as unknown as TFCLCoachingCompassResult} />);
    expect(container).toBeEmptyDOMElement();
  });
});
