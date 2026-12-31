/**
 * Scénarios d'essai fictifs : des bilans inventés, lus par le même lecteur natif et la même projection
 * que les dossiers. Aucune valeur de G-Index n'est saisie ici ; aucun identifiant d'athlète réel.
 */
import type { DossierSnapshot } from "./fromDossier";

export interface BetaScenario {
  id: string; label: string; description: string;
  goal: string; ambition: string; stableHierarchy: string[];
  snapshot: DossierSnapshot | null;
}

/** Date de lecture fixe des scénarios, pour des résultats reproductibles. */
export const SCENARIO_TODAY = "2026-12-30";
const DAY = "2026-12-20";
/** Fictitious field evidence for demonstrations and unit tests only; never enrich real dossiers. */
export const syntheticBikePowerEvidence = (testDate: string) => Object.fromEntries(
  Object.entries({ pmax_5s: 5, p30s_w: 30, p60s_w: 60, map5min_w: 300 }).map(([field, durationSec]) =>
    [field, { source: "bike_track_day", testDate, durationSec, measurement: "power", estimate: false, maximal: true }]),
);
/** Fictitious completed 20-min protocol, deliberately constructed for a stated FTP. */
export const syntheticFtpEvidence = (testDate: string, ftp: number) => ({
  source:"test_20min", testDate, durationSec:1200, measurement:"power", estimate:false,
  maximal:true, testPowerW:Math.round(ftp/0.95),
});
const bikeDay = (o: Partial<DossierSnapshot>): DossierSnapshot => ({ id: "fictif", date: DAY, source: "bike_track_day", field_sources: { ...syntheticBikePowerEvidence(DAY), ftp: syntheticFtpEvidence(DAY, o.ftp ?? 0), ...(o.tte_observed_min != null ? { tte_observed_min: { refW: o.ftp, testDate: DAY } } : {}) }, ...o });
const trackDay = (o: Partial<DossierSnapshot>): DossierSnapshot => ({ id: "fictif", date: DAY, source: "track_day", field_sources: { vma: { source: "vma_test" }, pace_threshold_sec_per_km: { source: "test_20min" } }, ...o });

export const BETA_SCENARIOS: BetaScenario[] = [
  { id: "missing", label: "Vélo · bilan vide", description: "Aucun test exploitable : tout reste indéterminé.",
    goal: "70.3", ambition: "age_group", stableHierarchy: [], snapshot: bikeDay({ field_sources: {} }) },
  { id: "bike-low-sprint", label: "Vélo · FTP 270 W, 5 min 310 W, sprints modestes", description: "Rejeu strict (5 s, 30 s, 60 s, 5 min documentés). À comparer au scénario suivant : mêmes FTP et 5 min.",
    goal: "IM", ambition: "competitor", stableHierarchy: ["TTE", "VO₂max"],
    snapshot: bikeDay({ ftp: 270, map5min_w: 310, p60s_w: 420, p30s_w: 550, pmax_5s: 850, tte_observed_min: 38 }) },
  { id: "bike-high-sprint", label: "Vélo · FTP 270 W, 5 min 310 W, sprints élevés", description: "Mêmes FTP et 5 min que le scénario précédent, sprints plus hauts.",
    goal: "IM", ambition: "competitor", stableHierarchy: ["TTE", "VO₂max"],
    snapshot: bikeDay({ ftp: 270, map5min_w: 310, p60s_w: 500, p30s_w: 760, pmax_5s: 1050, tte_observed_min: 38 }) },
  { id: "bike-no-p60", label: "Vélo · 60 s absent (Bike Day actuel)", description: "Couverture partielle : estimation exploratoire sans comparaison ni classement.",
    goal: "703", ambition: "age_group", stableHierarchy: ["VO₂max"],
    snapshot: bikeDay({ ftp: 270, map5min_w: 310, p30s_w: 600, pmax_5s: 850 }) },
  { id: "bike-incoherent", label: "Vélo · entrées incohérentes", description: "60 s supérieur au 30 s : rien n'est calculé.",
    goal: "IM", ambition: "age_group", stableHierarchy: [],
    snapshot: bikeDay({ ftp: 270, map5min_w: 310, p60s_w: 640, p30s_w: 600, pmax_5s: 850 }) },
  { id: "bike-cp-implausible", label: "Vélo · puissance critique implausible", description: "L'estimateur natif retire le 30 s et le 60 s : sortie technique seulement.",
    goal: "IM", ambition: "age_group", stableHierarchy: ["VO₂max"],
    snapshot: bikeDay({ ftp: 250, map5min_w: 310, p60s_w: 380, p30s_w: 400, pmax_5s: 800 }) },
  { id: "bike-unknown-source", label: "Vélo · provenance inconnue", description: "Valeurs saisies sans protocole déclaré : sortie technique seulement.",
    goal: "IM", ambition: "competitor", stableHierarchy: [],
    snapshot: { id: "fictif", date: DAY, source: "manual", ftp: 270, map5min_w: 310, p60s_w: 500, p30s_w: 760, pmax_5s: 1050 } },
  { id: "run", label: "Course · sprint 15 s, VMA et allure soutenue", description: "Résultat arithmétique sous garde-fou de recherche, durée au seuil à arrêt inconnu.",
    goal: "Marathon", ambition: "competitor", stableHierarchy: ["Vitesse critique"],
    snapshot: trackDay({ vma: 17, pace_threshold_sec_per_km: 250, sprint_15s_distance: 110, tte_observed_min_run: 34, run_hr_drift_pct: 4.2 }) },
  { id: "swim", label: "Natation", description: "G-Index non applicable.", goal: "Natation", ambition: "age_group", stableHierarchy: [], snapshot: { id: "fictif", date: DAY } },
];
