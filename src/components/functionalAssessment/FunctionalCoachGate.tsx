import type { ReactNode } from "react";
import { useProfile } from "@/hooks/useProfile";
import { SplashScreen } from "@/components/SplashScreen";

/** Uses the existing protected STAFF_COACH role; RLS independently enforces the same check. */
export function FunctionalCoachGate({ children }: { children: ReactNode }) {
  const { profile, loading, error } = useProfile();
  if (loading) return <SplashScreen label="Vérification de l'accès coach…" />;
  if (error || profile?.role !== "STAFF_COACH") return (
    <main className="mx-auto max-w-xl p-8" role="alert">
      <h1 className="text-xl font-semibold">Bilan fonctionnel · accès coach</h1>
      <p className="mt-2 text-sm text-muted-foreground">Ce module est réservé aux comptes coach autorisés.</p>
    </main>
  );
  return <>{children}</>;
}
