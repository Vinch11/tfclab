import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ScoreButtons, ClearingButtons } from "../ScoreControls";

describe("Cotation pendant la passation", () => {
  it("enregistre le zéro explicite de douleur et permet d'effacer le score", () => {
    const onChange = vi.fn();
    const { rerender } = render(<ScoreButtons label="Squat profond" value={null} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Squat profond : score 0" }));
    expect(onChange).toHaveBeenLastCalledWith(0);
    rerender(<ScoreButtons label="Squat profond" value={0} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Squat profond : score 0" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
  it("distingue un clearing non fait, indolore et douloureux", () => {
    const onChange = vi.fn();
    const { rerender } = render(<ClearingButtons label="Dégagement" value={null} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Dégagement : indolore" }));
    expect(onChange).toHaveBeenLastCalledWith(false);
    fireEvent.click(screen.getByRole("button", { name: "Dégagement : douleur" }));
    expect(onChange).toHaveBeenLastCalledWith(true);
    rerender(<ClearingButtons label="Dégagement" value={false} onChange={onChange} />);
    fireEvent.click(screen.getByRole("button", { name: "Dégagement : indolore" }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});
