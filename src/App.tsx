import { lazy, Suspense } from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { PWA_RECOVERY_PATH } from "@/lib/pwaDelivery";
import { SplashScreen } from "@/components/SplashScreen";
import ScrollToTop from "./components/ScrollToTop";
import { ThemeProvider } from "@/contexts/ThemeContext";
import { AuthProvider } from "@/contexts/AuthContext";
import { AthleteProviders } from "@/components/AthleteProviders";
import { AuthGate } from "@/components/AuthGate";
import { CoachOnlyGate } from "@/components/CoachOnlyGate";
import { OnboardingGate } from "@/components/OnboardingGate";
import { AppErrorBoundary } from "@/components/AppErrorBoundary";

// Eager: bundled in initial chunk
import AuthPage from "./pages/AuthPage";
import OnboardingPage from "./pages/OnboardingPage";
import Index from "./pages/Index";
import { BetaCoachGate, VersionModeProvider } from "@/components/beta/VersionSwitch";



// Lazy: split into per-route chunks
const DiagnosticPage = lazy(() => import("./pages/DiagnosticPage"));
const NolioV2Page = lazy(() => import("./pages/NolioV2Page"));
const CoachSheetPage = lazy(() => import("./pages/CoachSheetPage"));
const PlanningPage = lazy(() => import("./pages/PlanningPage"));
const TestsPage = lazy(() => import("./pages/TestsPage"));
const LabPage = lazy(() => import("./pages/LabPage"));
const AthletesListPage = lazy(() => import("./pages/AthletesListPage"));
const AITrainingPlanPage = lazy(() => import("./pages/AITrainingPlanPage"));
const AiBriefPage = lazy(() => import("./pages/AiBriefPage"));
const NolioPlanPage = lazy(() => import("./pages/NolioPlanPage"));
const TemplatesPage = lazy(() => import("./pages/TemplatesPage"));
const RaceSimulationPage = lazy(() => import("./pages/RaceSimulationPage"));
const DurabilityDayPage = lazy(() => import("./pages/DurabilityDayPage"));
const FunctionalAssessmentPage = lazy(() => import("./pages/FunctionalAssessmentPage"));
const RunningProfilePage = lazy(() => import("./pages/RunningProfilePage"));
const CriticalMetricsPage = lazy(() => import("./pages/CriticalMetricsPage"));
const AthleteEditPage = lazy(() => import("./pages/AthleteEditPage"));
const NotFound = lazy(() => import("./pages/NotFound"));
const TrainingLoadPage = lazy(() => import("./pages/TrainingLoadPage"));
const TFCLTestingWeekPage = lazy(() =>
  import("./components/TFCLTestingWeek").then((m) => ({ default: m.TFCLTestingWeekPage }))
);
const CAPTestingWeekPage = lazy(() =>
  import("./components/CAPTestingWeek").then((m) => ({ default: m.CAPTestingWeekPage }))
);
const RunningGuidancePage = lazy(() =>
  import("./components/RunningWeeklyGuidance").then((m) => ({ default: m.RunningGuidancePage }))
);
const WorkoutLibraryBrowserPage = lazy(() => import("./pages/WorkoutLibraryBrowserPage"));
const PlanLibraryPage = lazy(() => import("./pages/PlanLibraryPage"));
const VLamaxDiagnosticPage = lazy(() => import("./pages/VLamaxDiagnosticPage"));
const RunMLSSCohortPage = lazy(() => import("./pages/RunMLSSCohortPage"));
const VlamaxCapCohortPage = lazy(() => import("./pages/VlamaxCapCohortPage"));
const LiteratureCohortPage = lazy(() => import("./pages/LiteratureCohortPage"));
const MiniReportPage = lazy(() => import("./pages/MiniReportPage"));
const EssentielsPage = lazy(() => import("./pages/EssentielsPage"));
const CoachChecklistPage = lazy(() => import("./pages/CoachChecklistPage"));
const TrackDayPage = lazy(() => import("./pages/TrackDayPage"));
const BikeTrackDayPage = lazy(() => import("./pages/BikeTrackDayPage"));
const SwimPoolDayPage = lazy(() => import("./pages/SwimPoolDayPage"));
const TriTestDayPage = lazy(() => import("./pages/TriTestDayPage"));
const TrailSimulationPage = lazy(() => import("./pages/TrailSimulationPage"));
const EvolutionPage = lazy(() => import("./pages/EvolutionPage"));
const PlanQAPage = lazy(() => import("./pages/PlanQAPage"));
const BetaPage = lazy(() => import("./pages/BetaPage"));
const MobileNavHarness = lazy(() => import("./pages/__e2e/MobileNavHarness"));
const PrintPreviewPage = lazy(() => import("./pages/PrintPreviewPage"));
const PrintExportHarness = lazy(() => import("./pages/__e2e/PrintExportHarness"));
const LabCoachHarness = lazy(() => import("./pages/__e2e/LabCoachHarness"));
const CompassPerformanceHarness = lazy(() => import("./pages/__e2e/CompassPerformanceHarness"));
const PlanContractHarness = lazy(() => import("./pages/__e2e/PlanContractHarness"));
const DashboardProfileHarness = lazy(() => import("./pages/__e2e/DashboardProfileHarness"));
const RaceCardHarness = lazy(() => import("./pages/__e2e/RaceCardHarness"));
const FunctionalAssessmentHarness = lazy(() => import("./pages/__e2e/FunctionalAssessmentHarness"));

const queryClient = new QueryClient();

/** Wraps a page in auth + onboarding + athlete providers */
function ProtectedRoute({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
      <OnboardingGate>
        <AthleteProviders>
          {children}
        </AthleteProviders>
      </OnboardingGate>
    </AuthGate>
  );
}

// Expose only the section name to the visual theme, never an athlete identifier.
function SectionSurface({ children }: { children: React.ReactNode }) {
  const { pathname } = useLocation();
  const section = pathname.split("/")[1] || "dashboard";
  if (section === "print-preview" || section.startsWith("__")) return <>{children}</>;
  return <div className="contents" data-bevel-section={section}>{children}</div>;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <TooltipProvider>
          <Toaster />
          <Sonner />
          <BrowserRouter>
            <ScrollToTop />
            <AuthProvider>
              <VersionModeProvider>
              <AppErrorBoundary>
              <Suspense fallback={<SplashScreen label="Ouverture de la page…" />}>
                <SectionSurface>
                <Routes>
                  {/* Recovery HTML is fetched outside the previous worker’s app-shell route.
                      A client-side redirect keeps the new bundle and existing auth gates. */}
                  <Route path={PWA_RECOVERY_PATH} element={<Navigate to="/" replace />} />
                  {/* Auth */}
                  <Route path="/auth" element={<AuthPage />} />
                  <Route path="/onboarding" element={<AuthGate><OnboardingPage /></AuthGate>} />
                  <Route path="/nolio-v2" element={<AuthGate><NolioV2Page /></AuthGate>} />
                  <Route path="/nolio-v2/callback" element={<AuthGate><NolioV2Page /></AuthGate>} />

                  {/* Public — Mini Rapport (formulaire ouvert, sans auth) */}
                  <Route path="/mini-rapport" element={<MiniReportPage />} />

                  {/* Public — page d'impression dédiée (contenu relayé via sessionStorage
                      par l'onglet d'origine, aucun appel Supabase requis ici, voir
                      src/pages/PrintPreviewPage.tsx) */}
                  <Route path="/print-preview" element={<PrintPreviewPage />} />
                  {/* Dev-only — harness Playwright pour le flux complet openPrintableHTML(), jamais dans un build de prod. Pas de ProtectedRoute : exprès, voir MobileNavHarness.tsx. */}
                  {import.meta.env.DEV && <Route path="/__e2e/print-export" element={<PrintExportHarness />} />}
                  {import.meta.env.DEV && <Route path="/__e2e/lab-coach" element={<LabCoachHarness />} />}
                  {import.meta.env.DEV && <Route path="/__e2e/compass-performance" element={<CompassPerformanceHarness />} />}
                  {import.meta.env.DEV && <Route path="/__e2e/plan-contract" element={<PlanContractHarness />} />}
                  {import.meta.env.DEV && <Route path="/__e2e/race-card" element={<RaceCardHarness />} />}
                  {import.meta.env.DEV && <Route path="/__e2e/dashboard-profile" element={<DashboardProfileHarness />} />}
                  {import.meta.env.DEV && <Route path="/__e2e/functional-assessment" element={<FunctionalAssessmentHarness />} />}

                  {/* ═══════════════════════════════════════════ */}

                  {/* SECTION 1 — DASHBOARD                      */}
                  {/* ═══════════════════════════════════════════ */}
                  <Route path="/" element={<ProtectedRoute><Index /></ProtectedRoute>} />

                  {/* ═══════════════════════════════════════════ */}
                  {/* SECTION 2 — ATHLÈTES                       */}
                  {/* ═══════════════════════════════════════════ */}
                  <Route path="/athletes" element={<ProtectedRoute><AthletesListPage /></ProtectedRoute>} />
                  <Route path="/athlete/:id" element={<ProtectedRoute><AthleteEditPage /></ProtectedRoute>} />
                  <Route path="/athleteEditPage" element={<ProtectedRoute><AthleteEditPage /></ProtectedRoute>} />
                  <Route path="/essentiels" element={<ProtectedRoute><EssentielsPage /></ProtectedRoute>} />

                  {/* ═══════════════════════════════════════════ */}
                  {/* SECTION 3 — DIAGNOSTIC                     */}
                  {/* ═══════════════════════════════════════════ */}
                  <Route path="/diagnostic" element={<ProtectedRoute><DiagnosticPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/tests" element={<ProtectedRoute><TestsPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/testing-week-tfcl" element={<ProtectedRoute><TFCLTestingWeekPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/testing-week-cap" element={<ProtectedRoute><CAPTestingWeekPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/vlamax" element={<ProtectedRoute><VLamaxDiagnosticPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/vlamax/:athleteId" element={<ProtectedRoute><VLamaxDiagnosticPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/cohort-run-mlss" element={<ProtectedRoute><RunMLSSCohortPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/cohort-vlamax-cap" element={<ProtectedRoute><VlamaxCapCohortPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/cohort-literature" element={<ProtectedRoute><LiteratureCohortPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/coach-checklist" element={<ProtectedRoute><CoachChecklistPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/track-day" element={<ProtectedRoute><TrackDayPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/bike-track-day" element={<ProtectedRoute><BikeTrackDayPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/swim-pool-day" element={<ProtectedRoute><SwimPoolDayPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/tri-test-day" element={<ProtectedRoute><TriTestDayPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/durability-day" element={<ProtectedRoute><DurabilityDayPage /></ProtectedRoute>} />
                  <Route path="/diagnostic/bilan-fonctionnel" element={<ProtectedRoute><FunctionalAssessmentPage /></ProtectedRoute>} />

                  {/* ═══════════════════════════════════════════ */}
                  {/* SECTION 4 — PLANIFICATION                  */}
                  {/* ═══════════════════════════════════════════ */}
                  <Route path="/planning" element={<ProtectedRoute><PlanningPage /></ProtectedRoute>} />
                  <Route path="/planning/ai-plan" element={<ProtectedRoute><AITrainingPlanPage /></ProtectedRoute>} />
                  <Route path="/planning/ai-brief" element={<ProtectedRoute><AiBriefPage /></ProtectedRoute>} />
                  <Route path="/planning/fiche-coach" element={<ProtectedRoute><CoachSheetPage /></ProtectedRoute>} />
                  <Route path="/planning/nolio-plan" element={<ProtectedRoute><NolioPlanPage /></ProtectedRoute>} />
                  {/* Bêta scientifique : coach uniquement, sans fiche athlète ni moteur (voir src/lib/beta/AGENTS.md) */}
                  <Route path="/beta" element={<AuthGate><BetaCoachGate><BetaPage /></BetaCoachGate></AuthGate>} />
                  <Route path="/debug/plan-qa" element={<ProtectedRoute><CoachOnlyGate><PlanQAPage /></CoachOnlyGate></ProtectedRoute>} />
                  {/* Dev-only — harness Playwright, jamais dans un build de prod (import.meta.env.DEV statiquement false). Pas de ProtectedRoute : exprès, voir MobileNavHarness.tsx. */}
                  {import.meta.env.DEV && <Route path="/__e2e/mobile-nav" element={<MobileNavHarness />} />}
                  <Route path="/planning/templates" element={<ProtectedRoute><TemplatesPage /></ProtectedRoute>} />
                  <Route path="/planning/running-guidance" element={<ProtectedRoute><RunningGuidancePage /></ProtectedRoute>} />
                  <Route path="/planning/library" element={<ProtectedRoute><WorkoutLibraryBrowserPage /></ProtectedRoute>} />
                  <Route path="/planning/plan-library" element={<ProtectedRoute><PlanLibraryPage /></ProtectedRoute>} />

                  {/* ═══════════════════════════════════════════ */}
                  {/* SECTION 5 — SIMULATION                     */}
                  {/* ═══════════════════════════════════════════ */}
                  <Route path="/race" element={<ProtectedRoute><RaceSimulationPage /></ProtectedRoute>} />
                  <Route path="/race/pacing-audit" element={<Navigate to="/race" replace />} />
                  <Route path="/simulation/trail" element={<ProtectedRoute><TrailSimulationPage /></ProtectedRoute>} />

                  {/* ═══════════════════════════════════════════ */}
                  {/* SECTION 6 — ACADEMY                        */}
                  {/* ═══════════════════════════════════════════ */}
                  <Route path="/lab" element={<ProtectedRoute><Index renderLab={compass => <LabPage compass={compass} />} /></ProtectedRoute>} />
                  <Route path="/academy" element={<Navigate to="/lab" replace />} />

                  {/* ═══════════════════════════════════════════ */}
                  {/* RUNNING PROFILE (accessible via dashboard)  */}
                  {/* ═══════════════════════════════════════════ */}
                  <Route path="/running-profile" element={<ProtectedRoute><RunningProfilePage /></ProtectedRoute>} />
                  <Route path="/critical-metrics" element={<ProtectedRoute><CriticalMetricsPage /></ProtectedRoute>} />
                  <Route path="/evolution" element={<ProtectedRoute><EvolutionPage /></ProtectedRoute>} />
                  <Route path="/training-load" element={<ProtectedRoute><TrainingLoadPage /></ProtectedRoute>} />

                  {/* ═══════════════════════════════════════════ */}
                  {/* LEGACY REDIRECTS                            */}
                  {/* ═══════════════════════════════════════════ */}
                  <Route path="/dashboard" element={<Navigate to="/" state={{ activeTab: "dashboard" }} replace />} />
                  <Route path="/AthleteEditPage" element={<Navigate to="/athleteEditPage" replace />} />
                  <Route path="/tests" element={<Navigate to="/diagnostic/tests" replace />} />
                  <Route path="/tfcl-testing-week" element={<Navigate to="/diagnostic/testing-week-tfcl" replace />} />
                  <Route path="/cap-testing-week" element={<Navigate to="/diagnostic/testing-week-cap" replace />} />
                  <Route path="/ai-plan" element={<Navigate to="/planning/ai-plan" replace />} />
                  <Route path="/templates" element={<Navigate to="/planning/templates" replace />} />
                  <Route path="/running-guidance" element={<Navigate to="/planning/running-guidance" replace />} />
                  <Route path="/race-simulation" element={<Navigate to="/race" replace />} />

                  {/* 404 */}
                  <Route path="*" element={<ProtectedRoute><NotFound /></ProtectedRoute>} />
                </Routes>
                </SectionSurface>
              </Suspense>
              </AppErrorBoundary>
              </VersionModeProvider>
            </AuthProvider>
          </BrowserRouter>
        </TooltipProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}

