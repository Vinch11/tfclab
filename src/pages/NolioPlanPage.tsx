/**
 * PLAN IA RANGÉ DANS NOLIO — page coach (08/12/2026).
 *
 * Question : à quoi ressemble, semaine par semaine, le plan écrit par l'IA à partir du
 * Brief IA ? Le coach choisit le modèle de plan dans sa bibliothèque Nolio et le lundi de
 * la semaine 1 (calé par défaut sur la course A). TFCL relit le modèle à chaque ouverture,
 * l'affiche avec la ligne du temps des plans du moteur IA et l'imprime avec le même PDF.
 * Lecture seule : rien n'est écrit dans Nolio ni dans les plans TFCL.
 * Les déroulés déjà lus restent dans le navigateur (quota Nolio partagé) et la page vérifie
 * que l'athlète a dans Nolio les valeurs sur lesquelles se calculent les cibles en % (10/12/2026).
 */
import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, FileDown, RefreshCw, AlertTriangle, CalendarDays, Flag } from "lucide-react";
import { toast } from "sonner";
import { CoachSheetButton } from "@/components/CoachSheet";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAthletes } from "@/contexts/AthleteContext";
import { useVersionMode } from "@/components/beta/VersionSwitch";
import { useCloudData } from "@/hooks/useCloudData";
import { useAthleteRaceGoals } from "@/hooks/useAthleteRaceGoals";
import { NolioPlanOverview } from "@/components/nolioPlan/NolioPlanOverview";
import { buildPlanOverview, overviewRefsFor } from "@/lib/nolioPlan/planOverview";
import { renderPlanBoardPrintHTML } from "@/lib/nolioPlan/planBoard";
import { briefLimiters } from "@/lib/aiBrief/briefLimiters";
import { getAthleteAmbition } from "@/types/ambitionLevel";
import { exportAIPlanToPDF } from "@/lib/aiPlanPDFExport";
import { useAppLogo } from "@/hooks/useAppLogo";
import { imageToBase64 } from "@/lib/imageToBase64";
import { weeklyTimeBreakdown } from "@/lib/plan/weeklyTimeBreakdown";
import { pickMainRace, readAiBriefOverrides } from "@/lib/aiBrief/aiBrief";
import { nolioPlanCall as call, listPlanTemplates, readPlanTemplate } from "@/lib/nolioPlan/readPlanTemplate";
import { planTargetKeys, targetCheck, type TargetStatus } from "@/lib/nolioPlan/athleteTargets";
import {
  readExternalPlanRef, templateCover, templateStartDate, templateToParsedPlan, withExternalPlanRef,
  type TemplateContent, type TemplateSummary,
} from "@/lib/nolioPlan/templateToPlan";

const SPORT_TONE: Record<string, string> = {
  Natation: "bg-sky-500/10 text-sky-700 border-sky-500/30 dark:text-sky-400",
  "Vélo": "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-400",
  Course: "bg-orange-500/10 text-orange-700 border-orange-500/30 dark:text-orange-400",
  Renforcement: "bg-violet-500/10 text-violet-700 border-violet-500/30 dark:text-violet-400",
};
const iso = (d: Date) => d.toISOString().slice(0, 10);
const addDays = (s: string, n: number) => iso(new Date(Date.parse(s + "T00:00:00Z") + n * 86400000));
const frDate = (s: string) => s.split("-").reverse().join("/");
const fmtMin = (m: number) => { const r = Math.round(m); return `${Math.floor(r / 60)} h ${String(r % 60).padStart(2, "0")}`; };
const isMonday = (s: string) => new Date(s + "T00:00:00Z").getUTCDay() === 1;

export default function NolioPlanPage() {
  const { beta } = useVersionMode();
  // An in-memory beta preview must not become the next Stable selection,
  // including when a Nolio request completes after switching modes.
  return <NolioPlanContent key={beta ? "beta" : "stable"} beta={beta} />;
}

function NolioPlanContent({ beta }: { beta: boolean }) {
  const { currentAthlete } = useAthletes();
  const { athletes, snapshots, tests, checkins, updateAthlete } = useCloudData();
  const [activeTab, setActiveTab] = useState("planning");
  const [staffMode, setStaffMode] = useState(() => localStorage.getItem("vlab-staff-mode") === "true");
  useEffect(() => { localStorage.setItem("vlab-staff-mode", String(staffMode)); }, [staffMode]);

  const athleteId = currentAthlete?.id ?? null;
  const athlete = useMemo(() => athletes.find(a => a.id === athleteId) ?? null, [athletes, athleteId]);
  const { raceGoals } = useAthleteRaceGoals(athleteId);
  const { logoUrl } = useAppLogo();
  // Logo intégré au PDF, préparé à l'avance : l'ouverture de l'aperçu reste dans le geste du clic (Safari).
  const [logo, setLogo] = useState("");
  useEffect(() => { let live = true; void imageToBase64(logoUrl).then(d => { if (live) setLogo(d); }); return () => { live = false; }; }, [logoUrl]);
  const saved = useMemo(() => readExternalPlanRef(athlete?.refs), [athlete?.refs]);

  const [templates, setTemplates] = useState<TemplateSummary[] | null>(null);
  const [templateId, setTemplateId] = useState("");
  const [startDate, setStartDate] = useState("");
  const [content, setContent] = useState<TemplateContent | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [stepsMissing, setStepsMissing] = useState(0);
  const [rateLimited, setRateLimited] = useState(false);
  const [targets, setTargets] = useState<{ name: string; list: TargetStatus[] } | null>(null);

  useEffect(() => { setTemplateId(saved?.template ?? ""); setStartDate(saved?.startDate ?? ""); setContent(null); }, [athleteId, saved?.template, saved?.startDate]);
  useEffect(() => {
    listPlanTemplates().then(setTemplates).catch(e => setError(e.message));
  }, []);

  const load = useCallback(async (id: string) => {
    setBusy(true); setError(null);
    try {
      const { template, stepsMissing, rateLimited } = await readPlanTemplate(id);
      setContent(template);
      setStepsMissing(stepsMissing);
      setRateLimited(rateLimited);
      return template;
    } catch (e) { setError(e instanceof Error ? e.message : "Lecture Nolio impossible."); return null; }
    finally { setBusy(false); }
  }, []);
  // Plan déjà choisi pour cet athlète : relu dans Nolio à l'ouverture.
  useEffect(() => { if (saved?.template) void load(saved.template); }, [saved?.template, load]);

  // Valeurs Nolio de l'athlète (FTP, VMA, vitesse critique…) dont dépendent les cibles en % du plan.
  const targetKeys = useMemo(() => planTargetKeys(content), [content]);
  const briefNolioAthlete = readAiBriefOverrides(athlete?.refs).nolio?.athlete ?? null;
  useEffect(() => {
    setTargets(null);
    const athleteName = athlete?.name ?? "";
    if (!athleteName || !targetKeys.length) return;
    let live = true;
    (async () => {
      // Athlète Nolio : celui de la lecture du Brief IA, sinon le même nom dans les athlètes Nolio.
      let nolioId = briefNolioAthlete && /^usr_[A-Za-z0-9_-]+$/.test(briefNolioAthlete) ? briefNolioAthlete : null;
      let name = athleteName;
      if (!nolioId) {
        const cat = await call({ action: "catalogues" });
        const norm = (x: string) => x.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
        const match = ((cat?.athletes ?? []) as { id: string; name: string; has_api_access: boolean }[]).find(a => a.has_api_access && norm(a.name) === norm(athleteName));
        if (!match) return;
        nolioId = match.id; name = match.name;
      }
      const d = await call({ action: "athlete_targets", athlete: nolioId, keys: targetKeys });
      if (live && Array.isArray(d?.targets)) setTargets({ name, list: d.targets as TargetStatus[] });
    })().catch(() => { /* vérification facultative : la page reste utilisable */ });
    return () => { live = false; };
  }, [athlete?.name, targetKeys, briefNolioAthlete]);
  const check = targets ? targetCheck(targets.name, targets.list, beta) : null;

  const mainRace = pickMainRace(athlete?.goal, raceGoals ?? [], iso(new Date()), athlete?.refs ?? {});
  const suggested = content ? templateStartDate(content, mainRace?.race_date ?? null) : null;

  const show = async () => {
    if (!athlete || !templateId) return;
    const t = content?.id === templateId ? content : await load(templateId);
    if (!t) return;
    const start = startDate || templateStartDate(t, mainRace?.race_date ?? null)?.start || "";
    setStartDate(start);
    if (beta) {
      toast.success("Aperçu Bêta affiché, lien partagé inchangé");
      return;
    }
    const ok = await updateAthlete(athlete.id, { refs: withExternalPlanRef(athlete.refs, { template: templateId, startDate: start || null, name: t.name }) as never });
    if (ok) toast.success("Plan affiché et rattaché à l'athlète");
  };

  const plan = useMemo(() => content ? templateToParsedPlan(content) : null, [content]);
  const start = startDate && /^\d{4}-\d{2}-\d{2}$/.test(startDate) ? startDate : null;
  const startObj = start ? new Date(start + "T00:00:00") : undefined;
  const stats = useMemo(() => {
    if (!plan) return null;
    const vols = plan.weeks.map(w => weeklyTimeBreakdown(w.sessions).endurance);
    const filled = vols.filter(v => v > 0);
    const peak = Math.max(0, ...vols);
    return { avg: filled.length ? filled.reduce((a, b) => a + b, 0) / filled.length : 0, peak, peakWeek: vols.indexOf(peak) + 1, sessions: plan.weeks.reduce((a, w) => a + w.sessions.length, 0) };
  }, [plan]);
  // Vue d'ensemble : grille TFCL de l'athlète et limiteurs du diagnostic (mêmes que le Brief IA).
  const athleteSnapshots = useMemo(() => snapshots.filter(s => s.athlete_id === athleteId), [snapshots, athleteId]);
  const { limiters } = useMemo(() => briefLimiters({
    athlete, snapshots: athleteSnapshots,
    tests: (tests ?? []).filter(t => t.athlete_id === athleteId), checkins: (checkins ?? []).filter(c => c.athlete_id === athleteId),
  }, localStorage), [athlete, athleteSnapshots, tests, checkins, athleteId]);
  const grid = useMemo(() => overviewRefsFor(athlete, athleteSnapshots, athlete ? getAthleteAmbition(athlete) : null), [athlete, athleteSnapshots]);
  const overview = useMemo(() => content ? buildPlanOverview(content, grid.refs, limiters) : null, [content, grid, limiters]);
  const race = content?.sessions.find(s => s.kind === "competition" && s.goalType === "a") ?? content?.sessions.filter(s => s.kind === "competition").slice(-1)[0];
  const raceDay = race && start ? addDays(start, (race.week - 1) * 7 + race.day - 1) : null;

  const pdf = (orientation: "landscape" | "portrait") => {
    if (!plan || !content) return;
    const cover = templateCover(content, { athleteName: athlete?.name, start, edition: new Date().toLocaleDateString("fr-FR"), stepsMissing });
    const overviewHTML = overview ? renderPlanBoardPrintHTML(overview, { start, gridNote: grid.note }) : undefined;
    exportAIPlanToPDF(plan, athlete?.name, startObj, undefined, orientation, "full", { objective: athlete?.goal ?? null }, { ...cover, logo: logo || null, overviewHTML });
  };

  return (
    <SidebarLayout activeTab={activeTab} onTabChange={setActiveTab} staffMode={staffMode} onStaffModeChange={setStaffMode}>
      <div className="max-w-5xl mx-auto space-y-4 animate-fade-in pb-24">
        <Link to="/planning/ai-brief" className="inline-flex min-h-11 items-center gap-2 text-sm font-medium text-primary"><ArrowLeft className="size-4" /> Brief IA</Link>
        <div className="space-y-1">
          <h1 className="text-lg sm:text-2xl font-bold">Plan IA rangé dans Nolio</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">{athlete?.name ?? "Aucun athlète sélectionné"} · modèle de plan de votre bibliothèque Nolio, relu à chaque ouverture</p>
        </div>

        {!athlete ? (
          <Card><CardContent className="p-6 text-sm text-muted-foreground text-center">Choisissez un athlète ou <Link to="/planning/fiche-coach" className="text-primary underline">créez une fiche PDF sans profil TFCL</Link>.</CardContent></Card>
        ) : (
          <>
            <Card><CardContent className="p-4 space-y-3">
              {beta && <div className="rounded-md border border-primary/20 bg-primary/5 p-2.5 space-y-1 text-xs">
                <p><strong>Modèle enregistré :</strong> {saved?.name || (saved ? templates?.find(t => t.id === saved.template)?.name || "Nom indisponible" : "Aucun")}{saved?.startDate ? ` · début ${frDate(saved.startDate)}` : ""}</p>
                <p className="text-muted-foreground">Aperçu Bêta uniquement. Le modèle et la date sélectionnés ici ne modifient pas le lien partagé avec TFCL 2.1.</p>
              </div>}
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Modèle de plan Nolio</p>
                <Select value={templateId} onValueChange={v => { setTemplateId(v); setContent(null); setStartDate(""); }}>
                  <SelectTrigger className="h-11" aria-label="Modèle de plan Nolio"><SelectValue placeholder={templates ? "Choisir le modèle" : "Chargement de la bibliothèque…"} /></SelectTrigger>
                  <SelectContent>{(templates ?? []).map(t => (
                    <SelectItem key={t.id} value={t.id}>{t.name} · {t.nbWeeks} sem.{t.hourPerWeek ? ` · ${t.hourPerWeek.toLocaleString("fr-FR")} h/sem.` : ""}</SelectItem>
                  ))}</SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <p className="text-xs text-muted-foreground">Lundi de la semaine 1</p>
                <Input type="date" className="h-11" value={startDate} onChange={e => setStartDate(e.target.value)} />
                {suggested && startDate !== suggested.start && (
                  <button type="button" className="text-xs text-primary underline" onClick={() => setStartDate(suggested.start)}>
                    Caler sur la course A du {frDate(mainRace!.race_date)} : lundi {frDate(suggested.start)}
                  </button>
                )}
                {start && !isMonday(start) && <p className="flex gap-1.5 text-xs text-amber-700 dark:text-amber-400"><AlertTriangle className="size-3.5 mt-0.5 shrink-0" />Ce jour n'est pas un lundi : les jours des séances seront décalés.</p>}
                {suggested && !suggested.consistent && <p className="flex gap-1.5 text-xs text-amber-700 dark:text-amber-400"><AlertTriangle className="size-3.5 mt-0.5 shrink-0" />Le jour de course du modèle ne tombe pas le même jour de semaine que la course A enregistrée.</p>}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button className="min-h-11 gap-2" disabled={!templateId || busy} onClick={show}><RefreshCw className={`size-4 ${busy ? "animate-spin" : ""}`} /> {busy ? "Lecture…" : beta ? "Prévisualiser le plan" : "Afficher le plan"}</Button>
                {content && content.id === templateId && !busy && <CoachSheetButton source={{ template: content, stepsMissing }} athleteName={athlete.name} startDate={start} />}
                {plan && <>
                  <Button variant="outline" className="min-h-11 gap-2" onClick={() => pdf("landscape")}><FileDown className="size-4" /> PDF paysage</Button>
                  <Button variant="outline" className="min-h-11 gap-2" onClick={() => pdf("portrait")}><FileDown className="size-4" /> PDF portrait</Button>
                </>}
              </div>
              {stepsMissing > 0 && <p className="text-xs text-amber-700 dark:text-amber-400">{stepsMissing} séance{stepsMissing > 1 ? "s" : ""} sans déroulé détaillé : {rateLimited ? "le quota horaire de TFCL chez Nolio est atteint. Rouvrez le plan dans une heure : seules les séances manquantes seront relues." : `Nolio n'a pas répondu pour ${stepsMissing > 1 ? "elles" : "elle"}. Rouvrez le plan un peu plus tard.`} Un PDF imprimé maintenant le signale en page de garde.</p>}
              {check && check.lines.length > 0 && (
                <div className={`rounded-md border p-2.5 text-xs space-y-1 ${check.ok ? "border-emerald-500/30 text-emerald-800 dark:text-emerald-300" : "border-amber-500/40 text-amber-800 dark:text-amber-300"}`}>
                  {check.lines.map(l => <p key={l} className="flex gap-1.5">{!check.ok && <AlertTriangle className="size-3.5 mt-0.5 shrink-0" />}{l}</p>)}
                </div>
              )}
              {error && <p className="text-sm text-destructive">{error} {error.includes("Reconnectez") && <Link to="/nolio-v2" className="underline">Ouvrir la page Nolio</Link>}</p>}
              <p className="text-xs text-muted-foreground">Pour l'athlète, appliquez ce modèle à son calendrier dans Nolio après avoir mis sa FTP à jour dans Nolio : les watts sont calculés au moment de l'application.</p>
            </CardContent></Card>

            {plan && stats && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <Stat label="Durée" value={`${plan.totalWeeks} semaines`} detail={start ? `du ${frDate(start)}` : "date de début à choisir"} />
                  <Stat label="Volume moyen" value={`${fmtMin(stats.avg)} / sem.`} detail="hors force et course" />
                  <Stat label="Plus grosse semaine" value={fmtMin(stats.peak)} detail={`semaine ${stats.peakWeek}`} />
                  <Stat label="Course A" value={race?.name ?? "—"} detail={raceDay ? frDate(raceDay) : race ? `S${race.week}` : ""} />
                </div>

                {content?.sessions.some(s => s.sport === 'run') && <Button asChild variant="outline"><Link to="/critical-metrics#reserves-course">Simuler des intervalles de course · D′ / W′</Link></Button>}
                {overview && <NolioPlanOverview overview={overview} start={start} gridNote={grid.note} limitersMissing={limiters.length === 0} />}

                {content?.description && <Card><CardContent className="p-4 space-y-1"><p className="text-xs font-medium">Description du modèle (Nolio)</p><p className="text-sm leading-relaxed text-muted-foreground whitespace-pre-line">{content.description}</p></CardContent></Card>}

                <div className="space-y-3">
                  {plan.weeks.map(w => {
                    const weekStart = start ? addDays(start, (w.weekNumber - 1) * 7) : null;
                    const t = weeklyTimeBreakdown(w.sessions);
                    return (
                      <Card key={w.weekNumber}>
                        <CardHeader className="p-4 pb-2 space-y-1">
                          <div className="flex flex-wrap items-baseline justify-between gap-2">
                            <CardTitle className="text-base">Semaine {w.weekNumber} · {w.theme}</CardTitle>
                            <span className="text-sm font-semibold tabular-nums">{fmtMin(t.endurance + t.competition)}</span>
                          </div>
                          <p className="text-xs text-muted-foreground flex flex-wrap gap-x-3 gap-y-1">
                            <span>{w.phase}</span>
                            {weekStart && <span className="inline-flex items-center gap-1"><CalendarDays className="size-3.5" />{frDate(weekStart)} – {frDate(addDays(weekStart, 6))}</span>}
                            {t.strengthSessions > 0 && <span>{t.strengthSessions} renfo</span>}
                          </p>
                          {w.coachNotes && <p className="text-xs rounded-md bg-muted/60 p-2 whitespace-pre-line">{w.coachNotes}</p>}
                        </CardHeader>
                        <CardContent className="p-4 pt-0">
                          <ul className="divide-y">{w.sessions.map((s, i) => {
                            const isRace = s.title.startsWith("🏁");
                            return (
                              <li key={i} className="py-2.5 space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-xs font-medium w-16 shrink-0">{s.dayName}{weekStart ? ` ${frDate(addDays(weekStart, s.dayIndex)).slice(0, 5)}` : ""}</span>
                                  <Badge variant="outline" className={`text-[11px] ${SPORT_TONE[s.sport] ?? ""}`}>{isRace ? <Flag className="size-3 mr-1" /> : null}{s.sport}</Badge>
                                  <span className="text-sm font-medium min-w-0">{isRace ? s.title.slice(2).trim() : s.title}</span>
                                  {s.durationMin ? <span className="ml-auto text-xs tabular-nums text-muted-foreground">{fmtMin(s.durationMin)}</span> : null}
                                </div>
                                {s.details && <p className="text-xs leading-relaxed text-muted-foreground whitespace-pre-line pl-0 sm:pl-[4.5rem]">{s.details}</p>}
                              </li>
                            );
                          })}</ul>
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </>
            )}
          </>
        )}
      </div>
    </SidebarLayout>
  );
}

function Stat({ label, value, detail }: { label: string; value: string; detail?: string }) {
  return (
    <Card><CardContent className="p-3 space-y-0.5">
      <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="text-sm sm:text-base font-semibold leading-tight">{value}</p>
      {detail && <p className="text-xs text-muted-foreground">{detail}</p>}
    </CardContent></Card>
  );
}
