import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { ContextType } from "react";
import { AuthContext } from "@/contexts/AuthContext";
import { BetaCoachGate, CoachVersionSwitch, VersionModeProvider, useVersionMode } from "@/components/beta/VersionSwitch";
import { readBetaFlag } from "@/lib/beta/versionMode";

const roles = vi.hoisted(() => ({ read: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ select: () => ({ eq: (_: string, id: string) => ({ maybeSingle: () => roles.read(id) }) }) }) } }));
const auth = (id: string | null, loading = false) => ({ user: id ? { id } : null, loading } as ContextType<typeof AuthContext>);
const renders: { id: string | null; coach: boolean; beta: boolean }[] = [];
function Probe({ id }: { id: string | null }) {
  const v = useVersionMode();
  renders.push({ id, coach: v.coach, beta: v.beta });
  return <><CoachVersionSwitch /><button onClick={() => v.setBeta(true)}>activation directe</button><span data-testid="state">{v.coach ? "coach" : "non-coach"}/{v.beta ? "beta" : "stable"}</span><BetaCoachGate><span>contenu privé bêta</span></BetaCoachGate></>;
}
const scene = (id: string | null, loading = false) => <AuthContext.Provider value={auth(id, loading)}><VersionModeProvider><Probe id={id} /></VersionModeProvider></AuthContext.Provider>;
afterEach(() => { cleanup(); sessionStorage.clear(); renders.length = 0; roles.read.mockReset(); });

describe("bascule et rôle vérifié (aucun service réel)", () => {
  it("stable au départ, beta pour coach, retour immédiat et aucun rendu beta du compte suivant", async () => {
    let nextRole: (value: unknown) => void = () => {};
    roles.read.mockImplementation((id: string) => id === "a" ? Promise.resolve({ data: { role: "STAFF_COACH" }, error: null }) : new Promise(resolve => { nextRole = resolve; }));
    const view = render(scene("a"));
    await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent(/^coach\/stable$/));
    act(() => screen.getByRole("button", { name: "Bêta" }).click());
    expect(screen.getByTestId("state")).toHaveTextContent(/^coach\/beta$/);
    act(() => screen.getByRole("button", { name: "TFCL 2.1" }).click());
    expect(screen.getByTestId("state")).toHaveTextContent(/^coach\/stable$/);
    act(() => screen.getByRole("button", { name: "Bêta" }).click());
    view.rerender(scene("b"));
    expect(renders.filter(r => r.id === "b").every(r => !r.coach && !r.beta)).toBe(true);
    expect(screen.queryByText("contenu privé bêta")).toBeNull();
    expect(readBetaFlag()).toBe(false);
    act(() => screen.getByText("activation directe").click());
    expect(readBetaFlag()).toBe(false);
    await act(async () => nextRole({ data: { role: "ATHLETE" }, error: null }));
    expect(screen.queryByTestId("version-switch")).toBeNull();
    expect(screen.getByTestId("state")).toHaveTextContent(/^non-coach\/stable$/);
  });
  it("le logout efface le choix; erreur de vérification ferme l'accès", async () => {
    roles.read.mockResolvedValueOnce({ data: { role: "STAFF_COACH" }, error: null }).mockRejectedValueOnce(new Error("simulation"));
    const view = render(scene("a"));
    await waitFor(() => expect(screen.getByTestId("state")).toHaveTextContent(/^coach\/stable$/));
    act(() => screen.getByRole("button", { name: "Bêta" }).click());
    view.rerender(scene(null));
    expect(readBetaFlag()).toBe(false);
    expect(screen.queryByText("contenu privé bêta")).toBeNull();
    view.rerender(scene("b"));
    await waitFor(() => expect(roles.read).toHaveBeenCalledWith("b"));
    expect(screen.queryByText("contenu privé bêta")).toBeNull();
    expect(screen.getByTestId("state")).toHaveTextContent(/^non-coach\/stable$/);
  });
});
