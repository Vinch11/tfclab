// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import NolioPlanPage from "@/pages/NolioPlanPage";
import type { TemplateContent } from "@/lib/nolioPlan/templateToPlan";

const mocks = vi.hoisted(() => ({
  beta: false,
  currentAthlete: { id: "fixture" },
  athletes: [{ id: "fixture", name: "Athlète fictif", goal: null, refs: {
    externalPlan: { template: "pfr_fixture", startDate: "2027-01-04", name: "Modèle enregistré" }, keep: "intact",
  } }],
  update: vi.fn(),
  read: vi.fn(),
  call: vi.fn(),
}));
vi.mock("@/components/beta/VersionSwitch", () => ({ useVersionMode: () => ({ beta: mocks.beta }) }));
vi.mock("@/contexts/AthleteContext", () => ({ useAthletes: () => ({ currentAthlete: mocks.currentAthlete }) }));
vi.mock("@/hooks/useCloudData", () => ({ useCloudData: () => ({ athletes: mocks.athletes, snapshots: [], tests: [], checkins: [], updateAthlete: mocks.update }) }));
vi.mock("@/hooks/useAthleteRaceGoals", () => ({ useAthleteRaceGoals: () => ({ raceGoals: [] }) }));
vi.mock("@/hooks/useAppLogo", () => ({ useAppLogo: () => ({ logoUrl: "" }) }));
vi.mock("@/lib/imageToBase64", () => ({ imageToBase64: async () => "" }));
vi.mock("@/components/SidebarLayout", () => ({ SidebarLayout: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@/components/CoachSheet", () => ({ CoachSheetButton: () => null }));
vi.mock("@/components/nolioPlan/NolioPlanOverview", () => ({ NolioPlanOverview: () => null }));
vi.mock("@/lib/nolioPlan/planOverview", () => ({ overviewRefsFor: () => ({ refs: {}, note: "" }), buildPlanOverview: () => null }));
vi.mock("@/lib/nolioPlan/planBoard", () => ({ renderPlanBoardPrintHTML: () => "" }));
vi.mock("@/lib/aiPlanPDFExport", () => ({ exportAIPlanToPDF: vi.fn() }));
vi.mock("@/lib/aiBrief/briefLimiters", () => ({ briefLimiters: () => ({ limiters: [] }) }));
vi.mock("@/types/ambitionLevel", () => ({ getAthleteAmbition: () => null }));
vi.mock("@/lib/aiBrief/aiBrief", () => ({ pickMainRace: () => null, readAiBriefOverrides: () => ({ nolio: { athlete: "usr_fixture" } }) }));
vi.mock("@/lib/nolioPlan/readPlanTemplate", () => ({
  nolioPlanCall: mocks.call, readPlanTemplate: mocks.read,
  listPlanTemplates: async () => [{ id: "pfr_fixture", name: "Modèle enregistré", description: "", nbWeeks: 1, hourPerWeek: null, updatedAt: null }],
}));

const template: TemplateContent = {
  id: "pfr_fixture", name: "Modèle enregistré", description: "", nbWeeks: 1, cycles: [], notes: [],
  sessions: [{ week: 1, day: 1, kind: "training", name: "Natation fixture", sport: "swim", sportName: "Natation", description: "", durationSec: 1800, distanceKm: null, rpe: 3, goalType: null,
    parts: [{ sec: 1800, m: 0, metric: "VITESSECRITIQUENATATION", lo: 90, hi: 95, rest: false }] }],
};
const response = { template, stepsMissing: 0, rateLimited: false };

const scene = () => <MemoryRouter><NolioPlanPage /></MemoryRouter>;
const dateInput = (container: HTMLElement) => container.querySelector<HTMLInputElement>('input[type="date"]')!;
const setup = (beta: boolean) => {
  mocks.beta = beta;
  mocks.read.mockResolvedValue(response);
  mocks.update.mockResolvedValue(true);
  mocks.call.mockResolvedValue({ targets: [{ key: "VITESSECRITIQUENATATION", status: "set", value: 80, unit: "min/100m", date: "2026-12-09" }] });
};
afterEach(() => { cleanup(); vi.clearAllMocks(); localStorage.clear(); mocks.beta = false; });

describe("Page réelle du plan Nolio : aperçu Bêta sans écriture partagée", () => {
  it("affiche le modèle lié et l'unité CSS discordante, prévisualise une autre date sans sauvegarder", async () => {
    setup(true);
    const view = render(scene());
    await screen.findByText("Natation fixture");
    await screen.findByText(/1:20 \/100 m \(lecture en secondes à confirmer/);
    expect(screen.getByText("Modèle enregistré :")).toBeTruthy();
    fireEvent.change(dateInput(view.container), { target: { value: "2027-01-11" } });
    await act(async () => { fireEvent.click(screen.getByRole("button", { name: "Prévisualiser le plan" })); });
    expect(dateInput(view.container).value).toBe("2027-01-11");
    expect(mocks.update).not.toHaveBeenCalled();
    expect(mocks.athletes[0].refs.externalPlan.startDate).toBe("2027-01-04");

    // Bascule : aucun choix temporaire transmis à Stable, même dans la même route.
    mocks.beta = false;
    view.rerender(scene());
    await screen.findByText("Natation fixture");
    await screen.findByText(/80 min\/100m/);
    expect(dateInput(view.container).value).toBe("2027-01-04");
    expect(screen.queryByText("Modèle enregistré :")).toBeNull();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it("conserve l'action Stable d'origine, et la Bêta n'écrit pas à l'ouverture", async () => {
    setup(false);
    const view = render(scene());
    await screen.findByText("Natation fixture");
    expect(mocks.update).not.toHaveBeenCalled();
    fireEvent.change(dateInput(view.container), { target: { value: "2027-01-18" } });
    fireEvent.click(screen.getByRole("button", { name: "Afficher le plan" }));
    await waitFor(() => expect(mocks.update).toHaveBeenCalledTimes(1));
    expect(mocks.update).toHaveBeenCalledWith("fixture", { refs: { externalPlan: { template: "pfr_fixture", startDate: "2027-01-18", name: "Modèle enregistré" }, keep: "intact" } });
  });
});
