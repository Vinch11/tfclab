import { declaredObjective } from "@/lib/declaredObjective";
import { UnassignedObjectiveProfile } from "@/components/UnassignedObjectiveProfile";
/**
 * EssentielsPage — Les 8 piliers TFCL avec graphiques, lecture, pédagogie + export PDF.
 */

import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Sparkles, Download, ArrowRight, Info, HelpCircle } from "lucide-react";
import { useAthletes } from "@/contexts/AthleteContext";
import { useDashboardAnalysis } from "@/hooks/useDashboardAnalysis";
import { ReferenceGauge } from "@/components/charts/ReferenceGauge";
import {
  computeEssentielsData,
  formatNumber,
  formatPillarValue,
  type PillarData,
  type PillarMetric,
} from "@/lib/essentiels/computeEssentielsData";
import { buildEssentielsHTML } from "@/lib/essentiels/buildEssentielsHTML";
import { PillarVisual } from "@/components/essentiels/PillarVisuals";
import { openPrintableHTML } from "@/lib/openPrintableHTML";
import { cn } from "@/lib/utils";

const STATUS_STYLES: Record<
  string,
  { color: string; bg: string; border: string; label: string; Icon: typeof Info }
> = {
  missing: {
    color: "text-slate-500",
    bg: "bg-slate-50 dark:bg-slate-500/10",
    border: "border-slate-200 dark:border-slate-500/30",
    label: "Données insuffisantes",
    Icon: HelpCircle,
  },
  info: {
    color: "text-blue-600",
    bg: "bg-blue-50 dark:bg-blue-500/10",
    border: "border-blue-200 dark:border-blue-500/30",
    label: "Information",
    Icon: Info,
  },
};

function MetricGauge({ m }: { m: PillarMetric }) {
  const hasGauge = m.reference != null && m.reference > 0 && m.value != null;
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <span className="text-sm font-medium">{m.label}</span>
        {!hasGauge && <span className="text-sm font-semibold tabular-nums">
          {m.value == null ? "Données insuffisantes" : formatPillarValue(m)}
        </span>}
      </div>
      {hasGauge && <ReferenceGauge name={m.label} value={m.value} target={m.reference}
        unit={m.unit} range={m.range} />}
      {!hasGauge && m.reference != null && <p className="text-xs text-muted-foreground">
        Repère TFCL · {formatNumber(m.reference)} {m.unit}
      </p>}
      {m.source && <p className="text-xs text-muted-foreground">{m.source}</p>}
    </div>
  );
}

function PillarCard({
  p,
  ctx,
}: {
  p: PillarData;
  ctx: React.ComponentProps<typeof PillarVisual>["ctx"];
}) {
  const s = STATUS_STYLES[p.status];
  const Icon = s.Icon;
  return (
    <Card className={cn("overflow-hidden border-2 transition-all hover:shadow-lg", s.border)}>
      <div className={cn("flex items-center gap-3 px-4 py-3 border-b", s.bg)}>
        <div
          className={cn(
            "w-9 h-9 rounded-xl flex items-center justify-center font-bold text-base shrink-0 shadow-sm",
            "bg-background",
            s.color,
          )}
        >
          {p.number}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm leading-tight text-foreground">{p.title}</h3>
          <div className={cn("flex items-center gap-1 text-[11px] mt-0.5", s.color)}>
            <Icon className="h-3 w-3" />
            <span className="font-medium">{s.label}</span>
          </div>
        </div>
      </div>

      <CardContent className="p-4 space-y-4">
        {/* Visualisation dédiée */}
        <PillarVisual p={p} ctx={ctx} />

        {/* Métriques chiffrées avec jauge */}
        {p.metrics.length > 0 && <div className="space-y-4">
          {p.metrics.map(m => <MetricGauge key={m.label} m={m} />)}
        </div>}

        <div
          className={cn(
            "text-xs leading-relaxed p-3 rounded-md border-l-2",
            s.bg,
            s.border,
            "border-l-current",
            s.color,
          )}
        >
          <span className="font-semibold">Lecture · </span>
          <span className="text-foreground/90">{p.interpretation}</span>
        </div>

        <Accordion type="single" collapsible>
          <AccordionItem value="more" className="border-b-0">
            <AccordionTrigger className="text-xs py-1.5 hover:no-underline">
              Définition · Pourquoi · Comment agir
            </AccordionTrigger>
            <AccordionContent className="text-xs space-y-2.5 pt-2">
              <div>
                <div className="font-semibold text-foreground mb-0.5">Définition</div>
                <p className="text-muted-foreground leading-relaxed">{p.definition}</p>
              </div>
              <div>
                <div className="font-semibold text-foreground mb-0.5">Pourquoi c'est important</div>
                <p className="text-muted-foreground leading-relaxed">{p.whyMatters}</p>
              </div>
              <div>
                <div className="font-semibold text-foreground mb-0.5">Comment on agit</div>
                <p className="text-muted-foreground leading-relaxed">{p.howToAct}</p>
              </div>
              <div className="text-[10px] text-muted-foreground/70 italic border-t pt-2">
                Source · {p.source}
              </div>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </CardContent>
    </Card>
  );
}

export default function EssentielsPage() {
  const navigate = useNavigate();
  const { athletes, currentAthlete, setSelectedAthleteId } = useAthletes();
  const analysis = useDashboardAnalysis();
  const [activeTab, setActiveTab] = useState("essentiels");
  const [staffMode, setStaffMode] = useState(
    () => localStorage.getItem("vlab-staff-mode") === "true",
  );

  const bundle = useMemo(
    () => analysis.pending ? null : computeEssentielsData(analysis),
    [analysis],
  );

  const handleExportPDF = () => {
    if (!bundle) return;
    const html = buildEssentielsHTML(bundle);
    openPrintableHTML(html, {
      responsive: true,
      filenameHint: `Essentiels TFCL — ${bundle.athleteName}`,
    });
  };

  return (
    <SidebarLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      staffMode={staffMode}
      onStaffModeChange={(v) => {
        setStaffMode(v);
        localStorage.setItem("vlab-staff-mode", String(v));
      }}
    >
      <div className="max-w-5xl mx-auto space-y-4 sm:space-y-6 animate-fade-in">
        {/* Header */}
        <div className="hub-heading flex items-start sm:items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div className="p-1.5 sm:p-2 rounded-lg sm:rounded-xl bg-primary/10 shrink-0">
              <Sparkles className="h-5 w-5 sm:h-6 sm:w-6 text-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-2xl font-bold text-foreground">Essentiels</h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                Les 8 piliers TFCL — chiffres, graphiques, pédagogie
              </p>
            </div>
          </div>
          <Button
            onClick={handleExportPDF}
            disabled={!bundle}
            size="sm"
            className="shrink-0"
          >
            <Download className="h-4 w-4 mr-1.5" />
            Export PDF
          </Button>
        </div>

        {/* Sélecteur athlète */}
        <Card>
          <CardContent className="p-3 sm:p-4 flex flex-col sm:flex-row sm:items-center gap-3">
            <span className="text-xs sm:text-sm font-medium text-muted-foreground shrink-0">
              Athlète
            </span>
            <Select
              value={currentAthlete?.id ?? ""}
              onValueChange={(id) => setSelectedAthleteId(id)}
            >
              <SelectTrigger className="w-full sm:w-72">
                <SelectValue placeholder="Sélectionner un athlète" />
              </SelectTrigger>
              <SelectContent>
                {athletes.map((a) => (
                  <SelectItem key={a.id} value={a.id}>
                    {a.nom} · {a.objectif}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {bundle && (
              <Badge variant="secondary" className="text-[10px] sm:text-xs">
                Bilan du {bundle.snapshotDate.split("-").reverse().join("/")} · {bundle.athleteObjectif}
              </Badge>
            )}
          </CardContent>
        </Card>

        {!bundle && currentAthlete && !declaredObjective(currentAthlete.objectif) && <UnassignedObjectiveProfile snapshot={analysis.effectiveCloudSnapshot} athleteId={currentAthlete.id} />}
        {!bundle && (!currentAthlete || !!declaredObjective(currentAthlete.objectif)) && (
          <Card className="border-dashed">
            <CardContent className="py-6 text-center text-sm text-muted-foreground">
              {analysis.pending ? "Chargement du bilan et des chronos…" : currentAthlete
                ? "Aucun bilan pour cet athlète. Ajoute un bilan depuis sa fiche."
                : "Sélectionne un athlète pour afficher ses 8 essentiels."}
            </CardContent>
          </Card>
        )}

        {bundle && (
          <div className="grid gap-3 sm:gap-4 grid-cols-1 lg:grid-cols-2">
            {bundle.pillars.map((p) => (
              <PillarCard
                key={currentAthlete?.id + p.id}
                p={p}
                ctx={{
                  profiles: bundle.profiles,
                  athleteName: bundle.athleteName,
                  completeness: bundle.completeness,
                }}
              />
            ))}
          </div>
        )}

        {/* Footer */}
        <Card className="border-dashed border-primary/20 bg-primary/5">
          <CardContent className="py-3 sm:py-4 px-3 sm:px-6 flex flex-col sm:flex-row items-center justify-between gap-2 text-center sm:text-left">
            <p className="text-xs sm:text-sm text-muted-foreground">
              Retrouve les mesures et leurs sources dans les analyses du dashboard.
            </p>
            <Button
              size="sm"
              variant="outline"
              onClick={() => navigate("/?vue=analyses")}
              className="shrink-0"
            >
              Voir les analyses <ArrowRight className="h-3.5 w-3.5 ml-1" />
            </Button>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}
