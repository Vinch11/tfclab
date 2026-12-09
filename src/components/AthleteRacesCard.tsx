import { useEffect, useMemo, useRef, useState } from "react";
import { Flag, ChevronDown, Pencil, Plus, Trash2 } from "lucide-react";
import { useAthleteRaceGoals, type RaceGoal } from "@/hooks/useAthleteRaceGoals";
import { OBJECTIF_GROUPS } from "@/components/AthleteObjectiveManager";
import { getObjectifLabel, type ObjectifType } from "@/types/athlete";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RACE_PRIORITIES, RACE_PRIORITY_LABEL, racePriority, type RacePriority } from "@/lib/races/racePriority";

const frDate = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("fr-BE", { day: "numeric", month: "short", year: "numeric" });
const label = (g: Pick<RaceGoal, "race_name" | "race_type" | "race_date">) =>
  [g.race_name?.trim(), getObjectifLabel(g.race_type as ObjectifType), frDate(g.race_date)].filter(Boolean).join(" · ");

type Draft = { race_name: string; race_type: string; race_date: string; race_format: "continuous" | "lcw_3day"; main: boolean };
const empty: Draft = { race_name: "", race_type: "", race_date: "", race_format: "continuous", main: false };
const longTri = (t: string) => t === "703" || t === "IM";

function RaceForm({ initial, onSubmit, onCancel, saving, isNew }: { initial: Draft; onSubmit: (d: Draft) => void; onCancel: () => void; saving: boolean; isNew: boolean }) {
  const [d, setD] = useState(initial);
  const ok = !!d.race_type && /^\d{4}-\d\d-\d\d$/.test(d.race_date);
  return (
    <form className="grid gap-2 rounded-xl border bg-muted/30 p-3 text-sm sm:grid-cols-2" onSubmit={e => { e.preventDefault(); if (ok) onSubmit(d); }}>
      <label className="grid gap-1 sm:col-span-2"><span className="text-xs text-muted-foreground">Nom de la course</span>
        <Input value={d.race_name} onChange={e => setD({ ...d, race_name: e.target.value })} placeholder="ex. Séville" /></label>
      <label className="grid gap-1"><span className="text-xs text-muted-foreground">Distance</span>
        <select required className="h-10 rounded-md border bg-background px-2" value={d.race_type} onChange={e => setD({ ...d, race_type: e.target.value })}>
          <option value="" disabled>Choisir</option>
          {Object.values(OBJECTIF_GROUPS).map(g => <optgroup key={g.label} label={g.label}>{g.options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}</optgroup>)}
        </select></label>
      <label className="grid gap-1"><span className="text-xs text-muted-foreground">Date</span>
        <Input type="date" required value={d.race_date} onChange={e => setD({ ...d, race_date: e.target.value })} /></label>
      {longTri(d.race_type) && (
        <label className="grid gap-1 sm:col-span-2"><span className="text-xs text-muted-foreground">Format</span>
          <select className="h-10 rounded-md border bg-background px-2" value={d.race_format} onChange={e => setD({ ...d, race_format: e.target.value as Draft["race_format"] })}>
            <option value="continuous">Course continue (1 jour)</option>
            <option value="lcw_3day">Long Course Weekend (3 jours)</option>
          </select></label>
      )}
      {isNew && (
        <label className="flex items-start gap-2 sm:col-span-2">
          <input type="checkbox" className="mt-1" checked={d.main} onChange={e => setD({ ...d, main: e.target.checked })} />
          <span>Objectif principal de l’athlète<span className="block text-xs text-muted-foreground">À cocher seulement si cette course remplace l’objectif actuel. Une course intermédiaire reste décochée : sa priorité (A, B ou C) se choisit ensuite dans la liste.</span></span>
        </label>
      )}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" size="sm" disabled={!ok || saving}>{isNew ? "Ajouter" : "Enregistrer"}</Button>
        <Button type="button" size="sm" variant="ghost" onClick={onCancel}>Annuler</Button>
      </div>
    </form>
  );
}

/**
 * Carte « Courses et objectifs » de l'onglet Fiche athlète : repliée et discrète ; le résumé nomme
 * les prochaines courses. Ajouter, modifier (nom, distance, date, format) ou supprimer une course.
 */
/** Choix A / B / C d'une course à venir : la priorité que le Brief IA transmet au plan. */
function PriorityPicker({ value, explicit, label: raceLabel, onChange, disabled }: { value: RacePriority | null; explicit: boolean; label: string; onChange: (p: RacePriority) => void; disabled?: boolean }) {
  return (
    <span className="flex flex-wrap items-center gap-2 text-xs">
      <span className="inline-flex overflow-hidden rounded-lg border" role="group" aria-label={"Priorité de " + raceLabel}>
        {RACE_PRIORITIES.map(p => (
          <button key={p} type="button" disabled={disabled} aria-pressed={value === p} title={RACE_PRIORITY_LABEL[p]}
            className={"min-h-9 min-w-9 px-2 font-semibold " + (value === p ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground hover:bg-muted")}
            onClick={() => onChange(p)}>{p}</button>
        ))}
      </span>
      <span className={value ? "text-muted-foreground" : "text-amber-700 dark:text-amber-400"}>
        {value ? `${RACE_PRIORITY_LABEL[value]}${explicit ? "" : " · par défaut (distance de l’objectif principal)"}` : "À classer : A objectif, B préparation, C entraînement"}
      </span>
    </span>
  );
}

export function AthleteRacesCard({ athleteId, currentGoal, open: openProp, today = new Date().toISOString().slice(0, 10), priorities = {}, onPriority }: {
  athleteId: string; currentGoal?: string | null; open?: boolean; today?: string;
  /** Priorités choisies par le coach (`athletes.refs.racePriorities`). */
  priorities?: Record<string, RacePriority>;
  onPriority?: (raceId: string, priority: RacePriority) => Promise<boolean>;
}) {
  const { raceGoals, addRaceGoal, updateRaceGoal, deleteRaceGoal, updateAthleteGoal, saving } = useAthleteRaceGoals(athleteId);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [confirm, setConfirm] = useState<string | null>(null);
  const ref = useRef<HTMLDetailsElement>(null);
  useEffect(() => { if (openProp && ref.current) { ref.current.open = true; ref.current.scrollIntoView({ block: "start", behavior: "smooth" }); } }, [openProp]);
  const sorted = useMemo(() => [...raceGoals].sort((a, b) => a.race_date.localeCompare(b.race_date)), [raceGoals]);
  const upcoming = sorted.filter(g => g.race_date >= today);
  const past = sorted.filter(g => g.race_date < today).reverse();
  const [savingPriority, setSavingPriority] = useState<string | null>(null);
  const priorityOf = (g: RaceGoal) => racePriority(g, { racePriorities: priorities }, currentGoal);
  const short = (g: RaceGoal) => { const p = priorityOf(g).priority; return (p ? p + " · " : "") + label(g); };

  const save = async (d: Draft, goal?: RaceGoal) => {
    const patch = { race_name: d.race_name.trim() || null, race_type: d.race_type, race_date: d.race_date, race_format: longTri(d.race_type) ? d.race_format : "continuous" as const };
    if (goal) {
      if (await updateRaceGoal(goal.id, patch)) setEditing(null);
      return;
    }
    const added = await addRaceGoal({ athlete_id: athleteId, ...patch, plan_start_date: null });
    if (added && d.main) await updateAthleteGoal(d.race_type as ObjectifType);
    if (added) setEditing(null);
  };

  const row = (g: RaceGoal, isPast: boolean) => (
    <li key={g.id} className={"rounded-xl border p-3 " + (isPast ? "opacity-60" : "")}>
      {editing === g.id ? (
        <RaceForm isNew={false} saving={saving} onCancel={() => setEditing(null)} onSubmit={d => save(d, g)}
          initial={{ race_name: g.race_name ?? "", race_type: g.race_type, race_date: g.race_date, race_format: g.race_format === "lcw_3day" ? "lcw_3day" : "continuous", main: false }} />
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="min-w-0 text-sm">
            <span className="font-medium">{g.race_name?.trim() || getObjectifLabel(g.race_type as ObjectifType)}</span>
            <span className="block text-xs text-muted-foreground">
              {getObjectifLabel(g.race_type as ObjectifType)}{g.race_format === "lcw_3day" ? " · Long Course Weekend" : ""} · {frDate(g.race_date)}
              {currentGoal === g.race_type && !isPast ? " · objectif principal" : ""}
            </span>
            {!isPast && onPriority && (
              <span className="mt-2 block">
                <PriorityPicker value={priorityOf(g).priority} explicit={priorityOf(g).explicit} label={label(g)} disabled={savingPriority === g.id}
                  onChange={async p => { setSavingPriority(g.id); await onPriority(g.id, p); setSavingPriority(null); }} />
              </span>
            )}
          </span>
          {confirm === g.id ? (
            <span className="flex items-center gap-2 text-xs">Supprimer cette course ?
              <Button size="sm" variant="destructive" disabled={saving} onClick={async () => { await deleteRaceGoal(g.id); setConfirm(null); }}>Supprimer</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirm(null)}>Non</Button>
            </span>
          ) : (
            <span className="flex gap-1">
              <Button size="sm" variant="ghost" aria-label={"Modifier " + label(g)} onClick={() => { setEditing(g.id); setConfirm(null); }}><Pencil className="size-4" /> Modifier</Button>
              <Button size="sm" variant="ghost" aria-label={"Supprimer " + label(g)} onClick={() => setConfirm(g.id)}><Trash2 className="size-4" /></Button>
            </span>
          )}
        </div>
      )}
    </li>
  );

  return (
    <details ref={ref} id="courses" className="group ui-card min-w-0 rounded-2xl border bg-card px-4 py-3" aria-label="Courses et objectifs">
      <summary className="flex cursor-pointer list-none items-start gap-2 [&::-webkit-details-marker]:hidden">
        <Flag aria-hidden className="mt-0.5 size-4 shrink-0 text-primary" />
        <span className="min-w-0 flex-1 text-sm">
          <span className="font-semibold">Courses et objectifs</span>
          <span className="block text-xs leading-relaxed text-muted-foreground">{upcoming.length ? upcoming.map(short).join(" · ") : "Aucune course à venir"}</span>
        </span>
        <ChevronDown aria-hidden className="mt-0.5 size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
      </summary>
      <div className="mt-3 space-y-3">
        {upcoming.length > 0 && <ul className="space-y-2">{upcoming.map(g => row(g, false))}</ul>}
        {editing === "new"
          ? <RaceForm isNew saving={saving} initial={{ ...empty, main: !currentGoal }} onCancel={() => setEditing(null)} onSubmit={d => save(d)} />
          : <Button size="sm" variant="outline" onClick={() => { setEditing("new"); setConfirm(null); }}><Plus className="size-4" /> Ajouter une course</Button>}
        {past.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer text-xs text-muted-foreground">Courses passées ({past.length})</summary>
            <ul className="mt-2 space-y-2">{past.map(g => row(g, true))}</ul>
          </details>
        )}
      </div>
    </details>
  );
}
