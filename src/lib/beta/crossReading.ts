/**
 * Lecture croisée expérimentale (bêta) — projection pure, sans moteur ni donnée réelle.
 * Voir AGENTS.md du dossier : aucun seuil, poids, classe ou score n'est défini ici.
 */

import { envelopeDisplay, nativeDisplay, shortPowerRatioLines, sprintMeanRatioLine, type NativeGIndex } from "./nativeGIndex";

/** Tant que la projection du G-Index n'est pas validée, il ne peut recevoir aucun rang. */
export const G_INDEX_PROJECTION_VALIDATED = false;

export const BETA_SOURCES = [
  { label: "Quittmann, revue 2025", pmid: "41171430", scope: "Validité et application individuelle encore incertaines." },
  { label: "Sitko et al., 2022", pmid: "35835698", scope: "Durée tenue à FTP variable selon le niveau et l'individu." },
  { label: "Maunder et al., 2021", pmid: "33886100", scope: "Durabilité : qualité distincte, à observer séparément." },
] as const;

export type BetaSport = "bike" | "run" | "swim";
export type ObsKey = "aerobic" | "utilisation" | "tte" | "durability" | "sprint" | "reserve" | "capacity";
export type MeasureQuality = "mesure" | "estimation" | "enregistre" | "calcul";

/** Jauge sur une échelle naturelle de l'observation (jamais un score) ; absente quand aucune échelle n'existe. */
export interface ObsGauge { min: number; max: number; value: number; caption: string; marker?: { value: number; label: string } }

export interface ObsInput {
  value: number | null;
  /** Explicit missing input, not a rejected or conflicting observation. Presentation only. */
  missingInput?: boolean;
  quality?: MeasureQuality;
  provenance?: string;
  /** Observation dont celle-ci est calculée : elle n'est alors pas comptée comme indépendante. */
  derivedFrom?: ObsKey | null;
  /** Entrées du bilan dont dépend la valeur : deux observations qui en partagent une ne sont comptées qu'une fois. */
  inputs?: string[];
  gauge?: ObsGauge;
  /** Réserve propre à cette valeur (ex. « n'est pas une PMA mesurée »). */
  caveat?: string;
  /** Réserves techniques de lecture : nombre conservé, comparaison et jauge suspendues. */
  limitations?: string[];
}

export interface BetaInput {
  sport: BetaSport;
  objective: string;
  ambition: string;
  /** Hiérarchie stable déclarée par le scénario : affichée telle quelle, jamais recalculée. */
  stableHierarchy: string[];
  /** Sortie du lecteur natif (`nativeGIndex.readNativeGIndex`) : seule source du G-Index. */
  gIndex: NativeGIndex;
  /** Puissance 5 min (vélo) ou VMA (course). */
  aerobic: ObsInput;
  /** Puissance 5 s (vélo) ou distance du sprint 15 s (course). */
  sprint: ObsInput;
  /**
   * Durée tenue au seuil (min). `plannedStop` : true = arrêt prévu (borne inférieure), false = épuisement,
   * absent = type d'arrêt inconnu (durée observée, pas une mesure de TTE). `reference` = repère TFCL existant, non calibré.
   */
  tte: ObsInput & { plannedStop?: boolean | null; declaredExhaustion?:boolean; reference?: number | null };
  /** FTP/PMA (vélo) ou CS/VMA (course), en %. */
  utilisation: ObsInput;
  /** Découplage puissance ou vitesse / fréquence cardiaque, en %. */
  durability: ObsInput;
  /** ASR/APR : watts (vélo) ou km/h (course). */
  reserve: ObsInput;
  /** W′ en kJ (vélo) ou D′ en m (course). */
  capacity: ObsInput;
}

export type ObsState = "mesure" | "estimation" | "enregistre" | "calcul" | "proxy" | "borne" | "duree_observee" | "duree_declaree" | "indetermine" | "non_applicable";

export interface ObsRow {
  key: ObsKey;
  label: string;
  display: string;
  state: ObsState;
  stateLabel: string;
  missingInput: boolean;
  provenance: string;
  notes: string[];
  limitations: string[];
  independent: boolean;
  /** Entrées du bilan dont dépend la valeur. */
  inputs: string[];
  gauge: ObsGauge | null;
  /** Écart au repère existant, seulement s'il s'applique. */
  gap: string | null;
}

export type GIndexStatus = "non_applicable" | "indetermine" | "technique" | "exploratoire" | "garde_fou" | "caracteristique" | "piste";

export interface GIndexReading {
  status: GIndexStatus;
  statusLabel: string;
  display: string;
  envelope: string;
  provenance: string;
  native: NativeGIndex;
  profileLine: string;
  compatibilityLine: string;
  /** Toujours null tant que la projection n'est pas validée. */
  rank: number | null;
  rankNote: string;
}

export interface CrossReading {
  sport: BetaSport;
  applicable: boolean;
  gIndex: GIndexReading;
  rows: ObsRow[];
  /** Non-overlapping accepted display rows in the fixed display order; not physiological or statistical independence. */
  independentCount: number;
  stableHierarchy: string[];
}

const STATE_LABEL: Record<ObsState, string> = {
  mesure: "Mesure déclarée",
  estimation: "Estimé",
  calcul: "Calculé à partir des entrées",
  enregistre: "Enregistré · provenance à vérifier",
  proxy: "Indicateur indirect",
  borne: "Borne inférieure",
  duree_observee: "Durée enregistrée · arrêt inconnu",
  duree_declaree: "Durée enregistrée · épuisement déclaré",
  indetermine: "Indéterminé",
  non_applicable: "Non applicable",
};

const LABELS: Record<Exclude<BetaSport, "swim">, Record<ObsKey, string>> = {
  bike: {
    aerobic: "Puissance 5 min",
    utilisation: "FTP / puissance 5 min",
    tte: "Durée tenue à FTP (TTE)",
    durability: "Durabilité (découplage puissance / FC du bilan)",
    sprint: "Puissance 5 s",
    reserve: "Réserve anaérobie de puissance (APR)",
    capacity: "W′",
  },
  run: {
    aerobic: "VMA",
    utilisation: "Vitesse critique / VMA",
    tte: "Durée tenue à l'allure seuil (TTE)",
    durability: "Durabilité (dérive cardiaque du bilan)",
    sprint: "Sprint 15 s",
    reserve: "Réserve anaérobie de vitesse (ASR)",
    capacity: "D′",
  },
};

const UNITS: Record<Exclude<BetaSport, "swim">, Record<ObsKey, string>> = {
  bike: { aerobic: "W", utilisation: "%", tte: "min", durability: "%", sprint: "W", reserve: "W", capacity: "kJ" },
  run: { aerobic: "km/h", utilisation: "%", tte: "min", durability: "%", sprint: "m", reserve: "km/h", capacity: "m" },
};

/** Axes de la synthèse graphique du Compass bêta : chacun regroupe des observations, sans score ni pondération. */
export const BETA_AXES: { id: string; label: string; keys: ObsKey[] }[] = [
  { id: "reserve", label: "Réserve mécanique", keys: ["sprint", "reserve", "capacity"] },
  { id: "aerobic", label: "Aérobie", keys: ["aerobic"] },
  { id: "utilisation", label: "Fraction d'utilisation", keys: ["utilisation"] },
  { id: "tte", label: "Durée au seuil", keys: ["tte"] },
  { id: "durability", label: "Durabilité", keys: ["durability"] },
];

const ORDER: ObsKey[] = ["aerobic", "utilisation", "tte", "durability", "sprint", "reserve", "capacity"];

/** Une valeur absente ou non finie reste absente ; un vrai 0 est conservé. */
export const known = (v: number | null | undefined): v is number => typeof v === "number" && Number.isFinite(v);

export const fr = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

function fixedNotes(key: ObsKey, sport: "bike" | "run"): string[] {
  switch (key) {
    case "aerobic":
      return sport === "bike" ? ["La puissance tenue 5 min n'est pas une PMA mesurée."] : [];
    case "sprint":
      return sport === "bike" ? ["Puissance sur 5 s : un sprint de 10 s n'en tient pas lieu."] : ["Distance moyenne sur 15 s : ce n'est pas une vitesse maximale de sprint."];
    case "utilisation":
      return ["Fraction mécanique (puissance ou vitesse) : ce n'est pas une fraction directe de VO₂max."];
    case "durability":
      return [sport === "bike" ? "Le découplage est un indicateur indirect de durabilité, pas une mesure de celle-ci." : "La dérive cardiaque enregistrée est un indicateur indirect : sans protocole documenté, elle ne suffit pas à établir un découplage vitesse / FC."];
    case "reserve":
      return [`${sport === "bike" ? "L'APR" : "L'ASR"} décrit une réserve mécanique ; elle ne mesure pas la glycolyse.`];
    case "capacity":
      return [`${sport === "bike" ? "W′" : "D′"} est une capacité de travail au-dessus du seuil critique ; ce n'est pas une mesure de la glycolyse.`];
    default:
      return [];
  }
}

function gIndexReading(input: BetaInput): GIndexReading {
  const g = input.gIndex;
  const rankNote = G_INDEX_PROJECTION_VALIDATED
    ? "Projection validée : le G-Index peut recevoir un rang comme les autres limiteurs."
    : "Hors classement : aucun rang tant que sa validité n'est pas établie. La hiérarchie active n'est pas modifiée.";
  const used = g.entries.filter((e) => e.verdict === "utilisee").map((e) => e.label.replace(/ \(.*\)$/, ""));
  const common = { display: nativeDisplay(g), envelope: envelopeDisplay(g), native: g, rank: null, rankNote,
    provenance: used.length ? `Lecteur natif · ${used.join(", ")}` : "Lecteur natif · aucune entrée retenue" };
  const why = g.reasons[0] ?? "";
  switch (g.status) {
    case "non_applicable":
      return { ...common, status: "non_applicable", statusLabel: g.statusLabel, provenance: "—",
        profileLine: "Le G-Index n'est pas défini pour la natation.", compatibilityLine: "Sans objet en natation." };
    case "indetermine":
      return { ...common, status: "indetermine", statusLabel: g.statusLabel,
        profileLine: `Le lecteur natif ne renvoie rien pour ce bilan. ${why} Le G-Index n'est déduit ni de la TTE, ni du rapport au seuil, ni de la durabilité, ni d'une autre discipline.`,
        compatibilityLine: g.comparison.line };
    case "technique":
      return { ...common, status: "technique", statusLabel: g.statusLabel,
        profileLine: `Sortie arithmétique ${common.display} (enveloppe ${common.envelope}), affichée pour transparence et non interprétable. ${why}`,
        compatibilityLine: g.comparison.line };
    case "exploratoire":
      return { ...common, status: "exploratoire", statusLabel: g.statusLabel,
        profileLine: `Estimation exploratoire ${common.display} (enveloppe ${common.envelope}) sur l'échelle héritée de l'estimateur : ce n'est ni une mesure de VLamax ni une valeur validée.`,
        compatibilityLine: g.comparison.line };
    case "garde_fou":
      return { ...common, status: "garde_fou", statusLabel: g.statusLabel,
        profileLine: `Résultat arithmétique ${common.display} (enveloppe ${common.envelope}), non interprétable comme dominante glycolytique. ${why}`,
        compatibilityLine: g.comparison.line };
    default: {
      const piste = g.comparison.relation === "au_dessus" || g.comparison.relation === "en_dessous";
      return { ...common, status: piste ? "piste" : "caracteristique", statusLabel: piste ? "Piste directionnelle expérimentale" : g.statusLabel,
        profileLine: `Estimation native ${common.display} (enveloppe ${common.envelope}) sur l'échelle héritée de l'estimateur : résultat calculé et reproductible, pas une mesure de VLamax ni une référence validée. Il décrit le profil ; le contexte n'intervient que dans la comparaison.`,
        compatibilityLine: `${g.comparison.relationLabel}. ${g.comparison.line}` };
    }
  }
}

export function buildCrossReading(input: BetaInput): CrossReading {
  const gIndex = gIndexReading(input);
  if (input.sport === "swim") {
    return { sport: "swim", applicable: false, gIndex, rows: [], independentCount: 0, stableHierarchy: input.stableHierarchy };
  }
  const sport = input.sport;
  const rows: ObsRow[] = ORDER.map((key) => {
    const obs = input[key];
    const label = LABELS[sport][key];
    const unit = UNITS[sport][key];
    const notes = fixedNotes(key, sport);
    const limitations = obs.limitations ?? [];
    if (!known(obs.value)) {
      return {
        key, label, display: "Indéterminé", state: "indetermine", stateLabel: STATE_LABEL.indetermine, missingInput: obs.missingInput === true && !limitations.length,
        provenance: obs.provenance?.trim() || "Donnée absente", notes, limitations, independent: false, inputs: obs.inputs ?? [], gauge: null, gap: null,
      };
    }
    let state: ObsState = obs.quality ?? "enregistre";
    let display = `${fr(obs.value)} ${unit}`;
    let gap: string | null = null;
    if (key === "durability") state = "proxy";
    if (obs.caveat) notes.push(obs.caveat);
    if (key === "tte") {
      const t = input.tte;
      if(t.declaredExhaustion===true){
        state="duree_declaree";
        notes.push("Épuisement et conditions déclarés par le coach ; durée de terrain, pas une TTE physiologique certifiée.");
      } else if (t.plannedStop === true) {
        state = "borne";
        display = `≥ ${fr(obs.value)} ${unit}`;
        notes.push("Arrêt planifié : la durée réelle jusqu'à l'épuisement est inconnue, seule une borne inférieure est observée.");
      } else if (t.plannedStop == null) {
        state = "duree_observee";
        notes.push("Type d'arrêt non enregistré (épuisement ou arrêt prévu) : c'est une durée observée, pas une mesure de TTE.");
      }
      if (known(t.reference) && !limitations.length && !t.declaredExhaustion) {
        const d = obs.value - t.reference;
        if (t.plannedStop == null) {
          gap = `Repère existant ${fr(t.reference)} min (non calibré) : écart non concluant tant que le type d'arrêt est inconnu.`;
        } else if (t.plannedStop && d < 0) {
          gap = `Borne inférieure sous le repère existant (${fr(t.reference)} min, non calibré) : écart non concluant.`;
        } else {
          const sign = d > 0 ? "+" : d < 0 ? "−" : "";
          gap = `${sign}${fr(Math.abs(d))} min par rapport au repère existant (${fr(t.reference)} min, non calibré).`;
        }
      }
    }
    const parent = obs.derivedFrom && obs.derivedFrom !== key ? obs.derivedFrom : null;
    if (parent) {
      notes.push(`Calculée à partir de « ${LABELS[sport][parent]} » : affichée, mais non comptée comme observation indépendante.`);
    }
    return {
      key, label, display, state, stateLabel: STATE_LABEL[state], missingInput: false,
      provenance: obs.provenance?.trim() || "Provenance non renseignée", notes, limitations, independent: !parent, inputs: obs.inputs ?? [], gauge: limitations.length ? null : obs.gauge ?? null, gap,
    };
  });
  // Deux observations qui reposent sur la même entrée du bilan ne sont comptées qu'une fois.
  const seen = new Map<string, string>();
  for (const r of rows) {
    if (r.state === "indetermine" || !r.independent || r.limitations.length) continue;
    const shared = r.inputs.find((i) => seen.has(i));
    if (shared) {
      r.independent = false;
      r.notes.push(`Partage l'entrée « ${shared} » avec « ${seen.get(shared)} » : affichée, mais non comptée comme observation indépendante.`);
    } else r.inputs.forEach((i) => seen.set(i, r.label));
  }
  return {
    sport, applicable: true, gIndex, rows,
    independentCount: rows.filter((r) => r.independent && !r.limitations.length).length,
    stableHierarchy: input.stableHierarchy,
  };
}

const row = (r: CrossReading, key: ObsKey) => r.rows.find((x) => x.key === key);

/** Bloc d'interprétation — rapport coach (technique). */
export function coachInterpretation(r: CrossReading): string[] {
  if (!r.applicable) {
    return ["Natation : la lecture croisée G-Index / TTE / durabilité n'est pas applicable. Aucune interprétation n'est produite."];
  }
  const out: string[] = [];
  const g = r.gIndex;
  if(g.native.mechanicalProfile)out.push(`Signature mécanique — ${g.native.mechanicalProfile.coachLine}`);
  out.push(`G-Index — ${g.statusLabel.toLowerCase()}. ${g.profileLine}`);
  out.push(`Comparaison aux repères — ${g.compatibilityLine}`);
  out.push(g.rankNote);
  out.push(...shortPowerRatioLines(g.native));
  const sprintRatio=sprintMeanRatioLine(g.native);
  if(sprintRatio)out.push(sprintRatio);
  const tte = row(r, "tte");
  if (tte) {
    out.push(tte.state === "indetermine"
      ? "TTE indéterminée : elle ne renseigne pas le G-Index et le G-Index ne la remplace pas."
      : tte.limitations.length ? `Durée enregistrée ${tte.display} : lien avec le seuil actuel ou protocole à vérifier ; aucune conclusion de TTE.`
      : `${(tte.state === "duree_observee"||tte.state==="duree_declaree") ? "Durée au seuil déclaré" : "TTE"} ${tte.display} (${tte.stateLabel.toLowerCase()})${tte.gap ? ` — ${tte.gap}` : ""} Observation lue séparément du G-Index : l'une n'explique pas l'autre.`);
  }
  const dur = row(r, "durability");
  if (dur) {
    out.push(dur.state === "indetermine"
      ? "Découplage ou dérive du bilan non renseigné : voir séparément les observations de sorties longues et de deux blocs si disponibles."
      : `${r.sport === "run" ? "Dérive cardiaque" : "Découplage"} ${dur.display} : indicateur indirect de durabilité, qualité distincte de la TTE et du G-Index.`);
  }
  for (const x of r.rows.filter(x => x.limitations.length)) out.push(`${x.label} — lecture à confirmer : ${x.limitations.join(" ")}`);
  const dependent = r.rows.filter((x) => x.state !== "indetermine" && !x.independent);
  out.push(`Décompte technique : ${r.independentCount} lecture(s) retenue(s) sans doublon identifié dans les entrées déclarées et sans blocage de lecture. Ce n'est pas une preuve d'indépendance physiologique ou statistique.`
    + (dependent.length ? ` Lectures dérivées ou à entrées communes, non comptées une deuxième fois : ${dependent.map((x) => x.label).join(", ")}.` : ""));
  if (r.rows.some(x => x.limitations.length)) out.push("Les valeurs assorties d’une réserve de lecture restent visibles, mais ne sont pas incluses dans ce décompte ni utilisées pour comparer les capacités.");
  out.push("Lecture expérimentale : aucune causalité démontrée, aucun changement de la hiérarchie active, des zones ou de la prescription.");
  return out;
}

/** Bloc d'interprétation — rapport athlète (tutoiement, pédagogique). */
export function athleteInterpretation(r: CrossReading): string[] {
  if (!r.applicable) {
    return ["En natation, cette lecture ne s'applique pas : rien à interpréter ici pour toi."];
  }
  const out: string[] = [];
  if(r.gIndex.native.mechanicalProfile)out.push(r.gIndex.native.mechanicalProfile.athleteLine);
  switch (r.gIndex.status) {
    case "indetermine":
      out.push("Ton G-Index n'est pas connu pour l'instant : les tests de ton bilan ne permettent pas de le calculer. On ne le devine pas à partir de tes autres tests.");
      break;
    case "technique":
    case "garde_fou":
      out.push("Un calcul du G-Index existe à partir des données de ton bilan, mais il n'est pas assez fiable pour être interprété. Ton coach le garde sous les yeux sans en tirer de conclusion.");
      break;
    case "exploratoire":
      out.push("Tes tests donnent une première estimation de ton G-Index, encore incomplète. Elle sert seulement à orienter les prochaines observations.");
      break;
    case "piste":
      out.push("Ton G-Index estimé ressort en dehors de deux repères historiques. Ces repères ne sont pas validés scientifiquement : c'est une piste que ton coach veut confirmer, pas un verdict.");
      break;
    default:
      out.push("Ton G-Index estimé décrit une caractéristique de ton profil. Il ne dit pas, à lui seul, si tu es prêt pour ton objectif.");
  }
  if(r.gIndex.native.shortPowerRatios?.length){
    const labels=r.gIndex.native.shortPowerRatios.map(x=>`${x.durationSec} s : ${x.pct.toLocaleString("fr-FR",{maximumFractionDigits:1})} % de ta FTP`);
    out.push(`Tes efforts courts documentés (${labels.join(" ; ")}) décrivent ta puissance relative à ton seuil vélo. Ils ne mesurent pas ton G-Index et ne donnent pas une nouvelle priorité.`);
  }
  if(r.gIndex.native.sprintMeanRatio){
    out.push(`Ta vitesse moyenne sur 15 s représente ${r.gIndex.native.sprintMeanRatio.pct.toLocaleString("fr-FR",{maximumFractionDigits:1})} % de ta VMA. Ce n'est pas ta vitesse maximale de sprint, ta réserve de vitesse ni une mesure de la glycolyse.`);
  }
  const ftpReason = r.gIndex.native.entries.find(e => e.field === "ftp")?.reason;
  if (r.sport === "bike" && ftpReason && r.gIndex.native.entries.find(e => e.field === "ftp")?.verdict === "utilisee")
    out.push("La valeur de ton seuil vélo est enregistrée, mais le test qui a déterminé ton seuil vélo n’est pas suffisamment documenté ou cohérent. Ton coach vérifie les informations déjà disponibles avant de comparer tes capacités.");
  const tte = row(r, "tte");
  if (tte && tte.state !== "indetermine") {
    out.push(tte.limitations.length
      ? `Une durée de ${tte.display} est enregistrée, mais il manque des informations sur sa date, son intensité ou son protocole. Ton coach ne la considère pas comme ta durée limite au seuil actuel.`
      : tte.state === "duree_declaree"
      ? `Ton coach a déclaré un arrêt par épuisement après ${tte.display} à l’intensité documentée. Cette durée de terrain ne certifie pas ta limite physiologique.`
      : tte.state === "duree_observee"
      ? `Ton bilan indique ${tte.display} au seuil déclaré. On ne sait pas si tu es allé au bout ou si l'effort s'est arrêté comme prévu : ce n'est donc pas encore ta limite.`
      : tte.state === "borne"
      ? `Tu as tenu ton intensité seuil au moins ${tte.display.replace("≥ ", "")} : le test s'est arrêté comme prévu, donc ta vraie limite n'est pas connue.`
      : `Tu as tenu ton intensité seuil ${tte.display}. C'est une information à part, qui ne se confond pas avec ton G-Index.`);
  } else {
    out.push("La durée que tu peux tenir à ton intensité seuil n'a pas encore été observée.");
  }
  const dur = row(r, "durability");
  if (dur && dur.state !== "indetermine") {
    out.push(dur.limitations.length ? "Une valeur de dérive cardiaque est disponible, mais ses conditions ne sont pas suffisamment documentées pour conclure sur ta durabilité." : "Ta durabilité, c'est ta capacité à garder tes repères quand l'effort se prolonge. L'indicateur utilisé ici en donne une idée indirecte.");
  }
  out.push("Ces observations sont lues séparément. Elles ne changent ni ton plan ni tes zones : ton coach décidera s'il faut les confirmer.");
  return out;
}
