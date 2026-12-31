import { createContext, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FlaskConical } from "lucide-react";
import { cn } from "@/lib/utils";
import { useIsStaffCoach } from "@/hooks/useIsStaffCoach";
import { AuthContext } from "@/contexts/AuthContext";
import { readBetaFlag, subscribeBetaFlag, writeBetaFlag } from "@/lib/beta/versionMode";

import type { TestingDaySelection } from "@/lib/beta/testingDayPair";

export const BETA_ROUTE = "/beta";

interface VersionMode { coach: boolean; beta: boolean; setBeta: (on: boolean) => void;
  testingDaySelection:TestingDaySelection|null; setTestingDaySelection:(selection:TestingDaySelection|null)=>void }
const VersionModeContext = createContext<VersionMode>({ coach: false, beta: false, setBeta: () => {}, testingDaySelection:null, setTestingDaySelection:()=>{} });

/**
 * Version d'affichage partagée par tous les écrans. Elle ne touche ni la navigation, ni l'athlète
 * sélectionné, ni les droits : la bêta n'est active que pour un compte coach autorisé.
 */
export function VersionModeProvider({ children }: { children: ReactNode }) {
  const coach = useIsStaffCoach();
  const auth = useContext(AuthContext);
  const userId = auth?.user?.id ?? null;
  const loading = auth?.loading ?? true;
  // Explicit coach choice, memory-only, scoped to the verified account.
  const [pair,setPair] = useState<{accountId:string; selection:TestingDaySelection}|null>(null);
  const previousAccount = useRef<string | null | undefined>(undefined);
  const stored = useSyncExternalStore(subscribeBetaFlag, readBetaFlag, () => false);
  // Refresh within the same tab/session keeps the choice. Logout or another account
  // invalidates it. The ID is only kept in memory, never written to session storage.
  useEffect(() => {
    if (loading) return;
    if (userId == null || (previousAccount.current !== undefined && previousAccount.current !== userId)) { writeBetaFlag(false); setPair(null); }
    previousAccount.current = userId;
  }, [loading, userId]);
  const beta=coach&&!loading&&stored;
  useEffect(()=>{if(!beta)setPair(null)},[beta]);
  const value = useMemo(() => ({
    coach,beta,
    setBeta: (on:boolean)=>{if(coach||!on)writeBetaFlag(on);if(!on)setPair(null);},
    testingDaySelection:beta&&pair&&pair.accountId===userId?pair.selection:null,
    setTestingDaySelection:(selection:TestingDaySelection|null)=>{
      if(!selection)setPair(null);else if(beta&&userId)setPair({accountId:userId,selection});
    },
  }),[coach,beta,userId,pair]);
  return <VersionModeContext.Provider value={value}>{children}</VersionModeContext.Provider>;
}

export const useVersionMode = () => useContext(VersionModeContext);

/** Read-only gate for the beta route: verified current server role only; never creates a profile. */
export function BetaCoachGate({ children }: { children: ReactNode }) {
  const { coach } = useVersionMode();
  return coach ? <>{children}</> : <main role="alert" className="p-6 text-sm text-muted-foreground">Accès bêta réservé aux coachs autorisés.</main>;
}

/** Discreet segmented selector « TFCL 2.1 | Bêta » : switches the reading in place, on the same screen. */
export function VersionSwitch({ className }: { className?: string }) {
  const { beta, setBeta } = useVersionMode();
  const item = (active: boolean) => cn(
    "min-h-[36px] flex-1 whitespace-nowrap rounded-full px-2 sm:px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
  );
  return (
    <div role="group" aria-label="Version de l'application" data-testid="version-switch"
      className={cn("inline-flex items-center rounded-full bg-muted p-0.5", className)}>
      <button type="button" aria-pressed={!beta} onClick={() => setBeta(false)} className={item(!beta)}>TFCL 2.1</button>
      <button type="button" aria-pressed={beta} onClick={() => setBeta(true)} className={cn(item(beta), beta && "bg-primary/15 text-primary ring-1 ring-inset ring-primary/40")}>Bêta</button>
    </div>
  );
}

/** Navigation entry: rendered only for an authorised coach account. */
export function CoachVersionSwitch({ className }: { className?: string }) {
  const { coach } = useVersionMode();
  if (!coach) return null;
  return <VersionSwitch className={className} />;
}

/** Header marker shown on every screen while the beta reading is on, with an explicit way back. */
export function BetaBadge({ className }: { className?: string }) {
  const { beta, setBeta } = useVersionMode();
  if (!beta) return null;
  return (
    <div data-testid="beta-badge" className={cn("flex min-w-0 items-center gap-1.5", className)}>
      <span className="inline-flex items-center gap-1 rounded-full border border-dashed border-primary/60 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-primary sm:text-xs">
        <FlaskConical className="h-3 w-3" aria-hidden /> Bêta
      </span>
      <button type="button" onClick={() => setBeta(false)} data-testid="beta-back-stable"
        className="hidden min-h-[32px] whitespace-nowrap rounded-full px-2 text-[11px] sm:inline-flex sm:items-center font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-xs">
        Revenir à TFCL 2.1
      </button>
    </div>
  );
}
