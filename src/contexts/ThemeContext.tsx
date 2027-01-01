import { createContext, useContext, useEffect, useState, ReactNode } from "react";

import {applyThemeClass,readThemePreference,THEME_ORDER,type Theme} from "@/lib/themePreference";
export {THEME_ORDER};
export type {Theme};

export const THEME_CONFIG: Record<Theme, { label: string; icon: string; description: string }> = {
  bevel: {
    label: "Daylight",
    icon: "🌤️",
    description: "Blanc chaud, cartes flottantes, accents pastel (mint / ambre / périwinkle)",
  },
  dark: {
    label: "Sombre",
    icon: "🌙",
    description: "Fond noir, reposant pour les yeux",
  },
  light: {
    label: "Clair",
    icon: "☀️",
    description: "Fond clair, professionnel",
  },
  cockpit: {
    label: "Cockpit",
    icon: "◈",
    description: "Cockpit de performance : instruments physiologiques, Compass et données sur une grille graphite",
  },
  emerald: {
    label: "Athletic",
    icon: "⚡",
    description: "Style éditorial athlétique : noir profond, Volt & orange signature",
  },

};

interface ThemeContextType {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  themeConfig: typeof THEME_CONFIG;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<Theme>(readThemePreference);
  useEffect(() => {
    applyThemeClass(theme);
    try { localStorage.setItem("theme", theme); } catch { /* Storage blocked. */ }
  }, [theme]);

  const setTheme = (newTheme: Theme) => setThemeState(newTheme);

  const toggleTheme = () => {
    const idx = THEME_ORDER.indexOf(theme);
    const next = THEME_ORDER[(idx + 1) % THEME_ORDER.length];
    setThemeState(next);
  };

  return (
    <ThemeContext.Provider value={{ theme, setTheme, toggleTheme, themeConfig: THEME_CONFIG }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
