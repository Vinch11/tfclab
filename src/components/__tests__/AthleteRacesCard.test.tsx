import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";

const hook = {
  raceGoals: [
    { id: "g1", athlete_id: "a1", coach_id: "c", race_type: "Marathon", race_name: "Valence", race_date: "2027-02-28", race_format: "continuous", plan_start_date: null, created_at: "", updated_at: "" },
    { id: "g2", athlete_id: "a1", coach_id: "c", race_type: "IM", race_name: "Sables", race_date: "2027-06-27", race_format: "continuous", plan_start_date: null, created_at: "", updated_at: "" },
    { id: "g0", athlete_id: "a1", coach_id: "c", race_type: "703", race_name: "Ancienne", race_date: "2026-06-01", race_format: "continuous", plan_start_date: null, created_at: "", updated_at: "" },
  ],
  addRaceGoal: vi.fn(async () => ({ id: "n" })), updateRaceGoal: vi.fn(async () => true), deleteRaceGoal: vi.fn(async () => true),
  updateAthleteGoal: vi.fn(async () => true), saving: false,
};
vi.mock("@/hooks/useAthleteRaceGoals", () => ({ useAthleteRaceGoals: () => hook }));

import { AthleteRacesCard } from "../AthleteRacesCard";

describe("Courses et objectifs (fiche athlète)", () => {
  beforeEach(() => { vi.clearAllMocks(); });
  afterEach(cleanup);

  it("le résumé replié nomme les courses à venir, sans les passées", () => {
    render(<AthleteRacesCard athleteId="a1" currentGoal="IM" today="2026-12-04" />);
    const card = screen.getByRole("group", { name: "Courses et objectifs" });
    expect(card).toHaveTextContent("Valence · Marathon");
    expect(card).toHaveTextContent("Sables · Ironman");
    expect(card.querySelector("summary")).not.toHaveTextContent("Ancienne");
  });

  it("renommer Valence en Séville sans supprimer la course", async () => {
    render(<AthleteRacesCard athleteId="a1" currentGoal="IM" today="2026-12-04" />);
    fireEvent.click(screen.getByRole("button", { name: /Modifier Valence/ }));
    fireEvent.change(screen.getByDisplayValue("Valence"), { target: { value: "Séville" } });
    fireEvent.click(screen.getByRole("button", { name: "Enregistrer" }));
    await waitFor(() => expect(hook.updateRaceGoal).toHaveBeenCalledWith("g1", { race_name: "Séville", race_type: "Marathon", race_date: "2027-02-28", race_format: "continuous" }));
    expect(hook.deleteRaceGoal).not.toHaveBeenCalled();
  });

  it("ajouter une course intermédiaire ne change pas l'objectif principal", async () => {
    render(<AthleteRacesCard athleteId="a1" currentGoal="IM" today="2026-12-04" />);
    fireEvent.click(screen.getByRole("button", { name: /Ajouter une course/ }));
    fireEvent.change(screen.getByPlaceholderText("ex. Séville"), { target: { value: "Bruxelles" } });
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "Semi" } });
    fireEvent.change(document.querySelector('input[type="date"]')!, { target: { value: "2027-04-10" } });
    fireEvent.click(screen.getByRole("button", { name: "Ajouter" }));
    await waitFor(() => expect(hook.addRaceGoal).toHaveBeenCalled());
    expect(hook.updateAthleteGoal).not.toHaveBeenCalled();
  });

  it("supprimer demande une confirmation", async () => {
    render(<AthleteRacesCard athleteId="a1" currentGoal="IM" today="2026-12-04" />);
    fireEvent.click(screen.getByRole("button", { name: /Supprimer Sables/ }));
    expect(hook.deleteRaceGoal).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Supprimer" }));
    await waitFor(() => expect(hook.deleteRaceGoal).toHaveBeenCalledWith("g2"));
  });
});
