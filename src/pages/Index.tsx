import { SplashScreen } from "@/components/SplashScreen";
import { latestPairs } from "@/lib/diagnostic/durabilityDay";
import { fieldHoldBounds } from "@/lib/diagnostic/fieldHold";
import { readPerformanceGoal, storedPerformance, comparisonGoals } from "@/lib/coachingCompass/performanceComparison";
import { CoachDashboard } from "@/components/CoachDashboard";
import { CompassProfileComparison } from "@/components/CompassProfileComparison";
import { DashboardFactorStates } from "@/components/DashboardFactorStates";
import { buildFactorStates } from "@/lib/coachingCompass/factorStates";
import { compassFlow } from "@/lib/coachingCompass/compassFlow";
import { format } from "date-fns";
import { dashboardCoverage } from '@/lib/coachingCompass/dashboardConsistency';
import { computeCoachingCompass } from '@/lib/coachingCompass';
import { getVo2maxTarget } from '@/lib/v2/unifiedLimiterDetection';
import { pickReferenceSnapshot } from "@/lib/referenceSnapshot";
import { useState, useEffect, useMemo, useCallback } from "react";
import { usePersistedDialogState } from "@/hooks/usePersistedFormState";
import { SidebarLayout } from "@/components/SidebarLayout";
import { MetricCard } from "@/components/MetricCard";
import { TrainingZonesCard } from "@/components/TrainingZonesCard";
import { GarminZonesCard } from "@/components/GarminZonesCard";
import { PlanZonesCard } from "@/components/PlanZonesCard";
import { ZONE_GRID_MODE } from "@/lib/zones/zoneGridConfig";
import { DerivedTrainingZonesCard } from "@/components/DerivedTrainingZonesCard";
import { TestProtocols } from "@/components/TestProtocols";
import { VLamaxTestingPage } from "@/components/VLamaxTestingPage";
import { RaceChecklist } from "@/components/RaceChecklist";
import { AthleteProfile } from "@/components/AthleteProfile";
import { FeedbackNolioManager } from "@/components/FeedbackNolioManager";
import { TwoForCoachingAnalysis } from "@/components/TwoForCoachingAnalysis";
import { TestComparison } from "@/components/TestComparison";

import { IndexSeancesView } from "@/components/IndexSeances";

import { ExportTools } from "@/components/ExportTools";
import { SnapshotManager } from "@/components/SnapshotManager";
import { CriticalEffortsPanel } from "@/components/CriticalEffortsPanel";
import { AthleteProfileCompleteness, ProfileCompletenessChip } from "@/components/AthleteProfileCompleteness";
import { AthleteRacesCard } from "@/components/AthleteRacesCard";
import { readRacePriorities, withRacePriority } from "@/lib/races/racePriority";
import { fieldTestDates } from "@/lib/diagnostic/daySnapshot";
import { LowCRRJustificationCard } from "@/components/LowCRRJustificationCard";
import { DashboardRecommendationsCard } from "@/components/DashboardRecommendationsCard";
import { SnapshotEvolutionChart } from "@/components/SnapshotEvolutionChart";
import { AthleteRefsPanel } from "@/components/AthleteRefsPanel";
import { FtpKgTargetsCard } from "@/components/FtpKgTargetsCard";
import { VmaTargetsCard } from "@/components/VmaTargetsCard";
import { MetricHelpButton } from "@/components/MetricHelpButton";
import { calculateAge } from "@/lib/ageAdjustment";
import { getVLamaxOptimal, getTTETargetByAmbition, getTargetsForAmbition } from "@/lib/physiologicalTargets";
import { AgeAdjustmentBadge } from "@/components/AgeAdjustmentBadge";
import { RunningEconomyModule } from "@/components/RunningEconomyModule";
import { RunningEconomySummaryCard } from "@/components/RunningEconomySummaryCard";
import { VLamaxCAPCard } from "@/components/VLamaxCAPCard";
import { TTEGlycogenInsightsCard } from "@/components/TTEGlycogenInsightsCard";
import { useRunningFocusMode } from "@/hooks/useRunningFocusMode";
import { SaisonPhasesView } from "@/components/SaisonPhasesView";
import { StaffBriefingCard } from "@/components/StaffBriefingCard";
import { AssistantDrawer } from "@/components/AssistantDrawer";
import { ExpressDashboard } from "@/components/ExpressDashboard";
import { DashboardGauges } from "@/components/DashboardGauges";
import { ScientificChartsDashboard, MetabolicCompassCAP, AmbitionProgressChart, AmbitionProgressMini, CompactMetricsGrid, CarbBurnRateChart, MetabolicPowerCurve } from "@/components/charts";
import { ChargeRecenteCard } from "@/components/ChargeRecenteCard";
import { computeCRR } from "@/lib/chargeRecenteReference";
import { DecisionReliabilityCard } from "@/components/DecisionReliabilityCard";
import { computeFullDRE, type DecisionReliabilityResult } from "@/engines/diagnostic";
import { useDecisionReliability } from "@/hooks/useDecisionReliability";
import { SortableSectionsContainer } from "@/components/SortableSectionsContainer";

// ✅ VLamax TFCL V2 - Carte unifiée (Phase 1 UX)
import { VLamaxUnifiedCard } from "@/components/VLamaxUnifiedCard";
import { VLamaxProfileScale } from "@/components/VLamaxProfileScale";
import { NolioAnalysisCard } from "@/components/NolioAnalysisCard";
import { VLamaxZoneConfidenceChart } from "@/components/charts/VLamaxZoneConfidenceChart";
import { VLamaxEstimationWidget } from "@/components/charts/VLamaxEstimationWidget";
import { LorangTestChecklist } from "@/components/LorangTestChecklist";
import { FatMaxTFCLCard } from "@/components/FatMaxTFCLCard";
import { FatMaxRaceIntensityChart } from "@/components/charts/FatMaxRaceIntensityChart";
import { FatCarbOxidationChart } from "@/components/charts/FatCarbOxidationChart";
import { computeFatMaxTFCL, estimateProfileFatMaxPctFTP, FatMaxObjectif } from "@/lib/v2/fatmaxTFCL";
import { ObjectifPrincipal } from "@/lib/reference";
// ✅ Zones Métaboliques - Carte unifiée (Phase 1b UX)
import { MetabolicZonesUnifiedCard } from "@/components/MetabolicZonesUnifiedCard";

// ✅ TFCL Decision Matrix — Cœur décisionnel coach-grade
import { TFCLDecisionMatrixCard } from "@/components/TFCLDecisionMatrixCard";
import { TFCLDecisionMatrixTable } from "@/components/TFCLDecisionMatrixTable";
import { type TFCLDecisionInput, type TFCLObjective, type LorangStrategyInput, computeLorangStrategy, type LorangStrategyResult } from "@/engines/decision";
import { computeFatigueEffectif, type FatigueEffectif } from "@/engines/diagnostic";
import { computeLactateThresholdsTFCL } from "@/lib/thresholds/computeLactateThresholdsTFCL";

// ✅ Lorang Strategy Engine — Leviers opérationnels TFCL
import { LorangStrategyCard } from "@/components/LorangStrategyCard";
import { LorangDecisionFlowChart } from "@/components/LorangDecisionFlowChart";

// ✅ Coach Decision Center — Carte unifiée (Phase 2 Architecture)
import { CoachDecisionUnifiedCard } from "@/components/CoachDecisionUnifiedCard";
import { CoachingCompassCard } from "@/components/CoachingCompassCard";
import { RaceReadinessReportDialog } from "@/components/RaceReadinessReportDialog";

// ✅ Dashboard Simplifié — 4 sections linéaires
import { AnalyseSection } from "@/components/simplified/AnalyseSection";
import { LeviersSection } from "@/components/simplified/LeviersSection";

// ✅ Engines unifiés
import { computeDiagnostic, type DiagnosticInput } from "@/engines/diagnostic";
import { estimateFromRaceChronos, type RaceChronos } from "@/engines/diagnostic/raceTimeEstimator";
import { predictRaceDurationMin, AMBITION_LEVEL_TO_PREDICTOR } from "@/lib/raceTimePredictor";

// ✅ Cycle Intelligence Engine™
import { CycleIntelligenceCard } from "@/components/CycleIntelligenceCard";

// ✅ Adaptation Predictor™
import { AdaptationPredictorCard } from "@/components/AdaptationPredictorCard";
import { mapLorangLeversToTrainingLevers } from "@/lib/v2/adaptationPredictor";

import { computeDecision, type DecisionInput } from "@/engines/decision";

// ✅ Profil & Ambition — Carte unifiée (Phase 1f UX)
import { ProfilAmbitionUnifiedCard } from "@/components/ProfilAmbitionUnifiedCard";

// ✅ W'bal Recovery Card — Repos optimaux individualisés
import { WbalRecoveryCard } from "@/components/WbalRecoveryCard";
// ✅ CP/W' Courbe Puissance-Durée
import { CPWPrimeCurveCard } from "@/components/CPWPrimeCurveCard";
// ✅ CP/W' computation for limiter detection
import { analyzeCriticalPower } from "@/lib/v2/criticalPowerModel";

// ✅ Roadmap Stratégique
import { RoadmapStrategique } from "@/components/RoadmapStrategique";
import { detectUnifiedLimiter, type UnifiedLimiterResult } from "@/engines/diagnostic";
// ✅ FIX 11 - Effective Refs (source unique de vérité)
import { getEffectiveRefs, computeFtpKg } from "@/lib/effectiveRefs";
import { resolveCompassSportFocus } from "@/lib/sportMainDeduction";

// ✅ Guide interactif de complétion des données
import { DataCompletionGuide } from "@/components/DataCompletionGuide";

// ✅ Checklist de démarrage pour nouveaux coachs
import { GettingStartedChecklist, useGettingStartedVisibility } from "@/components/GettingStartedChecklist";

// ✅ Page de configuration (thèmes, préférences)
import { ConfigurationPage } from "@/components/ConfigurationPage";

// ✅ VO2max Age Comparison Card
import { VO2maxAgeComparisonCard } from "@/components/VO2maxAgeComparisonCard";

// ✅ Scénarios TTE & VLamax (3 niveaux: Conservateur, Optimal, Agressif)
import { TTEScenarioDisplay, VLamaxScenarioDisplay } from "@/components/ScenarioComparisonCard";
import { generateTTEScenarios, generateVLamaxScenarios } from "@/lib/v2/scenarioEngine";

// ✅ Athlete Objective Manager — Gestion des objectifs
import { AthleteObjectiveManager } from "@/components/AthleteObjectiveManager";
import { useAthleteRaceGoals } from "@/hooks/useAthleteRaceGoals";
import { mapDbRaceGoalsForRoadmap } from "@/lib/plan/multiObjectiveClassification";

// ✅ Header components - Quick selectors & Next Race
import { NextRaceIndicator } from "@/components/NextRaceIndicator";
import { QuickObjectiveSelector } from "@/components/QuickObjectiveSelector";

// ✅ Sections rapport intégrées dans les onglets
import { SyntheseExecutiveCard } from "@/components/SyntheseExecutiveCard";
import { NutritionUnifiedCard } from "@/components/NutritionUnifiedCard";
import { PacingEnvelopeCard } from "@/components/PacingEnvelopeCard";
import { DoubleBoucleCAPCard } from "@/components/DoubleBoucleCAPCard";
import { WahooSuggestionsCard } from "@/components/WahooSuggestionsCard";
import { ComprendreScoresCard } from "@/components/ComprendreScoresCard";
import { LactateCorrespondenceCard } from "@/components/LactateCorrespondenceCard";
import { CalibrationEvidenceSummaryCard } from "@/components/CalibrationEvidenceSummaryCard";
import { suggestWahooWorkouts, type SuggestionEngineContext } from "@/lib/wahoo/wahooSuggestionEngine";
import { type PacingEnvelopeInput } from "@/lib/v2/pacingEnvelopeEngine";

import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";

import {
  Zap,
  Target,
  Flame,
  Brain,
  Dumbbell,
  Plus,
  Trash2,
  LogOut,
  User,
  Camera,
  ClipboardCheck,
  Settings2,
  CalendarDays,
  Star,
  Trophy,
  Calculator,
  Shield,
  Sparkles,
  Eye,
  EyeOff,
  MoreHorizontal,
} from "lucide-react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

import logo2fc from "@/assets/logo-2fc.png";
import { useAuth } from "@/contexts/AuthContext";
import { useCloudDataContext } from "@/contexts/CloudDataContext";
import { useAthletes } from "@/contexts/AthleteContext";
import { DbAthlete, DbSnapshot } from "@/hooks/useCloudData";
import { useAthleteRaceRecords } from "@/hooks/useAthleteRaceRecords";
import { useRunDurabilityProxy } from "@/hooks/useRunDurabilityProxy";
import { FeedbackNolio } from "@/types/feedbackNolio";
import { toast } from "sonner";
import { usePlanSnapshotSync } from "@/hooks/usePlanSnapshotSync";
import { PlanSyncAlert } from "@/components/PlanSyncAlert";
import { ProfileChoiceDialog } from "@/components/ProfileChoiceDialog";

// ✅ Legacy types/helpers (utilisés par tes composants actuels)
import { getDernierSnapshot, getObjectifLabel, type ObjectifType } from "@/types/athlete";
import { computeVLamaxEffectif, type VLamaxEffectif, computeTTEEffectif, type TTEEffectif, getSourceLabel } from "@/engines/diagnostic";
import { latestSportVlamaxTest } from "@/lib/vlamaxEffectif";
import { mapSnapshotToV2 } from "@/lib/mapSnapshotToV2";

import { adaptPotentielV2ToLegacyShape, insufficientPotentielResult, type PotentielPhysiologiqueEffectif } from "@/lib/potentielPhysiologiqueEffectif";
// ✅ RACE READINESS EFFECTIF - Source unique de vérité

// ✅ Ambition (modulateur des cibles)
import {
  AmbitionLevel,
  AMBITION_LEVELS_ORDERED,
  DEFAULT_AMBITION,
  getAmbitionDefinition,
  getAthleteAmbition,
  getRunningTimeHint,
  normalizeAmbitionLevel,
} from "@/types/ambitionLevel";
import { deriveRaceTargets, mapObjectiveToSport } from "@/lib/deriveRaceTargets";
import { readVo2max } from "@/lib/snapshotTestDays";
import { originDisplaySource, readThresholdOrigin } from "@/lib/zones/thresholdOrigin";

type LabProjection = import("@/lib/coachingCompass/types").CoachingCompassInput;
const Index = ({ renderLab }: { renderLab?: (input: LabProjection | null) => React.ReactElement } = {}) => {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // ✅ Cloud data pour les données brutes (snapshots, tests, checkins)
  const { snapshots, tests, checkins, loading, loadData, addAthlete, updateAthlete, deleteAthlete, addTest, deleteTest, updateSnapshot: rawUpdateSnapshot, addCheckin, updateCheckin, getCheckinsForAthlete, plans, getPlan } = useCloudDataContext();
  
  // ✅ Plan Sync — détecte les changements de métriques clés
  const { pendingSync, isAlertVisible, detectKeyMetricChanges, dismissSync } = usePlanSnapshotSync();

  // Wrapper updateSnapshot pour détecter les changements impactant le plan IA
  const updateSnapshot = async (id: string, updates: Partial<DbSnapshot>) => {
    const oldSnapshot = snapshots.find(s => s.id === id);
    const result = await rawUpdateSnapshot(id, updates);
    
    if (result && oldSnapshot) {
      const athlete = athletes.find(a => a.active_snapshot_id === id);
      if (athlete) {
        const hasPlan = !!getPlan(athlete.id);
        detectKeyMetricChanges(oldSnapshot, updates, athlete.id, athlete.nom, hasPlan);
      }
    }
    return result;
  };


  // ✅ Utiliser AthleteContext pour la synchronisation avec les composants de recommandation
  const { 
    athletes, 
    visibleAthletes,
    hiddenAthletes,
    toggleAthleteHidden,
    currentAthlete: contextCurrentAthlete, 
    selectedAthleteId, 
    setSelectedAthleteId 
  } = useAthletes();

  // ✅ Running Focus Mode - activé automatiquement pour objectifs CAP
  const { isRunningOnly, raceType, raceLabel, targets: runningTargets } = useRunningFocusMode();

  // Mapper currentAthlete du contexte vers le format DbAthlete attendu par Index
  const currentAthlete = useMemo(() => {
    if (!contextCurrentAthlete) return null;
    // Retourner un format compatible DbAthlete pour les composants existants
    return {
      id: contextCurrentAthlete.id,
      name: contextCurrentAthlete.nom,
      goal: contextCurrentAthlete.objectif,
      refs: contextCurrentAthlete.refs,
      vo2max: contextCurrentAthlete.vo2max,
      active_snapshot_id: contextCurrentAthlete.active_snapshot_id,
      birth_date: contextCurrentAthlete.dateNaissance,
      sex: contextCurrentAthlete.sexe === 'M' || contextCurrentAthlete.sexe === 'F' ? contextCurrentAthlete.sexe : null,
      is_hidden: contextCurrentAthlete.is_hidden ?? false,
      coach_id: "", // Non utilisé dans Index
      created_at: "", // Non utilisé dans Index
    } as DbAthlete;
  }, [contextCurrentAthlete]);

  // ✅ Race Goals - Gestion des objectifs de course (après currentAthlete)
  const {
    raceGoals,
    addRaceGoal,
    deleteRaceGoal,
    updateAthleteGoal,
    restoreRaceGoal,
    updateRaceGoalDate,
    loading: raceGoalsLoading,
  } = useAthleteRaceGoals(currentAthlete?.id ?? null);

  // Conversion partagée avec ExportTools.tsx (fix "amélioration des plans",
  // dossier PDF) pour ne pas dupliquer cette logique dans deux fichiers.
  const roadmapRaceGoals = useMemo(() => mapDbRaceGoalsForRoadmap(raceGoals), [raceGoals]);

  // Force un re-render horaire pour que le badge "Bilan pré-objectif" (J-X)
  // reste à jour au fil des jours — sans ça, le compte à rebours calculé
  // inline dans le JSX (cf. plus bas) ne se recalcule que si la page
  // re-render pour une AUTRE raison, et peut donc rester figé sur un J-X
  // périmé pendant des jours si le coach laisse l'onglet ouvert. Même
  // mécanisme que NextRaceIndicator.tsx.
  // Audit fiabilité UI (retour terrain coach) : un setInterval seul ne suffit
  // pas — un onglet en arrière-plan plusieurs jours se fait throttle/suspendre
  // par le navigateur, l'intervalle horaire peut ne jamais refirer tant que
  // l'onglet n'est pas réactivé. Ajout d'un recalcul immédiat au retour au
  // premier plan (visibilitychange), qui rattrape le retard sans attendre
  // la prochaine heure pleine.
  const [, setDailyBadgeTick] = useState(0);
  useEffect(() => {
    const interval = setInterval(() => setDailyBadgeTick((t) => t + 1), 60 * 60 * 1000);
    const onVisible = () => {
      if (document.visibilityState === "visible") setDailyBadgeTick((t) => t + 1);
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  // Tabs valides gérés par cette page
  const validTabs = ["dashboard", "profil", "strategie", "outils", "configuration"];
  
  const [activeTab, setActiveTab] = useState(() => {
    // D'abord, vérifier si on a un state de navigation
    const navigationState = location.state as { activeTab?: string } | null;
    if (navigationState?.activeTab && validTabs.includes(navigationState.activeTab)) {
      return navigationState.activeTab;
    }
    
    // Sinon, restaurer l'onglet depuis localStorage
    const saved = localStorage.getItem("vlab-active-tab");
    // Valider que le tab existe, sinon fallback sur dashboard
    return new URLSearchParams(location.search).has("vue") ? "dashboard" : saved && validTabs.includes(saved) ? saved : "dashboard";
  });
  
  // Écouter les changements de navigation pour mettre à jour le tab si nécessaire
  useEffect(() => {
    const navigationState = location.state as { activeTab?: string; openExport?: boolean } | null;
    if (navigationState?.activeTab && validTabs.includes(navigationState.activeTab)) {
      setActiveTab(navigationState.activeTab);
    }
    if (navigationState?.openExport) {
      setExportOpen(true);
    }
  }, [location.state]);
  
  // Persister l'onglet actif dans localStorage
  useEffect(() => {
    localStorage.setItem("vlab-active-tab", activeTab);
  }, [activeTab]);
  
  const [showPhysioAnalysis, setShowPhysioAnalysis] = useState(false);
  
  // ✅ Persisted state for snapshot panel to survive page minimize/restore
  const [showSnapshots, setShowSnapshots] = usePersistedDialogState("vlab-show-snapshots", false);
  const [showCheckins, setShowCheckins] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [readinessOpen, setReadinessOpen] = useState(false);

  // ✅ Mode Staff toggle (affichage expert avec indices de confiance)
  const [staffMode, setStaffMode] = useState<boolean>(() => {
    const saved = localStorage.getItem("vlab-staff-mode");
    return saved === "true";
  });

  useEffect(() => {
    localStorage.setItem("vlab-staff-mode", staffMode.toString());
  }, [staffMode]);

  // ✅ Visibilité persistante du guide "Bien démarrer"
  const gettingStartedVisibility = useGettingStartedVisibility();

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isHiddenDialogOpen, setIsHiddenDialogOpen] = useState(false);
  const [newAthleteName, setNewAthleteName] = useState("");
  const [newAthleteGoal, setNewAthleteGoal] = useState("IM");
  const [newAthleteBirthDate, setNewAthleteBirthDate] = useState("");
  const [profileChoiceOpen, setProfileChoiceOpen] = useState(false);
  const [profileChoiceAthlete, setProfileChoiceAthlete] = useState<{ id: string; nom: string } | null>(null);

  // Feedbacks (localStorage pour l'instant)
  const [feedbacksNolio, setFeedbacksNolio] = useState<FeedbackNolio[]>(() => {
    const saved = localStorage.getItem("loranglab-feedbacks");
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  });

  // Ambition courante (stockée dans athlete.refs.ambition)
  const currentAmbition: AmbitionLevel = useMemo(() => {
    return getAthleteAmbition(currentAthlete);
  }, [currentAthlete]);

  const updateCurrentAthleteAmbition = useCallback(
    async (ambition: AmbitionLevel) => {
      if (!currentAthlete) return;
      const refs = (currentAthlete.refs || {}) as Record<string, any>;
      const ok = await updateAthlete(currentAthlete.id, {
        refs: { ...refs, ambition } as any,
      });
      if (ok) toast.success("Ambition mise à jour");
    },
    [currentAthlete, updateAthlete],
  );

  // ============================================
  // ✅ FIX 3B — Snapshot "effectif" (actif sinon dernier)
  // ============================================
  const pickEffectiveSnapshot = (athleteId: string, activeSnapshotId?: string | null): DbSnapshot | null => {
    return pickReferenceSnapshot(snapshots, athleteId, activeSnapshotId);
  };

  // ============================================
  // ✅ FIX 3C — Convert DbAthlete -> Athlete "legacy" + historique depuis snapshot cloud
  //     + IMPORTANT: map TSS_7d -> tss_7j (compat legacy)
  // ============================================
  const convertToLegacyAthlete = (dbAthlete: DbAthlete) => {
    const refs = (dbAthlete.refs || {}) as Record<string, unknown>;
    const effective = pickEffectiveSnapshot(dbAthlete.id, dbAthlete.active_snapshot_id);
    const legacyAmbition = getAthleteAmbition(dbAthlete);

    // Snapshot compat (format SnapshotNolio minimal) pour alimenter tes composants existants
    const legacySnapshot = effective
      ? ({
          id: effective.id,
          date: effective.date,
          sport: "vélo",
          // ✅ FIX 11: null au lieu de 70 (pas de fallback inventé)
          poids: effective.weight_kg ?? undefined,
          ftp: effective.ftp ?? 0,
          pmax_5s: effective.pmax_5s ?? undefined,

          // ✅ KEY: tu veux tss_7d -> on le remonte ici pour que tes composants legacy lisent un TSS réel
          // (ils attendent tss_7j, on garde le champ legacy)
          tss_7j: effective.tss_7d ?? 0,

          vo2max: effective.vo2max ?? undefined,
          vma: effective.vma ?? undefined,
          css: effective.css ?? undefined,
          source: (effective.source as any) ?? "manual",

          // (optionnel) on passe aussi les champs PRO si tu veux les exploiter plus tard
          tte_mode: effective.tte_mode ?? undefined,
          tte_observed_min: effective.tte_observed_min ?? undefined,
        } as any)
      : null;

    return {
      id: dbAthlete.id,
      nom: dbAthlete.name,
      sexe: (dbAthlete.sex as "M" | "F") || (refs.sexe as "M" | "F") || "M", // ✅ FIX: Priorité colonne DB
      objectif: (dbAthlete.goal as any) || "IM",
      ambition: legacyAmbition,
      // ✅ FIX: Mapper fatPct (format Cloud) vers masse_grasse (format legacy)
      masse_grasse: typeof refs.fatPct === "number" ? refs.fatPct : 
                    typeof refs.masse_grasse === "number" ? refs.masse_grasse : undefined,
      historique: legacySnapshot ? [legacySnapshot] : [],
      tests: [],
      refs: {
        fcMax: (refs.fcMax as number) || null,
        vma: (refs.vma as number) || null,
        ftp: (refs.ftp as number) || null,
        css: (refs.css as number) || null,
        ambition: legacyAmbition,
      },
      vo2max: dbAthlete.vo2max || undefined,
    };
  };

  const legacyAthlete = useMemo(() => {
    if (!currentAthlete) return null;
    return convertToLegacyAthlete(currentAthlete);
  }, [currentAthlete, snapshots]);

  // ============================================
  // ✅ FIX 3B (suite) — métriques dashboard basées sur snapshot cloud, plus mock
  //     + TTE PRO (2 modules) -> redevient pertinent
  // ============================================
  const snapshotLegacy = legacyAthlete ? (getDernierSnapshot(legacyAthlete) as any) : null;

  // On reprend aussi le snapshot cloud effectif pour calculs PRO fiables
  const effectiveCloudSnapshot = useMemo(() => {
    if (!currentAthlete) return null;
    return pickEffectiveSnapshot(currentAthlete.id, currentAthlete.active_snapshot_id);
  }, [currentAthlete, snapshots]);

  // 🏆 Records course Nolio (cat="par") → calibration croisée VLamax course (M3)
  const activeSnapshotVma = useMemo(() => {
    if (!currentAthlete) return null;
    const snap = pickReferenceSnapshot(snapshots, currentAthlete.id, currentAthlete.active_snapshot_id);
    return snap?.vma ?? null;
  }, [currentAthlete, snapshots]);
  // Fenêtre de calibration VLamax (mois) — paramètre coach, défaut 12 mois (rec. niveau actuel)
  const raceRecordsWindowMonths = useMemo<number | null>(() => {
    const refs = (currentAthlete?.refs && typeof currentAthlete.refs === "object")
      ? currentAthlete.refs as Record<string, unknown>
      : {};
    const v = refs.raceRecordsWindowMonths;
    if (v === null) return null; // "Tout" explicite
    if (typeof v === "number" && Number.isFinite(v) && v > 0) return v;
    return 12;
  }, [currentAthlete]);
  const raceRecordsForVlamax = useAthleteRaceRecords(currentAthlete?.id, activeSnapshotVma, raceRecordsWindowMonths);
  // Proxy durabilité course (TTE) dérivé des chronos longs — loi de Riegel
  const runDurabilityProxy = useRunDurabilityProxy(
    currentAthlete?.id,
    (effectiveCloudSnapshot as any)?.pace_threshold_sec_per_km ?? null,
    activeSnapshotVma,
  );

  // ✅ VLamax EFFECTIF - Source unique de vérité (utilise données Cloud)
  const vlamaxEffectif = useMemo<VLamaxEffectif>(() => {
    if (!currentAthlete) {
      return { value: null, source: "unknown", confidence: 0, label: "VLamax (non disponible)" };
    }
    return computeVLamaxEffectif({
      athleteId: currentAthlete.id,
      objectif: currentAthlete.goal || "IM",
      activeSnapshotId: currentAthlete.active_snapshot_id,
      tests,
      sportOverride: isRunningOnly ? "cap" : "velo",
      snapshots: snapshots.map(mapSnapshotToV2),
      raceRecords: raceRecordsForVlamax,
    });
  }, [currentAthlete, tests, snapshots, raceRecordsForVlamax, isRunningOnly]);


  const vlamax = vlamaxEffectif.value ?? 0;

  // ✅ FIX 11 - Effective Refs centralisées (plus de fallback 70kg/18%)
  const effectiveRefs = useMemo(() => {
    return getEffectiveRefs(currentAthlete, snapshots);
  }, [currentAthlete, snapshots]);

  // FTP et poids depuis les refs effectives (null si non renseigné, pas de fallback)
  const ftp = useMemo(() => effectiveRefs.ftp ?? 0, [effectiveRefs]);
  const poids = useMemo(() => effectiveRefs.weightKg, [effectiveRefs]);
  const ftp_kg = useMemo(() => computeFtpKg(effectiveRefs), [effectiveRefs]);

  // ✅ TTE EFFECTIF - Source unique de vérité
  const tteEffectif = useMemo<TTEEffectif>(() => {
    if (!effectiveCloudSnapshot || !currentAthlete) {
      return {
        tte_min: 0,
        source: "unknown",
        confidence: 0,
        label: "TTE (non disponible)",
        target: currentAthlete ? getTTETargetByAmbition(currentAthlete.goal || "IM", currentAmbition, currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null) : 0,
        status: "warning",
        status_message: "Aucune donnée"
      };
    }
    // Sport explicite (aligné sur dashDiagnostic/computeTTEFromInput, qui
    // reçoit sportFocus=isRunningOnly via diagnosticInput) — sans ça, cette
    // instance retombait sur l'inférence par regex de tteEffectif.ts, qui
    // peut diverger du toggle Running Focus Mode pour un triathlon (ex.
    // objectif "70.3" avec tte_observed_min ET tte_observed_min_run tous
    // deux renseignés). Cette valeur alimente directement
    // unifiedLimiterResult/fatigueEffectifForCompass/compassInputMemo, donc
    // la divergence était visible sur plusieurs cartes du même Dashboard.
    return computeTTEEffectif({
      ftp: effectiveCloudSnapshot.ftp ?? null,
      tss_7d: effectiveCloudSnapshot.tss_7d ?? null,
      tte_mode: effectiveCloudSnapshot.tte_mode ?? "LOAD",
      tte_observed_min: effectiveCloudSnapshot.tte_observed_min ?? null,
      tte_observed_min_run: (effectiveCloudSnapshot as any).tte_observed_min_run ?? null,
      tte_proxy_min_run: runDurabilityProxy?.tteMin ?? null,
      tte_proxy_confidence: runDurabilityProxy?.confidence ?? null,
      tte_proxy_label: runDurabilityProxy?.label ?? null,
      sport: isRunningOnly ? "run" : "bike",
      objectif: currentAthlete.goal || "IM",
      age: currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null, // F33
    });
  }, [effectiveCloudSnapshot, currentAthlete, isRunningOnly, runDurabilityProxy]);

  // Display-only course reference: no global load or cycling threshold fallback.
  const tteEffectifRun = useMemo(() => {
    if (!effectiveCloudSnapshot || !currentAthlete) return null;
    return computeTTEEffectif({
      tte_observed_min_run: effectiveCloudSnapshot.tte_observed_min_run ?? null,
      tte_proxy_min_run: runDurabilityProxy?.tteMin ?? null,
      tte_proxy_confidence: runDurabilityProxy?.confidence ?? null,
      tte_proxy_label: runDurabilityProxy?.label ?? null,
      sport: 'run', objectif: currentAthlete.goal || 'IM',
      age: currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null,
    });
  }, [effectiveCloudSnapshot, currentAthlete, runDurabilityProxy]);

  // ✅ Valeur TTE affichée partout (Index) - fallback 0 pour compatibilité
  const tte = useMemo(() => {
    return tteEffectif?.tte_min ?? 0;
  }, [tteEffectif]);

  // ✅ DECISION RELIABILITY ENGINE - Score de confiance décisionnelle
  const decisionReliability = useMemo<DecisionReliabilityResult>(() => {
    return computeFullDRE({
      snapshotId: effectiveCloudSnapshot?.id ?? "",
      athleteId: currentAthlete?.id ?? "",
      coachId: user?.id ?? "",
      objective: currentAthlete?.goal || "IM",
      
      vlamax: vlamaxEffectif.value,
      vlamaxConfidence: vlamaxEffectif.confidence,
      tteMin: tteEffectif.tte_min,
      tteConfidence: tteEffectif.confidence,
      fatmaxPct: null,
      vo2max: effectiveCloudSnapshot?.vo2max ?? null,
      ftp: effectiveCloudSnapshot?.ftp ?? null,
      weightKg: effectiveCloudSnapshot?.weight_kg ?? null,
      p30s: (effectiveCloudSnapshot as unknown as Record<string, unknown>)?.p30s_w as number | null ?? null,
      p1min: (effectiveCloudSnapshot as unknown as Record<string, unknown>)?.p60s_w as number | null ?? null,
      map5min: (effectiveCloudSnapshot as unknown as Record<string, unknown>)?.map5min_w as number | null ?? null,
      pmax5s: effectiveCloudSnapshot?.pmax_5s ?? null,
      
      isReferenceWeek: (effectiveCloudSnapshot as unknown as Record<string, unknown>)?.vlamax_is_reference === true,
      fatigueState: ((effectiveCloudSnapshot as unknown as Record<string, unknown>)?.fatigue_state as string) === "fatigued" ? "fatigued" 
        : ((effectiveCloudSnapshot as unknown as Record<string, unknown>)?.fatigue_state as string) === "fresh" ? "fresh" 
        : "normal",
    });
  }, [currentAthlete, user, effectiveCloudSnapshot, vlamaxEffectif, tteEffectif]);

  // ✅ W' computation for limiter detection
  const cpResultForLimiter = useMemo(() => {
    if (!effectiveCloudSnapshot) return null;
    return analyzeCriticalPower({
      pmax_5s: effectiveCloudSnapshot.pmax_5s,
      p30s_w: effectiveCloudSnapshot.p30s_w,
      p60s_w: effectiveCloudSnapshot.p60s_w,
      map5min_w: effectiveCloudSnapshot.map5min_w,
      ftp: effectiveCloudSnapshot.ftp,
    });
  }, [effectiveCloudSnapshot]);

  // CP incohérent avec la FTP (écart > 20 W) : le W′ issu de la même régression
  // n'est pas fiable — on affiche « Données insuffisantes » plutôt qu'un chiffre.
  const wprimeKjForLimiter = cpResultForLimiter && !cpResultForLimiter.cpBounded
    ? (cpResultForLimiter.wprimeKJ ?? null)
    : null;

  // ✅ UNIFIED LIMITER - Pour Roadmap Stratégique
  // F-24 — Durabilité : `targetRaceDurationMin` est désormais alimenté par un prédicteur
  // calibré (Riegel sur chronos saisis, Daniels/scenarios sur VMA+ambition, baseline ajustée
  // pour le triathlon). Si aucune source n'est disponible (ex. trail, données manquantes),
  // on retourne `null` et la règle F-24 reste OFF (pas de fausse mesure).
  // Voir src/lib/raceTimePredictor.ts.
  const targetRacePrediction = useMemo(() => {
    if (!currentAthlete) return null;
    const chronos: RaceChronos = {
      time_5k_sec: (effectiveCloudSnapshot as any)?.time_5k_sec ?? null,
      time_10k_sec: (effectiveCloudSnapshot as any)?.time_10k_sec ?? null,
      time_20k_sec: (effectiveCloudSnapshot as any)?.time_20k_sec ?? null,
      time_half_sec: (effectiveCloudSnapshot as any)?.time_half_sec ?? null,
      time_marathon_sec: (effectiveCloudSnapshot as any)?.time_marathon_sec ?? null,
    };
    return predictRaceDurationMin({
      objective: currentAthlete.goal || null,
      ambition: AMBITION_LEVEL_TO_PREDICTOR[currentAmbition],
      raceChronos: chronos,
      vmaKmh: effectiveRefs.vma,
      thresholdPaceSecPerKm: (effectiveCloudSnapshot as any)?.pace_threshold_sec_per_km ?? null,
      ftp: effectiveRefs.ftp,
      weightKg: effectiveRefs.weightKg,
      // Ne jamais retomber sur snapshot.vlamax (VLamax vélo) — même garde-fou
      // qu'en #315/#316 : sans vlamax_run, pas de pénalité plutôt qu'une
      // pénalité calculée depuis l'autre discipline.
      vlamaxRun: (effectiveCloudSnapshot as any)?.vlamax_run ?? null,
    });
  }, [currentAthlete, effectiveCloudSnapshot, currentAmbition, effectiveRefs]);
  const targetRaceDurationMin = targetRacePrediction?.targetRaceDurationMin ?? null;

  // ✅ DIAGNOSTIC & PRESCRIPTION UNIFIÉS — Source unique pour TOUS les onglets
  const { dashDiagnostic, dashPrescription } = useMemo(() => {
    if (!currentAthlete || !effectiveCloudSnapshot) {
      return { dashDiagnostic: null, dashPrescription: null };
    }
    const age = currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null;
    const athleteCheckins = getCheckinsForAthlete(currentAthlete.id);
    const sortedCheckins = [...athleteCheckins].sort((a, b) =>
      new Date(b.date_iso).getTime() - new Date(a.date_iso).getTime()
    );
    const latestCheckin = sortedCheckins[0] || null;

    const diagnosticInput: DiagnosticInput = {
      fieldHold: fieldHoldBounds(tests, currentAthlete.id, (isRunningOnly) ? "run" : "bike", (isRunningOnly) ? effectiveCloudSnapshot.pace_threshold_sec_per_km : effectiveCloudSnapshot.ftp, new Date().toISOString().slice(0,10)),
      athleteId: currentAthlete.id,
      athleteName: currentAthlete.name,
      age,
      sex: (currentAthlete.sex === "M" || currentAthlete.sex === "F") ? currentAthlete.sex : null,
      weightKg: effectiveCloudSnapshot.weight_kg ?? null,
      objectif: currentAthlete.goal || "IM",
      ambition: currentAmbition,
      sportFocus: isRunningOnly ? "run" : "bike",
      vo2max: effectiveCloudSnapshot.vo2max ?? null,
      ftp: effectiveCloudSnapshot.ftp ?? null,
      ftpKg: ftp_kg,
      pmax5s: effectiveCloudSnapshot.pmax_5s ?? null,
      p30sW: effectiveCloudSnapshot.p30s_w ?? null,
      p60sW: effectiveCloudSnapshot.p60s_w ?? null,
      map5minW: effectiveCloudSnapshot.map5min_w ?? null,
      vma: effectiveCloudSnapshot.vma ?? null,
      css: effectiveCloudSnapshot.css ?? null,
      vlamax: effectiveCloudSnapshot.vlamax ?? null,
      vlamaxRun: effectiveCloudSnapshot.vlamax_run ?? null,
      vlamaxSource: effectiveCloudSnapshot.vlamax_source ?? null,
      vlamaxProtocol: effectiveCloudSnapshot.vlamax_protocol ?? null,
      vlamaxIsReference: effectiveCloudSnapshot.vlamax_is_reference ?? false,
      // ✅ Cohérence globale : on injecte le VLamax effectif déjà calculé pour
      // que dashDiagnostic.effectifs.vlamax === vlamaxEffectif partout.
      vlamaxEffectifPrecomputed: vlamaxEffectif,
      tteObservedMin: effectiveCloudSnapshot.tte_observed_min ?? null,
      tteObservedMinRun: (effectiveCloudSnapshot as any).tte_observed_min_run ?? null,
      tteProxyMinRun: runDurabilityProxy?.tteMin ?? null,
      tteProxyConfidence: runDurabilityProxy?.confidence ?? null,
      tteProxyLabel: runDurabilityProxy?.label ?? null,
      tteMode: effectiveCloudSnapshot.tte_mode ?? null,
      tss7d: effectiveCloudSnapshot.tss_7d ?? null,
      fatigueState: effectiveCloudSnapshot.fatigue_state ?? null,
      runEconomyScore: effectiveCloudSnapshot.run_economy_score ?? null,
      runHrDriftPct: effectiveCloudSnapshot.run_hr_drift_pct ?? null,
      paceThresholdSecPerKm: effectiveCloudSnapshot.pace_threshold_sec_per_km ?? null,
      runningPower1s: effectiveCloudSnapshot.running_power_1s ?? null,
      runningPower5s: effectiveCloudSnapshot.running_power_5s ?? null,
      runningPower30s: effectiveCloudSnapshot.running_power_30s ?? null,
      runningPower60s: effectiveCloudSnapshot.running_power_60s ?? null,
      runningPower5min: effectiveCloudSnapshot.running_power_5min ?? null,
      runningPowerThreshold: effectiveCloudSnapshot.running_power_threshold ?? null,
      sprint15sDistance: effectiveCloudSnapshot.sprint_15s_distance ?? null,
      bikeCadenceRpm: effectiveCloudSnapshot.bike_cadence_rpm ?? null,
      bikeHrDriftFlag: effectiveCloudSnapshot.bike_hr_drift_flag ?? false,
      protocolQuality: effectiveCloudSnapshot.protocol_quality ?? null,
      wprimeKj: wprimeKjForLimiter,
      cpDataQuality: cpResultForLimiter?.dataQuality ?? null,
      // Audit 2D F29: ancre FatMax canonique unifiée (estimateProfileFatMaxPctFTP)
      // Formule: clamp(78 − 52·(VLa−0.25) + 0.15·(VO2−50), 48, 82)
      fatmax: isRunningOnly ? null : estimateProfileFatMaxPctFTP(vlamaxEffectif.value, effectiveCloudSnapshot.vo2max, effectiveCloudSnapshot.weight_kg, effectiveCloudSnapshot.ftp),
      forceDevMode: effectiveCloudSnapshot.force_development_mode ?? false,
      giIssuesFlag: effectiveCloudSnapshot.gi_issues_flag ?? false,
      checkinData: latestCheckin ? {
        sleep: latestCheckin.sleep,
        fatigue: latestCheckin.fatigue,
        soreness: latestCheckin.soreness,
        stress: latestCheckin.stress,
        motivation: latestCheckin.motivation,
        painFlag: latestCheckin.pain_flag ?? false,
      } : undefined,
      raceChronos: {
        time_5k_sec: (effectiveCloudSnapshot as any).time_5k_sec ?? null,
        time_10k_sec: (effectiveCloudSnapshot as any).time_10k_sec ?? null,
        time_20k_sec: (effectiveCloudSnapshot as any).time_20k_sec ?? null,
        time_half_sec: (effectiveCloudSnapshot as any).time_half_sec ?? null,
        time_marathon_sec: (effectiveCloudSnapshot as any).time_marathon_sec ?? null,
        time_5k_date: (effectiveCloudSnapshot as any).time_5k_date ?? null,
        time_10k_date: (effectiveCloudSnapshot as any).time_10k_date ?? null,
        time_20k_date: (effectiveCloudSnapshot as any).time_20k_date ?? null,
        time_half_date: (effectiveCloudSnapshot as any).time_half_date ?? null,
        time_marathon_date: (effectiveCloudSnapshot as any).time_marathon_date ?? null,
      },
      targetRaceDurationMin, // F-24
    };

    const diagnostic = computeDiagnostic(diagnosticInput);
    const prescription = computeDecision({
      diagnostic,
      context: { daysToRace: null, isRaceWeek: false, currentPhase: "build" },
      load: {
        tss7d: effectiveCloudSnapshot.tss_7d ?? null,
        tss28d: null, // No observed 28-day total: never reconstruct it from one week.
      },
      raceSimulationInput: currentAthlete && (effectiveCloudSnapshot as any)?.objectif ? {
        raceType: (effectiveCloudSnapshot as any).objectif,
        heat: "low",
        terrain: "flat",
        plannedCarbsGH: 60,
      } : undefined,
    });

    return { dashDiagnostic: diagnostic, dashPrescription: prescription };
  }, [currentAthlete, effectiveCloudSnapshot, currentAmbition, isRunningOnly, ftp_kg, wprimeKjForLimiter, cpResultForLimiter, vlamaxEffectif, targetRaceDurationMin, runDurabilityProxy, getCheckinsForAthlete, tests]);

  const unifiedLimiterResult = useMemo<UnifiedLimiterResult | null>(() => {
    if (dashDiagnostic) return dashDiagnostic.limiter;
    if (!currentAthlete) return null;
    return detectUnifiedLimiter({
      vo2max: effectiveCloudSnapshot?.vo2max ?? null,
      ftpKg: ftp_kg,
      vlamax: vlamaxEffectif.value,
      fieldVlamax: vlamaxEffectif.details?.fieldRange,
      vlamaxSource: vlamaxEffectif.v2?.source ?? vlamaxEffectif.source,
      tteSource: tteEffectif.source === "estimated" ? "load_or_ftp" : tteEffectif.source,
      wprimeKj: wprimeKjForLimiter,
      cpDataQuality: cpResultForLimiter?.dataQuality ?? null,
      tte: tteEffectif.tte_min,
      fatmax: null,
      economyScore: effectiveCloudSnapshot?.run_economy_score ?? null,
      availabilityScore: null,
      hasHealthAlerts: false,
      objectif: currentAthlete.goal || "IM",
      ambition: currentAmbition,
      age: currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null,
      vma: effectiveCloudSnapshot?.vma ?? null,
      sportFocus: isRunningOnly ? "run" : "bike",
      targetRaceDurationMin,
    });
  }, [dashDiagnostic, currentAthlete, effectiveCloudSnapshot, ftp_kg, vlamaxEffectif, tteEffectif, currentAmbition, wprimeKjForLimiter, cpResultForLimiter, isRunningOnly, targetRaceDurationMin]);

  // ✅ Potentiel Physiologique — Bug réel corrigé (audit "estimations
  // physiologiques", Cluster 2) : dérivait auparavant d'un stub 2 facteurs
  // (computePotentielEffectif, VLamax+TTE en 3 paliers) totalement
  // indépendant du moteur riche à 4 piliers (dashDiagnostic.readiness) déjà
  // calculé ci-dessus — divergence jusqu'à 21 points et verdict opposé
  // ("En progression" vs "Prêt") pour le même athlète entre le Dashboard et
  // le PDF exporté. Le Dashboard utilise désormais le même moteur riche.
  const potentielPhysiologiqueEffectif = useMemo(() => {
    if (!dashDiagnostic) return insufficientPotentielResult();
    return adaptPotentielV2ToLegacyShape(dashDiagnostic.readiness);
  }, [dashDiagnostic]);

  // ✅ VLamax & TTE alignés sur le diagnostic unifié.
  // Avec vlamaxEffectifPrecomputed injecté plus haut, la valeur retournée par
  // dashDiagnostic.effectifs.vlamax est strictement IDENTIQUE à vlamaxEffectif.
  // → cohérence garantie entre Dashboard, Profil, Compass, Strategie, exports.
  const alignedVlamaxEffectif = useMemo<VLamaxEffectif>(() => {
    return (dashDiagnostic?.effectifs.vlamax as VLamaxEffectif | undefined) ?? vlamaxEffectif;
  }, [dashDiagnostic, vlamaxEffectif]);

  const alignedTteEffectif = useMemo(() => {
    if (dashDiagnostic) {
      return {
        tte_min: dashDiagnostic.effectifs.tte.tte_min,
        confidence: dashDiagnostic.effectifs.tte.confidence,
        source: dashDiagnostic.effectifs.tte.source,
        label: `TTE (${dashDiagnostic.effectifs.tte.source})`,
      } as TTEEffectif;
    }
    return tteEffectif;
  }, [dashDiagnostic, tteEffectif]);

  const alignedLimiterResult = useMemo(() => {
    return dashDiagnostic ? dashDiagnostic.limiter : unifiedLimiterResult;
  }, [dashDiagnostic, unifiedLimiterResult]);

  // Same diagnostic fatigue, with missing subjective input retained as unknown.
  const fatigueEffectifForCompass = dashDiagnostic?.effectifs.fatigue ?? null;

  // ✅ LORANG STRATEGY — Pour Coaching Compass
  const lorangStrategyForCompass = useMemo<LorangStrategyResult | null>(() => {
    if (!currentAthlete || !effectiveCloudSnapshot) return null;
    // ✅ AUDIT FIX : cibles VLamax/TTE/VO2max issues de la source unique (objectif × ambition × sport)
    const sportForTargets = isRunningOnly ? "run" : "bike";
    const goalForTargets = currentAthlete.goal || "IM";
    const vlamaxTarget = getVLamaxOptimal(goalForTargets, currentAmbition, sportForTargets);
    const tteTarget = getTTETargetByAmbition(goalForTargets, currentAmbition, currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null);
    // Same objective/ambition/age target as the diagnostic.
    const vo2maxTarget = getVo2maxTarget(goalForTargets, currentAmbition, currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null);
    const disciplineMap: Record<string, 'IM' | '703' | 'marathon' | 'semi' | '10k' | 'cycling' | 'trail'> = {
      'IM': 'IM', 'Ironman': 'IM', '70.3': '703', 'Ironman70.3': '703',
      'Marathon': 'marathon', 'Semi': 'semi', '10K': '10k', '5K': '10k',
      'Trail': 'trail', 'TrailLong': 'trail',
    };
    const discipline = disciplineMap[currentAthlete.goal || 'IM'] || 'IM';
    const ambitionMap: Record<string, 'finisher' | 'age_group' | 'competitor' | 'elite'> = {
      finisher: 'finisher', age_group: 'age_group', competitor: 'competitor', elite: 'elite',
    };
    const ambition = ambitionMap[currentAmbition] || 'age_group';
    const availabilityScore = fatigueEffectifForCompass ? Math.max(0, 100 - fatigueEffectifForCompass.score) : 80;
    try {
      return computeLorangStrategy({
        physiology: {
          vo2max: effectiveCloudSnapshot.vo2max ?? null,
          vo2maxTarget,
          ftpKg: ftp_kg,
          ftpKgTarget: null,
          vlamax: vlamaxEffectif.value,
          vlamaxTarget,
          tte: tteEffectif.tte_min,
          tteTarget,
          fatmax: null,
          fatmaxTarget: 0,
          economy: effectiveCloudSnapshot.run_economy_score ?? null,
        },
        athlete: {
          age: currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null,
          discipline,
          ambition,
          hasGIIssues: effectiveCloudSnapshot.gi_issues_flag ?? false,
        },
        availability: {
          score: availabilityScore,
          level: availabilityScore >= 80 ? 'high' : availabilityScore >= 60 ? 'moderate' : availabilityScore >= 40 ? 'low' : 'critical',
          hasAlerts: false,
          hrvOutOfRange2Days: false,
        },
        context: {
          daysToRace: null,
          isRaceWeek: false,
          currentPhase: 'build',
        },
        load: {
          tss7d: effectiveCloudSnapshot.tss_7d ?? null,
          tss28d: null, // No observed 28-day total: never reconstruct it from one week.
        },
        // ✅ Passer le résultat du moteur unifié pour cohérence maximale
        unifiedLimiterResult: unifiedLimiterResult ? {
          primaryLimiter: unifiedLimiterResult.primaryLimiter,
          gapAnalysis: unifiedLimiterResult.gapAnalysis,
          aerobicWeaknessDetail: unifiedLimiterResult.aerobicWeaknessDetail,
        } : undefined,
      });
    } catch { return null; }
  }, [currentAthlete, effectiveCloudSnapshot, currentAmbition, ftp_kg, vlamaxEffectif, tteEffectif, fatigueEffectifForCompass, unifiedLimiterResult]);

  // ✅ LACTATE THRESHOLDS — Pour Coaching Compass
  const lactateThresholdsForCompass = useMemo(() => {
    if (!effectiveCloudSnapshot) return null;
    const thresholds = computeLactateThresholdsTFCL({
      ftp: effectiveCloudSnapshot.ftp,
      sport: effectiveCloudSnapshot.sport_main,
      tteValue: tteEffectif.tte_min,
      tteSource: tteEffectif.source === 'observed' ? 'observed' : 'estimated',
      vlamaxValue: vlamaxEffectif.value,
      vlamaxSource: vlamaxEffectif.source === 'test' ? 'test' : vlamaxEffectif.source === 'snapshot' ? 'snapshot' : 'estimated',
    });
    return {
      lt1: thresholds.lt1.watts != null ? { watts: thresholds.lt1.watts, pct_of_ftp: thresholds.lt1.pct_of_ftp, confidence: thresholds.lt1.confidence } : null,
      lt2: thresholds.lt2.watts != null ? { watts: thresholds.lt2.watts, pct_of_ftp: thresholds.lt2.pct_of_ftp, confidence: thresholds.lt2.confidence } : null,
    };
  }, [effectiveCloudSnapshot, tteEffectif, vlamaxEffectif]);

  // ✅ COMPASS INPUT mémorisé — réutilisé par CoachingCompassCard + AthleteProfile
  const compassInputMemo = useMemo(() => {
    if (!currentAthlete || !effectiveCloudSnapshot) return null;
    const sameVlamax = alignedVlamaxEffectif.value === vlamaxEffectif.value && alignedVlamaxEffectif.source === vlamaxEffectif.source;
    return {
      durabilityPairs: latestPairs(tests, currentAthlete.id),
      ftp: effectiveRefs.ftp,
      poids: effectiveRefs.weightKg,
      vo2max: effectiveCloudSnapshot.vo2max ?? currentAthlete.vo2max ?? null,
      vo2maxOrigin: effectiveCloudSnapshot.vo2max ? readVo2max(effectiveCloudSnapshot).origin : null,
      vmaSource: effectiveCloudSnapshot.vma ? originDisplaySource(readThresholdOrigin(effectiveCloudSnapshot.field_sources, "vma")) : null,
      ftpSource: effectiveCloudSnapshot.ftp ? originDisplaySource(readThresholdOrigin(effectiveCloudSnapshot.field_sources, "ftp")) : null,
      tss7d: effectiveCloudSnapshot.tss_7d ?? null,
      snapshotDate: effectiveCloudSnapshot.date ?? null,
      fieldTestDates: fieldTestDates(effectiveCloudSnapshot),
      snapshotUpdatedAt: effectiveCloudSnapshot.updated_at ?? null,
      pmax5s: effectiveCloudSnapshot.pmax_5s ?? null,
      p30sW: effectiveCloudSnapshot.p30s_w ?? null,
      p60sW: effectiveCloudSnapshot.p60s_w ?? null,
      map5minW: effectiveCloudSnapshot.map5min_w ?? null,
      runEconomyScore: effectiveCloudSnapshot.run_economy_score ?? null,
      hrDriftPct: effectiveCloudSnapshot.run_hr_drift_pct ?? null,
      vma: effectiveRefs.vma,
      paceThresholdSecPerKm: effectiveCloudSnapshot.pace_threshold_sec_per_km ?? null,
      fatmax: null as number | null,
      vlamaxEffectif: {
        value: alignedVlamaxEffectif.value, confidence: alignedVlamaxEffectif.confidence, source: alignedVlamaxEffectif.source,
        range: alignedVlamaxEffectif.range ?? (sameVlamax ? vlamaxEffectif.range : undefined),
        date: alignedVlamaxEffectif.details?.date ?? (sameVlamax ? vlamaxEffectif.details?.date : undefined),
      },
      latestVlamaxTest: latestSportVlamaxTest(tests, currentAthlete.id, isRunningOnly ? "run" : "bike"),
      vlamaxRunReference: isRunningOnly ? vlamaxEffectif : computeVLamaxEffectif({
        athleteId: currentAthlete.id, objectif: currentAthlete.goal || "IM", sportOverride: "cap",
        activeSnapshotId: effectiveCloudSnapshot.id, snapshots: [effectiveCloudSnapshot], tests, raceRecords: raceRecordsForVlamax,
      }),
      tteEffectif: { tte_min: alignedTteEffectif.tte_min, confidence: alignedTteEffectif.confidence, source: alignedTteEffectif.source },
      tteEffectifRun: computeTTEEffectif({ sport: 'run', objectif: currentAthlete.goal || 'IM', age: currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null, tte_observed_min_run: effectiveCloudSnapshot.tte_observed_min_run ?? null, tte_proxy_min_run: runDurabilityProxy?.tteMin ?? null, tte_proxy_confidence: runDurabilityProxy?.confidence ?? null, tte_proxy_label: runDurabilityProxy?.label ?? null }),
      fatigueEffectif: fatigueEffectifForCompass ? {
        score: fatigueEffectifForCompass.score,
        level: String(fatigueEffectifForCompass.level),
        confidence: fatigueEffectifForCompass.confidence,
      } : null,
      limiterResult: unifiedLimiterResult ? {
        primaryLimiter: unifiedLimiterResult.primaryLimiter,
        categoryRanking: unifiedLimiterResult.categoryRanking,
        limiterLabel: unifiedLimiterResult.limiterLabel,
        limiterExplanation: unifiedLimiterResult.limiterExplanation,
        limiterEmoji: unifiedLimiterResult.limiterEmoji,
        gapAnalysis: unifiedLimiterResult.gapAnalysis,
        confidence: unifiedLimiterResult.confidence,
        fatigueWarning: (unifiedLimiterResult as any).fatigueWarning ?? null,
      } : null,
      potentielPhysiologique: potentielPhysiologiqueEffectif ? {
        score: potentielPhysiologiqueEffectif.score,
        potential: (potentielPhysiologiqueEffectif as any).potential ?? potentielPhysiologiqueEffectif.score,
        availability: (potentielPhysiologiqueEffectif as any).availability ?? 80,
        governingFactor: (potentielPhysiologiqueEffectif as any).governingFactor ?? "potential",
        label: potentielPhysiologiqueEffectif.label || "",
        color: potentielPhysiologiqueEffectif.color || "warning",
      } : null,
      strategyResult: lorangStrategyForCompass ? {
        primaryLimiter: lorangStrategyForCompass.primaryLimiter,
        limiterLabel: lorangStrategyForCompass.limiterLabel,
        limiterExplanation: lorangStrategyForCompass.limiterExplanation,
        activatedLevers: lorangStrategyForCompass.activatedLevers.map(l => ({
          lever: l.lever, label: l.label, priority: l.priority, reason: l.reason, prescription: l.prescription,
        })),
        prohibitions: lorangStrategyForCompass.prohibitions.map(p => ({ label: p.label, reason: p.reason })),
        hasSprintBan: lorangStrategyForCompass.hasSprintBan,
        summary: lorangStrategyForCompass.summary,
        templateSuggestion: lorangStrategyForCompass.templateSuggestion,
        athleteMessage: lorangStrategyForCompass.athleteMessage,
        confidence: lorangStrategyForCompass.confidence,
      } : null,
      lactateThresholds: lactateThresholdsForCompass,
      wprimeKj: wprimeKjForLimiter ?? null,
      criticalMetrics: (effectiveCloudSnapshot as { critical_metrics?: unknown }).critical_metrics,
      objectif: currentAthlete.goal || "IM",
      ambition: currentAmbition,
      sportFocus: isRunningOnly
        ? "run"
        : resolveCompassSportFocus(effectiveCloudSnapshot, { goal: currentAthlete.goal }, "triathlon"),
      athleteAge: currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null,
      athleteId: currentAthlete.id,
      athleteSex: currentAthlete.sex,
      css: effectiveRefs.css,
      performanceObservation: storedPerformance(currentAthlete.goal || "IM", effectiveCloudSnapshot),
      performanceGoal: readPerformanceGoal(comparisonGoals(currentAthlete.refs)[`${currentAthlete.goal || "IM"}:${currentAmbition}`]),
      targetRacePrediction,
    };
  }, [currentAthlete, effectiveCloudSnapshot, effectiveRefs, alignedVlamaxEffectif, vlamaxEffectif, alignedTteEffectif, runDurabilityProxy, fatigueEffectifForCompass, unifiedLimiterResult, potentielPhysiologiqueEffectif, lorangStrategyForCompass, lactateThresholdsForCompass, wprimeKjForLimiter, currentAmbition, isRunningOnly, targetRacePrediction, tests, raceRecordsForVlamax]);

  const dashboardInput = useMemo(() => compassInputMemo && { ...compassInputMemo, potentielPhysiologique: null }, [compassInputMemo]);
  const dashboardCompass = useMemo(() => dashboardInput && computeCoachingCompass(dashboardInput), [dashboardInput]);
  const dashboardPresentation = dashboardCompass?.presentation;
  const dashboardFlow = useMemo(() => dashboardInput && dashboardCompass && compassFlow(dashboardInput, dashboardCompass), [dashboardInput, dashboardCompass]);
  const today = format(new Date(), "yyyy-MM-dd");
  const nextRace = raceGoals.filter(race => race.race_date >= today).sort((a, b) => a.race_date.localeCompare(b.race_date))[0];
  const dashboardAxes = dashboardPresentation?.disciplineAxes
    ? [...dashboardPresentation.disciplineAxes.bike, ...dashboardPresentation.disciplineAxes.run]
    : dashboardPresentation?.runningDiagnostic?.axes ?? dashboardPresentation?.axes ?? [];
  const dashboardCompleteness = useMemo(() => compassInputMemo ? dashboardCoverage(compassInputMemo) : { score: 0, manquants: ['Bilan de référence'] }, [compassInputMemo]);

  const { markAsReferenceWeek } = useDecisionReliability();

  if (renderLab) return renderLab(compassInputMemo);

  // Handlers
  const handleAddAthlete = async () => {
    if (!newAthleteName.trim()) {
      toast.error("Nom requis");
      return;
    }
    const athlete = await addAthlete(newAthleteName.trim(), newAthleteGoal, { ambition: DEFAULT_AMBITION } as any);
    if (athlete) {
      // Si date de naissance fournie, mettre à jour l'athlète
      if (newAthleteBirthDate) {
        await updateAthlete(athlete.id, { birth_date: newAthleteBirthDate });
      }
      setSelectedAthleteId(athlete.id);
      const createdName = newAthleteName.trim();
      setNewAthleteName("");
      setNewAthleteGoal("IM");
      setNewAthleteBirthDate("");
      setIsAddDialogOpen(false);
      // Étape finale "Choix du profil"
      setProfileChoiceAthlete({ id: athlete.id, nom: createdName });
      setProfileChoiceOpen(true);
    }
  };

  const handleDeleteAthlete = async () => {
    if (!currentAthlete) return;
    const confirmed = confirm(`Supprimer ${currentAthlete.name} ?`);
    if (!confirmed) return;

    await deleteAthlete(currentAthlete.id);

    // reselect proprement
    const remaining = athletes.filter((a) => a.id !== currentAthlete.id);
    setSelectedAthleteId(remaining[0]?.id || null);
  };

  const handleFeedbacksChange = (feedbacks: FeedbackNolio[]) => {
    setFeedbacksNolio(feedbacks);
    localStorage.setItem("loranglab-feedbacks", JSON.stringify(feedbacks));
  };

  if (loading) {
    return <SplashScreen label="Chargement des données des athlètes…" />;
  }

  const openDashboardCompass = () => navigate("/?vue=compass", { state: { activeTab: "dashboard" } });

  const renderAthleteSelector = () => (
    <Card className="border-border/50">
      <CardContent className="py-3 px-3 sm:px-4">
        {athletes.length === 0 ? (
          <div className="flex items-center justify-between">
            <span className="text-muted-foreground text-sm">Aucun athlète</span>
            <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
              <DialogTrigger asChild>
                <Button size="sm" variant="outline" className="h-8">
                  <Plus className="h-3.5 w-3.5 mr-1" />
                  Ajouter
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-[90vw] sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Nouvel athlète</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 pt-4">
                  <div>
                    <label className="text-sm font-medium">Nom</label>
                    <Input
                      value={newAthleteName}
                      onChange={(e) => setNewAthleteName(e.target.value)}
                      placeholder="Nom de l'athlète"
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Date de naissance</label>
                    <Input
                      type="date"
                      value={newAthleteBirthDate}
                      onChange={(e) => setNewAthleteBirthDate(e.target.value)}
                      max={new Date().toISOString().split("T")[0]}
                      className="mt-1"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium">Objectif</label>
                    <Select value={newAthleteGoal} onValueChange={setNewAthleteGoal}>
                      <SelectTrigger className="mt-1">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="IM">Ironman</SelectItem>
                        <SelectItem value="703">70.3 / Half</SelectItem>
                        <SelectItem value="Marathon">Marathon</SelectItem>
                        <SelectItem value="Semi">Semi-Marathon</SelectItem>
                        <SelectItem value="10K">10K</SelectItem>
                        <SelectItem value="5K">5K</SelectItem>
                        <SelectItem value="TrailShort">Trail court</SelectItem>
                        <SelectItem value="TrailMountain">Trail montagne</SelectItem>
                        <SelectItem value="TrailUltra">Ultra trail</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button onClick={handleAddAthlete} className="w-full">Créer</Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        ) : (
          <div className="space-y-3">
            {/* Ligne 1: Sélecteur athlète + Badge âge + Actions */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Sélecteur athlète — élargi sur mobile (touch target 40px) */}
              <Select value={selectedAthleteId || ""} onValueChange={setSelectedAthleteId}>
                <SelectTrigger className="h-10 sm:h-9 flex-1 min-w-0 sm:flex-none sm:w-auto sm:min-w-[140px] sm:max-w-[220px] text-sm font-medium">
                  <User className="h-4 w-4 mr-1.5 text-primary shrink-0" />
                  <SelectValue placeholder="Athlète" />
                </SelectTrigger>
                <SelectContent>
                  {/* Athlètes visibles */}
                  {visibleAthletes.map((a) => (
                    <SelectItem key={a.id} value={a.id}>
                      {a.nom} ({a.objectif || "IM"})
                    </SelectItem>
                  ))}
                  {/* Athlète sélectionné s'il est masqué (pour permettre le changement) */}
                  {selectedAthleteId && !visibleAthletes.some((a) => a.id === selectedAthleteId) && (
                    <SelectItem key={selectedAthleteId} value={selectedAthleteId} className="text-muted-foreground">
                      {athletes.find((a) => a.id === selectedAthleteId)?.nom} ({athletes.find((a) => a.id === selectedAthleteId)?.objectif || "IM"}) — masqué
                    </SelectItem>
                  )}
                </SelectContent>
              </Select>

              {/* Badge âge compact */}
              {currentAthlete && (
                <div className="shrink-0">
                  <AgeAdjustmentBadge birthDate={currentAthlete.birth_date} variant="inline" />
                </div>
              )}

              {/* Menu ⋯ — mobile uniquement, regroupe les actions athlète */}
              {currentAthlete && (
                <div className="sm:hidden shrink-0">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="sm" variant="ghost" className="h-10 w-10 p-0">
                        <MoreHorizontal className="h-5 w-5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-56">
                      <DropdownMenuItem onClick={() => toggleAthleteHidden(currentAthlete.id, !currentAthlete.is_hidden)}>
                        {currentAthlete.is_hidden ? (
                          <><EyeOff className="h-4 w-4 mr-2" /> Démasquer cet athlète</>
                        ) : (
                          <><Eye className="h-4 w-4 mr-2" /> Masquer cet athlète</>
                        )}
                      </DropdownMenuItem>
                      {hiddenAthletes.length > 0 && (
                        <DropdownMenuItem onClick={() => setIsHiddenDialogOpen(true)}>
                          <EyeOff className="h-4 w-4 mr-2" />
                          Athlètes masqués ({hiddenAthletes.length})
                        </DropdownMenuItem>
                      )}
                      <DropdownMenuSeparator />
                      <DropdownMenuItem onClick={() => setIsAddDialogOpen(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Nouvel athlète
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={handleDeleteAthlete} className="text-destructive focus:text-destructive">
                        <Trash2 className="h-4 w-4 mr-2" />
                        Supprimer cet athlète
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              )}

              {/* Spacer pour pousser les actions à droite sur desktop */}
              <div className="hidden sm:flex flex-1 min-w-[8px]" />

              {/* Sélecteur objectif rapide - visible sur desktop */}
              {currentAthlete && (
                <div className="hidden md:block shrink-0">
                  <QuickObjectiveSelector
                    currentGoal={currentAthlete.goal}
                    onGoalChange={async (goal, options) => {
                      await updateAthleteGoal(goal, {
                        raceName: options?.raceName,
                        raceDate: options?.raceDate,
                        raceFormat: options?.raceFormat ?? null,
                      });
                      await loadData();
                    }}
                  />
                </div>
              )}

              {/* Sélecteur ambition compact - visible sur desktop uniquement dans cette ligne */}
              {currentAthlete && (
                <div className="hidden md:block shrink-0">
                  <Select
                    value={currentAmbition}
                    onValueChange={(v) => updateCurrentAthleteAmbition(v as AmbitionLevel)}
                  >
                    <SelectTrigger className="h-9 w-auto min-w-[120px] max-w-[160px] text-sm">
                      <SelectValue placeholder="Ambition">
                        {(() => {
                          const def = getAmbitionDefinition(currentAmbition);
                          return (
                            <span className="flex items-center gap-1.5 truncate">
                              <span>{def.icon}</span>
                              <span className="truncate">{def.label}</span>
                            </span>
                          );
                        })()}
                      </SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {AMBITION_LEVELS_ORDERED.map((level) => {
                        const def = getAmbitionDefinition(level);
                        const timeHint = currentAthlete ? getRunningTimeHint(currentAthlete.goal || "IM", level, currentAthlete.sex === "F" ? "F" : "M") : null;
                        return (
                          <SelectItem key={level} value={level}>
                            {def.icon} {def.label}{timeHint ? ` — ${timeHint}` : ""}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                </div>
              )}

              {/* Prochaine course - visible sur desktop, cliquable */}
              {currentAthlete && raceGoals.length > 0 && (
                <div className="hidden lg:block shrink-0">
                  <NextRaceIndicator
                    raceGoals={raceGoals}
                    currentGoal={currentAthlete.goal}
                    compact
                    onClick={() => {
                      const el = document.getElementById("section-objective-manager");
                      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
                    }}
                  />
                </div>
              )}

              {/* Bilan pré-objectif TFCL — toujours visible, accentué en race week */}
              {currentAthlete && (() => {
                const future = (raceGoals || [])
                  .filter(g => new Date(g.race_date) >= new Date())
                  .sort((a, b) => new Date(a.race_date).getTime() - new Date(b.race_date).getTime());
                const next = future[0];
                const days = next ? Math.ceil((new Date(next.race_date).getTime() - Date.now()) / 86400000) : null;
                const isRaceWeek = days !== null && days <= 7;
                return (
                  <Button
                    size="sm"
                    variant={isRaceWeek ? "default" : "outline"}
                    className={cn("hidden sm:inline-flex shrink-0 gap-1.5", isRaceWeek && "shadow-md shadow-primary/30")}
                    onClick={() => setReadinessOpen(true)}
                    title={isRaceWeek ? "Race week — bilan disponible" : days !== null ? `J-${days} avant la course` : "Bilan pré-objectif TFCL"}
                  >
                    <Sparkles className="h-4 w-4" />
                    <span>Bilan pré-objectif</span>
                    {days !== null && (
                      <Badge variant="secondary" className="ml-1 h-4 px-1 text-[10px]">J-{days}</Badge>
                    )}
                  </Button>
                );
              })()}

              {/* CTA — Voir ma stratégie : ouvre directement l'étape 3 de la simulation */}
              {currentAthlete && (
                <Button asChild size="sm" className="hidden sm:inline-flex shrink-0 gap-1.5">
                  <Link to="/race?step=3">
                    <Target className="h-4 w-4" />
                    <span>Voir ma stratégie</span>
                  </Link>
                </Button>
              )}

              {/* Running Focus Mode Badge - visible quand actif */}
              {isRunningOnly && (
                <div className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium shrink-0">
                  <span>🏃</span>
                  <span>Running Only</span>
                </div>
              )}

              {/* Mini aperçu progression - visible sur desktop */}
              {currentAthlete && (
                <div className="hidden md:block shrink-0">
                  <AmbitionProgressMini
                    snapshots={snapshots.filter(s => s.athlete_id === currentAthlete.id)}
                    axes={dashboardAxes}
                    objectif={currentAthlete.goal || "IM"}
                    ambition={currentAmbition}
                    weightKg={effectiveRefs.weightKg}
                    onClick={openDashboardCompass}
                    onMetricClick={openDashboardCompass}
                  />
                </div>
              )}

              {/* Actions compactes — desktop : icônes inline ; mobile : repris dans le menu ⋯ ci-dessous */}
              <div className="hidden sm:flex items-center gap-1">
                {/* Masquer / démasquer l'athlète courant */}
                {currentAthlete && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 w-8 p-0"
                    onClick={() => toggleAthleteHidden(currentAthlete.id, !currentAthlete.is_hidden)}
                    title={currentAthlete.is_hidden ? "Démasquer cet athlète" : "Masquer cet athlète"}
                  >
                    {currentAthlete.is_hidden ? (
                      <EyeOff className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </Button>
                )}

                {/* Gestion des athlètes masqués */}
                {hiddenAthletes.length > 0 && (
                  <Dialog open={isHiddenDialogOpen} onOpenChange={setIsHiddenDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm" variant="ghost" className="h-8 w-8 p-0 relative">
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                        <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary text-[10px] text-primary-foreground flex items-center justify-center">
                          {hiddenAthletes.length}
                        </span>
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-[90vw] sm:max-w-md">
                      <DialogHeader>
                        <DialogTitle>Athlètes masqués</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-3 pt-4">
                        <p className="text-sm text-muted-foreground">
                          Ces athlètes sont masqués du sélecteur principal. Cliquez sur l'œil pour les réafficher.
                        </p>
                        <div className="space-y-2">
                          {hiddenAthletes.map((a) => (
                            <div
                              key={a.id}
                              className="flex items-center justify-between gap-3 px-3 py-2 rounded-lg bg-secondary/50 border border-border"
                            >
                              <div>
                                <p className="text-sm font-medium">{a.nom}</p>
                                <p className="text-xs text-muted-foreground">{a.objectif || "IM"}</p>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="h-8 w-8 p-0 shrink-0"
                                onClick={() => toggleAthleteHidden(a.id, false)}
                                title="Démasquer"
                              >
                                <Eye className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </DialogContent>
                  </Dialog>
                )}

                <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="ghost" className="h-8 w-8 p-0">
                      <Plus className="h-4 w-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-[90vw] sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Nouvel athlète</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 pt-4">
                      <div>
                        <label className="text-sm font-medium">Nom</label>
                        <Input
                          value={newAthleteName}
                          onChange={(e) => setNewAthleteName(e.target.value)}
                          placeholder="Nom de l'athlète"
                          className="mt-1"
                        />
                      </div>
                      <div>
                        <label className="text-sm font-medium">Date de naissance</label>
                        <Input
                          type="date"
                          value={newAthleteBirthDate}
                          onChange={(e) => setNewAthleteBirthDate(e.target.value)}
                          max={new Date().toISOString().split("T")[0]}
                          className="mt-1"
                        />
                        <p className="text-xs text-muted-foreground mt-1">
                          Pour ajuster les cibles physiologiques
                        </p>
                      </div>
                      <div>
                        <label className="text-sm font-medium">Objectif</label>
                        <Select value={newAthleteGoal} onValueChange={setNewAthleteGoal}>
                          <SelectTrigger className="mt-1">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="IM">Ironman</SelectItem>
                            <SelectItem value="703">70.3 / Half</SelectItem>
                            <SelectItem value="Marathon">Marathon</SelectItem>
                            <SelectItem value="Semi">Semi-Marathon</SelectItem>
                            <SelectItem value="10K">10K</SelectItem>
                            <SelectItem value="5K">5K</SelectItem>
                            <SelectItem value="TrailShort">Trail court</SelectItem>
                            <SelectItem value="TrailMountain">Trail montagne</SelectItem>
                            <SelectItem value="TrailUltra">Ultra trail</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <Button onClick={handleAddAthlete} className="w-full">Créer</Button>
                    </div>
                  </DialogContent>
                </Dialog>

                <Button size="sm" variant="ghost" onClick={handleDeleteAthlete} className="h-8 w-8 p-0">
                  <Trash2 className="h-4 w-4 text-destructive" />
                </Button>
              </div>
            </div>

            {/* Bloc mobile — design harmonisé : sections labellisées, container premium subtil */}
            {currentAthlete && (() => {
              const futureGoals = (raceGoals || [])
                .filter(g => new Date(g.race_date) >= new Date())
                .sort((a, b) => new Date(a.race_date).getTime() - new Date(b.race_date).getTime());
              const nextRace = futureGoals[0];
              const daysToRace = nextRace ? Math.ceil((new Date(nextRace.race_date).getTime() - Date.now()) / 86400000) : null;
              const raceWeek = daysToRace !== null && daysToRace <= 7;
              const ambitionDef = getAmbitionDefinition(currentAmbition);
              const timeHint = getRunningTimeHint(currentAthlete.goal || "IM", currentAmbition, currentAthlete.sex === "F" ? "F" : "M");
              const derivedTarget = deriveRaceTargets({
                vmaKmh: effectiveRefs.vma,
                thresholdPaceSecPerKm: null,
                objective: currentAthlete.goal || "",
                ambition: currentAmbition,
                literatureHintText: timeHint,
                sport: mapObjectiveToSport(currentAthlete.goal || ""),
              });
              const derivedOk = derivedTarget.source === "snapshot" && derivedTarget.raceTimeSec != null;
              const derivedIncompatible = derivedOk && !!derivedTarget.warning;
              return (
                <div className="md:hidden space-y-4 pt-2">
                  {/* Section 1 — Objectif & Ambition (tonalité primary) */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 px-0.5">
                      <Target className="h-3 w-3 text-primary" />
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-primary/80">
                        Objectif & ambition
                      </span>
                    </div>
                    <div className="rounded-xl border border-primary/20 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent overflow-hidden shadow-sm divide-y divide-primary/15">
                      <QuickObjectiveSelector
                        currentGoal={currentAthlete.goal}
                        className="!h-12 w-full justify-between text-sm !rounded-none !border-0 !bg-transparent hover:!bg-primary/10"
                        onGoalChange={async (goal, options) => {
                          await updateAthleteGoal(goal, {
                            raceName: options?.raceName,
                            raceDate: options?.raceDate,
                            raceFormat: options?.raceFormat ?? null,
                          });
                          await loadData();
                        }}
                      />
                      <Select
                        value={currentAmbition}
                        onValueChange={(v) => updateCurrentAthleteAmbition(v as AmbitionLevel)}
                      >
                        <SelectTrigger className="h-12 w-full text-sm rounded-none border-0 bg-transparent hover:bg-primary/10 focus:ring-0 focus:ring-offset-0 [&>span]:flex-1 [&>span]:min-w-0">
                          <span className="flex items-center gap-2 min-w-0 flex-1">
                            <span aria-hidden className="text-base leading-none shrink-0">{ambitionDef.icon}</span>
                            <span className="font-medium leading-none truncate">{ambitionDef.label}</span>
                            {timeHint && (
                              <span className={`text-xs leading-none shrink-0 tabular-nums ${derivedIncompatible ? "text-warning" : "text-muted-foreground"}`}>
                                · {timeHint}{derivedIncompatible ? " ⚠️" : ""}
                              </span>
                            )}
                          </span>
                        </SelectTrigger>
                        <SelectContent>
                          {AMBITION_LEVELS_ORDERED.map((level) => {
                            const def = getAmbitionDefinition(level);
                            const hint = getRunningTimeHint(currentAthlete.goal || "IM", level, currentAthlete.sex === "F" ? "F" : "M");
                            return (
                              <SelectItem key={level} value={level}>
                                {def.icon} {def.label}{hint ? ` — ${hint}` : ""}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                      {derivedOk && (
                        <div className="px-3 py-2 space-y-1 bg-background/40">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="text-muted-foreground">🎯 Cible snapshot</span>
                            <span className="font-semibold tabular-nums">{derivedTarget.humanSummary.split(" (source")[0]}</span>
                          </div>
                          {derivedIncompatible && (
                            <div className="text-[11px] leading-snug text-warning bg-warning/10 border border-warning/30 rounded px-2 py-1.5">
                              ⚠️ Ambition « {ambitionDef.label} » incompatible : nécessite VMA ≈ {derivedTarget.vmaRequiredForLiterature?.toFixed(1)} km/h ; snapshot {effectiveRefs.vma?.toFixed(1) ?? "?"} km/h. Écart temps {derivedTarget.divergencePct != null && derivedTarget.divergencePct > 0 ? "+" : ""}{derivedTarget.divergencePct}%.
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  </div>


                  {/* Section 2 — Actions (tonalité accent/warning pour CTA) */}
                  <div className="space-y-2">
                    <Button
                      asChild
                      size="lg"
                      className="w-full h-12 gap-2 text-sm font-semibold shadow-lg shadow-primary/30 bg-gradient-to-r from-primary to-primary/85 hover:shadow-primary/40"
                    >
                      <Link to="/race?step=3">
                        <Target className="h-4 w-4" />
                        <span>Voir ma stratégie</span>
                      </Link>
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className={cn(
                        "w-full h-11 gap-1.5 text-sm border-warning/50 bg-warning/10 text-foreground hover:bg-warning/20 hover:border-warning/70",
                        raceWeek && "shadow-md border-warning bg-warning/25"
                      )}
                      onClick={() => setReadinessOpen(true)}
                    >
                      <Sparkles className="h-4 w-4 text-warning" />
                      <span className="font-medium">Bilan pré-objectif</span>
                      {daysToRace !== null && (
                        <Badge variant="secondary" className="ml-auto h-5 px-1.5 text-[10px] tabular-nums bg-warning/20 text-foreground border-warning/40">
                          J-{daysToRace}
                        </Badge>
                      )}
                    </Button>

                  </div>

                  {/* Section 3 — Progression (tonalité success) */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-1.5 px-0.5">
                      <Sparkles className="h-3 w-3 text-success" />
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-success/80">
                        Progression vers la cible
                      </span>
                    </div>
                    <div className="rounded-xl border border-success/20 bg-gradient-to-br from-success/10 via-success/5 to-transparent p-2.5 shadow-sm">
                      <AmbitionProgressMini
                        className="w-full justify-start !bg-transparent !border-0 !shadow-none !p-0"

                        snapshots={snapshots.filter(s => s.athlete_id === currentAthlete.id)}
                    axes={dashboardAxes}
                        objectif={currentAthlete.goal || "IM"}
                        ambition={currentAmbition}
                        weightKg={effectiveRefs.weightKg}
                        onClick={openDashboardCompass}
                    onMetricClick={openDashboardCompass}
                      />
                    </div>
                  </div>
                </div>
              );
            })()}


          </div>
        )}
      </CardContent>
    </Card>
  );

  // Express profiles have a dedicated reading of estimates until they have a full reference assessment.
  const isExpress = effectiveCloudSnapshot?.source === "finisher-express";
  const visibleTab = isExpress && activeTab !== "configuration" ? "dashboard" : activeTab;

  const renderContent = () => {
    if (!legacyAthlete || athletes.length === 0) {
      return (
        <div className="space-y-8 animate-fade-in">
          <Card className="border-dashed border-2 border-primary/20">
            <CardContent className="py-16 text-center space-y-6">
              <div className="w-20 h-20 mx-auto rounded-full bg-primary/10 flex items-center justify-center">
                <User className="h-10 w-10 text-primary" />
              </div>
              <div className="space-y-2">
                <h2 className="text-2xl font-semibold">Aucun athlète</h2>
                <p className="text-muted-foreground max-w-md mx-auto">
                  Crée la fiche de ton premier athlète pour suivre son objectif et ses bilans.
                </p>
              </div>
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button size="lg" className="gap-2">
                    <Plus className="h-5 w-5" />
                    Créer mon premier athlète
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Nouvel athlète</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4 pt-4">
                    <div>
                      <label className="text-sm font-medium">Nom</label>
                      <Input
                        value={newAthleteName}
                        onChange={(e) => setNewAthleteName(e.target.value)}
                        placeholder="Nom de l'athlète"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium">Date de naissance</label>
                      <Input
                        type="date"
                        value={newAthleteBirthDate}
                        onChange={(e) => setNewAthleteBirthDate(e.target.value)}
                        max={new Date().toISOString().split("T")[0]}
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        Utilisée pour ajuster les cibles physiologiques
                      </p>
                    </div>
                    <div>
                      <label className="text-sm font-medium">Objectif</label>
                      <Select value={newAthleteGoal} onValueChange={setNewAthleteGoal}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="IM">Ironman</SelectItem>
                          <SelectItem value="703">70.3 / Half</SelectItem>
                          <SelectItem value="Marathon">Marathon</SelectItem>
                          <SelectItem value="Semi">Semi-Marathon</SelectItem>
                          <SelectItem value="10K">10K</SelectItem>
                          <SelectItem value="5K">5K</SelectItem>
                          <SelectItem value="TrailShort">Trail court</SelectItem>
                          <SelectItem value="TrailMountain">Trail montagne</SelectItem>
                          <SelectItem value="TrailUltra">Ultra trail</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <Button onClick={handleAddAthlete} className="w-full">
                      Créer l'athlète
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </CardContent>
          </Card>
        </div>
      );
    }

    switch (visibleTab) {
      case "dashboard": {
        if (!currentAthlete) return null;
        const dashboardSections = [
          // ✅ Getting Started (conditionally shown)
          {
            id: "getting-started",
            render: () => currentAthlete && !gettingStartedVisibility.isHidden && (
              <GettingStartedChecklist
                athlete={{
                  id: currentAthlete.id,
                  name: currentAthlete.name,
                  goal: currentAthlete.goal,
                }}
                snapshot={effectiveCloudSnapshot}
                extraSignals={{ vlamaxEffective: vlamaxEffectif?.value ?? null }}
                onNavigateToProfile={() => navigate(`/athlete/${currentAthlete.id}`)}
                onNavigateToTests={() => navigate("/diagnostic/tests")}
                onNavigateToAcademy={() => navigate("/academy")}
                onDismiss={gettingStartedVisibility.hide}
              />
            ),
          },
          {
            id: "analyse-section",
            render: () => dashDiagnostic ? (
              <AnalyseSection diagnostic={dashDiagnostic} coverage={dashboardCompleteness} profileInput={compassInputMemo} snapshot={effectiveCloudSnapshot ?? null} tests={tests} />
            ) : null,
          },
          // ✅ 4. LEVIERS — Actions concrètes avec explications + CTA Plan IA
          {
            id: "leviers-section",
            render: () => dashDiagnostic && dashPrescription ? (
              <LeviersSection
                diagnostic={dashDiagnostic}
                prescription={dashPrescription}
              />
            ) : null,
          },
          // ✅ 5. SYNTHÈSE EXECUTIVE — Alignée sur le diagnostic unifié
          {
            id: "synthese-executive-dashboard",
            render: () => currentAthlete ? (
              <SyntheseExecutiveCard
                athleteName={currentAthlete.name}
                objectif={currentAthlete.goal || "IM"}
                vlamaxEffectif={alignedVlamaxEffectif}
                tteEffectif={alignedTteEffectif}
                tteEffectifRun={tteEffectifRun}
                vma={effectiveCloudSnapshot?.vma ?? null}
                limiterResult={alignedLimiterResult}
                ftp={ftp}
                poids={poids ?? null}
                vo2max={effectiveCloudSnapshot?.vo2max ?? null}
                completude={dashboardCompleteness}
                ambition={currentAmbition}
                athleteAge={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
                sportFocus={dashDiagnostic?.sportFocus ?? (isRunningOnly ? "run" : "bike")}
                potentielPhysiologique={potentielPhysiologiqueEffectif}
              />
            ) : null,
          },
          {
            id: "vlamax-profile-scale",
            render: () => currentAthlete ? (
              <VLamaxProfileScale
                vlamax={alignedVlamaxEffectif.value}
                source={alignedVlamaxEffectif.source}
                objectif={currentAthlete.goal || null}
                sportMain={isRunningOnly ? "cap" : "bike"}
                age={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
              />
            ) : null,
          },
          // ✅ TTE mécanismes limitants + risque fringale glycogène (Dashboard)
          {
            id: "tte-glycogen-insights",
            render: () => currentAthlete && effectiveCloudSnapshot ? (
              <TTEGlycogenInsightsCard
                vlamax={alignedVlamaxEffectif.value}
                vo2max={effectiveCloudSnapshot.vo2max ?? null}
                weightKg={effectiveCloudSnapshot.weight_kg ?? poids ?? null}
                ftp={ftp}
                vma={effectiveCloudSnapshot.vma ?? null}
                targetRaceDurationMin={dashboardPresentation?.sport === "triathlon" ? null : targetRaceDurationMin}
                criticalPower={cpResultForLimiter?.effectiveCP ?? cpResultForLimiter?.cp ?? null}
                wPrimeKj={wprimeKjForLimiter}
                sport={isRunningOnly ? "run" : "bike"}
                plannedCarbsGH={60}
              />
            ) : null,
          },
        ];

        const fullCompass = isExpress && effectiveCloudSnapshot ? <ExpressDashboard snapshot={effectiveCloudSnapshot} /> :
          dashboardInput && <CoachingCompassCard input={dashboardInput} athleteName={currentAthlete.name} staffMode={staffMode}
            onSavePerformanceGoal={async goal => {
              const refs = currentAthlete.refs && typeof currentAthlete.refs === "object" && !Array.isArray(currentAthlete.refs) ? currentAthlete.refs as Record<string, unknown> : {};
              return updateAthlete(currentAthlete.id, { refs: { ...refs, compassPerformance: { ...comparisonGoals(refs), [`${currentAthlete.goal || "IM"}:${currentAmbition}`]: goal } } as Parameters<typeof updateAthlete>[1]["refs"] });
            }}
          />;
        return <CoachDashboard
          key={currentAthlete.id}
          athlete={currentAthlete}
          athletes={athletes.filter(a => !a.is_hidden || a.id === currentAthlete.id)}
          onSelectAthlete={setSelectedAthleteId}
          ambition={currentAmbition}
          onAmbitionChange={updateCurrentAthleteAmbition}
          onGoalChange={async (goal, options) => {
            await updateAthleteGoal(goal, { ...options, raceFormat: options?.raceFormat ?? null });
            await loadData();
          }}
          snapshot={effectiveCloudSnapshot}
          coverage={!isExpress && "filled" in dashboardCompleteness ? dashboardCompleteness : null}
          flow={isExpress ? null : dashboardFlow}
          fatigueWarning={!isExpress && dashboardCompass?.fatigueWarning && dashboardCompass.fatigueWarning.level !== "none" ? dashboardCompass.fatigueWarning.message : undefined}
          nextRace={nextRace && { name: nextRace.race_name || getObjectifLabel(nextRace.race_type as ObjectifType), date: nextRace.race_date }}
          onOpenReport={() => setReadinessOpen(true)}
          onOpenEditions={() => setExportOpen(true)}
          profile={!isExpress && dashboardInput && dashboardCompass ? <CompassProfileComparison
            key={[dashboardInput.athleteId, dashboardInput.objectif, dashboardInput.ambition].join(":")}
            input={dashboardInput} compass={dashboardCompass} athleteName={currentAthlete.name} /> : null}
          states={!isExpress && dashboardInput && dashboardCompass ? buildFactorStates(dashboardInput, dashboardCompass) : null}
          factors={!isExpress && dashboardInput && dashboardCompass ? <DashboardFactorStates input={dashboardInput} compass={dashboardCompass} /> : null}
          profileChip={!isExpress ? to => <ProfileCompletenessChip athleteId={currentAthlete.id} to={to} showLine /> : undefined}
          compass={fullCompass}
          bilans={<>{!isExpress && <AthleteProfileCompleteness key={currentAthlete.id} athleteId={currentAthlete.id} />}<AthleteRacesCard key={"races-" + currentAthlete.id} athleteId={currentAthlete.id} currentGoal={currentAthlete.goal} open={new URLSearchParams(location.search).get("courses") === "1"}
            priorities={readRacePriorities(currentAthlete.refs)}
            onPriority={(raceId, priority) => updateAthlete(currentAthlete.id, { refs: withRacePriority(currentAthlete.refs, raceId, priority) as Parameters<typeof updateAthlete>[1]["refs"] })} /><SnapshotManager athleteId={currentAthlete.id} athleteName={currentAthlete.name}
            athleteGoal={currentAthlete.goal || "IM"} activeSnapshotId={currentAthlete.active_snapshot_id} staffMode={staffMode} /></>}
          analyses={<SortableSectionsContainer tabId="dashboard" tabLabel="Analyses complémentaires" sections={dashboardSections} />}
          alert={isAlertVisible && pendingSync?.athleteId === currentAthlete.id && <PlanSyncAlert
            athleteName={pendingSync.athleteName} athleteId={pendingSync.athleteId} changes={pendingSync.changes}
            onDismiss={() => dismissSync(pendingSync.athleteId)} />}
        />;
      }

      case "profil": {
        const profilSections = [
          // Références Athlète (édition rapide)
          {
            id: "athlete-refs",
            render: () => currentAthlete && (
              <AthleteRefsPanel
                athlete={currentAthlete}
                snapshots={snapshots}
                snapshot={effectiveCloudSnapshot}
                athleteGoal={currentAthlete.goal || "IM"}
                onUpdate={() => loadData()}
                onNavigateToProfile={() => navigate(`/athlete/${currentAthlete.id}`)}
                onNavigateToCAPTest={() => navigate("/diagnostic/testing-week-cap")}
                onNavigateToTFCLTest={() => navigate("/diagnostic/testing-week-tfcl")}
              />
            ),
          },
          // Profil Athlète (legacy analysis card)
          {
            id: "athlete-profile",
            render: () => legacyAthlete && (
              <AthleteProfile
                athlete={legacyAthlete}
                onUpdate={() => {}}
                athleteId={currentAthlete?.id}
                onSaveToCloud={currentAthlete ? async changes => { await updateAthlete(currentAthlete.id, changes); } : undefined}
                vlamaxEffectif={alignedVlamaxEffectif}
                tteEffectif={alignedTteEffectif}
                onOpenSnapshots={() => setShowSnapshots(true)}
              />
            ),
          },
          // Two For Coaching Analysis
          {
            id: "two-for-coaching",
            render: () => legacyAthlete && (
              <TwoForCoachingAnalysis
                diagnostic={dashDiagnostic}
                coverage={dashboardCompleteness}
                athlete={legacyAthlete}
                vlamaxEffectif={alignedVlamaxEffectif}
                tteEffectif={alignedTteEffectif}
                readiness={potentielPhysiologiqueEffectif}
                onGoToSnapshots={() => setShowSnapshots(true)}
                unifiedLimiterResult={alignedLimiterResult}
                weightKg={effectiveRefs.weightKg ?? null}
                vo2max={effectiveCloudSnapshot?.vo2max ?? null}
              />
            ),
          },
          // ✅ Analyse Nolio persistante (édition + recalcul V2 live)
          {
            id: "nolio-analysis",
            render: () => currentAthlete && effectiveCloudSnapshot && (
              <NolioAnalysisCard
                key={effectiveCloudSnapshot.id}
                snapshot={effectiveCloudSnapshot}
                staffMode={staffMode}
                objectif={currentAthlete.goal || "IM"}
                onSnapshotUpdated={() => loadData()}
              />
            ),
          },
          // Évolution des snapshots
          {
            id: "evolution-chart",
            render: () => currentAthlete && (
              <SnapshotEvolutionChart
                snapshots={snapshots.filter(s => s.athlete_id === currentAthlete.id)}
                athleteName={currentAthlete.name}
              />
            ),
          },
          // Zones d'entraînement (dérivées de la physiologie, repli grille standard)
          {
            id: "training-zones",
            render: () => (
              ZONE_GRID_MODE === "anchored" ? <PlanZonesCard /> : <DerivedTrainingZonesCard />
            ),
          },
          // Zones Garmin (5 zones) à recopier dans la montre
          {
            id: "garmin-zones",
            render: () => <GarminZonesCard />,
          },

          // Seuils Lactiques TFCL
          {
            id: "lactate-thresholds-profil",
            render: () => currentAthlete && (
              <LactateCorrespondenceCard
                vlamaxEffectif={alignedVlamaxEffectif}
                tteEffectif={alignedTteEffectif}
                ftp={ftp}
                sport={effectiveCloudSnapshot?.sport_main || "velo"}
                staffMode={staffMode}
              />
            ),
          },
          // VLamax V2 Calibration (profil)
          {
            id: "vlamax-v2-calibration-profil",
            render: () => {
              if (!currentAthlete) return null;
              const goal = currentAthlete.goal || "IM";
              const isTriGoal = ["IM", "Ironman", "70.3", "703", "TriathlonLD"].includes(goal);
              const sportMain = (effectiveCloudSnapshot as any)?.sport_main ?? undefined;
              return (
                <VLamaxUnifiedCard
                  vlamaxEffectif={alignedVlamaxEffectif}
                  objectif={goal}
                  staffMode={staffMode}
                  ambition={currentAmbition}
                  sport={sportMain ?? (isRunningOnly ? "cap" : isTriGoal ? "tri" : "bike")}
                  sex={currentAthlete.sex === "F" ? "F" : "H"}
                  ftp={ftp}
                  athleteId={currentAthlete.id}
                  vo2max={effectiveCloudSnapshot?.vo2max ?? null}
                  age={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
                  vlamaxRun={isRunningOnly ? alignedVlamaxEffectif.value : effectiveCloudSnapshot?.vlamax_run ?? null}
                  economyScore={effectiveCloudSnapshot?.run_economy_score ?? null}
                  isRunningOnly={isRunningOnly}
                  isTriathlon={isTriGoal && !isRunningOnly}
                  runMLSS={dashDiagnostic?.runMLSS ?? null}
                />
              );
            },
          },
          // Profil VLamax — Échelle par sport (profil)
          {
            id: "vlamax-profile-scale-profil",
            render: () => currentAthlete && (
              <VLamaxProfileScale
                vlamax={alignedVlamaxEffectif.value}
                source={alignedVlamaxEffectif.source}
                objectif={currentAthlete.goal || null}
                sportMain={isRunningOnly ? "cap" : "bike"}
                age={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
              />
            ),
          },
          // FTP/kg or VMA Targets (profil)
          {
            id: "ftp-targets-profil",
            render: () => currentAthlete && (
              isRunningOnly ? (
                <VmaTargetsCard
                  objectif={currentAthlete.goal || "Marathon"}
                  currentVma={effectiveCloudSnapshot?.vma ?? null}
                  age={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
                  vo2max={effectiveCloudSnapshot?.vo2max ?? null}
                  vlamax={alignedVlamaxEffectif.value}
                />
              ) : (
                <FtpKgTargetsCard
                  objectif={currentAthlete.goal || "IM"}
                  currentFtpKg={ftp_kg}
                  age={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
                />
              )
            ),
          },
          // FatMax TFCL (profil) — runner sans FTP : affichage en allure (min/km) via VMA
          {
            id: "fatmax-tfcl-profil",
            render: () => currentAthlete && !(isRunningOnly && (!ftp || ftp <= 0) && !(effectiveCloudSnapshot?.vma)) && (
              <MetabolicZonesUnifiedCard
                vlamaxEffectif={alignedVlamaxEffectif}
                tteEffectif={alignedTteEffectif}
                objectif={currentAthlete.goal || "IM"}
                ftp={isRunningOnly ? null : ftp}
                vma={effectiveCloudSnapshot?.vma ?? null}
                staffMode={staffMode}
              />
            ),
          },
          // Combustion Lipides / Glucides — runner sans FTP : affichage en allure
          {
            id: "fat-carb-combustion-profil",
            render: () => currentAthlete && effectiveCloudSnapshot && !(isRunningOnly && (!ftp || ftp <= 0) && !effectiveCloudSnapshot.vma) && (
              <FatCarbOxidationChart
                vo2max={effectiveCloudSnapshot.vo2max ?? null}
                vlamax={alignedVlamaxEffectif.value}
                ftp={isRunningOnly ? null : ftp}
                vma={effectiveCloudSnapshot.vma ?? null}
                paceMode={isRunningOnly}
                weight={poids ?? undefined}
                staffMode={staffMode}
              />
            ),
          },
          // VO2max Age Comparison (profil)
          {
            id: "vo2max-age-profil",
            render: () => currentAthlete && (
              <VO2maxAgeComparisonCard
                age={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
                currentVo2max={effectiveCloudSnapshot?.vo2max ?? currentAthlete.vo2max ?? null}
                objectif={currentAthlete.goal || "IM"}
                ambition={currentAmbition}
              />
            ),
          },
          // Scientific Charts (profil, staff)
          {
            id: "scientific-charts-profil",
            render: () => currentAthlete && effectiveCloudSnapshot && staffMode && (
              <ScientificChartsDashboard
                profileInput={compassInputMemo}
                tests={tests}
                snapshots={snapshots}
                snapshot={effectiveCloudSnapshot}
                vlamaxValue={alignedVlamaxEffectif.value}
                vlamaxSource={alignedVlamaxEffectif.source}
                vlamaxConfidence={alignedVlamaxEffectif.confidence}
                tteValue={alignedTteEffectif.tte_min}
                tteSource={alignedTteEffectif.source}
                tteConfidence={alignedTteEffectif.confidence}
                potentielScore={potentielPhysiologiqueEffectif.score}
                objectif={currentAthlete.goal || "IM"}
                vo2max={effectiveCloudSnapshot.vo2max ?? null}
                ftp={isRunningOnly ? null : ftp}
                weight={poids ?? undefined}
                vma={effectiveCloudSnapshot.vma ?? null}
                css={effectiveCloudSnapshot.css ?? null}
                pmax5s={isRunningOnly ? null : effectiveCloudSnapshot.pmax_5s ?? null}
                p30s={isRunningOnly ? null : effectiveCloudSnapshot.p30s_w ?? null}
                p60s={isRunningOnly ? null : effectiveCloudSnapshot.p60s_w ?? null}
                map5min={isRunningOnly ? null : effectiveCloudSnapshot.map5min_w ?? null}
                initialStaffMode={staffMode}
                // Bug réel corrigé (audit "estimations physiologiques", Cluster 4,
                // priorité 4) : cette prop n'était jamais passée → défaut "velo"
                // pour tout coureur pur, alors que la section "Nutrition &
                // Hydratation" du même Dashboard affichait déjà correctement
                // sport="cap" pour ce même athlète (isRunningOnly).
                sport={
                  isRunningOnly
                    ? "cap"
                    : ["IM", "Ironman", "70.3", "703", "TriathlonLD"].includes(currentAthlete.goal || "IM")
                      ? "triathlon"
                      : "velo"
                }
              />
            ),
          },
          // Decision Reliability (profil, staff)
          {
            id: "decision-reliability-profil",
            render: () => currentAthlete && staffMode && (
              <DecisionReliabilityCard
                result={decisionReliability}
                onMarkAsReference={async () => {
                  if (effectiveCloudSnapshot?.id) {
                    await markAsReferenceWeek(effectiveCloudSnapshot.id);
                    toast.success("Semaine marquée comme référence");
                  }
                }}
                onOpenTests={() => navigate("/diagnostic/tests")}
              />
            ),
          },
          // Calibration Evidence Summary (profil, staff)
          {
            id: "calibration-evidence-profil",
            render: () => currentAthlete && staffMode && (
              <CalibrationEvidenceSummaryCard
                athleteId={currentAthlete.id}
              />
            ),
          },
          // ✅ Cycle Intelligence Engine™ (profil)
          {
            id: "cycle-intelligence-profil",
            render: () => currentAthlete && (
              <CycleIntelligenceCard
                snapshots={snapshots.filter(s => s.athlete_id === currentAthlete.id) as unknown as Array<Record<string, unknown>>}
                currentSnapshotId={effectiveCloudSnapshot?.id}
                previousLimiterId={alignedLimiterResult?.primaryLimiter ?? null}
                previousLimiterLabel={alignedLimiterResult?.limiterLabel ?? null}
                objectif={currentAthlete.goal || "IM"}
                staffMode={staffMode}
              />
            ),
          },
          // 🔮 Adaptation Predictor™ (profil)
          {
            id: "adaptation-predictor-profil",
            render: () => currentAthlete && effectiveCloudSnapshot && (
              <AdaptationPredictorCard
                snapshot={effectiveCloudSnapshot as unknown as Record<string, unknown>}
                limiterId={alignedLimiterResult?.primaryLimiter ?? null}
                limiterLabel={alignedLimiterResult?.limiterLabel ?? null}
                objectif={currentAthlete.goal || "IM"}
                sportMain={(effectiveCloudSnapshot as { sport_main?: string | null })?.sport_main ?? null}
                selectedLeverIds={
                  lorangStrategyForCompass
                    ? mapLorangLeversToTrainingLevers(
                        lorangStrategyForCompass.activatedLevers.map(l => l.lever)
                      )
                    : undefined
                }
                staffMode={staffMode}
              />

            ),
          },
          // ✅ CP/W' Courbe Puissance-Durée (déplacé du dashboard)
          {
            id: "critical-efforts-profil",
            render: () => currentAthlete && (
              <details className="border-y border-border">
                <summary className="cursor-pointer py-4 font-semibold">Repères critiques · Course et vélo</summary>
                <CriticalEffortsPanel key={currentAthlete.id} athleteLabel={currentAthlete.name} />
              </details>
            ),
          },
          {
            id: "cp-wprime-curve-profil",
            render: () => currentAthlete && effectiveCloudSnapshot && (
              <CPWPrimeCurveCard
                pmax5s={effectiveCloudSnapshot.pmax_5s ?? null}
                p30s={effectiveCloudSnapshot.p30s_w ?? null}
                p60s={effectiveCloudSnapshot.p60s_w ?? null}
                map5min={effectiveCloudSnapshot.map5min_w ?? null}
                ftp={ftp}
                weightKg={effectiveCloudSnapshot.weight_kg ?? undefined}
              />
            ),
          },
          // ✅ W'bal Recovery (déplacé du dashboard)
          {
            id: "wbal-recovery-profil",
            render: () => currentAthlete && effectiveCloudSnapshot && (
              <WbalRecoveryCard
                pmax5s={effectiveCloudSnapshot.pmax_5s ?? null}
                p30s={effectiveCloudSnapshot.p30s_w ?? null}
                p60s={effectiveCloudSnapshot.p60s_w ?? null}
                map5min={effectiveCloudSnapshot.map5min_w ?? null}
                ftp={ftp}
                weightKg={effectiveCloudSnapshot.weight_kg ?? undefined}
              />
            ),
          },
        ];

        return (
          <div className="space-y-3 sm:space-y-4 md:space-y-6 animate-fade-in">
            {renderAthleteSelector()}
            <SortableSectionsContainer
              tabId="profil"
              tabLabel="Profil"
              sections={profilSections}
            />
          </div>
        );
      }

      case "strategie": {
        const strategieSections = [
          // Synthèse Executive — Alignée sur le diagnostic unifié
          {
            id: "synthese-executive",
            render: () => currentAthlete && (
              <SyntheseExecutiveCard
                athleteName={currentAthlete.name}
                objectif={currentAthlete.goal || "IM"}
                vlamaxEffectif={alignedVlamaxEffectif}
                tteEffectif={alignedTteEffectif}
                tteEffectifRun={tteEffectifRun}
                vma={effectiveCloudSnapshot?.vma ?? null}
                limiterResult={alignedLimiterResult}
                ftp={ftp}
                poids={poids ?? null}
                vo2max={effectiveCloudSnapshot?.vo2max ?? null}
                completude={dashboardCompleteness}
                ambition={currentAmbition}
                athleteAge={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
                sportFocus={dashDiagnostic?.sportFocus ?? (isRunningOnly ? "run" : "bike")}
                potentielPhysiologique={potentielPhysiologiqueEffectif}
              />
            ),
          },
          // Nutrition V2
          {
            id: "nutrition-v2",
            render: () => {
              if (!currentAthlete) return null;
              const goal = currentAthlete.goal || "IM";
              // Bug réel corrigé (audit "estimations physiologiques", Cluster 4,
              // priorité 2) : pour tout objectif triathlon, cette carte traitait
              // l'athlète comme un pur cycliste (sport toujours "velo") — le
              // segment course (durée, plafond digestif ~75 g/h vs 90 vélo,
              // majoration de risque CAP) n'était jamais pris en compte, alors
              // que vlamax_run/tteEffectifRun sont déjà résolus plus haut dans
              // ce même fichier. RaceSimulationPage.tsx fait déjà ça correctement
              // (2 cartes vélo + course) — même principe ici, sans durée de
              // segment réelle disponible sur le Dashboard (résolution par les
              // tables canoniques par objectif, comme /essentiels).
              const isTriGoal = ["IM", "Ironman", "70.3", "703", "TriathlonLD"].includes(goal);
              if (isTriGoal && !isRunningOnly) {
                return (
                  <div className="space-y-4">
                    <NutritionUnifiedCard
                      vlamaxValue={alignedVlamaxEffectif.value}
                      vlamaxConfidence={alignedVlamaxEffectif.confidence}
                      vo2max={effectiveCloudSnapshot?.vo2max ?? currentAthlete.vo2max ?? null}
                      tteMin={alignedTteEffectif.tte_min}
                      sport="velo"
                      objectif={goal}
                      weightKg={poids ?? null}
                      staffMode={staffMode}
                    />
                    <NutritionUnifiedCard
                      vlamaxValue={effectiveCloudSnapshot?.vlamax_run ?? null}
                      vlamaxConfidence={effectiveCloudSnapshot?.vlamax_run != null ? 0.4 : 0}
                      vo2max={effectiveCloudSnapshot?.vo2max ?? currentAthlete.vo2max ?? null}
                      tteMin={tteEffectifRun?.tte_min ?? 0}
                      sport="cap"
                      objectif={goal}
                      weightKg={poids ?? null}
                      staffMode={staffMode}
                    />
                  </div>
                );
              }
              return (
                <NutritionUnifiedCard
                  vlamaxValue={alignedVlamaxEffectif.value}
                  vlamaxConfidence={alignedVlamaxEffectif.confidence}
                  vo2max={effectiveCloudSnapshot?.vo2max ?? currentAthlete.vo2max ?? null}
                  tteMin={alignedTteEffectif.tte_min}
                  sport={isRunningOnly ? "cap" : "velo"}
                  objectif={goal}
                  weightKg={poids ?? null}
                  staffMode={staffMode}
                />
              );
            },
          },
          // Pacing Envelope
          {
            id: "pacing-envelope",
            render: () => currentAthlete && effectiveCloudSnapshot && (
              <PacingEnvelopeCard
                input={{
                  vlamaxEffectif: alignedVlamaxEffectif,
                  tteEffectif: alignedTteEffectif,
                  fatmax: null,
                  potentielPhysiologiqueScore: potentielPhysiologiqueEffectif.score,
                  fatigueIndex: null,
                  raceObjective: (currentAthlete.goal === "703" ? "70.3" : currentAthlete.goal === "IM" ? "IM" : currentAthlete.goal === "Marathon" ? "Marathon" : currentAthlete.goal === "Semi" ? "Semi" : "IM") as any,
                  sport: isRunningOnly ? "run" : "bike",
                  ftp: effectiveCloudSnapshot.ftp,
                  vma: effectiveCloudSnapshot.vma,
                  paceThreshold: effectiveCloudSnapshot.pace_threshold_sec_per_km,
                  weight: effectiveCloudSnapshot.weight_kg,
                }}
                raceDurationMin={(() => {
                  const g = currentAthlete.goal || "IM";
                  if (g === "IM") return 300;
                  if (g === "703") return 150;
                  if (g === "Marathon") return 210;
                  if (g === "Semi") return 100;
                  return 180;
                })()}
                staffMode={staffMode}
              />
            ),
          },
          // Correspondances Lactiques TFCL
          {
            id: "lactate-correspondence",
            render: () => currentAthlete && (
              <LactateCorrespondenceCard
                vlamaxEffectif={alignedVlamaxEffectif}
                tteEffectif={alignedTteEffectif}
                ftp={ftp}
                sport={effectiveCloudSnapshot?.sport_main || "velo"}
                staffMode={staffMode}
              />
            ),
          },
          // Comprendre mes Scores
          {
            id: "comprendre-scores",
            render: () => currentAthlete && (
              <ComprendreScoresCard
                vlamaxValue={alignedVlamaxEffectif.value}
                tteMin={alignedTteEffectif.tte_min}
                ftpKg={ftp_kg}
                vo2max={effectiveCloudSnapshot?.vo2max ?? null}
                potentielScore={potentielPhysiologiqueEffectif.score}
                objectif={currentAthlete.goal || "IM"}
                ambition={currentAmbition}
                athleteAge={currentAthlete.birth_date ? calculateAge(currentAthlete.birth_date) : null}
              />
            ),
          },
        ];

        return (
          <div className="space-y-3 sm:space-y-4 md:space-y-6 animate-fade-in">
            {renderAthleteSelector()}
            <SortableSectionsContainer
              tabId="strategie"
              tabLabel="Stratégie"
              sections={strategieSections}
            />
          </div>
        );
      }

      case "outils": {
        return (
          <div className="space-y-3 sm:space-y-4 md:space-y-6 animate-fade-in">
            {renderAthleteSelector()}

            {dashDiagnostic && dashPrescription && (
              <CoachDecisionUnifiedCard
                diagnostic={dashDiagnostic}
                prescription={dashPrescription}
                staffMode={staffMode}
              />
            )}

            {currentAthlete && (
              <RoadmapStrategique
                objectif={currentAthlete.goal ?? null}
                limiterResult={alignedLimiterResult}
                // Audit "système de périodisation" : mappe les objectifs de
                // course enregistrés (DB, useAthleteRaceGoals — race_type/
                // race_date/plan_start_date par course) vers la forme
                // attendue par la classification multi-objectifs (objective/
                // raceDate/priority) pour que la frise segmente par pic de
                // forme complet au lieu d'un cycle unique vers l'objectif
                // principal.
                raceGoals={roadmapRaceGoals.raceGoals}
                planStartDate={roadmapRaceGoals.planStartDate}
              />
            )}

            <RaceChecklist />
          </div>
        );
      }

      case "configuration":
        return <ConfigurationPage />;

      default:
        if (activeTab !== "dashboard") {
          setActiveTab("dashboard");
        }
        return null;
    }
  };

  const changeTab = (tab: string) => {
    const query = new URLSearchParams(location.search);
    if (query.has("vue")) {
      query.delete("vue");
      navigate({ search: query.toString() }, { replace: true, state: { activeTab: tab } });
    }
    setActiveTab(tab);
  };

  return (
    <SidebarLayout
      activeTab={visibleTab}
      onTabChange={changeTab}
      staffMode={staffMode}
      onStaffModeChange={setStaffMode}
      onExportClick={() => setExportOpen(true)}
    >
      {/* Background decorations */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none -z-10">
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-accent/5 rounded-full blur-3xl" />
      </div>

      {/* Main content */}
      <div className="max-w-7xl mx-auto">
        {/* Tab navigation bar */}
        {visibleTab !== "configuration" && !isExpress && legacyAthlete && athletes.length > 0 && (
          <div className="workspace-tabs flex gap-1 p-1 rounded-lg bg-muted/50 mb-3">
            {[
              { id: "dashboard", label: "Dashboard", icon: "📊" },
              { id: "profil", label: "Profil", icon: "👤" },
              { id: "strategie", label: "Stratégie", icon: "🎯" },
              { id: "outils", label: "Outils", icon: "🧰" },
            ].map(tab => (
              <button
                key={tab.id}
                aria-current={activeTab === tab.id ? "page" : undefined}
                onClick={() => changeTab(tab.id)}
                className={cn(
                  "min-h-11 min-w-0 flex-1 rounded-md px-1 text-xs font-medium transition-all sm:px-3 sm:text-sm",
                  activeTab === tab.id
                    ? "bg-background text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span aria-hidden className="mr-1.5 hidden sm:inline">{tab.icon}</span>
                {tab.label}
              </button>
            ))}
          </div>
        )}
        {renderContent()}
      </div>

      {/* Profile shortcuts also open the snapshot manager. */}
      {visibleTab !== "dashboard" && showSnapshots && currentAthlete && (
        <div className="max-w-7xl mx-auto mt-4" id="snapshot-manager-section">
          <SnapshotManager
            athleteId={currentAthlete.id}
            athleteName={currentAthlete.name}
            athleteGoal={currentAthlete.goal || "IM"}
            activeSnapshotId={currentAthlete.active_snapshot_id}
            staffMode={staffMode}
          />
        </div>
      )}

      <footer className="border-t border-border mt-8 sm:mt-12 py-4 sm:py-6 safe-area-inset-bottom">
        <div className="container mx-auto px-4 text-center text-xs sm:text-sm text-muted-foreground">
          <AssistantDrawer selectedAthleteId={selectedAthleteId} currentPage={visibleTab} inlineTrigger={visibleTab === "dashboard"} />
          <p>Two For Coaching Lab • Analyse physiologique & décision coaching</p>
        </div>
      </footer>
      
      {/* Export Tools - triggered from sidebar */}
      {exportOpen && currentAthlete && (
        <ExportTools key={currentAthlete.id}
          dashboardInput={dashboardInput}
          checkins={checkins}
          athlete={currentAthlete}
          snapshots={snapshots}
          tests={tests}
          staffMode={staffMode}
          ambition={currentAmbition}
          open={exportOpen}
          onOpenChange={setExportOpen}
        />
      )}
      {exportOpen && !currentAthlete && (
        <Dialog open onOpenChange={setExportOpen}><DialogContent><DialogHeader>
          <DialogTitle>Choisis un athlète pour ouvrir ses rapports</DialogTitle>
        </DialogHeader></DialogContent></Dialog>
      )}

      {/* Bilan pré-objectif TFCL */}
      {currentAthlete && (
          <RaceReadinessReportDialog
            open={readinessOpen}
            onOpenChange={setReadinessOpen}
            athleteName={currentAthlete.name}
            objectif={currentAthlete.goal || "IM"}
            ambition={currentAmbition}
            nextRace={nextRace ?? null}
            compassInput={compassInputMemo}
            raceChronos={{
              time_5k_sec: (effectiveCloudSnapshot as any)?.time_5k_sec ?? null,
              time_10k_sec: (effectiveCloudSnapshot as any)?.time_10k_sec ?? null,
              time_20k_sec: (effectiveCloudSnapshot as any)?.time_20k_sec ?? null,
              time_half_sec: (effectiveCloudSnapshot as any)?.time_half_sec ?? null,
              time_marathon_sec: (effectiveCloudSnapshot as any)?.time_marathon_sec ?? null,
            }}
            vmaKmh={(effectiveCloudSnapshot as any)?.vma ?? null}
          />
      )}

      <ProfileChoiceDialog
        open={profileChoiceOpen}
        onOpenChange={setProfileChoiceOpen}
        athleteId={profileChoiceAthlete?.id ?? null}
        athleteName={profileChoiceAthlete?.nom}
      />
    </SidebarLayout>
  );
};

export default Index;
