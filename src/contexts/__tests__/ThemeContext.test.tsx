import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { THEME_CONFIG, THEME_ORDER, ThemeProvider, useTheme } from "../ThemeContext";

function ThemeControls() {
  const { theme, setTheme, toggleTheme } = useTheme();
  return (
    <>
      <output>{theme}</output>
      {THEME_ORDER.map((key) => (
        <button key={key} onClick={() => setTheme(key)}>{THEME_CONFIG[key].label}</button>
      ))}
      <button onClick={toggleTheme}>Suivant</button>
    </>
  );
}

describe("Cockpit : thème optionnel et indépendant", () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = "";
  });

  afterEach(() => {
    cleanup();
    localStorage.clear();
    document.documentElement.className = "";
  });

  it("conserve Daylight par défaut et les quatre thèmes historiques", () => {
    render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    expect(screen.getByText("bevel")).toBeInTheDocument();
    expect(THEME_ORDER).toEqual(["bevel", "dark", "light", "emerald", "cockpit"]);
    expect(document.documentElement).toHaveClass("bevel");
  });

  it("active les classes sombres, mémorise le choix et restaure le thème après remontage", () => {
    const view = render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Cockpit" }));
    expect(document.documentElement).toHaveClass("dark", "cockpit");
    expect(document.documentElement).not.toHaveClass("bevel");
    expect(localStorage.getItem("theme")).toBe("cockpit");
    view.unmount();
    render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    expect(screen.getByText("cockpit")).toBeInTheDocument();
    expect(document.documentElement).toHaveClass("dark", "cockpit");
  });

  it("revient à chaque thème existant sans laisser la classe cockpit", () => {
    render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    for (const key of ["bevel", "dark", "light", "emerald"] as const) {
      fireEvent.click(screen.getByRole("button", { name: "Cockpit" }));
      fireEvent.click(screen.getByRole("button", { name: THEME_CONFIG[key].label }));
      expect(document.documentElement).toHaveClass(key);
      expect(document.documentElement).not.toHaveClass("cockpit");
      expect(localStorage.getItem("theme")).toBe(key);
    }
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    expect(document.documentElement).toHaveClass("cockpit");
    fireEvent.click(screen.getByRole("button", { name: "Suivant" }));
    expect(document.documentElement.className).toBe("bevel");
  });

  it("ne remplace pas un choix de thème existant", () => {
    localStorage.setItem("theme_default_version", "bevel-v2");
    localStorage.setItem("theme", "emerald");
    render(<ThemeProvider><ThemeControls /></ThemeProvider>);
    expect(document.documentElement).toHaveClass("dark", "emerald");
    expect(localStorage.getItem("theme")).toBe("emerald");
  });
});
