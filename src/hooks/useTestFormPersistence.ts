/**
 * useTestFormPersistence
 * ----------------------
 * Persiste les champs d'un formulaire de test diagnostic dans localStorage,
 * sous une clé unique par athlète. Restaure automatiquement les valeurs
 * au montage / changement d'athlète, sauvegarde à chaque modification.
 *
 * Utilisé par : TrackDayPage, BikeTrackDayPage, SwimPoolDayPage, TriTestDayPage.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

export type PersistField<T = unknown> = {
  value: T;
  set: (v: T) => void;
  /** Valeur par défaut utilisée par clear() (et initialement par useState). */
  default: T;
};

export function useTestFormPersistence<Fields extends Record<string, unknown>>(
  storageKey: string | null,
  fields: { [K in keyof Fields]: PersistField<Fields[K]> }
) {
  // L'état (et non une ref mutée dans l'effet) bloque l'écriture du rendu
  // précédent pendant le changement d'athlète. Les setters de restauration et
  // hydratedKey sont appliqués ensemble au prochain rendu.
  const [hydratedKey, setHydratedKey] = useState<string | null>(null);
  const ready = storageKey !== null && hydratedKey === storageKey;
  // Un import / une sauvegarde déjà lancés peuvent finir après un changement
  // d'athlète. L'appelant garde le jeton du rendu initial : il ne doit ni remplir
  // un autre formulaire, ni naviguer / afficher un résultat devenu hors contexte.
  const scope = useMemo(() => Symbol(storageKey ?? "none"), [storageKey]);
  const activeScope = useRef<symbol | null>(null);
  useLayoutEffect(() => {
    activeScope.current = scope;
    return () => { if (activeScope.current === scope) activeScope.current = null; };
  }, [scope]);
  const isCurrentScope = () => ready && activeScope.current === scope;


  // 1) Restaurer uniquement le brouillon de l'athlète courant. Un champ
  // manquant, un brouillon absent ou illisible revient à sa valeur par défaut.
  useEffect(() => {
    let data: Record<string, unknown> = {};
    if (storageKey) {
      try {
        const raw = localStorage.getItem(storageKey);
        const parsed: unknown = raw ? JSON.parse(raw) : null;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed))
          data = parsed as Record<string, unknown>;
      } catch {
        /* Brouillon illisible : ne pas reprendre les champs de l'athlète précédent. */
      }
    }
    for (const k of Object.keys(fields) as (keyof Fields & string)[]) {
      const fallback = fields[k].default;
      const value = data[k];
      const compatible = Array.isArray(fallback)
        ? Array.isArray(value) && value.every(item => typeof item === "string")
        : typeof value === typeof fallback && value !== null;
      fields[k].set(Object.prototype.hasOwnProperty.call(data,k) && compatible ? value as Fields[typeof k] : fallback);
    }
    setHydratedKey(storageKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [storageKey]);

  // 2) Le rendu qui a demandé une autre clé n'est pas encore hydraté.
  const snapshot: Record<string, unknown> = {};
  for (const k of Object.keys(fields) as (keyof Fields & string)[]) snapshot[k] = fields[k].value;
  const serialized = JSON.stringify(snapshot);

  useEffect(() => {
    if (!storageKey || !ready) return;
    try {
      localStorage.setItem(storageKey, serialized);
    } catch {
      /* ignore */
    }
  }, [storageKey, ready, serialized]);

  /** Vide le localStorage pour cette clé et remet tous les champs à leur défaut. */
  const clear = () => {
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
    }
    for (const k of Object.keys(fields) as (keyof Fields & string)[]) {
      fields[k].set(fields[k].default);
    }
  };

  /** Vide uniquement le localStorage sans toucher au state (après création snapshot). */
  const clearStorageOnly = () => {
    if (storageKey) {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        /* ignore */
      }
    }
  };

  return { clear, clearStorageOnly, ready, isCurrentScope };
}
