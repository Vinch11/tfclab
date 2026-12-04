import { campaignBase, CAMPAIGN_DAYS, type DaySaveMode } from "@/lib/diagnostic/daySnapshot";
import type { DbSnapshot } from "@/hooks/useCloudData";

const frDate = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("fr-BE", { day: "numeric", month: "long", year: "numeric" });

/** Bilan que le Day complèterait (bilan de référence de moins de 42 jours), ou null. */
export function dayCampaignBase(snapshots: readonly DbSnapshot[] | null | undefined, athleteId: string | undefined, activeSnapshotId: string | null | undefined, testDate: string) {
  return athleteId ? campaignBase(snapshots ?? [], athleteId, activeSnapshotId, testDate) : null;
}

/** Libellé du bouton d'enregistrement selon le choix. */
export function daySaveLabel(mode: DaySaveMode, base: Pick<DbSnapshot, "date"> | null): string {
  return mode === "complete" && base?.date ? `Compléter le bilan du ${frDate(base.date)}` : "Créer un nouveau bilan";
}

/**
 * Choix d'enregistrement d'un Day : compléter le bilan actuel (par défaut) ou créer un nouveau bilan.
 * Sans bilan de moins de 42 jours, seul un nouveau bilan est possible et la carte le dit.
 */
export function DaySaveTarget({ base, mode, onModeChange }: { base: Pick<DbSnapshot, "date"> | null; mode: DaySaveMode; onModeChange: (m: DaySaveMode) => void }) {
  if (!base?.date) {
    return <p className="text-xs text-muted-foreground">Aucun bilan de moins de {CAMPAIGN_DAYS} jours : ces résultats créeront un nouveau bilan.</p>;
  }
  const option = (value: DaySaveMode, title: string, hint: string) => (
    <label className={"flex cursor-pointer items-start gap-2 rounded-xl border p-3 text-sm " + (mode === value ? "border-primary bg-primary/5" : "")}>
      <input type="radio" name="day-save-mode" className="mt-1" checked={mode === value} onChange={() => onModeChange(value)} />
      <span><span className="font-medium">{title}</span><span className="block text-xs text-muted-foreground">{hint}</span></span>
    </label>
  );
  return (
    <fieldset className="space-y-2" aria-label="Où enregistrer ces résultats">
      <legend className="mb-1 text-xs font-medium text-muted-foreground">Où enregistrer ces résultats ?</legend>
      {option("complete", `Compléter le bilan du ${frDate(base.date)}`, "Ajoute les résultats de ce Day au bilan actuel, sans créer de nouveau bilan. Chaque valeur garde la date de son test.")}
      {option("new", "Créer un nouveau bilan", "Nouveau bilan à la date du test, qui reprend les autres valeurs du bilan actuel.")}
    </fieldset>
  );
}
