import {readBikeThresholdReview,bikeThresholdReviewRows,bikeThresholdReviewNote,type BikeThresholdReviewReading} from "./bikeThresholdReview";
import {barWidth,visualSports,sharedInputs,signedBar,signedPct,fitStates,fitMatrix,fitReferenceCards,stableFitTarget,gIndexInputFlow,headlineMetric,FIT_REFERENCE_NOTE,FIT_STABLE_REFERENCE_NOTE,FIT_MATRIX_COLUMNS,FIT_MATRIX_NOTE,BEST20_CAPTION,GINDEX_FLOW_NOTE,type GIndexInputFlow,type Best20Visual,type SharedInputVisual} from "./visualSummary";
/**
 * Projection bêta unique du dossier : le Compass, la hiérarchie, les rapports et le Brief bêta lisent
 * tous ce même objet, construit à partir du bilan de référence déjà choisi par TFCL 2.1.
 * Pure et en lecture seule : aucune entrée du diagnostic, des plans ou de Nolio n'en dépend.
 */
import {
  BETA_SOURCES, athleteInterpretation, buildCrossReading, coachInterpretation, type CrossReading,
} from "./crossReading";
import { validTestDate } from "@/lib/testMeasurementReview";
import { limiterReviewLine, reviewStableLimiter, stableFitMetricId, REVIEW_STATES, type LimiterReview } from "./limiterReview";
import { readVo2Evidence, type Vo2Evidence } from "./vo2Evidence";
import { readOtherNativeEvidence, type OtherNativeEvidence } from "./otherNativeEvidence";
import {readDurabilityEvidence,durabilityDisplay,type DurabilityEvidence} from "./durabilityEvidence";
import { readHoldEvidence,holdDisplay,HOLD_LIMIT,type HoldEvidence } from "./holdEvidence";
import { readRaceDemand, durationLabel, type RaceDemand } from "./raceDemand";
import { readGoalFit, fitObstacleLabels, type GoalFit, type GoalFitRow } from "./goalFit";
import type { TestingDayPair } from "./testingDayPair";
import {gIndexReviewNote,type EntryVerdict} from "./nativeGIndex";
import { missingEvidenceArchiveCandidates, formatMissingEvidenceArchiveLines, type MissingEvidenceCandidate } from "./missingEvidenceArchive";
import { testArchiveReviewLines } from "./testArchiveReview";
import { getObjectifLabel, type ObjectifType } from "@/types/athlete";
import { AMBITION_DEFINITIONS, type AmbitionLevel } from "@/types/ambitionLevel";
import { dossierInput, sportsForGoal, type DossierContext, type DossierSnapshot, type DossierSport } from "./fromDossier";

export const SPORT_LABEL: Record<DossierSport, string> = { bike: "Vélo", run: "Course à pied", swim: "Natation" };
export const BETA_MARK = "Bêta scientifique · lecture expérimentale non validée";
export const ACTIONS_NOTE = "Plans IA et DET, zones et envois Nolio utilisent toujours les entrées validées de TFCL 2.1 : la lecture bêta n'y ajoute aucune priorité.";
export const RANK_TO_CONFIRM = "Rang à confirmer";
export const PROFILE_CONTEXT_NOTE = "Les comparaisons bêta se rapportent à l'objectif actuel du profil, qui peut différer de la course A datée du Brief stable.";

export const RERANK_NOTE = "Aucun reclassement n'est établi : pas de méthode validée pour comparer les écarts, la pertinence et la confiance entre indicateurs. Le G-Index est une piste distincte en vélo et CAP qui pourrait devenir prioritaire, même premier, si des preuves de validité et de pertinence relative le justifient. Ce n'est pas le cas aujourd'hui. Les rangs structurés du Brief IA TFCL 2.1 (ordre et exclusions du coach) restent la référence de prescription, pas une validation scientifique.";
export const VERDICT_LABEL: Record<EntryVerdict, string> = { utilisee: "utilisée", ecartee: "écartée", ecartee_natif: "écartée par l'estimateur", absente: "absente", non_transmise: "non transmise" };

const signed = (v: number) => (v === 0 ? "dans la plage" : `${v > 0 ? "+" : "−"}${Math.abs(v).toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`);
const range2 = (a: number, b: number) => `${a.toLocaleString("fr-FR", { minimumFractionDigits: 2 })}–${b.toLocaleString("fr-FR", { minimumFractionDigits: 2 })}`;

/** Détail du G-Index natif, identique sur les quatre surfaces. */
export function gIndexLines(reading: CrossReading): string[] {
  const n = reading.gIndex.native;
  if (n.status === "non_applicable") return ["Natation : G-Index non applicable."];
  const out = [...(n.mechanicalProfile?[`Signature mécanique : ${n.mechanicalProfile.coachLine}`]:[]),`Statut : ${reading.gIndex.statusLabel}.`];
  if (n.value != null) out.push(`Sortie native : ${reading.gIndex.display} · enveloppe ${reading.gIndex.envelope}. ${n.envelopeNote}`);
  if (n.formula) out.push(`Calcul : ${n.formula}`);
  const missing = n.entries.filter(e => e.verdict === "absente" && e.display === "—" && !e.reason && e.provenance === "Absente du bilan");
  for (const e of n.entries.filter(e=>!missing.includes(e))) out.push(`Entrée — ${e.label} : ${e.display} · ${VERDICT_LABEL[e.verdict]} · ${e.provenance}${e.reason ? ` · ${e.reason}` : ""}`);
  if (missing.length) out.push(`Entrées absentes du bilan : ${missing.map(e=>e.label).join(" ; ")}.`);
  out.push(...n.reasons.map((r) => `Raison : ${r}`));
  out.push(`Comparaison aux deux repères historiques : ${n.comparison.relationLabel}. ${n.comparison.line}`);
  for (const r of n.comparison.ranges) out.push(`${r.label} : ${range2(r.min, r.max)} · écart du point natif ${signed(r.gap)}.`);
  if (n.lactateReference) out.push(n.lactateReference);
  return out;
}

export interface BetaHierarchyRow {
  kind: "stable" | "gindex" | "piste";
  label: string;
  /** Rang repris de TFCL 2.1 ; null pour un indice dont la validité n'est pas admise. */
  rank: number | null;
  rankLabel: string;
  detail: string;
  /** Original stable values, no inferred unit, no beta target. */
  stableComparison?: {value:number|null;target:number|null};
  /** Same classification as the rank in the original Brief. */
  stableStatusLabel?: string;
  /** Nature des données relues en Bêta, sans valider le rang stable. */
  review?: LimiterReview;
}

export interface BetaProjection {
  bilanLabel: string;
  /** Contexte affiché, distinct du choix de course A et sans ambition supposée. */
  profileContextLabel: string;
  vo2Evidence: Vo2Evidence[];
  otherNativeEvidence: OtherNativeEvidence[];
  bikeThresholdReview?: BikeThresholdReviewReading|null;
  goalFit: GoalFit;
  raceDemand: RaceDemand|null;
  durabilityEvidence: DurabilityEvidence[];
  holdEvidence: HoldEvidence[];
  testingDayPair:TestingDayPair|null;
  readings: { sport: DossierSport; reading: CrossReading }[];
  /** Rangs stables de référence, puis nouvelles pistes à examiner (jamais classées). */
  hierarchy: BetaHierarchyRow[];
  /** Agenda de vérification, non classé, commun aux quatre surfaces ; jamais une prescription. */
  reviewLines: string[];
  /** Earlier recorded fields to consult, not inputs to the current signature. Coach only. */
  archiveCandidates?:MissingEvidenceCandidate[];
  rerankNote: string;
  /** Phrase affichée quand TFCL 2.1 ne transmet aucune priorité classée à cet écran. */
  stableNote: string | null;
}

const dayLabel = (iso?: string | null) => validTestDate(iso) ? iso.split("-").reverse().join("/") : null;

export function buildBetaProjection(snapshot: DossierSnapshot | null, ctx: DossierContext, testingDayPair:TestingDayPair|null=null): BetaProjection {
  const today=validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10);
  const goal = ctx.goal?.trim().replace(/\s+/g, " ");
  const goalLabel = goal ? getObjectifLabel(goal as ObjectifType) : "non renseigné";
  const ambitionLabel = Object.prototype.hasOwnProperty.call(AMBITION_DEFINITIONS, ctx.ambition)
    ? AMBITION_DEFINITIONS[ctx.ambition as AmbitionLevel].label
    : "non renseignée ou non reconnue (comparaisons liées à l'ambition non évaluées)";
  const profileContextLabel = `Objectif du profil : ${goalLabel} · Ambition : ${ambitionLabel}`;
  const stable = ctx.stableHierarchy ?? [];
  const vo2Evidence = readVo2Evidence(snapshot, validTestDate(ctx.today) ? ctx.today : new Date().toISOString().slice(0,10));
  const readings = sportsForGoal(ctx.goal).map((sport) => ({ sport, reading: buildCrossReading(dossierInput(snapshot, sport, ctx)) }));
  const durabilityEvidence=readings.flatMap(({sport})=>sport!=="swim"?[readDurabilityEvidence(snapshot,sport,{...ctx,today:validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10)})]:[]);
  const otherNativeEvidence=readOtherNativeEvidence(snapshot,ctx,readings.map(r=>r.sport),validTestDate(ctx.today)?ctx.today:new Date().toISOString().slice(0,10));
  const bikeThresholdReview=readings.some(r=>r.sport==="bike")?readBikeThresholdReview(snapshot):null;
  const goalFit=readGoalFit(snapshot,ctx,readings,durabilityEvidence,otherNativeEvidence);
  const raceDemand=readRaceDemand(snapshot,ctx,readings);
  const holdEvidence=readings.flatMap(({sport,reading})=>{const h=sport!=="swim"?readHoldEvidence(snapshot,sport,{...ctx,today},reading):null;return h?[h]:[];});
  const hierarchy: BetaHierarchyRow[] = stable.map((label, i) => ({
    kind: "stable", label, rank: i + 1, rankLabel: `Rang ${i + 1}`, detail: "Rang structuré du Brief IA TFCL 2.1, repris sans changement ; les consignes manuelles du coach prévalent." + (/vo[₂2]\s*max/i.test(label) && vo2Evidence.length ? " " + vo2Evidence.map(e=>e.label+" : "+e.detail).join(" ") : ""),
  }));
  // Legacy values/targets are exact source fields (not measurements or beta reference targets).
  for (const ranked of hierarchy) {
    const source=ctx.stableLimiterDetails?.find(r=>r.metric===ranked.label);
    if(source){
      const statusLabels={limiting:"limitant",acceptable:"sous-optimal",optimal:"dans la cible",unknown:"à confirmer"} as const;
      if(source.status && Object.prototype.hasOwnProperty.call(statusLabels,source.status)) {
        ranked.stableStatusLabel=statusLabels[source.status];
        ranked.detail+=` Statut du Brief Stable : ${ranked.stableStatusLabel}.`;
      }
      ranked.stableComparison={value:Number.isFinite(source.value)?source.value:null,target:Number.isFinite(source.target)?source.target:null};
      const fmt=(n:number|null)=>typeof n==="number"&&Number.isFinite(n)?n.toLocaleString("fr-FR",{maximumFractionDigits:2}):"non transmise";
      ranked.detail+=` Valeur stable ${fmt(source.value)} · cible stable ${fmt(source.target)} (champs d'origine, arrondis à l'affichage, unité non transmise séparément). ${source.note??""}`;
    }
    ranked.detail+=" Ce rang est une décision de référence du moteur/coach, pas une validation scientifique.";
  }
  // The review is a read-only index into existing evidence. It does not change order.
  for(const ranked of hierarchy){
    const id=stableFitMetricId(ranked.label);
    // Never use an ambiguous/duplicate canonical candidate for the original
    // Stable pair. Goal Fit evidence and its direct target remain unchanged.
    const unique=id&&hierarchy.filter(r=>stableFitMetricId(r.label)===id).length===1
      &&ctx.stableLimiterDetails?.filter(r=>stableFitMetricId(r.metric)===id).length===1;
    ranked.review=reviewStableLimiter(ranked.label,{goalFit,readings,vo2Evidence,durabilityEvidence,otherNativeEvidence,holdEvidence},unique?ranked.stableComparison:undefined);
  }
  // Contextualise an existing rank; Goal Fit is not an extra limiter or a second vote.
  for(const ranked of hierarchy){
    const row=goalFit.rows.find(r=>r.id==="ftpkg"&&/ftp\s*\/\s*(?:kg|masse)/i.test(ranked.label)
      ||r.id==="vma"&&/^vma\b/i.test(ranked.label)
      ||r.id==="csvma"&&/(?:vitesse critique|cs\s*\/\s*vma)/i.test(ranked.label));
    if(/durabilit[ée]|d[ée]couplage/i.test(ranked.label))ranked.detail+=" La durabilité est relue séparément par sport et par méthode (observations distinctes, aucune équivalence supposée avec ce rang, aucun second vote) : "+durabilityEvidence.map(d=>SPORT_LABEL[d.sport]+" Best20 "+durabilityDisplay(d.long)+" ; deux blocs "+durabilityDisplay(d.pair)).join(" · ")+". Aucun reclassement.";
    const additional=otherNativeEvidence.find(e=>e.id==="css"&&/\bcss\b|natation/i.test(ranked.label)||e.id==="economy"&&/[ée]conomie.*(?:cap|course)|^[ée]conomie$/i.test(ranked.label));
    if(additional)ranked.detail+=` ${additional.display} : repère existant à vérifier dans les observations, sans interprétation ni second vote bêta.`;
    if(row)ranked.detail+=` Goal Fit : ${row.display}. ${row.reference??""} ${row.detail} Aucun reclassement.`;
  }
  // Nouvelles pistes à examiner. Le G-Index y figure toujours, pour chaque discipline lue, sans rang tant que sa validité n'est pas admise.
  for (const { sport, reading } of readings) {
    const g = reading.gIndex;
    const verification = ["technique", "indetermine", "exploratoire", "garde_fou"].includes(g.status)
      ? gIndexReviewNote(g.native,today) : "";
    const admissibility=g.status==="non_applicable"?"Non applicable, aucune hypothèse de limiteur."
      :g.status==="piste"?"Hypothèse directionnelle : écart expérimental aux repères internes, insuffisance non démontrée."
      :g.status==="caracteristique"?"Caractéristique calculée : aucun déficit directionnel démontré."
      :"Non admissible au classement : résultat absent ou conditions d'interprétation non établies.";
    const used=g.native.entries.filter(e=>e.verdict==="utilisee").map(e=>e.label);
    const dependency=used.length?` Entrées retenues : ${used.join(", ")}. Ce lecteur est distinct, mais ses entrées communes avec le profil aérobie, la réserve et/ou les fits critiques ne sont pas un deuxième vote.`:"";
    hierarchy.push({
      kind: "gindex", label: readings.length > 1 ? `G-Index · ${SPORT_LABEL[sport]}` : "G-Index", rank: null, rankLabel: g.status==="non_applicable"?"Sans objet":RANK_TO_CONFIRM,
      detail: `${g.native.mechanicalProfile?g.native.mechanicalProfile.coachLine+" ":""}${g.statusLabel}${g.native.value != null ? ` — sortie native ${g.display} (enveloppe ${g.envelope})` : ""}. ${g.compatibilityLine}${verification ? " " + verification : ""} ${admissibility}${dependency}`,
    });
    const tte = reading.rows.find((r) => r.key === "tte");
    if (tte?.state === "duree_observee"||tte?.state==="duree_declaree") {
      hierarchy.push({ kind: "piste", label: `Durée au seuil · ${SPORT_LABEL[sport]}`, rank: null, rankLabel: "À préciser",
        detail: tte.limitations.length ? `${tte.display} enregistrées, lecture à confirmer : ${tte.limitations.join(" ")}` : tte.state==="duree_declaree"?`${tte.display} · épuisement déclaré ; durée de terrain, pas une TTE physiologique certifiée.`:`${tte.display} au seuil déclaré, type d'arrêt inconnu : préciser si l'effort est allé à l'épuisement avant d'en faire une lecture de TTE.` });
    }
  }
  // This is a review agenda, not a second ordered ladder. Group correlated observations
  // under their source families; never sum gaps or infer training responsiveness.
  const archiveCandidates=missingEvidenceArchiveCandidates(snapshot,ctx,readings);
  const reviewLines = [
    "Avant de décider du plan — confronter les rangs stables aux sources du bilan, à l’objectif et à l’ambition déclarés. Vérifier les exclusions/consignes du coach ; aucune séance ni dose n’est proposée ici.",
    ...(goalFit.rows.length && !goalFit.rows.some(r=>r.relation!=="non_evalue")?["Goal Fit : aucun de ses indicateurs n’autorise actuellement une comparaison aux repères. Ce manque de couverture ne signifie ni objectif irréaliste ni absence de limiteur. Les observations descriptives et les rangs stables restent distincts."]:[]),
    ...formatMissingEvidenceArchiveLines(archiveCandidates),
    ...testArchiveReviewLines(snapshot,ctx,readings),
    ...holdEvidence.map(h=>SPORT_LABEL[h.sport]+" · Fiches de tenue : "+h.lines.join(" ")),
    "Potentiel de progression et phase de saison : non établis par un bilan isolé. Même deux Testing Days comparables ne donnent qu’un écart arithmétique, pas une réponse attendue à l’entraînement. Le coach situe ces observations dans le calendrier existant.",
  ];
  for (const {sport,reading} of readings) {
    if(sport==="swim")continue;
    const label=SPORT_LABEL[sport];
    const fit=goalFit.rows.filter(r=>r.sport===sport&&["ftpkg","vma","csvma"].includes(r.id));
    const fitLine=fit.map(r=>`${r.label} : ${r.display} — ${r.relation==="position_arithmetique"?"écart arithmétique au repère interne":r.relation==="repere_descriptif"?"repère descriptif":"non évalué"}`).join(" ; ");
    reviewLines.push(`${label} · Capacité et utilisation : ${fitLine||"pas de comparaison applicable"}. Contrôle : relire provenance, dates et protocoles des valeurs/fits existants ; les rapports dérivés partagent leurs entrées, pas de cumul de déficits.`);
    const reserve=reading.rows.filter(r=>["sprint","reserve","capacity"].includes(r.key)).map(r=>`${r.label} ${r.display} (${r.stateLabel}${r.limitations.length?", à vérifier":""})`).join(" ; ");
    reviewLines.push(`${label} · Réserve et G-Index : ${reserve||"données absentes"} ; G-Index ${reading.gIndex.statusLabel}. Contrôle : ${gIndexReviewNote(reading.gIndex.native,today)} Ne pas assimiler réserve mécanique, fit critique et glycolyse ni les compter comme déficits distincts.`);
    const d=durabilityEvidence.find(v=>v.sport===sport);
    const tte=reading.rows.find(r=>r.key==="tte");
    reviewLines.push(`${label} · Tenue de l’effort : durée au seuil ${tte?.display??"—"} (${tte?.stateLabel??"non évaluée"}), Best20 ${d?durabilityDisplay(d.long):"—"}, deux blocs ${d?durabilityDisplay(d.pair):"—"}. Contrôle : type d’arrêt, conditions et fenêtres des sorties déjà enregistrées ; aucune TTE déduite des blocs, aucun transfert de sport ni seuil de classement.`);
  }
  if(otherNativeEvidence.length)reviewLines.push("Autres repères : "+otherNativeEvidence.map(e=>e.label+" "+e.display).join(" ; ")+". Contrôle : relire l'origine du champ et le protocole déjà enregistré ; ni score indépendant, ni glycolyse natation, ni coût énergétique mesuré déduit.");
  reviewLines.push("Après la revue : consigner la décision du coach dans le processus habituel si justifiée. En l’état, les observations manquantes ou conflictuelles restent non évaluées ; vérifier les traces existantes, aucun nouveau Testing Day obligatoire.");
  return { bilanLabel: dayLabel(snapshot?.date) ? `Bilan de référence du ${dayLabel(snapshot?.date)}` : "Aucun bilan enregistré", profileContextLabel, vo2Evidence, otherNativeEvidence, bikeThresholdReview, goalFit, raceDemand, durabilityEvidence, holdEvidence, testingDayPair, readings, hierarchy, reviewLines, archiveCandidates, rerankNote: RERANK_NOTE,
    stableNote: stable.length ? null : "Aucune priorité structurée du Brief IA TFCL 2.1 pour ce dossier : rien n'est inventé à sa place." };
}

/** Presentation only: keep the complete structured projection for Compass and evidence inspection.
 * Collapse only explicitly absent inputs. Rejected, conflicting, undocumented and recorded values
 * always keep their detailed line, including an observation with no admissible number. */
function observationSummary(reading:CrossReading) {
  const absent=reading.rows.filter(r=>r.missingInput);
  const detail=reading.rows.filter(r=>!r.missingInput);
  const missing=absent.length ? "Observations sans donnée suffisante : "+absent.map(r=>r.label+" ("+r.provenance+")").join(" ; ")+".":null;
  return {detail,missing};
}
function fitMissing(p:BetaProjection,r:GoalFitRow) {
  const reading=p.readings.find(x=>x.sport===r.sport)?.reading;
  if(r.relation!=="non_evalue"||r.display!=="Indéterminé"&&r.display!=="—")return false;
  const key=r.id==="vma"?"aerobic":r.id==="csvma"?"utilisation":r.id.startsWith("tte-")?"tte":null;
  if(key)return reading?.rows.some(x=>x.key===key&&x.missingInput)===true;
  if(r.id.startsWith("gindex-"))return reading?.gIndex.native.entries.every(e=>e.verdict==="absente"&&e.display==="—"&&!e.reason)===true;
  if(r.id.startsWith("durability-")){
    const d=p.durabilityEvidence.find(x=>x.sport===r.sport);
    return reading?.rows.some(x=>x.key==="durability"&&x.missingInput)===true
      && d?.long.status==="absent" && d?.pair.status==="absent" && !d.laterPair;
  }
  return r.id==="swim"&&!p.otherNativeEvidence.some(e=>e.id==="css");
}
function goalFitSummary(p:BetaProjection,audience:"coach"|"athlete"):string[] {
  const source=audience==="coach"?p.goalFit.coachLines:p.goalFit.athleteLines;
  const out=source.slice(0,2);
  if(audience==="coach"){
    const distinct=p.goalFit.rows.flatMap(r=>{
      const target=stableFitTarget(p,r.id);
      return target!==undefined&&r.reference?[SPORT_LABEL[r.sport]+" · "+r.label+" — cible Brief Stable : "+target+" ; repère Goal Fit : "+r.reference+". "+FIT_STABLE_REFERENCE_NOTE]:[];
    });
    out.push(...distinct);
  }
  const absent=p.goalFit.rows.filter(r=>fitMissing(p,r));
  p.goalFit.rows.forEach((r,i)=>{if(!absent.includes(r))out.push(source[i+2]);});
  for(const sport of ["bike","run","swim"] as const){
    const rows=absent.filter(r=>r.sport===sport);
    if(rows.length)out.push(SPORT_LABEL[sport]+" — non évalué, données insuffisantes : "+rows.map(r=>r.label+(audience==="coach"&&r.obstacles.length?" ["+fitObstacleLabels(r).join(" ; ")+"]":"")+(audience==="coach"&&r.reference?" (repère interne disponible : "+r.reference+")":"")).join(" ; ")+". "+(audience==="coach"?"Conditions et entrées dans les observations.":"Ton coach ne les déduit pas de tes autres tests."));
  }
  return out;
}
function durabilitySummary(p:BetaProjection,audience:"coach"|"athlete"):string[]{
  const out:string[]=[];
  for(const d of p.durabilityEvidence){
    const lines=audience==="coach"?d.coachLines:d.athleteLines;
    if(d.long.status==="absent"&&d.pair.status==="absent"&&!d.laterPair){
      // Keep the reasons (including an unavailable scope or invalid snapshot date), without two full rows.
      out.push(SPORT_LABEL[d.sport]+" — pas de résultat Best20 ni deux blocs exploitable : "+d.long.detail+" "+d.pair.detail);
    }else out.push(...lines.slice(0,-1));
  }
  if(p.durabilityEvidence.length){
    const lines=p.durabilityEvidence[0][audience==="coach"?"coachLines":"athleteLines"];
    out.push(lines[lines.length-1]);
  }
  return out;
}
const hierarchyLine = (r: BetaHierarchyRow) => `${r.rankLabel} — ${r.label}. ${r.review?limiterReviewLine(r.review)+" ":""}${r.detail}`;
// The unrecognized profile goal may be legacy free text; keep it literal in Markdown exports.
const mdLiteral = (text: string) => text.replace(/([\\`*_{}[\]<>|])/g, "\\$1");

/**
 * Brief bêta : la base prescriptive de TFCL 2.1 est reprise mot pour mot (partie A), les conclusions
 * expérimentales sont dans une partie B séparée que l'IA n'a pas le droit d'utiliser pour prescrire.
 */
export function betaBriefMarkdown(stableMarkdown: string, p: BetaProjection, athleteName: string): string {
  const L: string[] = [];
  L.push(`# Brief BÊTA (expérimental) — ${athleteName}`, "",
    `> ${BETA_MARK}. Ce document n'est pas le Brief de prescription de TFCL 2.1.`,
    "> Partie A : base prescriptive de TFCL 2.1, inchangée — c'est la seule à utiliser pour écrire le plan et les séances.",
    "> Partie B : conclusions expérimentales, séparées — à lire, à discuter avec le coach, jamais à transformer en séance, en priorité ou en dosage.", "",
    "---", "", "# Partie A — Base prescriptive TFCL 2.1 (inchangée)", "", stableMarkdown.trim(), "", "---", "",
    "# Partie B — Conclusions expérimentales bêta (non prescriptives)", "", `${p.bilanLabel}. Même dossier que la partie A.`, mdLiteral(p.profileContextLabel), PROFILE_CONTEXT_NOTE, "",
    "## B.1 Règle d'usage", "",
    "- Ne tire de cette partie aucune séance, aucun blocage, aucun ordre de priorité et aucun changement de dose.",
    "- La hiérarchie des limiteurs à appliquer reste celle de la partie A.",
    "- Tu peux seulement signaler au coach les points « à confirmer » listés ci-dessous.", "",
    "## B.2 Hiérarchie bêta des limiteurs", "", "### Rangs stables de référence (Brief IA TFCL 2.1)", "", ...(p.stableNote ? [`- ${p.stableNote}`] : []),
    ...p.hierarchy.filter((r) => r.kind === "stable").map((r) => `- ${hierarchyLine(r)}`), "", "### Nouvelles pistes à examiner (non classées)", "",
    ...p.hierarchy.filter((r) => r.kind !== "stable").map((r) => `- ${hierarchyLine(r)}`), "", `> ${p.rerankNote}`, "");
  L.push("### Revue coach — quoi, pourquoi, comment, quand, contrôle (ordre non prioritaire)", "", ...p.reviewLines.map(l=>"- "+mdLiteral(l)), "");
  if(p.vo2Evidence.length) L.push("### VO₂max : provenance du bilan (une seule observation par source)", "", ...p.vo2Evidence.map(e=>"- "+mdLiteral(e.label+" : "+e.detail)), "");
  if(p.bikeThresholdReview)L.push("### Bike Day — références et proposition distinctes", "", ...bikeThresholdReviewRows(p.bikeThresholdReview).map(r=>"- "+mdLiteral(r.label+" : "+r.value)), "",mdLiteral(bikeThresholdReviewNote(p.bikeThresholdReview)),"");
  if(p.otherNativeEvidence.length)L.push("### Autres repères du dossier", "", ...p.otherNativeEvidence.map(e=>"- "+mdLiteral(e.label+" : "+e.detail)), "");
  for (const { sport, reading } of p.readings) {
    const observations=observationSummary(reading), flow=gIndexInputFlow(reading.gIndex.native);
    L.push(`## B.3 Lecture croisée — ${SPORT_LABEL[sport]}`, "", "### G-Index — lecteur natif expérimental", "", ...(flow?["- Entrées minimales : "+flow.inputs.map(m=>mdLiteral(m.label+" : "+m.value+" ("+m.state+")")).join(" ; ")+". Sortie du lecteur : "+mdLiteral(flow.status===flow.value?flow.value:flow.value+" · "+flow.status)+". "+GINDEX_FLOW_NOTE]:[]), ...gIndexLines(reading).map((l) => `- ${l}`), "", "### Observations lues séparément", "",
      ...(observations.detail.length ? ["| Observation | Valeur | État | Provenance et conditions |", "| --- | --- | --- | --- |"] : []),
      ...observations.detail.map((r) => `| ${r.label} | ${r.display} | ${r.stateLabel}${r.state !== "indetermine" && !r.independent ? " · entrée commune, non comptée deux fois" : ""}${r.limitations.length ? " · lecture à confirmer" : ""} | ${[r.provenance, ...r.limitations, ...(r.gap ? [r.gap] : []), ...r.notes].join(" · ").replace(/\|/g, "/")} |`),
      "", ...(observations.missing ? [mdLiteral(observations.missing),""] : []), ...coachInterpretation(reading).map((l) => `- ${l}`), "");
  }
  // Same source map as the Compass and coach PDF. Show only replayed origins here,
  // avoiding a long second inventory of ordinary raw inputs.
  const sourceFamilies=p.readings.flatMap(({sport})=>sharedInputs(p,sport).filter(g=>g.originKind).map(g=>`${SPORT_LABEL[sport]} · ${g.source.label} (${g.source.value} ; ${g.source.state}) → ${g.outputs.map(o=>o.label+" : "+o.value+" ("+o.state+")").join(" ; ")}. Même source, aucun vote supplémentaire.`));
  if(sourceFamilies.length)L.push("### Origines communes — calculs liés, pas de preuves indépendantes","",...sourceFamilies.map(l=>"- "+mdLiteral(l)),"");
  if(p.durabilityEvidence.length)L.push("### Durabilité — observations natives distinctes", "", ...durabilitySummary(p,"coach").map(l=>"- "+mdLiteral(l)), "");
  L.push("### Goal Fit — adéquation par indicateur (non prescriptive)", "", ...goalFitSummary(p,"coach").map(l=>"- "+mdLiteral(l)), "");
  if(p.holdEvidence.length)L.push("### Tenue au seuil — fiches continues déclarées","",...p.holdEvidence.flatMap(h=>h.lines.map(l=>"- "+mdLiteral(SPORT_LABEL[h.sport]+" · "+l))),"");
  if(p.raceDemand)L.push("### Chrono cible du profil — calcul descriptif","",...p.raceDemand.lines.map(l=>"- "+mdLiteral(l)),"");
  if(p.testingDayPair)L.push("### Deux Testing Days choisis — "+SPORT_LABEL[p.testingDayPair.sport], "", ...p.testingDayPair.coachLines.map(l=>"- "+mdLiteral(l)), "");
  const missing = p.readings.flatMap(({ sport, reading }) => [
    ...(reading.gIndex.status === "indetermine" ? [`${SPORT_LABEL[sport]} : G-Index indéterminé — ${reading.gIndex.native.reasons[0] ?? "entrées manquantes"}`] : []),
    ...(reading.gIndex.status === "technique" || reading.gIndex.status === "exploratoire" || reading.gIndex.status === "garde_fou" ? [`${SPORT_LABEL[sport]} : G-Index non interprétable en l'état — ${reading.gIndex.native.reasons[0] ?? ""}`] : []),
    ...reading.rows.filter((r) => !r.missingInput && (r.state === "indetermine" || r.limitations.length)).map((r) => `${SPORT_LABEL[sport]} : ${r.label} — ${r.limitations.length ? r.limitations.join(" ") : r.provenance}`),
  ]);
  L.push("## B.4 À confirmer avec le coach", "", "Les seules données absentes sont regroupées ci-dessus ; consulter la synthèse par discipline. Toute valeur refusée ou limitée reste lisible dans les observations.", ...(missing.length ? missing.map((m) => `- ${m}`) : ["- Aucun autre blocage détaillé."]), "",
    "## B.5 Sources", "", ...BETA_SOURCES.map((s) => `- ${s.label} (PMID ${s.pmid}) — ${s.scope}`), "");
  return L.join("\n");
}

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const ul = (lines: string[]) => `<ul style="margin:4px 0 0;padding-left:18px">${lines.map((l) => `<li style="margin:2px 0">${esc(l)}</li>`).join("")}</ul>`;
const MARK_STYLE = "border:2px dashed #2563eb;color:#1d4ed8;background:#eff6ff;padding:8px 12px;font-weight:700;text-transform:uppercase;letter-spacing:.06em;font-size:11px;border-radius:10px";
const TH = "text-align:left;padding:6px 8px;border-bottom:1px solid #cbd5e1;font-size:11px;color:#475569";
const TD = "padding:6px 8px;border-bottom:1px solid #e2e8f0;vertical-align:top";

function observationTableHTML(reading:CrossReading) {
  const {detail,missing}=observationSummary(reading);
  const table=detail.length ? `<table style="width:100%;border-collapse:collapse"><thead><tr><th style="${TH}">Observation</th><th style="${TH}">Valeur</th><th style="${TH}">État</th><th style="${TH}">Provenance</th></tr></thead><tbody>
${detail.map((r) => `<tr><td style="${TD}">${esc(r.label)}</td><td style="${TD};white-space:nowrap;font-weight:600">${esc(r.display)}</td><td style="${TD}">${esc(r.stateLabel)}${r.state !== "indetermine" && !r.independent ? " · entrée commune" : ""}${r.limitations.length ? " · lecture à confirmer" : ""}</td><td style="${TD}">${esc(r.provenance)}${r.gap ? `<br>${esc(r.gap)}` : ""}${r.limitations.length ? ul(r.limitations) : ""}${r.notes.length ? ul(r.notes) : ""}</td></tr>`).join("")}
</tbody></table>`:"";
  return table+(missing?`<p data-beta-missing="true" style="margin:6px 0;color:#475569">${esc(missing)}</p>`:"");
}
/** Same signed raw changes as the coach display; no inferred trajectory or target. */
function gIndexFlowHTML(flow:GIndexInputFlow|undefined):string {
  if(!flow)return "";
  return `<section data-beta-gindex-input-flow="true" style="border:1px solid #dbeafe;border-radius:8px;padding:8px;margin:6px 0;break-inside:avoid">
  <h4 style="font-size:12px;margin:0 0 5px">G-Index · entrées du calcul</h4>
  <div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px">${flow.inputs.map(m=>`<div data-evidence="${m.evidence}" style="min-width:0;overflow-wrap:anywhere;border:1px ${m.evidence==="absent"?"dashed":"solid"} ${m.evidence==="excluded"?"#d97706":m.evidence==="retained"?"#7dd3fc":"#cbd5e1"};border-radius:5px;padding:5px;font-size:11px"><span>${esc(m.label)}</span><br><b style="font-size:12px">${esc(m.value)}</b><br><span style="color:#475569">${esc(m.state)}</span></div>`).join("")}</div>
  <div style="height:8px;width:1px;background:#94a3b8;margin:2px auto"></div><div style="border:1px solid #bfdbfe;background:#eff6ff;border-radius:5px;padding:6px"><span style="font-size:11px;color:#475569">Sortie du lecteur natif</span><br><b>${esc(flow.value)}</b>${flow.status!==flow.value?`<br><span data-beta-gindex-status="true" style="font-size:11px">${esc(flow.status)}</span>`:""}${flow.reason?`<p style="font-size:11px;margin:2px 0">${esc(flow.reason)}</p>`:""}</div>
  ${flow.additional.length?`<p style="font-size:11px;color:#475569;margin:4px 0">${flow.additional.map(m=>esc(m.label+" · "+m.value+" · "+m.state)).join(" ; ")}</p>`:""}
  ${flow.methodLimit?`<p data-beta-gindex-method-limit="true" style="font-size:11px;border:1px solid #d97706;border-radius:4px;padding:5px;margin:4px 0">${esc(flow.methodLimit)}</p>`:""}
  <p style="font-size:11px;color:#475569;margin:4px 0 0">${esc(GINDEX_FLOW_NOTE)}</p></section>`;
}
function best20ChartHTML(chart:Best20Visual|undefined):string {
  if(!chart)return "";
  const {points,axis,mean}=chart;
  return `<figure data-beta-best20-chart="true" style="margin:7px 0;padding:8px;border:1px solid #dbeafe;border-radius:8px"><figcaption style="font-weight:600">Durabilité · sorties longues — moyenne ${esc(signedPct(mean))}</figcaption><div style="display:grid;grid-template-columns:90px minmax(0,1fr) 48px;gap:6px;align-items:center;font-size:10px;color:#475569;margin-top:6px"><span>Sortie</span><div style="display:flex;justify-content:space-between"><span>${esc(signedPct(-axis))}</span><b>0</b><span>${esc(signedPct(axis))}</span></div><span>Variation</span></div>${points.map(r=>{const b=signedBar(r.changePct,axis);return `<div style="display:grid;grid-template-columns:90px minmax(0,1fr) 48px;gap:6px;align-items:center;font-size:10px;margin:4px 0;break-inside:avoid"><div>${esc(r.date.split("-").reverse().join("/"))}<div style="color:#475569">${r.durationMin} min${r.afterBilan===true?" · après bilan":r.afterBilan===null?" · bilan non daté":""}</div></div><div style="position:relative;background:#e2e8f0;height:12px;border-radius:3px"><span style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:#475569"></span>${r.changePct===0?`<span style="position:absolute;left:calc(50% - 3px);top:3px;width:6px;height:6px;border-radius:50%;background:#0369a1"></span>`:`<span style="position:absolute;left:${b.left}%;width:${b.width}%;top:3px;bottom:3px;background:#0369a1;border-radius:2px"></span>`}</div><b style="text-align:right">${esc(signedPct(r.changePct))}</b></div>`}).join("")}<p style="font-size:10px;color:#475569;margin:5px 0 0">${esc(BEST20_CAPTION)}</p></figure>`;
}
function goalFitCoverageHTML(p:BetaProjection):string {
  const states=fitStates(p),total=p.goalFit.rows.length,colors=["#0369a1","#8b5cf6","#0d9488","#cbd5e1"];
  if(total>0&&states.find(s=>s.relation==="non_evalue")?.count===total){
    const groups=(["bike","run","swim"] as const).map(sport=>({sport,count:p.goalFit.rows.filter(r=>r.sport===sport).length})).filter(g=>g.count>0);
    return `<div data-beta-goal-fit-coverage="true" style="border:1px solid #dbeafe;border-radius:8px;padding:7px;margin:6px 0;break-inside:avoid"><b>Goal Fit · ${total} indicateurs non évalués</b><div style="display:grid;grid-template-columns:repeat(${Math.max(1,groups.length)},minmax(0,1fr));gap:5px;margin:5px 0">${groups.map(g=>`<div data-beta-fit-sport="${g.sport}" style="background:#f1f5f9;border:1px solid #cbd5e1;border-radius:5px;padding:5px"><span style="font-size:10px;color:#475569">${esc(SPORT_LABEL[g.sport])}</span><br><b style="font-size:13px">${g.count} / ${g.count}</b> <span style="font-size:10px;color:#475569">non évalués</span></div>`).join("")}</div><p style="font-size:10px;color:#475569;margin:2px 0 0">État des preuves, pas un score de forme. « Non évalué » ne signifie pas un déficit.</p></div>`;
  }
  return `<div data-beta-goal-fit-coverage="true" style="border:1px solid #dbeafe;border-radius:8px;padding:8px;margin:6px 0;break-inside:avoid"><b>Goal Fit · nature des lectures</b>${total?`<div style="display:flex;height:8px;border-radius:4px;overflow:hidden;background:#e2e8f0;margin:6px 0">${states.map((s,i)=>s.count?`<span style="width:${100*s.count/total}%;background:${colors[i]}"></span>`:"").join("")}</div>`:""}<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;font-size:10px">${states.map((s,i)=>`<span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${colors[i]};margin-right:4px"></span>${esc(s.label)} : <b>${s.count}</b></span>`).join("")}</div><p style="font-size:10px;color:#475569;margin:4px 0 0">${total} indicateurs · répartition des lectures, pas un score de forme. « Non évalué » ne signifie pas un déficit.</p></div>`;
}
/** Compact count by type of constraint; full technical matrix stays in the annex.
 * These are overlapping review categories, never a readiness score. */
function goalFitConstraintSummaryHTML(p:BetaProjection):string {
  const counts=FIT_MATRIX_COLUMNS.map(c=>({label:c.label,kind:c.kind,count:p.goalFit.rows.filter(r=>r.obstacles.some(o=>o.kind===c.kind)).length})).filter(c=>c.count);
  if(!counts.length)return "";
  return `<div data-beta-fit-constraint-summary="true" style="border:1px solid #dbeafe;border-radius:8px;padding:7px;margin:6px 0;break-inside:avoid"><b>Points à examiner</b><div style="display:grid;grid-template-columns:repeat(${counts.length},minmax(0,1fr));gap:5px;margin:5px 0">${counts.map(c=>`<div style="background:#f8fafc;padding:5px;border-radius:5px;overflow-wrap:anywhere"><span style="font-size:10px;color:#475569">${esc(c.label)}</span><br><b>${c.count}</b> <span style="font-size:10px">lecture(s)</span></div>`).join("")}</div><p style="font-size:10px;margin:2px 0;color:#475569">Plusieurs contraintes peuvent concerner une même lecture. Détail dans l’annexe Goal Fit.</p></div>`;
}
function goalFitReferenceHTML(p:BetaProjection):string {
  const cards=fitReferenceCards(p);
  if(!cards.length)return "";
  return `<div data-beta-fit-reference-cards="true" style="margin:6px 0"><h4 style="font-size:12px;margin:6px 0">Valeurs enregistrées et repères disponibles</h4>
  <p style="font-size:10px;color:#475569;margin:4px 0">${esc(FIT_REFERENCE_NOTE)}</p>
  ${cards.map(r=>`<section data-beta-fit-reference="${esc(r.id)}" style="border:1px solid #cbd5e1;border-radius:8px;padding:6px;margin:4px 0;break-inside:avoid">
  <div style="display:flex;justify-content:space-between;gap:6px;font-size:11px"><b>${esc(SPORT_LABEL[r.sport])} · ${esc(r.label)}</b><span style="color:#78350f">Non évalué</span></div>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:4px">
  <div style="background:#eff6ff;border-radius:5px;padding:5px"><span style="font-size:10px;color:#475569">Bilan enregistré</span><br><b>${esc(r.recorded)}</b></div>
  <div style="border:1px dashed #cbd5e1;border-radius:5px;padding:5px"><span style="font-size:10px;color:#475569">Repère Goal Fit</span><br><b>${esc(r.reference)}</b></div></div>${r.stableTarget!==undefined?`<div data-beta-stable-target="true" style="border:1px solid #cbd5e1;border-radius:5px;padding:5px;margin-top:5px"><span style="font-size:10px;color:#475569">Cible du Brief Stable · unité non transmise</span><br><b>${esc(r.stableTarget)}</b><p style="font-size:10px;color:#475569;margin:2px 0 0">${esc(FIT_STABLE_REFERENCE_NOTE)}</p></div>`:""}</section>`).join("")}</div>`;
}
function goalFitMatrixHTML(p:BetaProjection):string {
  const rows=fitMatrix(p);
  const groups=(["bike","run","swim"] as const).map(sport=>{
    const group=rows.filter(r=>r.sport===sport);
    return group.length?`<table style="width:100%;border-collapse:collapse;font-size:10px;margin:5px 0;table-layout:fixed"><thead><tr style="background:#eff6ff"><th style="width:46%;text-align:left;padding:4px">${esc(SPORT_LABEL[sport])}</th>${FIT_MATRIX_COLUMNS.map(c=>`<th style="width:18%;text-align:center;padding:4px">${esc(c.label)}</th>`).join("")}</tr></thead><tbody>${group.map(r=>`<tr data-fit-obstacle-row="${esc(r.id)}" style="break-inside:avoid;border-bottom:1px solid #e2e8f0"><td style="padding:4px;overflow-wrap:anywhere">${esc(r.label)}<br><b>${esc(r.display)}</b><br><span style="color:#475569">${esc(r.relation)}</span></td>${r.cells.map(c=>`<td data-obstacle-kind="${c.kind}" data-present="${!!c.mark}" style="text-align:center;padding:4px;overflow-wrap:anywhere;${c.mark?c.kind==="evidence"?"background:#fef3c7;color:#78350f":c.kind==="context"?"background:#e0f2fe;color:#075985":"background:#e2e8f0;color:#334155":"color:#64748b"}">${esc(c.mark??"—")}</td>`).join("")}</tr>`).join("")}</tbody></table>`:"";
  }).filter(Boolean);
  return `<div data-beta-fit-obstacle-matrix="true" style="margin:6px 0"><div style="break-inside:avoid"><h4 style="font-size:12px;margin:6px 0">Pourquoi la comparaison est limitée</h4><p style="font-size:10px;color:#475569">${esc(FIT_MATRIX_NOTE)}</p>${groups[0]??""}</div>${groups.slice(1).join("")}</div>`;
}
function sharedInputsHTML(groups:SharedInputVisual[]|undefined):string {
  if(!groups?.length)return "";
  return `<div data-beta-shared-inputs="true" style="margin:7px 0"><h4 style="font-size:11px;margin:4px 0">Une donnée, plusieurs lectures</h4>${groups.map(g=>`<div data-beta-origin-kind="${g.originKind??"recorded"}" style="display:grid;grid-template-columns:minmax(0,0.8fr) 12px minmax(0,1.3fr);gap:4px;align-items:center;padding:6px;border:1px solid #dbeafe;border-radius:6px;break-inside:avoid;margin:4px 0"><div style="padding:5px;border:1px solid #cbd5e1;border-radius:4px;font-size:10px"><div>${esc(g.source.label)}</div><b style="font-size:12px">${esc(g.source.value)}</b><div style="color:#475569">${esc(g.source.state)}</div></div><b style="color:#0369a1">→</b><div>${g.outputs.map(o=>`<div style="padding:4px;background:#eff6ff;border-radius:4px;margin:3px 0;font-size:10px"><div>${esc(o.label)}</div><b>${esc(o.value)}</b><div style="color:#475569">${esc(o.state)}</div></div>`).join("")}</div></div>`).join("")}<p style="font-size:10px;color:#475569;margin:4px 0">Les flèches représentent des entrées communes aux calculs affichés : ni causalité physiologique, ni effet d'entraînement, ni vote supplémentaire.</p></div>`;
}
function raceDemandHTML(p:BetaProjection):string {
  const d=p.raceDemand;if(!d)return "";
  const colors={swim:"#38bdf8",bike:"#0369a1",run:"#0d9488",remainder:"#94a3b8"};
  return `<div data-beta-race-demand="${d.status}" style="border:1px solid #dbeafe;border-radius:8px;padding:8px;margin:6px 0;break-inside:avoid"><b>Chrono cible du profil</b>${d.target?`<p style="font-size:16px;margin:4px 0;font-weight:600">${esc(d.target)}</p>`:""}${d.parts.length&&d.totalMinutes?`<div style="display:flex;height:10px;border-radius:4px;overflow:hidden;background:#e2e8f0;margin:6px 0">${d.parts.map(r=>`<span style="width:${100*r.minutes/d.totalMinutes!}%;background:${colors[r.kind]}"></span>`).join("")}</div><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px;font-size:10px">${d.parts.map(r=>`<span><span style="display:inline-block;width:8px;height:8px;border-radius:2px;background:${colors[r.kind]}"></span> ${esc(r.label)} · <b>${esc(durationLabel(r.minutes*60))}</b></span>`).join("")}</div>`:""}${d.recordSeconds!=null&&d.totalMinutes!=null?`<div style="margin:6px 0">${([["Chrono enregistré",d.recordSeconds,"#94a3b8"],["Chrono cible",d.totalMinutes*60,"#0369a1"]] as const).map(([label,seconds,color])=>`<div style="display:flex;justify-content:space-between;font-size:10px"><span>${label}</span><b>${esc(durationLabel(seconds))}</b></div><div style="height:6px;background:#e2e8f0;border-radius:4px;margin:3px 0"><div style="height:6px;background:${color};border-radius:4px;width:${100*seconds/Math.max(d.recordSeconds!,d.totalMinutes!*60)}%"></div></div>`).join("")}<p style="font-size:10px;color:#475569;margin:2px 0">Même distance · durée, échelle commune à partir de zéro</p></div>`:""}${ul(d.lines)}</div>`;
}
function holdEvidenceHTML(p:BetaProjection):string {
  return p.holdEvidence.map(h=>`<section data-beta-hold-evidence="true" style="border:1px solid #dbeafe;border-radius:8px;padding:8px;margin:6px 0;break-inside:avoid"><b>Tenue au seuil · ${esc(SPORT_LABEL[h.sport])}</b><p style="font-size:11px">${esc(h.reference)}</p>${h.windows.map(w=>`<div style="margin:5px 0"><b>${esc(w.label)} · ${esc(holdDisplay(w))}</b>${w.status!=="non_evalue"?`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin:5px 0">${([["Borne inférieure déclarée",w.low,"≥"],["Borne supérieure déclarée",w.high,"≤"]] as const).map(([label,v,op])=>`<div style="border:1px solid #cbd5e1;padding:5px;border-radius:5px"><span style="font-size:10px">${label}</span><div style="font-weight:600">${v==null?"—":esc(op+" "+v.toLocaleString("fr-FR",{maximumFractionDigits:2})+" min")}</div></div>`).join("")}</div>`:""}<p style="font-size:10px">${esc(w.note)}${w.excluded?" · "+w.excluded+" fiche(s) écartée(s).":""}</p></div>`).join("")}${h.unattached?`<p>${h.unattached} fiche(s) non rattachable(s).</p>`:""}<p style="font-size:10px;color:#475569">${esc(HOLD_LIMIT)}</p></section>`).join("");
}
function bikeThresholdReviewHTML(p:BetaProjection):string {
  const r=p.bikeThresholdReview;if(!r)return "";
  return `<section data-beta-bike-threshold-review="true" style="break-inside:avoid;border:1px solid #cbd5e1;border-radius:8px;margin:6px 0;padding:8px"><h4 style="margin:0 0 6px;font-size:12px">Bike Day · ${r.referenceKept?"référence conservée":"P20 enregistré"}</h4><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">${bikeThresholdReviewRows(r).map((v,i)=>`<div style="border:1px ${i%2?"dashed #cbd5e1":"solid #bfdbfe"};background:${i%2?"white":"#eff6ff"};padding:5px;border-radius:5px"><span style="font-size:10px;color:#475569">${esc(v.label)}</span><br><b>${esc(v.value)}</b></div>`).join("")}</div><p style="font-size:10px;color:#475569;margin:4px 0 0">${esc(bikeThresholdReviewNote(r))}</p></section>`;
}

/** Same fixed display slots as the Compass. The values, units and status
 * come from visualSports; this is not another data projection. */
function betaHeadlineHTML(p:BetaProjection):string {
  const cards=visualSports(p).flatMap(s=>{const metric=headlineMetric(s);return metric?[{sport:s.sport,metric}]:[]});
  if(!cards.length)return "";
  return `<section data-beta-headline-metrics="true" style="break-inside:avoid;margin:7px 0;display:grid;grid-template-columns:repeat(${cards.length},minmax(0,1fr));gap:5px">${cards.map(({sport,metric:m})=>`<div data-beta-headline="${sport}" style="min-width:0;overflow-wrap:anywhere;padding:7px;border-radius:8px;border:1px solid ${m.evidence==="excluded"?"#d97706":"#bfdbfe"};background:#f8fafc"><p style="font-size:11px;color:#0369a1;margin:0;font-weight:600">${SPORT_LABEL[sport]}</p><p style="font-size:11px;color:#475569;margin:3px 0 0">${esc(m.label)}</p><b style="font-size:17px;line-height:1.2">${esc(m.value)}</b><p style="font-size:10px;color:#475569;margin:3px 0 0">${esc(m.state)}</p></div>`).join("")}</section>`;
}
/** Print-safe copy of the same first-screen mechanical profile. */
function mechanicalOverviewHTML(p:BetaProjection):string {
  return p.readings.map(({sport,reading})=>{const m=reading.gIndex.native.mechanicalProfile;if(!m)return "";
    const scale=Math.max(100,...m.ratios.flatMap(r=>[r.pct,r.referencePct??100]));
    return `<section data-beta-mechanical-profile="${sport}" style="break-inside:avoid;border:1px solid #bfdbfe;border-radius:8px;padding:8px;margin:6px 0"><div style="display:flex;justify-content:space-between;font-size:10px;color:#0369a1"><b>G-Index · signature mécanique · ${esc(SPORT_LABEL[sport])}</b><span>${esc(m.quality)}</span></div><h3 style="font-size:15px;margin:4px 0">${esc(m.label)}</h3>${m.ratios.map(r=>`<div style="margin:5px 0"><div style="display:flex;justify-content:space-between;font-size:11px"><span>${esc(r.label)}</span><b>${r.pct.toLocaleString("fr-FR",{maximumFractionDigits:1})} %</b></div><div style="position:relative;height:7px;background:#e2e8f0;border-radius:5px"><div style="height:7px;background:#0369a1;border-radius:5px;width:${barWidth(r.pct,scale)}%"></div><div style="position:absolute;height:11px;top:-2px;border-left:1px solid #475569;left:${barWidth(r.referencePct??100,scale)}%"></div></div><div style="display:flex;justify-content:space-between;font-size:9px;color:#475569"><span>${r.first.toLocaleString("fr-FR",{maximumFractionDigits:1})} / ${r.second.toLocaleString("fr-FR",{maximumFractionDigits:1})} ${esc(r.unit)}</span><span>${r.referencePct!==undefined?"Repère interne "+r.referencePct+" %":"Base 100 %"}</span></div></div>`).join("")}${m.ratios.length?'<p style="font-size:9px;color:#475569;margin:4px 0">Échelle commune en % · trait : repère interne ou base 100 %. Pas de mesure de glycolyse.</p>':""}<p style="font-size:10px;margin:5px 0 0;background:#eff6ff;padding:5px"><b>${esc(m.relevanceLabel)}</b> · ${esc(m.goalLine)}</p></section>`;
  }).join("");
}

/** Print-safe summary using the identical display rows and same-unit bars as the on-screen cards. */
function betaVisualSummaryHTML(p:BetaProjection,audience:"coach"|"athlete",includePriority=true,includeHeadlines=true,decisionLayout=false):string {
  const fmt=(v:number)=>v.toLocaleString("fr-FR",{maximumFractionDigits:2});
  const selected=p.hierarchy.find(r=>r.kind==="stable");
  return `<div data-beta-visual-summary="true">${audience==="coach"&&includePriority?`<div style="break-inside:avoid;border:1px solid #bfdbfe;background:#eff6ff;padding:8px;border-radius:8px;margin:6px 0"><b>Priorité du Brief Stable :</b> ${selected?esc(selected.rankLabel+" · "+selected.label+(selected.stableStatusLabel?" · "+selected.stableStatusLabel:"")):"aucun rang transmis"}. <span style="color:#475569">Rang non modifié par la Bêta.</span>${selected?.stableComparison?`<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;margin-top:6px;color:#0f172a"><div>Valeur Stable <b>${selected.stableComparison.value==null?"—":fmt(selected.stableComparison.value)}</b></div><div>Cible Stable <b>${selected.stableComparison.target==null?"—":fmt(selected.stableComparison.target)}</b></div></div><p style="font-size:10px;color:#475569;margin:4px 0 0">Champs reproduits, non revalidés par la Bêta ; unité non transmise séparément.</p>`:""}${selected?.review?`<p style="font-size:11px;color:#0f172a;margin:5px 0 0"><b>Lecture Bêta :</b> ${esc(REVIEW_STATES[selected.review.state])}${selected.review.stableGap?` · <strong data-beta-stable-gap="true">${esc(selected.review.stableGap.display)}</strong><br><span style="font-size:10px;color:#475569">${esc(selected.review.stableGap.note)}</span>`:""}</p>`:""}</div>`:""}${includeHeadlines?betaHeadlineHTML(p):""}${mechanicalOverviewHTML(p)}${audience==="coach"?bikeThresholdReviewHTML(p):""}${goalFitCoverageHTML(p)}${audience==="coach"&&decisionLayout?goalFitConstraintSummaryHTML(p):""}${audience==="coach"&&!decisionLayout?goalFitReferenceHTML(p):""}${visualSports(p).map(s=>{
    const metrics=s.metrics.filter(m=>m!==headlineMetric(s)&&m.label!=="G-Index · signature mécanique"&&(audience!=="coach"||!s.gIndexFlow||m.label!=="G-Index"));
    const visible=metrics.filter(m=>m.label==="G-Index"||m.value!=="—"&&m.value!=="Indéterminé");
    const absent=metrics.filter(m=>!visible.includes(m));
    if(!metrics.length&&!s.pairs.length&&!s.links.length&&!s.best20&&!s.shared?.length&&!s.gIndexFlow)return "";
    const g=p.readings.find(r=>r.sport===s.sport)?.reading.gIndex,n=g?.native;
    // A compact status map, not a numerical chart; no raw archive or extra coach data in athlete edition.
    const sourceMap=audience==="coach"&&!decisionLayout&&s.links.length?`<div style="margin:8px 0"><h4 style="font-size:11px;margin:4px 0;color:#475569">Carte des entrées du G-Index</h4><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px">${s.links.map(m=>`<div style="padding:5px;border:1px ${m.evidence==="absent"?"dashed":"solid"} ${m.evidence==="excluded"?"#d97706":m.evidence==="retained"?"#7dd3fc":"#cbd5e1"};border-radius:5px;break-inside:avoid"><div style="font-size:10px;color:#475569">${esc(m.label)}</div><b style="font-size:12px">${esc(m.value)}</b><div style="font-size:10px;color:#475569">${esc(m.state)}</div></div>`).join("")}</div><p style="font-size:10px;color:#475569;margin:4px 0">Une entrée retenue ne garantit ni une sortie native ni une interprétation physiologique.</p></div>`:"";
    const track=n?.scale&&n.value!=null&&n.envelope?(()=>{
      const min=n.scale.min,max=n.scale.max,at=(v:number)=>barWidth(v-min,max-min);
      return `<figure style="margin:7px 0;padding:8px;border:1px solid #dbeafe;border-radius:8px;break-inside:avoid"><figcaption style="font-weight:600">G-Index · sortie et enveloppe technique</figcaption><div style="position:relative;height:18px;margin:6px 2px"><div style="position:absolute;top:7px;left:0;right:0;height:5px;background:#e2e8f0;border-radius:4px"></div>${n.comparison.ranges.map((r,i)=>`<div style="position:absolute;left:${at(r.min)}%;width:${Math.max(0,at(r.max)-at(r.min))}%;height:15px;top:2px;border:1px ${i?"dotted":"dashed"} #475569;border-radius:4px"></div>`).join("")}<div style="position:absolute;top:7px;height:5px;background:#93c5fd;left:${at(n.envelope!.low)}%;width:${Math.max(0,at(n.envelope!.high)-at(n.envelope!.low))}%"></div><div style="position:absolute;top:1px;height:17px;width:3px;background:#0369a1;left:${at(n.value!)}%"></div></div><div style="display:flex;justify-content:space-between;font-size:10px;color:#475569"><span>${fmt(min)}</span> <span>Échelle héritée non validée</span> <span>${fmt(max)}</span></div><p style="font-size:10px;color:#475569;margin:4px 0 0">Sortie ${esc(g!.display)} · enveloppe ${esc(g!.envelope)}. Trait : résultat natif ; bande : enveloppe heuristique${n.comparison.ranges.length?" ; cadres : repères historiques non calibrés":""}.</p></figure>`;
    })():"";
    return `<div style="margin:8px 0 12px"><h3 style="font-size:14px;margin:4px 0">${SPORT_LABEL[s.sport]}</h3><div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">${visible.map(m=>`<div style="border:1px solid #dbeafe;border-radius:8px;padding:7px;break-inside:avoid"><div style="font-size:10px;color:#475569">${esc(m.label)}</div><b style="font-size:14px">${esc(m.value)}</b><div style="font-size:10px;color:#475569">${esc(m.state)}</div></div>`).join("")}</div>${absent.length?`<p style="font-size:10px;color:#475569">Sans valeur : ${absent.map(m=>esc(m.label)).join(" · ")}</p>`:""}${audience==="coach"?gIndexFlowHTML(s.gIndexFlow):""}${track}${best20ChartHTML(s.best20)}${audience==="coach"?sharedInputsHTML(decisionLayout?s.shared?.slice(0,1):s.shared):""}${sourceMap}${s.pairs.map(r=>{const max=Math.max(r.first,r.second);return `<figure style="margin:7px 0;padding:8px;border:1px solid #dbeafe;border-radius:8px;break-inside:avoid"><figcaption style="font-weight:600">${esc(r.label)}</figcaption>${([[r.firstLabel,r.first,"#0369a1"],[r.secondLabel,r.second,"#93c5fd"]] as const).map(([label,v,color])=>`<div style="display:flex;justify-content:space-between;font-size:10px"><span>${esc(label)}</span><b>${fmt(v)} ${esc(r.unit)}</b></div><div style="height:6px;border-radius:5px;background:#e2e8f0;margin:3px 0"><div style="height:6px;background:${color};border-radius:5px;width:${barWidth(v,max)}%"></div></div>`).join("")}<div style="display:flex;justify-content:space-between;font-size:9px;color:#475569"><span>0</span><span>${fmt(max)} ${esc(r.unit)}</span></div><p style="font-size:10px;color:#475569;margin:4px 0 0">${esc(r.detail)}${audience==="coach"&&r.coachDetail?" "+esc(r.coachDetail):""}</p></figure>`}).join("")}</div>`;
  }).join("")}${raceDemandHTML(p)}${holdEvidenceHTML(p)}${audience==="coach"&&!decisionLayout?goalFitMatrixHTML(p):""}</div>`;
}
/** Presentation-only, deliberately no ranking of the experimental observations.
 * The full edition and Brief B retain all original evidence/review lines. */
function decisionRankTableHTML(p:BetaProjection):string {
  const num=(n:number|null)=>n==null?"—":n.toLocaleString("fr-FR",{maximumFractionDigits:2});
  const ranked=p.hierarchy.filter(r=>r.kind==="stable");
  const open=p.hierarchy.filter(r=>r.kind!=="stable");
  const review=(r:BetaHierarchyRow)=>r.review?`<div style="background:#eff6ff;border-radius:6px;padding:8px;margin-top:8px"><small style="color:#475569">Lecture des preuves en Bêta</small><br><b data-beta-rank-review="${r.review.state}">${esc(REVIEW_STATES[r.review.state])}</b>${r.review.observations.slice(0,2).map(o=>`<div style="margin-top:4px;font-size:11px">${esc(o.label)} : <strong>${esc(o.value)}</strong> · ${esc(o.status)}</div>`).join("")}</div><p style="font-size:11px;margin:6px 0 0"><b>Contrôle coach :</b> ${esc(r.review.check)}</p>`:"";
  return `<div data-beta-decision-ranks="true">
  <h3 style="font-size:14px;margin:10px 0 4px">Priorités structurées du Brief Stable</h3>
  ${ranked.length?`<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));gap:8px">${ranked.map((r,i)=>`<article data-beta-priority-card="true" style="border:1px solid ${i===0?"#60a5fa":"#cbd5e1"};border-radius:10px;padding:10px;background:${i===0?"#f0f7ff":"#fff"};break-inside:avoid;min-width:0;overflow-wrap:anywhere"><div style="font-size:11px;color:#0369a1;font-weight:700">${esc(r.rankLabel)}</div><h4 style="font-size:16px;margin:3px 0;color:#0f172a">${esc(r.label)}</h4>${r.stableStatusLabel?`<p style="font-size:11px;color:#475569;margin:2px 0">Statut Stable : ${esc(r.stableStatusLabel)}</p>`:""}${r.stableComparison?`<p style="font-size:10px;color:#475569;margin:4px 0">Valeur / cible Stable · unité non transmise</p><div style="font-size:20px;font-weight:700;color:#0f172a">${num(r.stableComparison.value)} / ${num(r.stableComparison.target)}</div>`:""}${review(r)}</article>`).join("")}</div>`:`<p>${esc(p.stableNote??"Aucun rang transmis.")}</p>`}
  <h3 style="font-size:14px;margin:10px 0 4px">Hypothèses non classées</h3>
  <div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px">${open.map(r=>{const reading=r.kind==="gindex"?p.readings.find(({sport})=>(r.label==="G-Index"&&p.readings.length===1)||r.label===`G-Index · ${SPORT_LABEL[sport]}`)?.reading:null; const g=reading?.gIndex;return `<div data-beta-unranked="true" style="border:1px solid #cbd5e1;border-radius:8px;padding:7px;break-inside:avoid"><b>${esc(r.label)}</b><div style="font-size:10px;color:#475569">${esc(r.rankLabel)}</div>${g?`<strong>${esc(g.native.mechanicalProfile?g.native.mechanicalProfile.label+" · "+g.native.mechanicalProfile.quality:g.statusLabel)}</strong>${g.native.mechanicalProfile?`<p style="font-size:10px;margin:3px 0">${esc(g.native.mechanicalProfile.relevanceLabel)} · ${esc(g.native.mechanicalProfile.goalLine)}</p>`:""}${g.native.value!=null?`<div>Sortie native : ${esc(g.display)} · enveloppe ${esc(g.envelope)}</div>`:""}<p style="font-size:10px;margin:3px 0">${esc(g.native.comparison.relationLabel)} · ${esc(g.native.comparison.line)}</p>`:`<p style="font-size:10px;margin:3px 0">${esc(r.detail)}</p>`}</div>`;}).join("")}</div></div>`;
}
export type BetaCoachReportDetail="decision"|"complete";
/** Native report inserts. Stable builders pass nothing in stable mode; the three inserts use
 * the same immutable beta projection and are placed beside the corresponding native sections. */
export function betaReportSectionsHTML(p: BetaProjection, audience: "coach" | "athlete", detail:BetaCoachReportDetail="complete") {
  const part=(id:string,title:string,body:string)=>`<section id="beta-${id}" data-beta-native="${audience}" class="edition-section" style="border-top:2px solid #bfdbfe;margin:16px 0;padding-top:10px;font-size:12px;line-height:1.45;color:#0f172a">
<div style="${MARK_STYLE}">${esc(BETA_MARK)}</div><h2 style="font-size:18px;margin:12px 0 6px">${esc(title)}</h2>${body}</section>`;
  if(audience==="athlete") {
    // The main athlete story is the usual test profile and the actual preparation.
    // The experimental reading comes afterwards, with charts and one short interpretation
    // per sport; longer explanations remain available without dominating the PDF.
    const extra=(label:string,body:string)=>body.trim()?`<details data-beta-athlete-details="true" style="border:1px solid #dbeafe;border-radius:8px;padding:8px;margin:6px 0"><summary style="font-weight:600;color:#0369a1;cursor:pointer">${esc(label)}</summary><div style="margin-top:5px">${body}</div></details>`:"";
    const fit=goalFitSummary(p,"athlete");
    return {
      decision:part("profil","Ton profil — nouvelle lecture expérimentale",`
<p style="margin:0 0 8px">Ton coach teste une nouvelle lecture des mêmes tests. Elle ne modifie ni ton plan ni tes zones. Aucune nouvelle priorité n’est créée.</p>
${betaVisualSummaryHTML(p,"athlete")}
<h3 style="font-size:14px;margin:10px 0 4px">Ton objectif et tes capacités — Goal Fit</h3>${ul(fit.slice(0,2))}
${fit.length>2?extra("Comprendre les comparaisons de ton objectif",ul(fit.slice(2))):""}
${p.readings.map(({ sport, reading }) => {
  const lines=athleteInterpretation(reading);
  return `<div style="margin:8px 0;padding:9px;border:1px solid #dbeafe;border-radius:10px;break-inside:avoid">
  <h3 style="font-size:14px;margin:0 0 4px">${SPORT_LABEL[sport]} · ce que tu dois retenir</h3>
  ${lines[0]?`<p style="margin:2px 0">${esc(lines[0])}</p>`:""}${lines.length>1?extra("Pourquoi ton coach lit ces repères ainsi",ul(lines.slice(1))):""}</div>`;
}).join("")}
${extra("Détails de ton bilan et provenance",`<p>${esc(p.bilanLabel)}. ${esc(p.profileContextLabel)}.</p>${p.vo2Evidence.length?ul(p.vo2Evidence.map(e=>e.athleteLine)):""}${p.otherNativeEvidence.length?ul(p.otherNativeEvidence.map(e=>e.athleteLine)):""}`)}`),
      evidence:"",
      review:part("suivi","Ce que ton coach vérifie avec toi",`
${p.durabilityEvidence.length ? `<h3 style="font-size:14px;margin:8px 0 4px">Ce que tu gardes en fin de sortie — durabilité</h3><p>Ton coach compare les efforts documentés en début et en fin de sortie. Des conditions différentes empêchent parfois de conclure.</p>${extra("Voir les observations de durabilité",ul(durabilitySummary(p,"athlete")))}` : ""}
${p.testingDayPair ? `<h3 style="font-size:14px;margin:8px 0 4px">Deux bilans choisis — ${SPORT_LABEL[p.testingDayPair.sport]}</h3>${extra("Voir les deux bilans",ul(p.testingDayPair.athleteLines))}` : ""}
<p style="margin:8px 0 0;color:#475569;font-size:12px">Ces lectures ouvrent des pistes à confirmer : elles ne disent pas si tu es prêt pour ton objectif.</p>`),
    };
  }
  if(detail==="decision"){
    // The decision edition is the visual reading. The long proof tables remain accessible
    // on screen and in the complete scientific edition, without interrupting the printed summary.
    const appendix=(label:string,body:string)=>`<details data-beta-decision-appendix="true" style="border:1px solid #cbd5e1;border-radius:8px;padding:8px;margin:8px 0"><summary style="font-weight:600;color:#0369a1;cursor:pointer">${esc(label)}</summary><div style="margin-top:8px">${body}</div></details>`;
    const reviewRows=p.hierarchy.filter(r=>r.kind==="stable"&&r.review);
    const reviewTable=reviewRows.length?`<table style="width:100%;border-collapse:collapse"><thead><tr><th style="${TH}">Facteur du Brief</th><th style="${TH}">Contrôle de la preuve</th></tr></thead><tbody>${reviewRows.map(r=>`<tr style="break-inside:avoid"><td style="${TD}"><b>${esc(r.label)}</b></td><td style="${TD}">${esc(r.review!.check)}</td></tr>`).join("")}</tbody></table>`:"";
    return {
      decision:part("decision","Hiérarchie bêta des limiteurs",`
<p style="font-size:11px;color:#475569">${esc(p.bilanLabel)}. ${esc(p.profileContextLabel)}.</p>
${betaHeadlineHTML(p)}
${decisionRankTableHTML(p)}
<p style="font-size:11px;color:#475569">Aucun reclassement : les preuves ne permettent pas de pondérer les écarts et la pertinence relative entre indicateurs. Le G-Index n’est pas une VLamax mesurée.</p>
${betaVisualSummaryHTML(p,"coach",false,false,true)}
<p style="font-size:11px;color:#475569">${esc(ACTIONS_NOTE)} ${esc(PROFILE_CONTEXT_NOTE)}</p>
<p data-beta-detail="decision" style="font-size:11px;color:#475569">Édition décisionnelle : les preuves détaillées, les références scientifiques et les contrôles d’archives restent disponibles dans le rapport coach avec annexe scientifique et dans le Brief Bêta.</p>`),
      evidence:part("preuves","Repères et conditions d’interprétation",`
<p style="font-size:11px;color:#475569">Les preuves détaillées restent consultables ci-dessous ; le rapport coach complet les imprime intégralement.</p>
${appendix("Voir les références et la matrice Goal Fit",goalFitReferenceHTML(p)+goalFitMatrixHTML(p))}
${appendix("Voir les observations, les entrées et leur provenance",`
${p.vo2Evidence.length?ul(p.vo2Evidence.map(e=>e.label+" : "+e.detail)):""}
${p.otherNativeEvidence.length?ul(p.otherNativeEvidence.map(e=>e.label+" : "+e.detail)):""}
${p.testingDayPair?`<h3>Deux Testing Days choisis — ${SPORT_LABEL[p.testingDayPair.sport]}</h3>${ul(p.testingDayPair.coachLines)}`:""}
${p.durabilityEvidence.length?`<h3>Durabilité — observations natives distinctes</h3>${ul(durabilitySummary(p,"coach"))}`:""}
${p.readings.map(({sport,reading})=>`<h3 style="font-size:14px;margin:10px 0 4px">${SPORT_LABEL[sport]}</h3>${reading.gIndex.status==="non_applicable"?"":ul([reading.gIndex.statusLabel+": "+reading.gIndex.native.comparison.line,...reading.gIndex.native.reasons])}${observationTableHTML(reading)}`).join("")}
${visualSports(p).map(s=>sharedInputsHTML(s.shared)).join("")}`)}
<p style="font-size:11px;color:#475569">Une comparaison non évaluée n’est pas un déficit ; une limite méthodologique ne se résout pas nécessairement par un nouveau test.</p>`),
      review:part("suivi","Revue coach — vérifications avant le plan (non classées)",`
${appendix("Consulter les contrôles détaillés",reviewTable+ul(p.reviewLines.filter(line=>line.includes(" · Réserve et G-Index :"))))}
<p style="font-size:11px;color:#475569">Relire les sources, dates et protocoles et les consignes du coach. Le potentiel de progression, la phase de saison et la réponse à l’entraînement ne sont pas établis par un bilan isolé. Aucune séance ni dose prescrite.</p>`),
    };
  }
  return {
    decision:part("decision","Hiérarchie bêta des limiteurs",`
<p style="margin:0 0 8px">${esc(p.bilanLabel)}. ${esc(ACTIONS_NOTE)}</p>
<p style="margin:0 0 8px">${esc(p.profileContextLabel)}. ${esc(PROFILE_CONTEXT_NOTE)}</p>
${betaVisualSummaryHTML(p,"coach")}
<p style="margin:0 0 6px;color:#475569;font-size:12px">${esc(p.rerankNote)}</p>
<table style="width:100%;border-collapse:collapse"><thead><tr><th style="${TH}">Rang</th><th style="${TH}">Limiteur ou piste</th><th style="${TH}">Lecture</th></tr></thead><tbody>
${p.hierarchy.map((r) => `<tr><td style="${TD};white-space:nowrap;font-weight:600">${esc(r.rankLabel)}</td><td style="${TD};font-weight:600">${esc(r.label)}</td><td style="${TD}">${r.review?`<div data-beta-rank-review="${r.review.state}" style="margin-bottom:5px;font-weight:600">${esc(limiterReviewLine(r.review))}</div>`:""}${esc(r.detail)}</td></tr>`).join("")}
</tbody></table>
${p.stableNote ? `<p style="margin:6px 0 0;color:#475569;font-size:12px">${esc(p.stableNote)}</p>` : ""}`),
    evidence:part("preuves","Repères et conditions d’interprétation",`
${p.vo2Evidence.length ? `<h3 style="font-size:14px;margin:14px 0 4px">VO₂max : provenance du bilan</h3>${ul(p.vo2Evidence.map(e=>e.label+" : "+e.detail))}` : ""}
${p.otherNativeEvidence.length ? `<h3 style="font-size:14px;margin:14px 0 4px">Autres repères du dossier</h3>${ul(p.otherNativeEvidence.map(e=>e.label+" : "+e.detail))}` : ""}
${p.testingDayPair ? `<h3 style="font-size:14px;margin:14px 0 4px">Deux Testing Days choisis — ${SPORT_LABEL[p.testingDayPair.sport]}</h3>${ul(p.testingDayPair.coachLines)}` : ""}
${p.durabilityEvidence.length ? `<h3 style="font-size:14px;margin:14px 0 4px">Durabilité — observations natives distinctes</h3>${ul(durabilitySummary(p,"coach"))}` : ""}
<h3 style="font-size:14px;margin:14px 0 4px">Goal Fit — adéquation par indicateur</h3>${ul(goalFitSummary(p,"coach"))}
${p.readings.map(({ sport, reading }) => `<div style="margin-top:14px">
<h3 style="font-size:14px;margin:0 0 4px">${SPORT_LABEL[sport]} — G-Index : ${esc(reading.gIndex.native.value == null ? reading.gIndex.statusLabel.toLowerCase() : `${reading.gIndex.display} · ${reading.gIndex.statusLabel.toLowerCase()}`)}</h3>
<div data-beta-gindex="${sport}">${ul(gIndexLines(reading))}</div>
${observationTableHTML(reading)}${ul(coachInterpretation(reading))}</div>`).join("")}
<p style="margin:12px 0 0;color:#475569;font-size:11px">${BETA_SOURCES.map((s) => `${esc(s.label)} (PMID ${s.pmid})`).join(" · ")}</p>`),
    review:part("suivi","Revue coach — vérifications avant le plan (non classées)",ul(p.reviewLines)),
  };
}

/** Composite legacy renderer for consumers without native report slots; live editions use the slots. */
export function betaReportChapterHTML(p:BetaProjection,audience:"coach"|"athlete"):string {
  const {decision,evidence,review}=betaReportSectionsHTML(p,audience);
  return `<section data-beta-chapter="${audience}" style="break-before:page;page-break-before:always;font-family:system-ui,-apple-system,sans-serif;color:#0f172a;font-size:13px;line-height:1.5;max-width:820px;margin:24px auto;padding:0 16px">${decision}${evidence}${review}</section>`;
}

/** Ajoute le chapitre bêta à la fin d'un rapport déjà construit, sans toucher à son contenu. */
export function withBetaChapter(html: string, p: BetaProjection, audience: "coach" | "athlete"): string {
  const chapter = betaReportChapterHTML(p, audience);
  const i = html.toLowerCase().lastIndexOf("</body>");
  return i < 0 ? html + chapter : html.slice(0, i) + chapter + html.slice(i);
}
