import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import AthleteEditPage from "../AthleteEditPage";

const { select } = vi.hoisted(() => ({ select: vi.fn() }));
vi.mock("@/contexts/AthleteContext", () => ({
  useAthletes: () => ({
    athletes: [{ id: "demo", nom: "Athlète fictif", sexe: "F", objectif: "IM", refs: {} }],
    currentAthlete: { id: "different", nom: "Autre athlète" },
    setSelectedAthleteId: select,
  }),
}));
vi.mock("@/components/AppLayout", () => ({ AppLayout: ({ children }: { children: ReactNode }) => <>{children}</> }));
vi.mock("@/hooks/useAthleteRaceGoals", () => ({ useAthleteRaceGoals: () => ({ updateAthleteGoal: vi.fn() }) }));
vi.mock("@/components/QuickRaceTimeCard", () => ({ QuickRaceTimeCard: () => null }));
vi.mock("@/components/ProfileChoiceDialog", () => ({ ProfileChoiceDialog: () => null }));

function Destination() {
  const { search } = useLocation();
  return <p>{search}</p>;
}
function openProfile(id: string) {
  render(<MemoryRouter initialEntries={["/athlete/" + id]}>
    <Routes>
      <Route path="/athlete/:id" element={<AthleteEditPage />} />
      <Route path="/" element={<Destination />} />
    </Routes>
  </MemoryRouter>);
}
afterEach(() => { cleanup(); select.mockClear(); });

describe("Accès Nolio depuis l'autre fiche athlète", () => {
  it("sélectionne l'athlète de la fiche et ouvre l'assistant dans le tableau de bord", () => {
    openProfile("demo");
    fireEvent.click(screen.getByRole("link", { name: "Profil de départ Nolio / Garmin" }));
    expect(select).toHaveBeenCalledWith("demo");
    expect(screen.getByText("?vue=bilans&fiche=terrain")).toBeVisible();
  });
  it("n'affiche pas de lien pour un autre athlète si l'identité de la fiche est inconnue", () => {
    openProfile("inconnu");
    expect(screen.queryByRole("link", { name: "Profil de départ Nolio / Garmin" })).toBeNull();
  });
});
