import { it, expect, vi } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { CoachReviewChecklist } from "../plan/CoachReviewChecklist";

const plan = {
  weeks: [
    { weekNumber: 9, sessions: [
      { dayIndex: 1, dayName: "Mardi", sport: "run", title: "Allure semi", durationMin: 70, isRest: false, details: "Main: 4x8 min à allure semi Z4b" },
      { dayIndex: 2, dayName: "Mercredi", sport: "run", title: "Seuil", durationMin: 65, isRest: false, details: "Main: 5x6min au seuil Z4a" },
    ] },
  ],
};

it("liste chaque point avec sa semaine et ouvre la semaine au clic", () => {
  const onOpenWeek = vi.fn();
  render(<CoachReviewChecklist plan={plan} objective="Semi-marathon" onOpenWeek={onOpenWeek} />);
  expect(screen.getByText(/Revue coach : 1 point à vérifier/)).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: /mardi et mercredi/ }));
  expect(onOpenWeek).toHaveBeenCalledWith(9);
});

it("plan sans point à revoir : confirmation explicite", () => {
  render(<CoachReviewChecklist plan={{ weeks: [{ weekNumber: 1, sessions: [] }] }} objective="10K" />);
  expect(screen.getByText(/aucun point de structure à revoir/)).toBeTruthy();
});
