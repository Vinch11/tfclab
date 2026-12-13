/** Les huit piliers et leur PDF présentent les résultats du dashboard en lecture seule. */
import { computeCoachingCompass } from "@/lib/coachingCompass";
import { completeProfile, type CompleteIndicator } from "@/lib/coachingCompass/completeProfile";
import { dashboardScoreLabel } from "@/lib/coachingCompass/dashboardConsistency";
import { metricSourceLabel } from "@/lib/coachingCompass/presentation";
import { buildProfileComparisons } from "@/lib/coachingCompass/profileComparison";
import type { DashboardAnalysis } from "@/lib/diagnostic/dashboardAnalysis";
import { diagnosticMetricPresentation } from "@/lib/diagnosticMetricPresentation";
import { resolveRunningEconomyFromSnapshot } from "@/lib/runningEconomySimple";
import { predictRunMLSSPctFromVLaCE } from "@/lib/v2/runMLSSPredictor";
import { AMBITION_DEFINITIONS } from "@/types/ambitionLevel";

export interface PillarMetric {
  label: string;
  value: number | null;
  unit: string;
  reference?: number | null;
  range?: { min: number; max: number };
  source?: string;
}

export interface PillarData {
  id: string;
  number: number;
  title: string;
  shortTitle: string;
  metrics: PillarMetric[];
  status: "missing" | "info";
  interpretation: string;
  definition: string;
  whyMatters: string;
  howToAct: string;
  source: string;
}

export interface EssentielsBundle {
  athleteName: string;
  athleteObjectif: string;
  snapshotDate: string;
  age: number | null;
  pillars: PillarData[];
  profiles: ReturnType<typeof buildProfileComparisons>;
  completeness: NonNullable<DashboardAnalysis["dashboardCompleteness"]>;
  generatedAt: string;
}

export const formatNumber = (n: number) => n.toLocaleString("fr-BE", { maximumFractionDigits: 2 });

/** Même précision en ligne et à l’impression. Un score de zéro est une valeur. */
export function formatPillarValue(m: PillarMetric): string {
  if (m.value == null || !Number.isFinite(m.value)) return "—";
  if (m.unit === "s/km") {
    const seconds = Math.round(m.value);
    return Math.floor(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0") + " /km";
  }
  return formatNumber(m.value) + (m.unit.startsWith("/") || !m.unit ? "" : " ") + m.unit;
}

function sourceLabel(indicator: CompleteIndicator): string | undefined {
  if (indicator.value == null || indicator.source === "unknown") return undefined;
  if (indicator.source === "snapshot") return "Valeur du bilan";
  return metricSourceLabel(indicator.source).replace(/^[^\p{L}]+/u, "");
}

function metric(label: string, indicator: CompleteIndicator): PillarMetric {
  return {
    label, value: indicator.value, unit: indicator.unit,
    reference: indicator.target, source: sourceLabel(indicator),
  };
}

export function computeEssentielsData(analysis: DashboardAnalysis): EssentielsBundle | null {
  const {
    currentAthlete, effectiveCloudSnapshot: snapshot, profileInput: input,
    dashDiagnostic: diagnostic, dashboardCompleteness: completeness, currentAmbition, age,
  } = analysis;
  if (!currentAthlete || !snapshot || !diagnostic || !input || !completeness) return null;

  const view = diagnosticMetricPresentation(diagnostic);
  const compass = computeCoachingCompass(input);
  const profiles = buildProfileComparisons(input, compass);
  const disciplines = completeProfile(input, snapshot.css ?? null, compass);
  const bike = disciplines.find(d => d.sport === "Vélo");
  const run = disciplines.find(d => d.sport === "Course à pied");
  const sport = diagnostic.sportFocus === "run" ? "course" : "vélo";
  const primary = sport === "course" ? run : bike;
  const indicator = (discipline: typeof run, key: string) => discipline?.indicators.find(i => i.key === key);

  // Les jauges d’Analyse ont priorité. Les repères non notés proviennent du profil complet.
  const measurement = (name: string, key: string, label: string, unit: string): PillarMetric => {
    const gap = view.scored.find(g => g.metric === name);
    const row = indicator(primary, key);
    if (!gap && row) return metric(label, row);
    return {
      label, unit, value: gap?.value ?? null, reference: gap?.target ?? null,
      source: row && row.value === gap?.value ? sourceLabel(row) : undefined,
    };
  };
  const vo2 = measurement("VO2max", "vo2max", "VO₂max", "ml/kg/min");
  const vla = measurement("VLamax", "vlamax", "VLamax " + sport, "mmol/L/s");
  const { min, max, optimal } = diagnostic.targets.vlamaxRange;
  vla.reference = optimal;
  vla.range = { min, max };
  const radarBand = profiles.find(p => p.sport === diagnostic.sportFocus)?.metrics
    .find(m => m.key === "vlamax")?.reference;
  const runVla = indicator(run, "vlamax");
  const metabolic = [vo2, vla];
  if (bike && run && runVla) metabolic.push(metric("VLamax course", runVla));
  const pillars: PillarData[] = [];
  pillars.push({
    id: "vo2-vlamax", number: 1, shortTitle: "VO₂max × VLamax",
    title: "VO₂max et VLamax · " + sport,
    metrics: metabolic,
    status: vo2.value == null || vla.value == null ? "missing" : "info",
    interpretation: [
      vo2.value == null ? "VO₂max à renseigner." : "VO₂max du bilan de " + formatPillarValue(vo2) + ".",
      vla.value == null ? "VLamax " + sport + " à renseigner."
        : "Le repère central de VLamax " + sport + " est de " + formatNumber(optimal) + " mmol/L/s.",
      radarBand && (radarBand.low !== min || radarBand.high !== max)
        ? "La jauge indique la plage admise. Le radar montre une zone plus étroite autour du repère central." : "",
      vla.value != null && !view.scored.some(g => g.metric === "VLamax")
        ? "La VLamax reste un repère à confirmer dans le profil complet." : "",
    ].filter(Boolean).join(" "),
    definition: "La VO₂max décrit la capacité aérobie maximale. La VLamax renseigne sur la production de lactate pendant un effort intense.",
    whyMatters: "Les plages de VLamax dépendent de la discipline et de la distance. En triathlon, une VO₂max commune ne représente pas deux tests distincts.",
    howToAct: "Vérifie le sport, le protocole et la provenance du résultat avant d’en tirer une priorité de travail.",
    source: "Analyse · mesures du bilan et profil physiologique complet",
  });

  const profileMetrics: PillarMetric[] = [{ label: "Score physiologique", value: view.score, unit: "/100" }];
  if (bike) profileMetrics.push(measurement("FTP/kg", "ftpkg", "FTP/kg", "W/kg"));
  if (run) {
    const vma = indicator(run, "vma");
    if (vma) profileMetrics.push(bike ? metric("VMA course", vma) : measurement("VMA", "vma", "VMA course", "km/h"));
  }
  pillars.push({
    id: "compass", number: 2, shortTitle: "Coaching Compass",
    title: "Coaching Compass · profil et score",
    metrics: profileMetrics,
    status: view.score == null ? "missing" : "info",
    interpretation: view.score == null ? "Aucune mesure disponible pour calculer le score physiologique."
      : dashboardScoreLabel(diagnostic.synthesis.globalCategory) + ". Le score global reprend les indicateurs disponibles dans Analyse.",
    definition: "Le radar compare chaque donnée à son repère. Une mesure absente laisse un espace vide.",
    whyMatters: "Le score physiologique et la couverture répondent à deux questions différentes. La couverture dénombre les données disponibles.",
    howToAct: "Consulte Analyse pour retrouver les écarts et le Compass pour les priorités de travail.",
    source: "Dashboard · profil physiologique et synthèse d’Analyse",
  });

  const pace = indicator(run, "threshold");
  const economy = indicator(run, "economy");
  const runMetrics: PillarMetric[] = [];
  if (pace) runMetrics.push(metric("Allure au seuil du bilan", pace));
  if (economy) runMetrics.push(metric("Économie de course", economy));
  // Le modèle C attend un coût en oxygène. Ne jamais lui donner le score /100 ou la VLamax vélo.
  const cost = run ? resolveRunningEconomyFromSnapshot(snapshot) : null;
  const prediction = predictRunMLSSPctFromVLaCE(runVla?.value, cost?.mlKgKm);
  pillars.push({
    id: "mlss-run", number: 3, shortTitle: "Seuil et économie",
    title: "Seuil et économie de course",
    metrics: runMetrics,
    status: run && pace?.value == null ? "missing" : "info",
    interpretation: !run ? "Les repères de course ne s’appliquent pas à ce profil vélo."
      : pace?.value == null ? "L’allure au seuil manque dans le bilan. Une estimation du modèle ne complète pas ce champ."
      : "L’allure affichée est celle du bilan de course. L’indice d’économie décrit l’efficience de la foulée.",
    definition: "L’économie de course est affichée sur 100. Le modèle C utilise séparément un coût en oxygène exprimé en ml O₂/kg/km.",
    whyMatters: prediction
      ? "À titre indicatif, le modèle C estime le MLSS à " + formatNumber(prediction.mlssPct) + " % de la VO₂max. Cette modélisation reste distincte de l’allure au seuil enregistrée et de la vitesse critique."
      : "Une estimation du seuil lactique demande des données spécifiques à la course.",
    howToAct: "Pour compléter l’allure au seuil, vérifie le dernier test de course et sa date dans la fiche athlète.",
    source: "Profil complet · course à pied. Modèle C en complément uniquement.",
  });

  const tteMetrics: PillarMetric[] = [];
  for (const [discipline, label] of [[bike, "vélo"], [run, "course"]] as const) {
    const row = indicator(discipline, "tte");
    if (!row) continue;
    tteMetrics.push(metric("TTE " + label, row));
  }
  const missingTte = tteMetrics.filter(m => m.value == null);
  pillars.push({
    id: "tte", number: 4, shortTitle: "Temps au seuil",
    title: "TTE · temps de maintien au seuil",
    metrics: tteMetrics,
    status: missingTte.length || !tteMetrics.length ? "missing" : "info",
    interpretation: missingTte.length ? missingTte.map(m => m.label + " à renseigner.").join(" ") + " Le repère indique la durée visée."
      : "Les durées sont présentées par discipline. Une estimation par les chronos reste à confirmer sur le terrain.",
    definition: "Le TTE décrit le temps pendant lequel l’athlète peut maintenir le seuil de la discipline.",
    whyMatters: "Le repère dépend de l’objectif, du niveau d’ambition et de l’âge. La résistance après plusieurs heures nécessite d’autres observations.",
    howToAct: "Vérifie le seuil utilisé, la continuité de l’effort et la raison de l’arrêt. Un arrêt volontaire donne seulement une durée minimale.",
    source: "Analyse · profil physiologique complet par discipline",
  });

  const fatmax = indicator(bike, "fatmax");
  const ftp = indicator(bike, "ftp");
  const bikeMetrics: PillarMetric[] = [];
  if (fatmax) bikeMetrics.push(metric("FatMax vélo", fatmax));
  if (ftp) bikeMetrics.push(metric("FTP de référence", ftp));
  pillars.push({
    id: "fatmax", number: 5, shortTitle: "FatMax",
    title: bike ? "FatMax · vélo" : "FatMax · course à pied",
    metrics: bikeMetrics,
    status: bike && fatmax?.value == null ? "missing" : "info",
    interpretation: !bike ? "Le profil course ne fournit pas de FatMax en allure. Les données vélo restent séparées."
      : fatmax?.value != null && ftp?.value != null
        ? "Le modèle situe le FatMax vélo autour de " + Math.round(ftp.value * fatmax.value / 100) + " W."
        : "Vérifie la VLamax vélo, la VO₂max, le poids et la FTP pour obtenir une estimation.",
    definition: "Le FatMax correspond à l’intensité à laquelle l’oxydation des lipides atteint son maximum.",
    whyMatters: "Le modèle vélo dépend de la puissance et du poids de l’athlète. Sa valeur ne se transpose pas à la course.",
    howToAct: "Utilise la courbe métabolique propre à chaque discipline et vérifie les données du bilan.",
    source: "Profil complet · estimation du FatMax vélo quand les données sont disponibles",
  });

  pillars.push({
    id: "no-fake", number: 6, shortTitle: "Couverture",
    title: "Couverture du bilan",
    metrics: [{ label: "Données renseignées", value: completeness.score, unit: "%" }],
    status: "info",
    interpretation: completeness.filled + " indicateurs renseignés sur " + completeness.total + ". "
      + (completeness.manquants.length ? "À compléter · " + completeness.manquants.join(", ") + "." : "Tous les indicateurs suivis sont renseignés."),
    definition: "La couverture compte les données disponibles pour les disciplines du profil, y compris les estimations retenues.",
    whyMatters: "Un champ renseigné ne garantit pas la qualité du protocole.",
    howToAct: "Complète les données manquantes sur le bilan de référence, puis contrôle la couverture dans Analyse.",
    source: "Dashboard · couverture du bilan",
  });

  pillars.push({
    id: "pacing", number: 7, shortTitle: "Gestion de l’effort",
    title: "Gestion de l’effort · exemple pédagogique",
    metrics: [], status: "info",
    interpretation: "Les trois scénarios illustrent différentes façons de répartir son effort. Pour les objectifs personnels, consulte la simulation de course.",
    definition: "La stratégie de course répartit l’effort en fonction de la distance, du terrain et des conditions.",
    whyMatters: "Un départ trop rapide peut compromettre la fin de course.",
    howToAct: "Ouvre la simulation de l’épreuve et vérifie les hypothèses avec les résultats de terrain.",
    source: "Illustration indépendante du bilan",
  });

  pillars.push({
    id: "trace", number: 8, shortTitle: "Traçabilité",
    title: "Origine des données",
    metrics: [], status: "info",
    interpretation: "Bilan de référence du " + snapshot.date.split("-").reverse().join("/") + ". Les valeurs de cette page et du PDF sont celles du même bilan.",
    definition: "La source indique si un chiffre vient du bilan, d’un test de terrain ou d’une estimation.",
    whyMatters: "Un changement de protocole ou de discipline peut modifier la comparaison entre deux bilans.",
    howToAct: "Dans Analyse, ouvre « Tests & sources » pour vérifier les résultats disponibles et leurs dates.",
    source: "Fiche athlète · bilan de référence et tests",
  });

  return {
    athleteName: currentAthlete.name,
    athleteObjectif: diagnostic.objectif + " · " + AMBITION_DEFINITIONS[currentAmbition].label,
    snapshotDate: snapshot.date, age, pillars, profiles, completeness,
    generatedAt: new Date().toLocaleString("fr-BE"),
  };
}
