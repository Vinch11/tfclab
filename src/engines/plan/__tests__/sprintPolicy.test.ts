import { describe, expect, it } from "vitest";
import { resolveSprintPolicy } from "@/engines/plan/planConfigBuilder";

const vlamaxLimiting = [{ metric: "VLamax", status: "limiting" }];

describe("resolveSprintPolicy (source unique moteur IA + Brief IA)", () => {
  it("interdit les sprints en longue distance quand la VLamax est limitante et trop haute", () => {
    expect(resolveSprintPolicy(vlamaxLimiting, "Ironman", "performance", 0.9).policy).toBe("ban");
  });
  it("n'interdit rien pour une ambition Finisher", () => {
    expect(resolveSprintPolicy(vlamaxLimiting, "Ironman", "finisher", 0.9).policy).toBe("none");
  });
  it("garde-fou Lorang : VLamax dans la fourchette acceptable, pas d'interdiction", () => {
    const r = resolveSprintPolicy(vlamaxLimiting, "Marathon", "performance", 0.05);
    expect(r).toEqual({ policy: "none", guardrail: true });
  });
  it("autorise les sprints pour un objectif court", () => {
    expect(resolveSprintPolicy([], "10km", "performance", null).policy).toBe("allowed");
  });
});
