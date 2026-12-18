import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
const { profile } = vi.hoisted(() => ({ profile: { role: "ATHLETE_LOISIR" } }));
vi.mock("@/hooks/useProfile", () => ({ useProfile: () => ({ profile, loading: false, error: null }) }));
import { FunctionalCoachGate } from "../FunctionalCoachGate";
describe("Bilan fonctionnel — accès coach", () => {
  it("refuse l'accès à un compte athlète", () => {
    profile.role = "ATHLETE_LOISIR";
    render(<FunctionalCoachGate><p>Saisie du bilan</p></FunctionalCoachGate>);
    expect(screen.queryByText("Saisie du bilan")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("réservé aux comptes coach");
  });
  it("affiche le module au compte coach autorisé", () => {
    profile.role = "STAFF_COACH";
    render(<FunctionalCoachGate><p>Saisie du bilan</p></FunctionalCoachGate>);
    expect(screen.getByText("Saisie du bilan")).toBeVisible();
  });
});
