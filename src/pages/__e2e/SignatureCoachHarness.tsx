/**
 * Synthetic-only QA harness. No athlete context, API, snapshot, export or plan.
 * This is not a coach-authenticated application route or scientific admission.
 */
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import logo from "@/assets/logo-2fc.png";
import { generateCases, VIEWS } from "../../../research/historical-physiology/signatureCoachPresentation.mjs";

const cases = generateCases();
const headings: Record<string, [string, string, string]> = {
  compass: ["Compass", "Compass", "Observations existantes et limites de leur interprétation."],
  testing: ["Testing", "Testing", "Vérifier les sources avant toute décision de test."],
  briefLocal: ["Brief coach", "Brief coach local", "Revue locale, sans export vers un moteur de plan."],
  hierarchy: ["Limiteurs", "Hiérarchie des limiteurs", "Hiérarchie actuelle inchangée. Aucun nouveau classement."],
};
const sports: Record<string, string> = { run: "Course à pied", bike: "Vélo", swim: "Natation" };
const objectives: Record<string, string> = {
  "10k": "10 km", half_marathon: "Semi-marathon", bike_tt: "Contre-la-montre",
  "70.3": "70.3", swim_event: "Natation", ironman: "IRONMAN",
};
type Scenario = typeof cases[number];
type Row = Scenario["rows"][number];

function ambitionText(c: Scenario) {
  const a = c.ambition;
  if (!a) return "Ambition non renseignée";
  return a.kind === "finish_time"
    ? `${Math.floor(a.value / 60)} min ${a.value % 60} s · pas une prévision`
    : `${a.value} ${a.unit} · pas une prévision`;
}

function MetricCard({ row: r, expanded }: { row: Row; expanded: boolean }) {
  return (
    <Card data-metric={r.id} data-state={r.state} data-value={r.value === null ? "null" : String(r.value)}
      data-action={r.action} data-count={r.count} className="min-w-0">
      <CardHeader className="gap-1 p-4 pb-2">
        <CardTitle className="text-base break-words">{r.label}</CardTitle>
        <div><Badge variant="outline" className="max-w-full whitespace-normal text-left">{r.stateLabel}</Badge></div>
      </CardHeader>
      <CardContent className="space-y-2 p-4 pt-0 break-words">
        <p data-primary className="font-heading text-2xl font-semibold tabular-nums">{r.formatted}</p>
        {r.sprintConditionLabel && <p className="text-sm text-muted-foreground">{r.sprintConditionLabel}</p>}
        {r.reviewLabels?.map((message: string) => <p data-review-label key={message} className="text-sm">{message}</p>)}
        <p data-action-label className="text-sm text-muted-foreground">{r.actionLabel}</p>
        {!!r.count && <details open={expanded || undefined}>
          <summary className="cursor-pointer min-h-11 flex items-center text-sm font-medium">{r.count} observation{r.count > 1 ? "s" : ""}</summary>
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            {r.observations.map((observation: string, index: number) => <li key={index}>{observation}</li>)}
          </ul>
        </details>}
      </CardContent>
    </Card>
  );
}

function ReviewPanel({ c, view }: { c: Scenario; view: string }) {
  const g = c.rows.find((r: Row) => r.id === "g_index");
  const observed = c.rows.filter((r: Row) => r.count > 0).length;
  return (
    <div className="space-y-4 min-w-0">
      <h2 className="text-xl font-semibold">{headings[view][1]}</h2>
      <p className="text-sm text-muted-foreground">{headings[view][2]}</p>
      {/* This is evidence coverage, not a physiological score or readiness percentage. */}
      <div className="space-y-1" aria-label="Couverture descriptive des métriques">
        <p className="text-sm"><strong>{observed} / {c.rows.length}</strong> métriques avec observation · aucun score ni classement</p>
        <div aria-hidden="true" className="h-2 w-full overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-full bg-primary" style={{ width: `${100 * observed / c.rows.length}%` }} />
        </div>
      </div>
      {c.differential && view !== "testing" && (
        <Card data-differential="true">
          <CardHeader><CardTitle>Lecture croisée des limiteurs · recherche</CardTitle></CardHeader>
          <CardContent className="space-y-4 break-words">
            <section><h3 className="font-semibold">{c.differential.gIndex.label}</h3>
              <p className="text-sm">{c.differential.gIndex.note}</p></section>
            <div className="grid gap-3 sm:grid-cols-2">
              {c.differential.axes.map((axis: NonNullable<Scenario["differential"]>["axes"][number]) =>
                <section key={axis.label} className="rounded-lg border p-3 min-w-0">
                  <h3 className="font-medium">{axis.label}</h3>
                  {axis.metrics.map(m => <p key={m.id} className="text-sm tabular-nums">{m.label} : {m.value} · {m.status}</p>)}
                  <p className="text-sm text-muted-foreground mt-2">{axis.explain}</p>
                </section>)}
            </div>
            <p className="text-sm">{c.differential.testingText}</p>
            {view === "briefLocal" && <div className="space-y-3">
              <h3 className="font-semibold">Rapport coach · aperçu</h3><p className="text-sm">{c.differential.coachText}</p>
              <h3 className="font-semibold">Rapport athlète · aperçu pédagogique</h3><p className="text-sm">{c.differential.athleteText}</p>
            </div>}
          </CardContent>
        </Card>
      )}
      {g && <MetricCard key={`${c.id}-g-index`} row={g} expanded={view === "briefLocal"} />}
      <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
        {c.rows.filter((r: Row) => r.id !== "g_index").map((r: Row) => <MetricCard key={`${c.id}-${r.id}`} row={r} expanded={view === "briefLocal"} />)}
      </div>
      {!!c.shortGroups.length && <Card>
        <CardHeader><CardTitle>Records : activités sources distinctes</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {c.shortGroups.map((group: Scenario["shortGroups"][number], index: number) => <section key={index}>
            <h4 className="font-semibold">{group.context}</h4>
            <p className="text-sm">{group.groups.map((w: string, i: number) => `Activité ${i + 1} : ${w}`).join(" · ")} — fenêtres d’une même activité non indépendantes.</p>
            <ul className="list-disc pl-5 text-sm">{group.cells.map((cell: {duration: number; state: string}) => <li key={cell.duration}>{cell.duration} s : {cell.state}</li>)}</ul>
          </section>)}
        </CardContent>
      </Card>}
      {!!(c.dependencies.length || c.shared.length) && <Card>
        <CardHeader><CardTitle>Dépendances à ne pas compter deux fois</CardTitle></CardHeader>
        <CardContent className="space-y-2 text-sm">
          {c.dependencies.map((d: {metric: string; from: string[]}, i: number) => <p key={i}>{d.metric} dépend de {d.from.join(" + ")}</p>)}
          {c.shared.map((group: string[], i: number) => <p key={i}>{group.join(" + ")} : source partagée</p>)}
        </CardContent>
      </Card>}
    </div>
  );
}

export default function SignatureCoachHarness() {
  const [id, setId] = useState(cases[0].id);
  const c = cases.find((scenario: Scenario) => scenario.id === id) || cases[0];
  return (
    <main className="coach-dashboard max-w-5xl mx-auto p-3 sm:p-6 space-y-4 min-w-0" data-bevel-section="dashboard">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0"><img src={logo} className="h-10 w-10 object-contain rounded-lg bg-white" alt="Two For Coaching" /><span className="font-semibold">TFCL 2.1</span></div>
        <Badge variant="outline">Aperçu · lecture seule</Badge>
      </div>
      <header>
        <div className="dashboard-masthead flex items-end p-4 sm:p-8 text-white">
          <div className="min-w-0"><h1 className="font-semibold break-words">Profil physiologique</h1><p className="text-sm mt-2">Aperçu coach · données fictives</p></div>
        </div>
        <div className="athlete-context p-4 grid grid-cols-1 gap-3">
          <label className="text-sm font-medium flex flex-col gap-1 min-w-0" htmlFor="scenario">Scénario fictif
            <select id="scenario" value={id} onChange={e => setId(e.target.value)} className="ui-field w-full min-w-0 min-h-11 px-2 rounded-lg border border-border bg-background text-foreground">
              {cases.map((s: Scenario) => <option key={s.id} value={s.id}>{s.label}</option>)}
            </select>
          </label>
          <div className="min-w-0 text-sm"><p className="font-medium">{sports[c.sport] ?? c.sport} · {objectives[c.objective] ?? c.objective}</p><p>{ambitionText(c)}</p></div>
        </div>
      </header>
      <Tabs defaultValue="compass" className="min-w-0">
        <TabsList aria-label="Vues du profil" className="grid h-auto w-full grid-cols-2 sm:grid-cols-4">
          {VIEWS.map((view: string) => <TabsTrigger key={view} value={view} data-view={view} className="min-h-11 whitespace-normal">{headings[view][0]}</TabsTrigger>)}
        </TabsList>
        {VIEWS.map((view: string) => <TabsContent key={view} value={view} className="mt-4"><ReviewPanel c={c} view={view} /></TabsContent>)}
      </Tabs>
      <footer className="text-sm text-muted-foreground">Aucun indice ou seuil de faiblesse validé. Aucun test prescrit ou dispensé, aucune modification du plan, aucun export.</footer>
    </main>
  );
}
