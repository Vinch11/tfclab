/**
 * Lecture Nolio de la situation actuelle (Brief IA). Le coach choisit l'athlète Nolio
 * (présélectionné par nom ou par la dernière lecture) ; rien n'est écrit dans Nolio.
 */
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { RefreshCw } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { nolioSituationText, type NolioHistory } from "@/lib/aiBrief/nolioHistory";
import type { AiBriefNolioReading } from "@/lib/aiBrief/aiBrief";

type NolioAthlete = { id: string; name: string; has_api_access: boolean };
const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const iso = (d: Date) => d.toISOString().slice(0, 10);
const frDate = (s: string) => s.slice(0, 10).split("-").reverse().join("/");

async function call(body: Record<string, string>) {
  const { data, error } = await supabase.functions.invoke("nolio-v2-oauth", { body });
  if (error) throw new Error("Lecture Nolio impossible.");
  return data;
}

export function NolioSituationReader({ athleteName, last, onRead }: { athleteName: string; last?: AiBriefNolioReading; onRead: (reading: AiBriefNolioReading) => Promise<boolean> }) {
  const [athletes, setAthletes] = useState<NolioAthlete[] | null>(null);
  const [athlete, setAthlete] = useState(last?.athlete ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    call({ action: "catalogues" }).then(d => {
      if (!alive) return;
      const list = ((d?.athletes ?? []) as NolioAthlete[]).filter(a => a.has_api_access);
      setAthletes(list);
      if (!last?.athlete) {
        const match = list.find(a => norm(a.name) === norm(athleteName)) ?? list.find(a => norm(a.name).includes(norm(athleteName).split(" ")[0] ?? ""));
        if (match) setAthlete(match.id);
      }
    }).catch(() => alive && setError("Connexion Nolio indisponible."));
    return () => { alive = false; };
  }, [athleteName, last?.athlete]);

  const read = async () => {
    setBusy(true); setError(null);
    try {
      const today = iso(new Date());
      const from = iso(new Date(Date.now() - 364 * 86400000));
      const data = await call({ action: "training_history", athlete, from, to: today });
      if (!data?.complete || !Array.isArray(data.sessions)) throw new Error("Lecture Nolio incomplète : réessayez dans un instant.");
      const history: NolioHistory = { sessions: data.sessions, competitions: Array.isArray(data.competitions) ? data.competitions : [], from, to: today };
      await onRead({ athlete, text: nolioSituationText(history, today), from, to: today, readAt: new Date().toISOString() });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lecture Nolio impossible.");
    } finally { setBusy(false); }
  };

  return (
    <div className="rounded-xl border bg-muted/30 p-3 space-y-2">
      <p className="text-sm font-medium">Remplir depuis Nolio</p>
      <p className="text-xs text-muted-foreground">Lit les 12 derniers mois de séances réalisées : volumes par sport, dernière séance par sport, coupures, plus grosse semaine, compétitions. Lecture seule.</p>
      {athletes && athletes.length > 0 && (
        <Select value={athlete} onValueChange={setAthlete}>
          <SelectTrigger className="h-11" aria-label="Athlète Nolio"><SelectValue placeholder="Choisir l'athlète dans Nolio" /></SelectTrigger>
          <SelectContent>{athletes.map(a => <SelectItem key={a.id} value={a.id}>{a.name}</SelectItem>)}</SelectContent>
        </Select>
      )}
      {athletes && athletes.length === 0 && <p className="text-xs text-muted-foreground">Aucun athlète Nolio accessible.</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm" className="h-10 gap-1.5" disabled={busy || !athlete} onClick={read}>
          <RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} /> {busy ? "Lecture en cours…" : last ? "Relire dans Nolio" : "Lire dans Nolio"}
        </Button>
        {last && <span className="text-xs text-muted-foreground">Dernière lecture le {frDate(last.readAt)}</span>}
      </div>
      {error && <p className="text-xs text-destructive">{error} <Link to="/nolio-v2" className="underline">Vérifier la connexion Nolio</Link></p>}
    </div>
  );
}
