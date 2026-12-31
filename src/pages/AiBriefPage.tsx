import { declaredObjective } from "@/lib/declaredObjective";
import { UnassignedObjectiveProfile } from "@/components/UnassignedObjectiveProfile";
/**
 * BRIEF IA — page coach (07/12/2026).
 *
 * Question : l'IA a-t-elle tout ce qu'il faut pour écrire un plan digne du coach ?
 * La page montre le brief pré-rempli depuis TFCL (bilan de référence, zones ancrées,
 * repères de course, limiteurs du diagnostic), la complétude, et laisse le coach
 * corriger ou compléter chaque valeur. Ses saisies sont rangées dans
 * `athletes.refs.aiBrief` et priment toujours sur les valeurs calculées.
 * Lecture seule pour tout le reste : bilan, limiteurs et plans ne changent pas.
 */
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { ClipboardCopy, Download, Pencil, RotateCcw, Check, X, AlertTriangle, ArrowLeft, CalendarRange } from "lucide-react";
import { toast } from "sonner";
import { SidebarLayout } from "@/components/SidebarLayout";
import { DossierBetaReading } from "@/components/beta/DossierBetaReading";
import { betaBriefMarkdown, type BetaProjection } from "@/lib/beta/betaProjection";
import { useVersionMode } from "@/components/beta/VersionSwitch";
import { readBetaDossierContext } from "@/lib/diagnostic/betaDossierContext";
import { getAthleteAmbition } from "@/types/ambitionLevel";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { useAthletes } from "@/contexts/AthleteContext";
import { useCloudData } from "@/hooks/useCloudData";
import { useAthleteRaceGoals } from "@/hooks/useAthleteRaceGoals";
import { getEffectiveRefs, getEffectiveSnapshot } from "@/lib/effectiveRefs";
import { raceCardAthlete } from "@/lib/raceSimulation/raceCardData";
import { briefLimiters } from "@/lib/aiBrief/briefLimiters";
import { NolioSituationReader } from "@/components/aiBrief/NolioSituationReader";
import {
  buildAiBrief, criticalSpeedRuleLines, crossTrainingRule, fuelLines, readAiBriefOverrides, renderAiBriefMarkdown, withAiBriefOverrides,
  type AiBriefCrossTraining, type AiBriefNolioReading, type BriefCrossTraining, type AiBriefOverrides, type BriefField, type BriefSource, type BriefText, type BriefTextKey,
} from "@/lib/aiBrief/aiBrief";

const SOURCE_BADGE: Record<BriefSource, { label: string; className: string }> = {
  tfcl: { label: "TFCL", className: "bg-primary/10 text-primary border-primary/20" },
  nolio: { label: "Nolio", className: "bg-sky-500/10 text-sky-700 border-sky-500/30 dark:text-sky-400" },
  estimate: { label: "Estimation", className: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400" },
  coach: { label: "Coach", className: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-400" },
  default: { label: "Par défaut", className: "bg-muted text-muted-foreground" },
  missing: { label: "À compléter", className: "bg-orange-500/15 text-orange-700 border-orange-500/40 dark:text-orange-400" },
};

const TEXT_TITLES: Record<BriefTextKey, { title: string; hint: string }> = {
  situation: { title: "3. Situation actuelle", hint: "Lue dans Nolio (12 derniers mois de séances réalisées). Ajoutez ce que Nolio ne sait pas : blessures, maladie, contexte." },
  limiters: { title: "4. Limiteurs et chantiers", hint: "Classement du diagnostic TFCL (le même que le plan IA, ordre du coach compris). Réécrivez-le si vos priorités diffèrent." },
  rules: { title: "5. Règles de prescription TFCL", hint: "Règles par défaut adaptées à la discipline et à l'âge. Elles priment sur toute autre méthode de l'IA." },
};

export default function AiBriefPage() {
  const { currentAthlete } = useAthletes();
  const { athletes, snapshots, tests, checkins, updateAthlete } = useCloudData();
  const [activeTab, setActiveTab] = useState("planning");
  const [staffMode, setStaffMode] = useState(() => localStorage.getItem("vlab-staff-mode") === "true");
  useEffect(() => { localStorage.setItem("vlab-staff-mode", String(staffMode)); }, [staffMode]);

  const athleteId = currentAthlete?.id ?? null;
  const athlete = useMemo(() => athletes.find(a => a.id === athleteId) ?? null, [athletes, athleteId]);
  const { raceGoals } = useAthleteRaceGoals(athleteId);
  const athleteSnapshots = useMemo(() => snapshots.filter(s => s.athlete_id === athleteId), [snapshots, athleteId]);
  const athleteTests = useMemo(() => (tests ?? []).filter(t => t.athlete_id === athleteId), [tests, athleteId]);
  const athleteCheckins = useMemo(() => (checkins ?? []).filter(c => c.athlete_id === athleteId), [checkins, athleteId]);
  const today = new Date().toISOString().slice(0, 10);
  const { beta } = useVersionMode();
  const betaDossier = useMemo(() => beta ? readBetaDossierContext(athlete, athleteSnapshots, athleteTests, athleteCheckins, localStorage) : null,
    [beta, athlete, athleteSnapshots, athleteTests, athleteCheckins]);

  // Limiteurs : même diagnostic que le plan IA, ordre validé par le coach s'il existe.
  const { limiters, sprintPolicy } = useMemo(
    () => briefLimiters({ athlete, snapshots: athleteSnapshots, tests: athleteTests, checkins: athleteCheckins }, localStorage),
    [athlete, athleteSnapshots, athleteTests, athleteCheckins],
  );

  const stored = useMemo(() => readAiBriefOverrides(athlete?.refs), [athlete?.refs]);
  const brief = useMemo(() => {
    if (!athlete) return null;
    return buildAiBrief({
      athleteName: athlete.name,
      athlete,
      refs: getEffectiveRefs(athlete, athleteSnapshots),
      snapshot: getEffectiveSnapshot(athlete, athleteSnapshots),
      raceGoals: raceGoals ?? [],
      limiters,
      sprintPolicy,
      raceAthlete: declaredObjective(athlete.goal) ? raceCardAthlete(athlete, athleteSnapshots, today, athleteTests) : null,
      today,
    }, stored);
  }, [athlete, athleteSnapshots, athleteTests, raceGoals, limiters, sprintPolicy, stored, today]);

  const [saving, setSaving] = useState(false);
  const save = async (next: AiBriefOverrides) => {
    if (!athlete) return false;
    setSaving(true);
    const ok = await updateAthlete(athlete.id, { refs: withAiBriefOverrides(athlete.refs, next) });
    setSaving(false);
    if (ok) toast.success("Brief enregistré");
    return ok;
  };
  const saveField = (key: string, value: string | null) => {
    const fields = { ...(stored.fields ?? {}) };
    if (value && value.trim()) fields[key] = value.trim(); else delete fields[key];
    return save({ ...stored, fields });
  };
  const saveText = (key: BriefTextKey, value: string | null) => {
    const texts = { ...(stored.texts ?? {}) };
    if (value && value.trim()) texts[key] = value.trim(); else delete texts[key];
    return save({ ...stored, texts });
  };

  const saveNolio = (nolio: AiBriefNolioReading) => save({ ...stored, nolio });
  const saveCrossTraining = (crossTraining: AiBriefCrossTraining | null) => save({ ...stored, crossTraining: crossTraining ?? undefined });

  const markdown = useMemo(() => brief ? renderAiBriefMarkdown(brief) : "", [brief]);
  const fileName = `Brief_IA_${(athlete?.name ?? "athlete").replace(/[^\p{L}\p{N}]+/gu, "_")}.md`;
  const copy = async () => {
    try { await navigator.clipboard.writeText(markdown); toast.success(brief?.objectiveMissing ? "Brief descriptif copié (non prescriptif)" : "Brief copié : collez-le dans ChatGPT ou Claude avec Nolio connecté"); }
    catch { toast.error("Copie impossible dans ce navigateur : utilisez Télécharger"); }
  };
  const download = () => {
    const url = URL.createObjectURL(new Blob([markdown], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = fileName; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Brief bêta : document distinct, marqué expérimental ; le Brief de TFCL 2.1 (markdown) n'est jamais modifié.
  const copyBeta = async (p: BetaProjection) => {
    try { await navigator.clipboard.writeText(betaBriefMarkdown(markdown, p, athlete?.name ?? "athlète")); toast.success("Brief bêta copié : document expérimental, partie B non prescriptive"); }
    catch { toast.error("Copie impossible dans ce navigateur : utilisez Télécharger"); }
  };
  const downloadBeta = (p: BetaProjection) => {
    const url = URL.createObjectURL(new Blob([betaBriefMarkdown(markdown, p, athlete?.name ?? "athlète")], { type: "text/markdown;charset=utf-8" }));
    const a = document.createElement("a"); a.href = url; a.download = fileName.replace(/^Brief_IA_/, "Brief_BETA_"); a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <SidebarLayout activeTab={activeTab} onTabChange={setActiveTab} staffMode={staffMode} onStaffModeChange={setStaffMode}>
      <div className="max-w-3xl mx-auto space-y-4 animate-fade-in pb-24">
        <Link to="/planning" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary"><ArrowLeft className="size-4" /> Planification</Link>
        <div className="space-y-1">
          <h1 className="text-lg sm:text-2xl font-bold">Brief IA</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">{athlete?.name ?? "Aucun athlète sélectionné"} · {brief?.objectiveMissing ? "Lecture descriptive, non prescriptive" : "dossier de prescription à confier à une IA connectée à Nolio"}</p>
        </div>

        {!athlete || !brief ? (
          <Card><CardContent className="p-6 text-sm text-muted-foreground text-center">Choisissez un athlète pour préparer son brief.</CardContent></Card>
        ) : brief.objectiveMissing ? (
          <>
            <UnassignedObjectiveProfile snapshot={getEffectiveSnapshot(athlete, athleteSnapshots)} athleteId={athlete.id} />
            {betaDossier && <DossierBetaReading view="brief" onCopyBetaBrief={copyBeta} onDownloadBetaBrief={downloadBeta} {...betaDossier} />}
            <div className="flex flex-wrap gap-2">
              <Button className="min-h-11 gap-2" onClick={copy}><ClipboardCopy className="size-4" /> Copier le brief descriptif</Button>
              <Button variant="outline" className="min-h-11 gap-2" onClick={download}><Download className="size-4" /> Télécharger (.md)</Button>
              <Button asChild variant="outline" className="min-h-11 gap-2"><Link to="/planning/nolio-plan"><CalendarRange className="size-4" /> Plan rangé dans Nolio</Link></Button>
            </div>
            <p className="text-sm text-muted-foreground">Aucun plan à générer à partir de cette lecture. Les données et consignes déjà enregistrées sont conservées.</p>
          </>
        ) : (
          <>
            {/* Brief bêta : conclusions expérimentales séparées ; le Brief de TFCL 2.1 et ses limiteurs restent inchangés. */}
            {betaDossier && <DossierBetaReading view="brief" onCopyBetaBrief={copyBeta} onDownloadBetaBrief={downloadBeta} {...betaDossier} />}
            <Completeness filled={brief.completeness.filled} total={brief.completeness.total} missing={brief.completeness.missing} />

            <div className="flex flex-wrap gap-2">
              <Button className="min-h-11 gap-2" onClick={copy}><ClipboardCopy className="size-4" /> Copier le brief</Button>
              <Button variant="outline" className="min-h-11 gap-2" onClick={download}><Download className="size-4" /> Télécharger (.md)</Button>
              <Button asChild variant="outline" className="min-h-11 gap-2"><Link to="/planning/nolio-plan"><CalendarRange className="size-4" /> Plan rangé dans Nolio</Link></Button>
            </div>
            <p className="text-xs text-muted-foreground">Les valeurs TFCL font foi ; votre saisie remplace toujours la valeur calculée. L'IA doit montrer un récapitulatif avant toute écriture dans Nolio.</p>

            <FieldSection title="1. Objectif et cadre" fields={brief.frame} onSave={saveField} saving={saving} />
            <FieldSection title="2. Repères chiffrés" fields={brief.references} onSave={saveField} saving={saving}
              footer={<>
                {brief.zones.map(z => (
                  <div key={z.sport} className="space-y-1.5 pt-3">
                    <p className="text-sm font-medium">Zones TFCL — {z.title}</p>
                    <p className="text-xs text-muted-foreground">Ancrage : {z.source} {z.measured ? "(mesuré)" : "(estimation)"}</p>
                    <div className="overflow-x-auto"><table className="w-full text-xs">
                      <thead><tr className="text-left text-muted-foreground"><th className="py-1 pr-2 font-medium">Zone</th><th className="py-1 pr-2 font-medium">Plage</th><th className="py-1 font-medium">FC</th></tr></thead>
                      <tbody>{z.rows.map(r => <tr key={r.zone} className="border-t"><td className="py-1 pr-2 font-medium">{r.zone}</td><td className="py-1 pr-2 tabular-nums">{r.range}</td><td className="py-1 tabular-nums">{r.hr ?? "—"}</td></tr>)}</tbody>
                    </table></div>
                    {z.alerts.map(a => <p key={a} className="flex gap-1.5 text-xs text-amber-700 dark:text-amber-400"><AlertTriangle className="size-3.5 shrink-0 mt-0.5" />{a}</p>)}
                  </div>
                ))}
                {brief.criticalSpeed && (
                  <div className="space-y-1.5 pt-3" data-testid="brief-critical-speed">
                    <p className="text-sm font-medium">Vitesse critique course — cibles des séances</p>
                    {criticalSpeedRuleLines(brief.criticalSpeed).map(x => <p key={x} className="text-xs text-muted-foreground">{x}</p>)}
                    {brief.criticalSpeed.usable && <div className="overflow-x-auto"><table className="w-full text-xs tabular-nums">
                      <tbody>
                        <tr className="text-muted-foreground"><th scope="row" className="py-1 pr-2 text-left font-medium">% VMA</th>{brief.criticalSpeed.equivalences.map(e => <td key={e.vma} className="py-1 text-center">{e.vma}</td>)}</tr>
                        <tr className="border-t"><th scope="row" className="py-1 pr-2 text-left font-medium">% VC</th>{brief.criticalSpeed.equivalences.map(e => <td key={e.vma} className="py-1 text-center font-semibold">{Math.round(e.cs)}</td>)}</tr>
                      </tbody>
                    </table></div>}
                  </div>
                )}
                {brief.raceTargets.length > 0 && (
                  <div className="space-y-1.5 pt-3">
                    <p className="text-sm font-medium">Repères de course TFCL <span className="text-muted-foreground font-normal">(point de départ, à confirmer en répétition)</span></p>
                    <div className="overflow-x-auto"><table className="w-full text-xs">
                      <thead><tr className="text-left text-muted-foreground"><th className="py-1 pr-2 font-medium">Segment</th><th className="py-1 pr-2 font-medium">Cible</th><th className="py-1 pr-2 font-medium">Temps</th><th className="py-1 font-medium">Glucides</th></tr></thead>
                      <tbody>{brief.raceTargets.map(t => <tr key={t.segment} className="border-t"><td className="py-1 pr-2">{t.segment}</td><td className="py-1 pr-2 tabular-nums">{t.target}</td><td className="py-1 pr-2 tabular-nums">{t.time ?? "—"}</td><td className="py-1 tabular-nums">{t.carbs ?? "—"}{t.carbsWhy && <span className="block text-muted-foreground">{t.carbsWhy}</span>}</td></tr>)}</tbody>
                    </table></div>
                    {brief.fuel && fuelLines(brief.fuel).map(x => <p key={x} className="text-xs text-muted-foreground">{x}</p>)}
                    {brief.raceTargetsMissing.length > 0 && <p className="text-xs text-muted-foreground">Manque pour affiner ces repères : {brief.raceTargetsMissing.join(" ; ")}.</p>}
                  </div>
                )}
              </>} />
            {([brief.situation, brief.limiters, brief.rules] as BriefText[]).map(t => (
              <TextSection key={t.key} text={t} onSave={v => saveText(t.key, v)} saving={saving}
                extra={t.key === "situation" ? <NolioSituationReader athleteName={athlete.name} last={stored.nolio} onRead={saveNolio} /> : null} />
            ))}
            {brief.crossTraining && <CrossTrainingCard value={brief.crossTraining} onSave={saveCrossTraining} saving={saving} />}
            <Card>
              <CardHeader className="p-4 pb-2"><CardTitle className="text-base">6–7. Format attendu et auto-vérification</CardTitle></CardHeader>
              <CardContent className="p-4 pt-0 text-sm text-muted-foreground">Textes fixes, inclus dans le brief copié : plan en deux étapes (vue d'ensemble validée, puis séances), plan enregistré comme modèle dans votre bibliothèque Nolio (pas dans le calendrier), cibles vélo en % de la FTP Nolio, récapitulatif avant toute écriture, et liste de contrôle que l'IA applique avant de rendre le plan.</CardContent>
            </Card>
          </>
        )}
      </div>
    </SidebarLayout>
  );
}

/** Jauge de complétude : combien d'informations indispensables sont renseignées. */
function Completeness({ filled, total, missing }: { filled: number; total: number; missing: string[] }) {
  const pct = total ? Math.round((filled / total) * 100) : 0;
  const tone = pct === 100 ? "bg-emerald-500" : pct >= 70 ? "bg-primary" : "bg-orange-500";
  return (
    <Card><CardContent className="p-4 space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium">Brief prêt à {pct} %</p>
        <p className="text-xs text-muted-foreground tabular-nums">{filled} / {total} informations indispensables</p>
      </div>
      <div className="h-2.5 w-full rounded-full bg-muted overflow-hidden" role="meter" aria-valuemin={0} aria-valuemax={total} aria-valuenow={filled} aria-label="Complétude du brief">
        <div className={`h-full rounded-full ${tone}`} style={{ width: `${pct}%` }} />
      </div>
      {missing.length > 0 && <p className="text-xs text-muted-foreground">À compléter : {missing.join(", ")}.</p>}
    </CardContent></Card>
  );
}

function SourceBadge({ source }: { source: BriefSource }) {
  const b = SOURCE_BADGE[source];
  return <Badge variant="outline" className={`shrink-0 text-[11px] font-medium ${b.className}`}>{b.label}</Badge>;
}

function FieldSection({ title, fields, onSave, saving, footer }: { title: string; fields: BriefField[]; onSave: (key: string, v: string | null) => Promise<boolean>; saving: boolean; footer?: ReactNode }) {
  return (
    <Card>
      <CardHeader className="p-4 pb-2"><CardTitle className="text-base">{title}</CardTitle></CardHeader>
      <CardContent className="p-4 pt-0">
        <ul className="divide-y">{fields.map(f => <FieldRow key={f.key} field={f} onSave={onSave} saving={saving} />)}</ul>
        {footer}
      </CardContent>
    </Card>
  );
}

function FieldRow({ field, onSave, saving }: { field: BriefField; onSave: (key: string, v: string | null) => Promise<boolean>; saving: boolean }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const start = () => { setDraft(field.value ?? ""); setEditing(true); };
  const submit = async () => { if (await onSave(field.key, draft)) setEditing(false); };
  return (
    <li className="py-2.5 space-y-1.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-0.5">
          <p className="text-xs text-muted-foreground">{field.label}{field.required && <span aria-hidden> *</span>}</p>
          {!editing && <p className={`text-sm ${field.value ? "font-medium" : "text-orange-700 dark:text-orange-400"}`}>{field.value ?? "À compléter"}</p>}
          {!editing && field.detail && <p className="text-xs text-muted-foreground">{field.detail}</p>}
        </div>
        {!editing && <div className="flex items-center gap-1.5 shrink-0">
          <SourceBadge source={field.source} />
          <Button variant="ghost" size="icon" className="size-9" aria-label={`Modifier ${field.label}`} onClick={start}><Pencil className="size-4" /></Button>
        </div>}
      </div>
      {editing && (
        <div className="space-y-2">
          {field.multiline
            ? <Textarea value={draft} onChange={e => setDraft(e.target.value)} placeholder={field.placeholder} rows={3} />
            : <Input value={draft} onChange={e => setDraft(e.target.value)} placeholder={field.placeholder} className="h-11" onKeyDown={e => { if (e.key === "Enter") submit(); }} />}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="h-9 gap-1.5" disabled={saving} onClick={submit}><Check className="size-4" /> Enregistrer</Button>
            <Button size="sm" variant="ghost" className="h-9 gap-1.5" onClick={() => setEditing(false)}><X className="size-4" /> Annuler</Button>
            {field.source === "coach" && field.auto && (
              <Button size="sm" variant="outline" className="h-9 gap-1.5" disabled={saving} onClick={async () => { if (await onSave(field.key, null)) setEditing(false); }}>
                <RotateCcw className="size-4" /> Revenir à TFCL ({field.auto})
              </Button>
            )}
            {field.source === "coach" && !field.auto && (
              <Button size="sm" variant="outline" className="h-9 gap-1.5" disabled={saving} onClick={async () => { if (await onSave(field.key, null)) setEditing(false); }}>
                <RotateCcw className="size-4" /> Effacer
              </Button>
            )}
          </div>
        </div>
      )}
    </li>
  );
}

function TextSection({ text, onSave, saving, extra }: { text: BriefText; onSave: (v: string | null) => Promise<boolean>; saving: boolean; extra?: ReactNode }) {
  const meta = TEXT_TITLES[text.key];
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState("");
  const submit = async () => { if (await onSave(draft)) setEditing(false); };
  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">{meta.title}</CardTitle>
          {!editing && <div className="flex items-center gap-1.5 shrink-0">
            <SourceBadge source={text.source} />
            <Button variant="ghost" size="icon" className="size-9" aria-label={`Modifier ${meta.title}`} onClick={() => { setDraft(text.value ?? ""); setEditing(true); }}><Pencil className="size-4" /></Button>
          </div>}
        </div>
        <p className="text-xs text-muted-foreground">{meta.hint}</p>
      </CardHeader>
      <CardContent className="p-4 pt-0 space-y-3">
        {extra}
        {editing ? (
          <div className="space-y-2">
            <Textarea value={draft} onChange={e => setDraft(e.target.value)} rows={text.key === "rules" ? 14 : 6} />
            <div className="flex flex-wrap gap-2">
              <Button size="sm" className="h-9 gap-1.5" disabled={saving} onClick={submit}><Check className="size-4" /> Enregistrer</Button>
              <Button size="sm" variant="ghost" className="h-9 gap-1.5" onClick={() => setEditing(false)}><X className="size-4" /> Annuler</Button>
              {text.source === "coach" && (
                <Button size="sm" variant="outline" className="h-9 gap-1.5" disabled={saving} onClick={async () => { if (await onSave(null)) setEditing(false); }}>
                  <RotateCcw className="size-4" /> {text.auto ? (text.key === "situation" ? "Revenir au texte lu dans Nolio" : "Revenir au texte TFCL") : "Effacer"}
                </Button>
              )}
            </div>
          </div>
        ) : text.value ? (
          <p className="whitespace-pre-line text-sm leading-relaxed">{text.value}</p>
        ) : (
          <p className="text-sm text-orange-700 dark:text-orange-400">À compléter</p>
        )}
      </CardContent>
    </Card>
  );
}

/**
 * Maintien vélo / natation pendant un cycle 100 % course (mêmes cases que la page
 * des plans IA). La consigne affichée est exactement celle copiée dans le brief.
 */
function CrossTrainingCard({ value, onSave, saving }: { value: BriefCrossTraining; onSave: (v: AiBriefCrossTraining | null) => Promise<boolean>; saving: boolean }) {
  const toggle = (sport: "velo" | "natation", checked: boolean) => onSave({ velo: value.velo, natation: value.natation, [sport]: checked });
  const races = value.runRaces.length ? value.runRaces.join(", ") : "le cycle course";
  return (
    <Card>
      <CardHeader className="p-4 pb-2">
        <div className="flex items-start justify-between gap-2">
          <CardTitle className="text-base">Vélo et natation pendant le cycle course</CardTitle>
          <SourceBadge source={value.source} />
        </div>
        <p className="text-xs text-muted-foreground">
          {value.beforeTriathlon
            ? `Préparation de ${races} avant le triathlon : faut-il garder du vélo et de la natation ?`
            : `Préparation de ${races} : faut-il garder un peu de vélo ou de natation ?`}
        </p>
      </CardHeader>
      <CardContent className="p-4 pt-0 space-y-3">
        <div className="flex items-start gap-3">
          <Checkbox id="brief-xtrain-velo" className="mt-0.5 size-5" checked={value.velo} disabled={saving} onCheckedChange={v => toggle("velo", v === true)} />
          <Label htmlFor="brief-xtrain-velo" className="text-sm font-normal leading-snug cursor-pointer">
            {value.beforeTriathlon ? "Maintenir le vélo (2 séances par semaine : endurance + sous-seuil court)" : "Garder du vélo en récupération active (45 à 75 min, 1 à 2 fois par semaine)"}
          </Label>
        </div>
        <div className="flex items-start gap-3">
          <Checkbox id="brief-xtrain-natation" className="mt-0.5 size-5" checked={value.natation} disabled={saving} onCheckedChange={v => toggle("natation", v === true)} />
          <Label htmlFor="brief-xtrain-natation" className="text-sm font-normal leading-snug cursor-pointer">
            {value.beforeTriathlon ? "Maintenir la natation (2 séances par semaine : technique + allure CSS)" : "Garder de la natation légère (20 à 30 min, au plus une fois toutes les 2 semaines)"}
          </Label>
        </div>
        <div className="rounded-md bg-muted/50 p-3">
          <p className="text-xs font-medium text-muted-foreground mb-1">Consigne copiée dans le brief</p>
          <p className="whitespace-pre-line text-xs leading-relaxed">{crossTrainingRule(value)}</p>
        </div>
        {value.source === "coach" && (
          <Button size="sm" variant="outline" className="h-9 gap-1.5" disabled={saving} onClick={() => onSave(null)}>
            <RotateCcw className="size-4" /> Revenir au choix par défaut
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
