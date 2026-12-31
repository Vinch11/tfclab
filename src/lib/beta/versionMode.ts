/**
 * Version d'affichage (TFCL 2.1 / Bêta) : état de présentation de l'onglet, rien d'autre.
 * Seule la valeur "beta" est gardée, dans le stockage de session du navigateur : aucun identifiant,
 * aucun athlète, aucun bilan, rien d'envoyé. Onglet fermé ou valeur absente = TFCL 2.1.
 */
const KEY = "tfcl.versionMode";
const listeners = new Set<() => void>();

export function readBetaFlag(): boolean {
  try { return sessionStorage.getItem(KEY) === "beta"; } catch { return false; }
}

export function writeBetaFlag(on: boolean): void {
  try { if (on) sessionStorage.setItem(KEY, "beta"); else sessionStorage.removeItem(KEY); } catch { /* stockage indisponible : on reste en TFCL 2.1 */ }
  listeners.forEach((l) => l());
}

export function subscribeBetaFlag(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
