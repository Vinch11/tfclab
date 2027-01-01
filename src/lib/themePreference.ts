/** Shared first-paint and React theme preference. No data or version-mode changes. */
export type Theme = "dark" | "light" | "emerald" | "bevel" | "cockpit";
export const THEME_ORDER:Theme[]=["bevel","dark","light","emerald","cockpit"];
/** Bump this when a new default theme must be re-applied to existing users. */
const THEME_DEFAULT_VERSION="bevel-v2";

export function readThemePreference():Theme{
  if(typeof window==="undefined")return "bevel";
  try{
    // Same one-time default migration as the previous ThemeProvider.
    if(localStorage.getItem("theme_default_version")!==THEME_DEFAULT_VERSION){
      localStorage.setItem("theme_default_version",THEME_DEFAULT_VERSION);
      localStorage.setItem("theme","bevel");
      return "bevel";
    }
    const stored=localStorage.getItem("theme") as Theme|null;
    if(stored&&THEME_ORDER.includes(stored))return stored;
  }catch{/* Storage blocked: keep the normal default. */}
  return "bevel";
}
export function applyThemeClass(theme:Theme){
  const root=document.documentElement;
  THEME_ORDER.forEach(t=>root.classList.remove(t));
  if(theme==="emerald"||theme==="cockpit")root.classList.add("dark",theme);
  else root.classList.add(theme);
}
export function bootstrapTheme(){
  applyThemeClass(readThemePreference());
}
