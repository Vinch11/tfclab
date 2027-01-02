import {fitObstacleLabels,FIT_OBSTACLE_LABELS} from "@/lib/beta/goalFit";
import { REVIEW_STATES } from "@/lib/beta/limiterReview";
import { useEffect, useMemo, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ClipboardCopy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { BETA_ROUTE, useVersionMode } from "@/components/beta/VersionSwitch";
import { BetaCompassChart, BetaSources, ExperimentalZone, GIndexPanel, ObservationsPanel } from "@/components/beta/CrossReadingPanel";
import { athleteInterpretation, coachInterpretation } from "@/lib/beta/crossReading";
import { ACTIONS_NOTE, PROFILE_CONTEXT_NOTE, SPORT_LABEL, buildBetaProjection, type BetaHierarchyRow, type BetaProjection } from "@/lib/beta/betaProjection";
import {readTestingDayPair,type PairSnapshot} from "@/lib/beta/testingDayPair";
import {TestingDaySelector} from "@/components/beta/TestingDaySelector";
import {durabilityDisplay,type DurabilityTestRecord} from "@/lib/beta/durabilityEvidence";
import type {HoldTestRecord} from "@/lib/beta/holdEvidence";
import type {ArchiveTestRecord} from "@/lib/beta/testArchiveReview";
import {BetaVisualSummary} from "@/components/beta/BetaVisualSummary";
import {validTestDate} from "@/lib/testMeasurementReview";
import type { DossierSnapshot,StableLimiterDetail } from "@/lib/beta/fromDossier";

export type DossierBetaView = "compass" | "brief" | "reports";

export interface DossierBetaInput {
  goal: string | null | undefined;
  ambition: string;
  age?: number | null;
  profileCss?: number | null;
  performanceGoal?: unknown;
  /** Le bilan de référence déjà utilisé par l'écran stable : le même objet, jamais une copie. */
  snapshot: DossierSnapshot | null;
  athleteId?:string;
  comparisonSnapshots?:readonly PairSnapshot[];
  durabilityTests?:readonly DurabilityTestRecord[];
  holdTests?:readonly HoldTestRecord[];
  archiveTests?:readonly ArchiveTestRecord[];
  /** Rangs structurés de référence du Brief IA TFCL 2.1 (ordre/exclusions validés du coach). */
  stableHierarchy?: string[];
  stableLimiterDetails?: readonly StableLimiterDetail[];
  /** Date de lecture ; seulement fixée par les scénarios d'essai, pour des résultats reproductibles. */
  today?: string;
}

/** Projection bêta du dossier ouvert ; null en TFCL 2.1, pour que rien de bêta ne soit calculé ni utilisé. */
export function useBetaProjection(input: DossierBetaInput | null): BetaProjection | null {
  const { beta,testingDaySelection } = useVersionMode();
  const athleteId=input?.athleteId,comparisonSnapshots=input?.comparisonSnapshots,durabilityTests=input?.durabilityTests,archiveTests=input?.archiveTests,holdTests=input?.holdTests,performanceGoal=input?.performanceGoal;
  const profileCss = input?.profileCss;
  const goal = input?.goal, ambition = input?.ambition, age = input?.age, snapshot = input?.snapshot, today = input?.today;
  const key = JSON.stringify(input?.stableHierarchy ?? []);
  const detailKey = JSON.stringify(input?.stableLimiterDetails ?? []);
  const enabled = beta && input !== null;
  return useMemo(() => enabled && ambition !== undefined && snapshot !== undefined
    ? buildBetaProjection(snapshot, { goal, ambition, age, profileCss, performanceGoal, today, athleteId, comparisonSnapshots, durabilityTests, archiveTests, holdTests, stableHierarchy: JSON.parse(key), stableLimiterDetails: JSON.parse(detailKey) },
      athleteId&&comparisonSnapshots ? readTestingDayPair(testingDaySelection,comparisonSnapshots,athleteId,validTestDate(today)?today:new Date().toISOString().slice(0,10)):null) : null,
    [enabled, goal, ambition, age, profileCss, performanceGoal, snapshot, key, detailKey, today,athleteId,comparisonSnapshots,durabilityTests,archiveTests,holdTests,testingDaySelection]);
}

interface Props extends DossierBetaInput {
  view: DossierBetaView;
  athleteId: string;
  athleteName: string;
  className?: string;
  /** Brief bêta (partie A stable + partie B expérimentale), proposé par des boutons distincts. */
  onCopyBetaBrief?: (p: BetaProjection) => void;
  onDownloadBetaBrief?: (p: BetaProjection) => void;
}

const TITLE: Record<DossierBetaView, string> = { compass: "Compass bêta", brief: "Brief bêta", reports: "Rapports bêta" };

/** Hiérarchie bêta : rangs stables de référence d'un côté, nouvelles pistes à examiner de l'autre (jamais classées). */
function HierarchyLadder({ rows, note, rerankNote }: { rows: BetaHierarchyRow[]; note: string | null; rerankNote: string }) {
  const group = (title: string, items: BetaHierarchyRow[], testId: string, empty: string | null) => (
    <div data-testid={testId}>
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{title}</p>
      {items.length === 0 && empty && <p className="mt-1 text-xs text-muted-foreground">{empty}</p>}
      <ol className="mt-2 space-y-2">
        {items.map((r) => (
          <li key={r.kind + r.label} data-testid={`dossier-beta-rank-${r.kind}`} className="flex items-start gap-3">
            <span className={cn("mt-0.5 inline-flex min-h-7 shrink-0 items-center justify-center whitespace-nowrap rounded-full px-2.5 text-xs font-semibold tabular-nums",
              r.rank == null ? "border border-dashed border-primary/60 text-primary" : "bg-primary text-primary-foreground")}>
              {r.rankLabel}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-foreground">{r.label}</span>
              {r.stableStatusLabel&&<span className="block text-xs text-muted-foreground" data-testid="beta-stable-rank-status">Statut Stable : {r.stableStatusLabel}</span>}
              <>{r.stableComparison&&<span className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs tabular-nums text-muted-foreground"><span>Valeur Stable <b className="text-foreground">{r.stableComparison.value?.toLocaleString("fr-FR",{maximumFractionDigits:2})??"—"}</b></span><span>Cible Stable <b className="text-foreground">{r.stableComparison.target?.toLocaleString("fr-FR",{maximumFractionDigits:2})??"—"}</b></span></span>}</>
              {r.review&&<div data-testid="beta-rank-review" data-review-state={r.review.state} className="mt-2 space-y-1.5">
                <span className="inline-flex max-w-full rounded-md border border-sky-600/25 bg-sky-500/5 px-2 py-1 text-[11px] font-medium leading-tight text-foreground">{REVIEW_STATES[r.review.state]}</span>
                {r.review.observations.length>0&&<div className="grid gap-1 sm:grid-cols-2">{r.review.observations.map(o=><div key={o.label} className="min-w-0 rounded-lg bg-muted/50 px-2 py-1.5"><span className="block text-[10px] leading-tight text-muted-foreground">{o.label}</span><b className="block break-words text-xs tabular-nums">{o.value}</b><span className="block text-[10px] leading-tight text-muted-foreground">{o.status}</span></div>)}</div>}
                <p className="text-[11px] leading-snug text-muted-foreground">{r.review.check}</p>
              </div>}
              <details className="mt-0.5 text-xs text-muted-foreground"><summary className="cursor-pointer font-medium">Justification et données</summary><p className="mt-1 leading-snug">{r.detail}</p></details>
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
  return (
    <div data-testid="dossier-beta-hierarchy" className="rounded-2xl bg-card p-3 sm:p-4">
      <p className="text-sm font-medium text-foreground">Hiérarchie bêta des limiteurs</p>
      <p className="mt-1 text-xs text-muted-foreground">Nature de la lecture Bêta, pas une validation du rang ni un nouvel ordre.</p>
      <div className="mt-2 grid gap-4 md:grid-cols-2">
        {group("Rangs stables de référence · Brief IA TFCL 2.1", rows.filter((r) => r.kind === "stable"), "dossier-beta-stable-ranks", note)}
        {group("Nouvelles pistes à examiner · non classées", rows.filter((r) => r.kind !== "stable"), "dossier-beta-pistes", null)}
      </div>
      <details className="mt-3 text-xs leading-snug text-muted-foreground" data-testid="dossier-beta-rerank-note"><summary className="cursor-pointer font-medium">Comment sont établis les rangs ?</summary><p className="mt-1">{rerankNote}</p></details>
    </div>
  );
}

/**
 * Lecture bêta du dossier ouvert : rendue seulement quand le coach a choisi « Bêta », sous l'écran
 * stable inchangé. Lecture seule : ne modifie ni le bilan, ni la fiche, ni aucune action.
 */
/** Corps commun de la lecture bêta : rendu à partir d'une projection, pour un dossier comme pour un scénario d'essai. */
export function BetaReadingBody({ projection, view, athleteName, sameDossierNote = true, onCopyBetaBrief, onDownloadBetaBrief }: {
  projection: BetaProjection; view: DossierBetaView; athleteName: string; sameDossierNote?: boolean;
  onCopyBetaBrief?: (p: BetaProjection) => void; onDownloadBetaBrief?: (p: BetaProjection) => void;
}) {
  const { readings, hierarchy, bilanLabel, profileContextLabel } = projection;
  const several = readings.length > 1;
  return (
    <div className="space-y-3">
      <p className="text-xs leading-relaxed text-muted-foreground" data-testid="dossier-beta-context">
        {sameDossierNote ? "Même dossier que TFCL 2.1 : " : ""}<span className="font-medium text-foreground">{athleteName}</span> · {bilanLabel}. {ACTIONS_NOTE}
        <span className="block mt-1" data-testid="dossier-beta-profile-context">{profileContextLabel}. {PROFILE_CONTEXT_NOTE}</span>
      </p>
      {projection.testingDayPair&&<section data-testid="testing-day-result" className="rounded-2xl bg-card p-3 sm:p-4 space-y-2">
        <h4 className="text-sm font-medium">Deux Testing Days choisis · {SPORT_LABEL[projection.testingDayPair.sport]}</h4>
        <ul className="list-disc pl-4 space-y-1 text-xs text-muted-foreground">{projection.testingDayPair.coachLines.map(l=><li key={l}>{l}</li>)}</ul>
      </section>}
      <BetaVisualSummary projection={projection}/>
      <HierarchyLadder rows={hierarchy} note={projection.stableNote} rerankNote={projection.rerankNote} />
      <details className="rounded-2xl border border-border/60 p-3 sm:p-4" data-testid="beta-deep-reading"><summary className="cursor-pointer text-sm font-semibold">Analyse détaillée par discipline et provenance</summary><div className="mt-3 space-y-3">
      {projection.vo2Evidence.length > 0 && <section data-testid="dossier-beta-vo2" className="rounded-2xl bg-card p-3 sm:p-4 space-y-2">
        <h4 className="text-sm font-medium text-foreground">VO₂max : provenance du bilan</h4>
        {projection.vo2Evidence.map(e=><div key={e.label}><p className="text-sm font-medium">{e.label}</p><p className="text-xs leading-relaxed text-muted-foreground">{e.detail}</p></div>)}
      </section>}
      {projection.otherNativeEvidence.length > 0 && <section data-testid="dossier-beta-other-native" className="rounded-2xl bg-card p-3 sm:p-4 space-y-2">
        <h4 className="text-sm font-medium text-foreground">Autres repères du dossier</h4>
        {projection.otherNativeEvidence.map(e=><details key={e.id} data-testid={`beta-native-${e.id}`}>
          <summary className="text-sm font-medium cursor-pointer">{e.label} · {e.display}</summary>
          <p className="text-xs leading-relaxed text-muted-foreground mt-1">{e.detail}</p>
        </details>)}
      </section>}
      {readings.map(({ sport, reading }) => (
        <section key={sport} data-testid={`dossier-beta-${sport}`} className="space-y-2">
          {several && <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{SPORT_LABEL[sport]}</h4>}
          <GIndexPanel reading={reading} />
          {view === "compass" && <><BetaCompassChart reading={reading} /><ObservationsPanel reading={reading} /></>}
          {view === "brief" && (
            <div className="rounded-2xl bg-card p-3" data-testid="dossier-beta-brief-conclusions">
              <p className="mb-1 text-xs font-semibold text-foreground">Conclusions expérimentales · séparées de la prescription</p>
              <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">{coachInterpretation(reading).map((l) => <li key={l}>{l}</li>)}</ul>
            </div>
          )}
          {view === "reports" && (
            <div className="grid gap-2 sm:grid-cols-2">
              {([["Rapport coach · lecture bêta", coachInterpretation(reading)], ["Rapport athlète · lecture bêta", athleteInterpretation(reading)]] as const).map(([title, lines]) => (
                <div key={title} className="rounded-2xl bg-card p-3" data-testid="dossier-beta-report-text">
                  <p className="mb-1 text-xs font-semibold text-foreground">{title}</p>
                  <ul className="list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">{lines.map((l) => <li key={l}>{l}</li>)}</ul>
                </div>
              ))}
            </div>
          )}
        </section>
      ))}
      {projection.durabilityEvidence.length>0&&<section data-testid="dossier-beta-durability" className="rounded-2xl bg-card p-3 sm:p-4 space-y-3">
        <h4 className="text-sm font-semibold">Durabilité · sorties longues et deux blocs</h4>
        <p className="text-xs text-muted-foreground">Deux méthodes distinctes, sur les enregistrements existants. Aucun verdict ni nouvelle obligation de test.</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {projection.durabilityEvidence.map(d=><div key={d.sport} data-testid={`durability-${d.sport}`} className="rounded-xl border border-border/60 px-3 py-2 space-y-2">
            <h5 className="text-sm font-medium">{SPORT_LABEL[d.sport]}</h5>
            {([["Best20 · sorties longues",d.long],["Découplage · deux blocs",d.pair]] as const).map(([label,r])=><details key={label}>
              <summary className="cursor-pointer text-xs text-muted-foreground">{label} <span className="block text-base font-semibold tabular-nums text-foreground">{durabilityDisplay(r)}</span></summary>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{r.detail}</p>
            </details>)}
            {d.laterPair&&<details data-testid="durability-later-pair">
              <summary className="cursor-pointer text-xs text-muted-foreground">Observation pairée postérieure — hors bilan <span className="block text-base font-semibold tabular-nums text-foreground">{durabilityDisplay(d.laterPair)}</span></summary>
              <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{d.laterPair.detail} Cette observation ne remplace pas celle du bilan et ne change ni son Goal Fit ni son rang.</p>
            </details>}
            <p className="text-xs text-muted-foreground">{d.coachLines.at(-1)}</p>
          </div>)}
        </div>
      </section>}
      <section data-testid="dossier-beta-goal-fit" className="rounded-2xl bg-card p-3 sm:p-4 space-y-3">
        <h4 className="text-sm font-semibold">Goal Fit · adéquation à l'objectif</h4>
        <p className="text-xs leading-relaxed text-muted-foreground">{projection.goalFit.contextLine} {projection.goalFit.note}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {projection.goalFit.rows.map(r=><details key={r.id} className="rounded-xl border border-border/60 px-3 py-2" data-testid={`goal-fit-${r.id}`}>
            <summary className="cursor-pointer space-y-1">
              <span className="text-xs text-muted-foreground">{SPORT_LABEL[r.sport]} · {r.label}</span>
              <span className="block text-base font-semibold tabular-nums">{r.display}</span>
              <span className="block text-xs text-muted-foreground">{r.reference??"Pas de repère applicable"} · {r.relation==="non_evalue"?"Non évalué":r.relation==="position_arithmetique"?"Écart arithmétique":r.relation==="position_experimentale"?"Position expérimentale":"Repère descriptif"}</span>
              {r.obstacles.length>0&&<span className="block text-[11px] font-medium text-muted-foreground">{fitObstacleLabels(r).join(" · ")}</span>}
              {r.gap!=null&&<span className="block text-xs font-medium">{r.gap>0?"+":""}{r.gap.toLocaleString("fr-FR",{maximumFractionDigits:2})} {r.id==="ftpkg"?"W/kg":"km/h"} d'écart arithmétique</span>}
            </summary>
            <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{r.detail}</p>
            {r.obstacles.map((o,i)=><p key={i} className="mt-1 text-xs text-muted-foreground"><strong>{FIT_OBSTACLE_LABELS[o.kind]} :</strong> {o.detail}</p>)}
            {r.inputs.length>0&&<p className="mt-1 text-xs text-muted-foreground">Entrées : {r.inputs.join(", ")}</p>}
          </details>)}
        </div>
      </section>
      </div></details>
      <details className="rounded-2xl bg-card p-3 sm:p-4" data-testid="beta-review-agenda">
        <summary className="cursor-pointer text-sm font-medium">Revue coach · vérifications avant le plan (non classées)</summary>
        <ul className="mt-2 list-disc space-y-1 pl-4 text-xs leading-relaxed text-muted-foreground">{projection.reviewLines.map(l=><li key={l}>{l}</li>)}</ul>
      </details>
      {view === "brief" && (
        <>
          <p className="text-xs leading-relaxed text-muted-foreground">
            Le Brief bêta reprend la base prescriptive de TFCL 2.1 sans la modifier (partie A) et ajoute ces conclusions dans une partie B séparée,
            marquée expérimentale, que l'IA n'a pas le droit d'utiliser pour écrire une séance. Les boutons habituels plus bas donnent toujours le Brief de TFCL 2.1.
          </p>
          <div className="flex flex-wrap gap-2 print:hidden">
            {onCopyBetaBrief && <Button type="button" variant="outline" className="min-h-11 gap-2" data-testid="beta-brief-copy" onClick={() => onCopyBetaBrief(projection)}><ClipboardCopy className="size-4" /> Copier le Brief bêta</Button>}
            {onDownloadBetaBrief && <Button type="button" variant="outline" className="min-h-11 gap-2" data-testid="beta-brief-download" onClick={() => onDownloadBetaBrief(projection)}><Download className="size-4" /> Télécharger le Brief bêta (.md)</Button>}
          </div>
        </>
      )}
      {view === "reports" && (
        <p className="text-xs leading-relaxed text-muted-foreground" data-testid="dossier-beta-reports-note">
          En bêta, les rapports coach et athlète s'ouvrent avec des lectures étiquetées bêta, intégrées aux sections de décision, de repères et de suivi.
          Tout le reste du rapport est celui de TFCL 2.1. Revenez à TFCL 2.1 pour un rapport sans ces lectures.
        </p>
      )}
    </div>
  );
}

export function DossierBetaReading({ view, athleteId, athleteName, className, onCopyBetaBrief, onDownloadBetaBrief, ...input }: Props) {
  const { setBeta,testingDaySelection,setTestingDaySelection } = useVersionMode();
  const projection = useBetaProjection({...input,athleteId});
  useEffect(()=>{
    // Another athlete never inherits the prior selection, even on return.
    if(testingDaySelection&&testingDaySelection.athleteId!==athleteId)setTestingDaySelection?.(null);
  },[athleteId,testingDaySelection,setTestingDaySelection]);
  if (!projection) return null;

  const body = (
    <div className={view === "reports" ? undefined : className} data-testid="dossier-beta" data-view={view} data-athlete-id={athleteId} data-snapshot-id={input.snapshot?.id ?? ""}>
      <ExperimentalZone title={TITLE[view]} testId="dossier-beta-zone">
        <div className="space-y-3">
          {view==="compass"&&input.comparisonSnapshots&&setTestingDaySelection&&<TestingDaySelector key={athleteId} athleteId={athleteId} snapshots={input.comparisonSnapshots}
            selection={testingDaySelection??null} onSelect={setTestingDaySelection}/>}
          <BetaReadingBody projection={projection} view={view} athleteName={athleteName} onCopyBetaBrief={onCopyBetaBrief} onDownloadBetaBrief={onDownloadBetaBrief} />
          <div className="flex flex-wrap items-center gap-2 print:hidden">
            <Button type="button" variant="ghost" size="sm" className="min-h-11" onClick={() => setBeta(false)} data-testid="dossier-beta-back">Revenir à TFCL 2.1</Button>
            <Link to={BETA_ROUTE} className="inline-flex min-h-11 items-center px-2 text-xs text-muted-foreground underline-offset-2 hover:underline">Scénarios d'essai fictifs</Link>
          </div>
          <BetaSources />
        </div>
      </ExperimentalZone>
    </div>
  );

  // Dans la fenêtre des rapports, le détail reste repliable pour laisser les boutons habituels à leur place.
  if (view === "reports") {
    return (
      <details className={className} data-testid="dossier-beta-fold">
        <summary className="flex min-h-11 cursor-pointer items-center gap-2 rounded-2xl border border-dashed border-primary/50 bg-primary/[0.04] px-3 text-sm font-medium text-primary">
          Bêta · les rapports incluent un chapitre expérimental — voir le détail
        </summary>
        <div className="pt-2">{body}</div>
      </details>
    );
  }
  return body;
}

/** Dashboard overview reuses the same projection and ladder as Compass, without
 * presenting the stable factor-gap radar as a beta decision. No new computation. */
export function BetaDashboardOverview({athleteName,...input}:DossierBetaInput & {athleteId:string;athleteName:string}){
  const {testingDaySelection,setTestingDaySelection}=useVersionMode();
  const projection=useBetaProjection(input);
  useEffect(()=>{
    if(testingDaySelection&&testingDaySelection.athleteId!==input.athleteId)setTestingDaySelection?.(null);
  },[input.athleteId,testingDaySelection,setTestingDaySelection]);
  if(!projection)return null;
  const hasComparison=projection.goalFit.rows.some(r=>r.relation!=="non_evalue");
  return <section aria-label="Tableau de bord bêta" data-testid="beta-dashboard-overview" data-athlete-id={input.athleteId} data-snapshot-id={input.snapshot?.id??""}>
    <ExperimentalZone title="Tableau de bord bêta" testId="beta-dashboard-zone">
      <div className="space-y-3">
        <p className="text-sm font-medium">{athleteName} · {projection.bilanLabel}</p>
        <p className="text-xs leading-relaxed text-muted-foreground">{projection.profileContextLabel}. {ACTIONS_NOTE}</p>
        {!hasComparison&&<p data-testid="beta-dashboard-goal-fit" className="text-xs leading-relaxed text-muted-foreground">Goal Fit : aucun indicateur comparable aux repères en l’état. Ce manque de couverture ne constitue pas un verdict sur la préparation.</p>}
        <BetaVisualSummary projection={projection}/>
        <HierarchyLadder rows={projection.hierarchy} note={projection.stableNote} rerankNote={projection.rerankNote}/>
      </div>
    </ExperimentalZone>
  </section>;
}

/**
 * Vue Compass en bêta : le Compass bêta est la vue sélectionnée, le Compass de TFCL 2.1 reste à un onglet,
 * inchangé. En TFCL 2.1, seul le Compass stable est rendu. Le choix d'onglet vit dans l'adresse, rien n'est enregistré.
 */
export function BetaCompassView({ stable, ...props }: Omit<Props, "view" | "className"> & { stable: ReactNode }) {
  const { beta,testingDaySelection,setTestingDaySelection } = useVersionMode();
  useEffect(()=>{if(testingDaySelection&&testingDaySelection.athleteId!==props.athleteId)setTestingDaySelection?.(null);},[props.athleteId,testingDaySelection,setTestingDaySelection]);
  const [params, setParams] = useSearchParams();
  if (!beta) return <>{stable}</>;
  const showStable = params.get("compass") === "stable";
  const choose = (toStable: boolean) => setParams((prev) => {
    const next = new URLSearchParams(prev);
    if (toStable) next.set("compass", "stable"); else next.delete("compass");
    return next;
  }, { replace: true });
  const tab = (active: boolean) => cn("min-h-11 flex-1 whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
    active ? "bg-background text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground");
  return (
    <div data-testid="beta-compass-view">
      <div role="tablist" aria-label="Lecture du Compass" className="mb-3 inline-flex w-full max-w-md items-center rounded-full bg-muted p-1 print:hidden">
        <button type="button" role="tab" aria-selected={!showStable} className={tab(!showStable)} onClick={() => choose(false)}>Compass bêta</button>
        <button type="button" role="tab" aria-selected={showStable} className={tab(showStable)} onClick={() => choose(true)}>Compass TFCL 2.1</button>
      </div>
      {showStable ? stable : <DossierBetaReading view="compass" {...props} />}
    </div>
  );
}
