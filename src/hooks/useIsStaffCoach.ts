import { useContext, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { AuthContext } from "@/contexts/AuthContext";

/**
 * Read-only check of the server-stored STAFF_COACH role, for showing coach-only navigation entries.
 * Fail-closed: false while loading, on error and outside an AuthProvider. Never writes a profile.
 * The pages themselves stay protected by CoachOnlyGate.
 */
export function useIsStaffCoach(): boolean {
  const auth = useContext(AuthContext);
  const userId = auth && !auth.loading ? auth.user?.id ?? null : null;
  const [verifiedUserId, setVerifiedUserId] = useState<string | null>(null);
  useEffect(() => {
    let alive = true;
    setVerifiedUserId(null);
    if (!userId) return;
    Promise.resolve(supabase.from("profiles").select("role").eq("user_id", userId).maybeSingle())
      .then(({ data, error }) => { if (alive) setVerifiedUserId(!error && data?.role === "STAFF_COACH" ? userId : null); })
      .catch(() => { if (alive) setVerifiedUserId(null); });
    return () => { alive = false; };
  }, [userId]);
  // Never reuse a previous account’s positive role during the render before its effect resets.
  return userId != null && verifiedUserId === userId;
}
