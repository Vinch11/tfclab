/**
 * Bêta scientifique — scénarios d'essai fictifs.
 * Coach only. Chaque scénario est un bilan inventé, lu par le même lecteur natif et la même projection
 * que les dossiers ; la saisie manuelle reste locale et n'est jamais enregistrée. Aucun backend, moteur
 * de plan, fiche athlète ni Nolio : voir src/lib/beta/AGENTS.md.
 */
import { useMemo, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BetaSources, ExperimentalZone } from "@/components/beta/CrossReadingPanel";
import { BetaReadingBody, type DossierBetaView } from "@/components/beta/DossierBetaReading";
import { buildBetaProjection } from "@/lib/beta/betaProjection";
import type { DossierSnapshot } from "@/lib/beta/fromDossier";
import { BETA_SCENARIOS, SCENARIO_TODAY } from "@/lib/beta/scenarios";

const SECTIONS: { id: DossierBetaView; label: string }[] = [
  { id: "compass", label: "Compass et hiérarchie" },
  { id: "brief", label: "Brief" },
  { id: "reports", label: "Rapports" },
];
const MANUAL = "manuel";
const WATERMARK = "BÊTA · scénario fictif · lecture non validée";

type ManualField = "ftp" | "pmax_5s" | "p30s_w" | "p60s_w" | "map5min_w" | "vma" | "pace_threshold_sec_per_km" | "sprint_15s_distance";
const MANUAL_FIELDS: { key: ManualField; label: string }[] = [
  { key: "ftp", label: "Vélo · FTP (W)" },
  { key: "pmax_5s", label: "Vélo · puissance 5 s (W)" },
  { key: "p30s_w", label: "Vélo · puissance 30 s (W)" },
  { key: "p60s_w", label: "Vélo · puissance 60 s (W)" },
  { key: "map5min_w", label: "Vélo · puissance 5 min (W)" },
  { key: "vma", label: "Course · VMA (km/h)" },
  { key: "pace_threshold_sec_per_km", label: "Course · allure soutenue (s/km)" },
  { key: "sprint_15s_distance", label: "Course · sprint 15 s (m)" },
];

const numberOrNull = (raw: string): number | null => {
  const t = raw.trim().replace(",", ".");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
};

export default function BetaPage() {
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [manual, setManual] = useState<Partial<Record<ManualField, string>>>({});
  const [manualGoal, setManualGoal] = useState("IM");

  const scenarioId = params.get("scenario") === MANUAL || BETA_SCENARIOS.some((s) => s.id === params.get("scenario"))
    ? (params.get("scenario") as string) : BETA_SCENARIOS[0].id;
  const section: DossierBetaView = SECTIONS.some((s) => s.id === params.get("section")) ? (params.get("section") as DossierBetaView) : "compass";
  const setParam = (key: string, value: string) => setParams((prev) => { const next = new URLSearchParams(prev); next.set(key, value); return next; }, { replace: true });

  const scenario = BETA_SCENARIOS.find((s) => s.id === scenarioId);
  const projection = useMemo(() => {
    if (scenario) return buildBetaProjection(scenario.snapshot, { goal: scenario.goal, ambition: scenario.ambition, stableHierarchy: scenario.stableHierarchy, today: SCENARIO_TODAY });
    // Saisie locale : provenance non déclarée, le lecteur natif la signale comme telle.
    const snapshot: DossierSnapshot = { id: "saisie-locale", date: SCENARIO_TODAY, source: "manual" };
    for (const f of MANUAL_FIELDS) snapshot[f.key] = numberOrNull(manual[f.key] ?? "");
    return buildBetaProjection(snapshot, { goal: manualGoal, ambition: "age_group", stableHierarchy: [], today: SCENARIO_TODAY });
  }, [scenario, manual, manualGoal]);

  return (
    <div className="min-h-screen bg-background" data-testid="beta-page">
      <div aria-hidden className="pointer-events-none fixed inset-0 z-0 hidden items-center justify-center print:flex">
        <p className="-rotate-[30deg] whitespace-nowrap text-5xl font-bold text-foreground/10">{WATERMARK}</p>
      </div>

      <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-xl print:static">
        <div className="container mx-auto flex flex-wrap items-center justify-between gap-2 px-3 py-3 sm:px-4 md:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => navigate("/")} className="h-11 shrink-0 gap-1.5 px-2 print:hidden" data-testid="beta-back">
              <ArrowLeft className="h-4 w-4" aria-hidden /> <span className="hidden sm:inline">Retour au dossier athlète</span><span className="sm:hidden">Retour</span>
            </Button>
            <h1 className="truncate text-base font-bold text-foreground sm:text-lg">Bêta · scénarios d'essai fictifs</h1>
          </div>
        </div>
        <p data-testid="beta-watermark" role="note"
          className="border-t border-dashed border-primary/50 bg-primary/10 px-3 py-1.5 text-center text-[11px] font-semibold uppercase tracking-[0.14em] text-primary">
          {WATERMARK}
        </p>
      </header>

      <main className="container relative z-10 mx-auto space-y-4 px-3 py-4 sm:px-4 md:px-6">
        <Card className="print:hidden">
          <CardHeader className="pb-3">
            <CardTitle className="text-base">Scénario de lecture</CardTitle>
            <p className="text-sm text-muted-foreground">
              Bilans fictifs lus par le même lecteur que les dossiers : aucune valeur de G-Index n'est saisie. Aucune fiche athlète, aucun bilan, aucun plan ni Nolio n'est lu ou modifié depuis cet écran.
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1">
              <Label htmlFor="beta-scenario" className="text-xs">Scénario</Label>
              <Select value={scenarioId} onValueChange={(v) => setParam("scenario", v)}>
                <SelectTrigger id="beta-scenario" className="h-11 w-full sm:max-w-md" data-testid="beta-scenario"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {BETA_SCENARIOS.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}
                  <SelectItem value={MANUAL}>Saisie manuelle locale (non enregistrée)</SelectItem>
                </SelectContent>
              </Select>
              {scenario && <p className="text-xs text-muted-foreground">{scenario.description} Objectif {scenario.goal} · ambition {scenario.ambition}.</p>}
            </div>
            {!scenario && (
              <div data-testid="beta-manual" className="space-y-3">
                <p className="text-xs text-muted-foreground">Saisie locale à partir de Testing Days déjà réalisés. Rien n'est enregistré : les valeurs disparaissent au rechargement. La provenance n'étant pas déclarée, le lecteur natif le signale.</p>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="space-y-1">
                    <Label htmlFor="beta-goal" className="text-xs">Objectif</Label>
                    <Select value={manualGoal} onValueChange={setManualGoal}>
                      <SelectTrigger id="beta-goal" className="h-11"><SelectValue /></SelectTrigger>
                      <SelectContent>{["IM", "703", "Olympic", "Sprint", "Marathon", "Semi", "10km", "5K"].map((g) => <SelectItem key={g} value={g}>{g}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  {MANUAL_FIELDS.map((f) => (
                    <div key={f.key} className="space-y-1">
                      <Label htmlFor={`beta-${f.key}`} className="text-xs">{f.label}</Label>
                      <Input id={`beta-${f.key}`} inputMode="decimal" className="h-11" placeholder="Non renseigné" value={manual[f.key] ?? ""}
                        onChange={(e) => setManual((m) => ({ ...m, [f.key]: e.target.value }))} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        <Tabs value={section} onValueChange={(v) => setParam("section", v)}>
          <div className="-mx-3 overflow-x-auto px-3 print:hidden">
            <TabsList className="h-auto w-max">
              {SECTIONS.map((s) => <TabsTrigger key={s.id} value={s.id} className="min-h-[40px]">{s.label}</TabsTrigger>)}
            </TabsList>
          </div>
        </Tabs>

        <ExperimentalZone title={SECTIONS.find((s) => s.id === section)!.label} testId="beta-scenario-zone">
          <BetaReadingBody projection={projection} view={section} sameDossierNote={false} athleteName={scenario ? scenario.label : "Saisie manuelle locale"} />
        </ExperimentalZone>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <BetaSources />
          <Button variant="outline" onClick={() => window.print()} className="h-11 gap-2 print:hidden" data-testid="beta-print">
            <Printer className="h-4 w-4" aria-hidden /> Imprimer l'aperçu bêta
          </Button>
        </div>
      </main>
    </div>
  );
}
