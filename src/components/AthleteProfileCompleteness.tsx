import { useMemo } from "react";
import { Link } from "react-router-dom";
import { CheckCircle2, ChevronDown, ClipboardList } from "lucide-react";
import { useCloudDataContext } from "@/contexts/CloudDataContext";
import { useAthletes } from "@/contexts/AthleteContext";
import { buildProfileCompleteness, completenessLine, type ProfileCompleteness } from "@/lib/diagnostic/profileCompleteness";
import { DashboardTestChecklist } from "@/components/DashboardTestChecklist";
import { TestSessionsNolioExport } from "@/components/TestSessionsNolioExport";

const AMBER = "bg-[#fff0ce] text-[#3d2e13]";
const MINT = "bg-[var(--mint)] text-accent";

function useCompleteness(athleteId: string | undefined, today?: string): ProfileCompleteness | null {
  const { athletes, snapshots, tests } = useCloudDataContext();
  return useMemo(() => {
    const athlete = athletes.find(a => a.id === athleteId);
    return athlete ? buildProfileCompleteness(athlete, snapshots, tests, today) : null;
  }, [athletes, snapshots, tests, athleteId, today]);
}

const plural = (n: number) => n + " info" + (n > 1 ? "s" : "") + " manquante" + (n > 1 ? "s" : "");

/**
 * Pastille discrète « Profil complet » / « 3 infos manquantes ». La liste des manques est dans le
 * titre (survol) et, si `showLine`, écrite à côté. `to` en fait un lien (vers la fiche athlète).
 */
export function ProfileCompletenessChip({ athleteId, to, showLine = false }: { athleteId: string; to?: string | { search: string }; showLine?: boolean }) {
  const p = useCompleteness(athleteId);
  if (!p || (!p.input && !p.fiche.length && !p.noBilan)) return null;
  const done = p.count === 0;
  const line = completenessLine(p);
  const chip = (
    <span title={done ? "Profil complet" : "À compléter : " + line}
      className={"ui-badge inline-flex shrink-0 items-center gap-1 px-2 py-0.5 text-[11px] font-medium " + (done ? MINT : AMBER)}>
      {done ? <CheckCircle2 aria-hidden className="size-3" /> : <ClipboardList aria-hidden className="size-3" />}
      {done ? "Profil complet" : plural(p.count)}
    </span>
  );
  const body = showLine && !done
    ? <span className="inline-flex min-w-0 flex-wrap items-center gap-2 text-xs text-muted-foreground">{chip}<span className="min-w-0">{line}</span></span>
    : chip;
  return to ? <Link to={to} className="inline-flex min-w-0 items-center hover:opacity-80" aria-label={done ? "Profil complet" : "Profil : " + plural(p.count) + " · " + line}>{body}</Link> : body;
}

/**
 * Carte « Profil » en tête de l’onglet Fiche athlète : repliée par défaut, discrète ; la ligne du résumé nomme déjà ce qui
 * manque. Ouverte : champs de la fiche, tests à faire par Day, tests à refaire, puis le détail
 * (protocoles, validité, envoi vers Nolio). Affichage seul.
 */
export function AthleteProfileCompleteness({ athleteId, today }: { athleteId: string; today?: string }) {
  const p = useCompleteness(athleteId, today);
  const { currentAthlete } = useAthletes();
  if (!p) return null;
  const done = p.count === 0;
  // L'envoi vers Nolio vise l'athlète sélectionné : on ne l'offre que si c'est bien celui de la fiche.
  const canExport = currentAthlete?.id === athleteId;
  return (
    <details className="group ui-card min-w-0 rounded-2xl border bg-card px-4 py-3" aria-label="Profil de l’athlète : informations manquantes">
      <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
        {done ? <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-accent" /> : <ClipboardList aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />}
        <span className="min-w-0 flex-1 text-sm">
          <span className="font-semibold">{done ? "Profil complet" : "Profil : " + plural(p.count)}</span>
          {!done && <span className="block text-xs leading-relaxed text-muted-foreground">{completenessLine(p)}</span>}
        </span>
        <ChevronDown aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3 space-y-3 text-sm">
        {p.fiche.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground">À compléter dans le profil</p>
            <p>{p.fiche.join(" · ")} · <Link className="text-xs font-medium underline" to={`/athlete/${athleteId}`}>Compléter le profil</Link></p>
          </div>
        )}
        {p.noBilan && (
          <div>
            <p className="text-xs font-medium text-muted-foreground">Bilan</p>
            <p>Aucun bilan enregistré : en créer un premier ci-dessous.</p>
          </div>
        )}
        {p.toDo.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground">Tests à faire</p>
            <ol className="list-decimal space-y-0.5 pl-5">
              {p.toDo.map(g => (
                <li key={g.day}>
                  <span className="font-medium">{g.label}</span>
                  <ul className="space-y-0.5 pt-0.5">
                    {g.blocks.map(b => (
                      <li key={String(b.n) + b.what}>
                        {b.n ? <span className="font-medium">Bloc {b.n}</span> : null}{b.n ? " · " : ""}{b.what}
                        <span className="text-muted-foreground"> → {b.tests.join(", ")}</span>
                      </li>
                    ))}
                  </ul>
                </li>
              ))}
            </ol>
          </div>
        )}
        {p.toRedo.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground">À refaire (valeur gardée en attendant)</p>
            <ul className="space-y-0.5">{p.toRedo.map(r => <li key={r.label}>{r.label} <span className="text-muted-foreground">· {r.since}</span></li>)}</ul>
          </div>
        )}
        {p.toCheck.length > 0 && (
          <div>
            <p className="text-xs font-medium text-muted-foreground">À vérifier (valeurs peu cohérentes entre elles)</p>
            <ul className="space-y-0.5">{p.toCheck.map(c => <li key={c.label}><span className="font-medium">{c.label}</span> <span className="text-muted-foreground">· {c.reason}</span></li>)}</ul>
          </div>
        )}
        {done && <p className="text-muted-foreground">Fiche remplie et tests à jour.</p>}
        {p.input && p.checklist.items.length > 0 && (
          <DashboardTestChecklist embedded input={p.input} today={today}
            renderExporter={canExport ? (route, plans) => <TestSessionsNolioExport routes={route === "plan-todo" ? ["plan-todo", "plan-all"] : route === "plan-all" ? ["plan-all", "plan-todo"] : [route]}
              plans={plans} profile={p.checklist.trackProfile} ftp={p.input!.ftp} pace={p.input!.paceThresholdSecPerKm} /> : undefined} />
        )}
      </div>
    </details>
  );
}
