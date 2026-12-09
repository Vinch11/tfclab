import { validateSessionCataloguePlan } from "@/lib/plan/sessionCatalogueValidation";
import { enrichWithAbsoluteValues, type SportKind } from "@/lib/plan/renderIntensities";
import type { TargetTable } from "@/lib/plan/targetTable";
import { openPrintableHTML } from "@/lib/openPrintableHTML";
import { weeklyTimeBreakdown, formatScheduledMinutes } from "@/lib/plan/weeklyTimeBreakdown";
/**
 * AIPlanPDFExport — Generates a printable HTML view of the AI plan for PDF export
 */

import type { ParsedPlan } from "@/lib/aiPlanParser";
import type { AdaptationProjection } from "@/hooks/useAITrainingPlan";
import { getTrailSessionAlternatives } from "@/lib/trailSessionAlternatives";
import { getFicheForSession, maybeDowngradeBikeSession, type EnrichedSessionFiche } from "@/lib/aiPlanWorkoutEnricher";
import type { WbalAthleteRefs } from "@/lib/wbalLibraryRecalc";
import { formatFicheText } from "@/lib/ficheTextFormatter";
import { deriveRaceTargets, mapObjectiveToSport } from "@/lib/deriveRaceTargets";
import { parseSessionTitle } from "@/lib/parseSessionTitle";
import { sanitizeWhenField } from "@/lib/plan/sanitizeWhenField";
import { buildPhaseLabelMap, displayPhase } from "@/lib/plan/phaseDisplayLabel";
import { applyBevelPrintTheme } from "@/lib/print/bevelPrintTheme";
import { normalizeGoal } from "@/lib/workoutCatalogBuilder";
import { renderPlanTimelineHTML } from "@/lib/plan/timeline/planTimeline";
import {cleanPlanText} from '@/lib/plan/planText';
import { editionCover } from "@/lib/reportKit/editions";
import editionCSS from "@/lib/reportKit/editions.css?raw";


const SPORT_TAG_TOKENS = new Set([
  "BIKE", "VÉLO", "VELO", "RUN", "CAP", "COURSE", "SWIM", "NAT", "NATATION",
  "TRAIL", "BRICK", "TRI", "STRENGTH", "FORCE", "REST",
]);
const LORANG_COLORS: Record<string, string> = {
  A: "#D0433A", B: "#D4711C", C: "#5555E0", D: "#1F9D6B",
};
function renderTitleForPDF(rawTitle: string, fiche?: EnrichedSessionFiche | null): string {
  const parsed = parseSessionTitle(rawTitle);
  const badges: string[] = [];
  if (parsed.lorangCategory) {
    const c = LORANG_COLORS[parsed.lorangCategory] ?? "#6E6B78";
    badges.push(`<span style="display:inline-block;padding:1px 6px;border-radius:4px;background:${c};color:#fff;font-size:9px;font-weight:700;margin-right:4px;">${parsed.lorangCategory}</span>`);
  }
  for (const tag of parsed.tags) {
    if (tag === parsed.lorangCategory) continue;
    if (tag === parsed.catalogId) continue;
    if (SPORT_TAG_TOKENS.has(tag.toUpperCase())) continue;
    badges.push(`<span style="display:inline-block;padding:1px 6px;border-radius:4px;background:#E7E4DC;color:#2B2933;font-size:9px;font-weight:600;margin-right:4px;">${tag}</span>`);
  }
  let clean = parsed.cleanTitle.trim();
  const looksLikeId = clean.length >= 4 && !/\s/.test(clean) && /^[A-Z0-9_]+$/.test(clean);
  if (looksLikeId && fiche?.objectif) clean = fiche.objectif;
  clean = clean.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return `${badges.join("")}<span>${clean}</span>`;
}


const REFERENCE_VOLUMES_PDF: Record<string, Partial<Record<string, [number, number]>>> = {
  "5K":       { finish: [3, 5],  perf: [5, 7],  sub: [6, 9],   elite: [8, 12],  world_class: [10, 14] },
  "10K":      { finish: [3, 5],  perf: [5, 7],  sub: [7, 10],  elite: [9, 13],  world_class: [11, 15] },
  "Semi":     { finish: [4, 6],  perf: [6, 8],  sub: [8, 11],  elite: [10, 14], world_class: [12, 16] },
  "Marathon": { finish: [5, 7],  perf: [7, 9],  sub: [9, 12],  elite: [11, 15], world_class: [13, 17] },
};
const REFERENCE_STANDARDS_PDF: Record<string, Record<string, string>> = {
  "5K":       { finish: "28-35", perf: "22-26", sub: "18-21", elite: "16-18", world_class: "sub15" },
  "10K":      { finish: "55-1h10", perf: "45-52", sub: "38-44", elite: "33-37", world_class: "sub31" },
  "Semi":     { finish: "2h00-2h30", perf: "1h35-1h55", sub: "1h20-1h35", elite: "1h12-1h20", world_class: "sub1h08" },
  "Marathon": { finish: "4h30-5h00", perf: "3h30-4h15", sub: "3h00-3h30", elite: "2h45-3h00", world_class: "sub2h35" },
};

function normObjPdf(o: string): string | null {
  const s = (o || "").trim().toLowerCase();
  if (/^5\s*k/.test(s)) return "5K";
  if (/^10\s*k/.test(s)) return "10K";
  if (/semi|half/.test(s)) return "Semi";
  if (/marathon/.test(s) && !/semi/.test(s)) return "Marathon";
  return null;
}
function normAmbPdf(a: string): string {
  const s = (a || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  if (s.includes("world") || s.includes("mond")) return "world_class";
  if (s.includes("elite") || s.includes("pro") || s.includes("qualif")) return "elite";
  if (s.includes("compet") || s.includes("sub")) return "sub";
  if (s.includes("age") || s.includes("perf") || s.includes("confirm")) return "perf";
  return "finish";
}
/** Libellé humain (jamais l'enum brut) pour l'affichage PDF. */
const AMB_KEY_LABELS: Record<string, string> = {
  finish: "Découverte",
  perf: "Confirmé",
  sub: "Compétiteur",
  elite: "Qualifiable",
  world_class: "Elite",
};
function fmtSecPace(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, "0")}/km`;
}
function fmtSecTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${m}min`;
}

function buildGapAmbitionHTML(ctx?: PDFGapContext): string {
  if (!ctx || (!ctx.vmaKmh && !ctx.thresholdPaceSecPerKm)) return "";
  const objKey = normObjPdf(ctx.objective || "");
  // Structure appliquée = ambition EFFECTIVE (après déclassement niveau d'entraînement).
  const ambSource = ctx.ambitionEffective || ctx.ambition || "";
  const ambKey = normAmbPdf(ambSource);
  const ambLabel = AMB_KEY_LABELS[ambKey] ?? ambKey;
  if (!objKey) return "";
  const derived = deriveRaceTargets({
    vmaKmh: ctx.vmaKmh ?? null,
    thresholdPaceSecPerKm: ctx.thresholdPaceSecPerKm ?? null,
    objective: ctx.objective || "",
    ambition: ambSource,
    weeklyHours: ctx.weeklyHours ?? null,
    sport: mapObjectiveToSport(ctx.objective || ""),
  });
  const stdTime = REFERENCE_STANDARDS_PDF[objKey]?.[ambKey] ?? "—";
  const volRange = REFERENCE_VOLUMES_PDF[objKey]?.[ambKey] ?? null;
  const volReqStr = volRange ? `${volRange[0]}-${volRange[1]}h/sem` : "—";
  const volMid = volRange ? (volRange[0] + volRange[1]) / 2 : null;
  const gapVol = (volMid && ctx.weeklyHours) ? ((ctx.weeklyHours - volMid) / volMid) * 100 : null;

  const paceAct = derived.racePaceSecPerKm ? fmtSecPace(derived.racePaceSecPerKm) : "—";
  const timeAct = derived.raceTimeSec ? fmtSecTime(derived.raceTimeSec) : "—";
  const vmaAct = ctx.vmaKmh ? ctx.vmaKmh.toFixed(1) : "—";
  const vmaReq = derived.vmaRequiredForLiterature ? derived.vmaRequiredForLiterature.toFixed(1) : "—";
  const gapBadge = (pct: number | null) => {
    if (pct == null) return `<span style="color:#888;">—</span>`;
    const sign = pct >= 0 ? "+" : "";
    const color = Math.abs(pct) > 8 ? "#D0433A" : Math.abs(pct) > 3 ? "#ef6c00" : "#1F9D6B";
    return `<span style="color:${color};font-weight:600;">${sign}${pct.toFixed(1)}%</span>`;
  };
  const gapVma = derived.vmaRequiredForLiterature && ctx.vmaKmh
    ? ((derived.vmaRequiredForLiterature - ctx.vmaKmh) / ctx.vmaKmh) * 100
    : null;

  return `
  <div style="background:#FBEEDF;padding:12px 14px;border-radius:6px;font-size:12px;color:#333;margin-bottom:20px;border-left:3px solid #D4711C;">
    <strong>⚠️ Gap Ambition — Physiologie actuelle vs standard "${ambLabel}"</strong>
    <table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:11px;">
      <thead>
        <tr style="background:#F3D2AE;">
          <th style="padding:4px 6px;text-align:left;">Métrique</th>
          <th style="padding:4px 6px;text-align:left;">Actuel (snapshot)</th>
          <th style="padding:4px 6px;text-align:left;">Requis (${ambLabel})</th>
          <th style="padding:4px 6px;text-align:left;">Gap</th>
        </tr>
      </thead>
      <tbody>
        <tr><td style="padding:4px 6px;">VMA (km/h)</td><td style="padding:4px 6px;">${vmaAct}</td><td style="padding:4px 6px;">${vmaReq}</td><td style="padding:4px 6px;">${gapBadge(gapVma)}</td></tr>
        <tr><td style="padding:4px 6px;">Allure course soutenable</td><td style="padding:4px 6px;">${paceAct}</td><td style="padding:4px 6px;">${stdTime}</td><td style="padding:4px 6px;">${gapBadge(derived.divergencePct)}</td></tr>
        <tr><td style="padding:4px 6px;">Temps projeté</td><td style="padding:4px 6px;">${timeAct}</td><td style="padding:4px 6px;">${stdTime}</td><td style="padding:4px 6px;">${gapBadge(derived.divergencePct)}</td></tr>
        <tr><td style="padding:4px 6px;">Volume hebdo</td><td style="padding:4px 6px;">${ctx.weeklyHours ? ctx.weeklyHours + "h" : "—"}</td><td style="padding:4px 6px;">${volReqStr}</td><td style="padding:4px 6px;">${gapBadge(gapVol)}</td></tr>
      </tbody>
    </table>
    <p style="margin:8px 0 0 0;font-size:10.5px;color:#8A5A08;line-height:1.5;">
      <strong>Structure ${ambLabel}</strong> appliquée (${derived.qualitesParSemaine} qualité(s)/sem, complexité "${derived.complexiteSeances}"). Objectif du plan : <strong>${timeAct}</strong> (physiologie actuelle).
    </p>
  </div>`;
}



function getSportEmoji(sport: string): string {
  const s = sport.toLowerCase();
  if (s.includes("natation") || s.includes("swim")) return "🏊";
  if (s.includes("vélo") || s.includes("velo") || s.includes("bike")) return "🚴";
  if (s.includes("cap") || s.includes("course") || s.includes("run")) return "🏃";
  if (s.includes("repos") || s.includes("rest")) return "💤";
  if (s.includes("muscu") || s.includes("force")) return "💪";
  if (s.includes("brick")) return "🔗";
  return "🏋️";
}

function computeWeekStartDate(startDate: Date, weekNumber: number): Date {
  const start = new Date(startDate);
  const dayOfWeek = start.getDay();
  const diff = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  start.setDate(start.getDate() + diff);
  start.setDate(start.getDate() + (weekNumber - 1) * 7);
  return start;
}

function formatSessionDate(weekStart: Date, dayIndex: number): string {
  if (dayIndex < 0) return "";
  const d = new Date(weekStart);
  d.setDate(d.getDate() + dayIndex);
  return d.toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" });
}

function formatWeekRange(weekStart: Date): string {
  const end = new Date(weekStart);
  end.setDate(end.getDate() + 6);
  const opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short" };
  return `${weekStart.toLocaleDateString("fr-FR", opts)} → ${end.toLocaleDateString("fr-FR", opts)}`;
}

function escapeHTML(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/**
 * Filtre les variantes affichées à celle(s) correspondant à l'objectif réel
 * du plan — retour coach ("mise en page pas lisible, document pas premium") :
 * la fiche complète affichait systématiquement les variantes de TOUS les
 * objectifs (ironman, half, marathon, semi...) même sur un plan 10K, pur
 * bruit qui gonfle chaque séance sans rien apporter à CET athlète. Ne garde
 * que la variante du goal normalisé le plus prioritaire qui matche
 * réellement (même logique que `normalizeGoal`/catalogue) ; si aucune ne
 * matche, n'affiche rien plutôt que tout (le bloc "Variantes" est une
 * référence complémentaire, jamais un contenu obligatoire).
 */
function filterVariantsForObjective(
  variants: { goal: string; text: string }[],
  objective?: string | null,
): { goal: string; text: string }[] {
  if (!objective || variants.length === 0) return variants;
  const goals = normalizeGoal(objective);
  if (goals.length === 0) return variants;
  for (const goal of goals) {
    const match = variants.filter((v) => v.goal.toLowerCase() === goal);
    if (match.length > 0) return match;
  }
  return [];
}

function renderFicheHTML(f: EnrichedSessionFiche, planTotalWeeks: number = 999, objective?: string | null): string {
  const structure = f.structure
    .map((s) => {
      const body = formatFicheText(s.text);
      const isBlock = /^<(ol|ul|p)\b/.test(body);
      const zones = s.zones.length
        ? ` <span style="color:#888;">[${s.zones.join(", ")}]</span>`
        : "";
      const header = `<strong>${escapeHTML(s.part)}</strong>${zones}`;
      return isBlock
        ? `<div style="margin-top:5px;"><div style="margin-bottom:2px;">${header}</div><div style="padding-left:6px;border-left:2px solid #e3e8ef;">${body}</div></div>`
        : `<div style="margin-top:3px;">${header} — ${body}</div>`;
    })
    .join("");

  const relevantVariants = filterVariantsForObjective(f.variants, objective);
  const variants = relevantVariants.length
    ? `<div style="margin-top:4px;"><strong style="color:#5555E0;">🎯 Variante :</strong><ul style="margin:2px 0 0 16px;padding:0;">${relevantVariants
        .map((v) => `<li><strong>${escapeHTML(v.goal)}</strong> — ${escapeHTML(v.text)}</li>`)
        .join("")}</ul></div>`
    : "";

  const wbal = f.wbalSummary
    ? `<div style="margin-top:3px;"><strong>⚙️ W'bal :</strong> <span style="color:#555;">${escapeHTML(
        f.wbalSummary
      )}</span></div>`
    : "";

  const tlim3030 = f.tlim3030Summary
    ? `<div style="margin-top:3px;"><strong>🎯 Calibrage Tlim@vVO2max :</strong> <span style="color:#555;">${escapeHTML(
        f.tlim3030Summary
      )}</span></div>`
    : "";

  const dplus = f.dPlusTargetM
    ? `<div style="margin-top:3px;"><strong>⛰ D+ cible :</strong> ${
        typeof f.dPlusTargetM === "number"
          ? `${f.dPlusTargetM} m`
          : `${f.dPlusTargetM.min}-${f.dPlusTargetM.max} m`
      }</div>`
    : "";

  const sanitizedWhen = sanitizeWhenField(f.when, planTotalWeeks);
  const whenAvoid =
    sanitizedWhen || f.avoid
      ? `<div style="margin-top:3px;display:grid;grid-template-columns:1fr 1fr;gap:6px;">
          ${sanitizedWhen ? `<div><strong style="color:#1F9D6B;">✓ Quand :</strong> ${escapeHTML(sanitizedWhen)}</div>` : ""}
          ${f.avoid ? `<div><strong style="color:#D0433A;">⚠ Éviter :</strong> ${escapeHTML(f.avoid)}</div>` : ""}
        </div>`
      : "";


  const notes = f.notes
    ? `<div style="margin-top:3px;font-style:italic;color:#555;border-left:2px solid #5555E0;padding-left:6px;">💡 ${escapeHTML(
        f.notes
      )}</div>`
    : "";

  const tags = f.tags.length
    ? `<div style="margin-top:4px;">${f.tags
        .map(
          (t) =>
            `<span style="display:inline-block;background:#F2F0E9;color:#555;font-size:9px;padding:1px 5px;border-radius:3px;margin-right:3px;">#${escapeHTML(
              t
            )}</span>`
        )
        .join("")}</div>`
    : "";

  return `<div style="margin-top:6px;padding:6px 8px;border-top:1px dashed #ccc;background:#FAF9F5;border-radius:4px;font-size:10.5px;color:#333;line-height:1.4;">
    <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
      <strong style="color:#5555E0;text-transform:uppercase;font-size:9.5px;letter-spacing:0.4px;">Fiche complète bibliothèque</strong>
      <span style="font-size:9px;color:#777;">
        Cat ${escapeHTML(f.cat)} · ${escapeHTML(f.necessite)} · ${f.durationMin[0]}-${f.durationMin[1]} min ·
        <code style="background:#F2F0E9;padding:1px 4px;border-radius:3px;">${escapeHTML(f.id)}</code>
      </span>
    </div>
    <div style="font-style:italic;color:#444;margin-bottom:3px;">🎯 ${escapeHTML(f.objectif)}</div>
    ${structure}
    ${wbal}
    ${tlim3030}
    ${variants}
    ${dplus}
    ${whenAvoid}
    ${notes}
    ${tags}
  </div>`;
}

function getSportBadgeStyle(sport: string): { bg: string; color: string; border: string } {
  const s = sport.toLowerCase();
  if (s.includes("repos") || s.includes("rest")) return { bg: "#F2F0E9", color: "#6E6B78", border: "#E7E4DC" };
  if (s.includes("natation") || s.includes("swim")) return { bg: "#EDEDFC", color: "#3C3CB8", border: "#bfdbfe" };
  if (s.includes("vélo") || s.includes("velo") || s.includes("bike")) return { bg: "#EDEDFC", color: "#3C3CB8", border: "#B9B9F2" };
  if (s.includes("brick")) return { bg: "#EFE9FA", color: "#5A3E93", border: "#c4b5fd" };
  if (s.includes("muscu") || s.includes("force")) return { bg: "#fce7f3", color: "#9d174d", border: "#f9a8d4" };
  if (s.includes("cap") || s.includes("course") || s.includes("run")) return { bg: "#E4F5EE", color: "#157A52", border: "#A8E3CB" };
  return { bg: "#F2F0E9", color: "#2B2933", border: "#DAD6CC" };
}

function getSportBadge(sport: string): string {
  const style = getSportBadgeStyle(sport);
  return `<span style="display:inline-block;padding:2px 8px;border-radius:4px;font-size:10px;font-weight:600;background:${style.bg};color:${style.color};border:1px solid ${style.border};white-space:nowrap;">${getSportEmoji(sport)} ${sport}</span>`;
}

export type PlanPDFOrientation = "landscape" | "portrait";
export type PlanPDFDetailLevel = "full" | "compact";

export interface PlanExportCompleteness {
  complete: boolean;
  expectedWeeks: number;
  actualWeeks: number;
  missingWeekNumbers: number[];
}

/**
 * Vérifie que l'export contient réellement toutes les semaines du plan —
 * consigne coach explicite : "si le plan enregistré est incomplet, le
 * signaler clairement au lieu de prétendre que l'export est complet."
 * Fonction pure (testable isolément) : ne dépend d'aucun rendu HTML/navigateur.
 */
export function computePlanExportCompleteness(plan: ParsedPlan): PlanExportCompleteness {
  const expectedWeeks = plan.totalWeeks > 0 ? plan.totalWeeks : plan.weeks.length;
  const presentNumbers = new Set(plan.weeks.map((w) => w.weekNumber));
  const missingWeekNumbers: number[] = [];
  for (let n = 1; n <= expectedWeeks; n++) {
    if (!presentNumbers.has(n)) missingWeekNumbers.push(n);
  }
  return {
    complete: missingWeekNumbers.length === 0,
    expectedWeeks,
    actualWeeks: plan.weeks.length,
    missingWeekNumbers,
  };
}

function buildIncompletePlanWarningHTML(completeness: PlanExportCompleteness): string {
  if (completeness.complete) return "";
  const missingStr = completeness.missingWeekNumbers.length <= 12
    ? completeness.missingWeekNumbers.map((n) => `S${n}`).join(", ")
    : `${completeness.missingWeekNumbers.length} semaines (dont S${completeness.missingWeekNumbers[0]}…S${completeness.missingWeekNumbers[completeness.missingWeekNumbers.length - 1]})`;
  // Volontairement SANS classe "no-print" : doit rester visible à l'écran
  // ET dans le PDF imprimé — c'est justement le cas où il ne faut jamais
  // laisser croire que l'export est complet.
  return `
  <div style="background:#FDECEA;border:2px solid #D0433A;padding:12px 16px;border-radius:8px;margin-bottom:20px;font-size:13px;color:#7a1f1f;font-weight:600;">
    ⚠️ PLAN INCOMPLET — ${completeness.actualWeeks}/${completeness.expectedWeeks} semaines présentes dans ce document. Semaine(s) manquante(s) : ${missingStr}. Ne pas considérer cet export comme le plan complet — vérifier/régénérer avant utilisation.
  </div>`;
}

export interface PDFGapContext {
  ambition?: string | null;
  /** Ambition effective (après déclassement niveau d'entraînement). Utilisée pour la structure. */
  ambitionEffective?: string | null;
  objective?: string | null;
  weeklyHours?: number | null;
  vmaKmh?: number | null;
  thresholdPaceSecPerKm?: number | null;
  /** CP/W' athlète (Skiba 2012) — recalcul du repos sur les fiches avec wbalProfile. */
  wbalRefs?: WbalAthleteRefs | null;
  /** Cibles de l'athlète (même table que l'écran) : watts, allures et puissance de course dans chaque séance. */
  targetTable?: TargetTable | null;
}

/**
 * Page de garde du plan imprimé, dans le style des rapports (photo, titre, repères).
 * Optionnelle : sans elle, le PDF garde son en-tête simple.
 */
export interface PlanPDFCover {
  /** Nom de l'athlète, au-dessus du titre. */
  name: string;
  title: string;
  intro: string;
  /** Repères affichés en bas de page (libellé, valeur) ; les valeurs vides sont omises. */
  meta: [string, string][];
  sport?: "bike" | "run" | "swim";
  logo?: string | null;
  /** Planification en un coup d'œil (HTML prêt à imprimer), à la place de la ligne du temps. */
  overviewHTML?: string;
}

export function planCoverHTML(cover: PlanPDFCover): string {
  return `<div class="edition plan-cover">${editionCover({ label: "Plan d'entraînement", folio: "athlete", name: cover.name, title: cover.title, intro: cover.intro, meta: cover.meta, sport: cover.sport, logo: cover.logo ?? null })}</div>`;
}

export function exportAIPlanToPDF(
  plan: ParsedPlan,
  athleteName?: string,
  startDate?: Date,
  // Retained for positional compatibility; model projections are coach-view only.
  _adaptationProjections?: AdaptationProjection[],
  orientation: PlanPDFOrientation = "landscape",
  detailLevel: PlanPDFDetailLevel = "full",
  gapContext?: PDFGapContext,
  cover?: PlanPDFCover,
) {
  const html = buildPlanHTML(plan, athleteName, startDate, orientation, detailLevel, gapContext, cover);
  openPrintableHTML(html, { filenameHint: plan.title ?? "Plan d'entraînement", includeInstructions: false });
}

export function buildPlanHTML(
  plan: ParsedPlan,
  athleteName?: string,
  startDate?: Date,
  orientation: PlanPDFOrientation = "landscape",
  detailLevel: PlanPDFDetailLevel = "full",
  gapContext?: PDFGapContext,
  cover?: PlanPDFCover,
): string {
  // Clean a display copy: exports never rewrite the stored plan.
  // Watts / allures de l'athlète comme à l'écran (copie d'affichage uniquement).
  const table = gapContext?.targetTable ?? null;
  const personal = (text: string, sport: string) => table ? enrichWithAbsoluteValues(text, table, sport as SportKind) : text;
  plan={...plan,weeks:plan.weeks.map(w=>({...w,theme:cleanPlanText(w.theme),sessions:w.sessions.map(s=>({...s,title:personal(cleanPlanText(s.title),s.sport),details:personal(cleanPlanText(s.details),s.sport)}))}))};
  const hasDate = !!startDate;
  const isPortrait = orientation === "portrait";
  const isCompact = detailLevel === "compact";

  // Libellés de phase orientés limiteur (couche affichage uniquement)
  const phaseLabelMap = buildPhaseLabelMap(plan.phases, plan.strategicRecap?.limiters);

  const completeness = computePlanExportCompleteness(plan);
  const incompleteWarningHTML = buildIncompletePlanWarningHTML(completeness);

  // Une seule prescription par séance : la fiche bibliothèque passe en annexe (une fois par fiche).
  const annexFiches = new Map<string, EnrichedSessionFiche>();
  const weekRows = plan.weeks.map((week, weekIdx) => {
    const weekStart = hasDate ? computeWeekStartDate(startDate!, week.weekNumber) : null;

    const sessionRows = week.sessions.map((rawS, sessionIdx) => {
      const s = rawS;
      // Print the dose actually saved for this occurrence, including sessions
      // whose prose only describes technique. Never borrow a catalogue duration.
      const durationHtml = !s.isRest && typeof s.durationMin === 'number' && Number.isFinite(s.durationMin) && s.durationMin > 0
        ? `<span class="session-duration" style="font-size:11px;white-space:nowrap;">Durée prévue : ${formatScheduledMinutes(s.durationMin)}</span>`
        : '';

      const dateStr = weekStart && s.dayIndex >= 0 ? formatSessionDate(weekStart, s.dayIndex) : "";
      const trailAlts = s.isRest
        ? []
        : getTrailSessionAlternatives({ sport: s.sport, title: s.title, details: s.details, objective: gapContext?.objective });
      const altsHtml = !isCompact && trailAlts.length > 0
        ? `<div style="font-size:10px;color:#555;">
            <strong style="color:#5555E0;">Alternatives terrain :</strong>
            ${trailAlts.map(a => `<div style="margin-top:2px;"><span>${a.icon}</span> <strong>${a.label}</strong> — <span style="color:#777;">${a.hint}</span></div>`).join("")}
          </div>`
        : "";
      const fiche = (isCompact || s.isRest) ? null : getFicheForSession(s, gapContext?.objective, gapContext?.wbalRefs);

      const catalogueIssues = validateSessionCataloguePlan({ weeklyQuotas: plan.weeklyQuotas, weeks: [{ weekNumber: week.weekNumber, phase: week.phase, sessions: [s] }] });
      void catalogueIssues; // diagnostics de correspondance : vue coach uniquement, jamais dans le document athlète
      // The athlete document must never add catalogue examples or another prescription.
      const ficheRef = '';
      if (isPortrait) {
        // Stacked card layout — clearer in A4 portrait
        const header = `
          <div style="display:flex;align-items:center;flex-wrap:wrap;gap:8px;padding:6px 10px;background:#F2F0E9;border-bottom:1px solid #DAD6CC;">
            <strong style="color:#14131A;font-size:12px;min-width:90px;">${s.dayName}</strong>
            ${dateStr ? `<span style="font-size:10.5px;color:#6E6B78;">${dateStr}</span>` : ""}
            ${getSportBadge(s.sport)}
            ${durationHtml}
            <span style="font-weight:600;color:#14131A;font-size:12px;flex:1;">${renderTitleForPDF(s.title, fiche)}</span>
          </div>`;
        const body = `<div style="padding:8px 12px;font-size:11px;color:#2B2933;line-height:1.5;white-space:pre-wrap;${s.isRest ? 'color:#97949F;' : ''}">${formatFicheText(s.details || "")}</div>`;
        const ficheBlock = fiche
          ? `<div style="border-top:1px dashed #DAD6CC;background:#FAF9F5;padding:4px 10px;">${ficheRef}</div>`
          : "";
        const altsBlock = altsHtml
          ? `<div style="border-top:1px dashed #DAD6CC;background:#fff;padding:6px 10px;">${altsHtml}</div>`
          : "";
        return `
          <div class="session-card" style="border:1px solid #DAD6CC;border-radius:6px;margin-bottom:8px;overflow:hidden;background:#fff;">
            ${header}${body}${ficheBlock}${altsBlock}
          </div>`;
      }

      const totalCols = (hasDate ? 1 : 0) + 4;
      const ficheRow = fiche
        ? `<tr class="fiche-row"><td colspan="${totalCols}" style="padding:4px 10px;border:1px solid #ddd;background:#FAF9F5;">${ficheRef}</td></tr>`
        : "";
      const altsRow = altsHtml
        ? `<tr class="alts-row"><td colspan="${totalCols}" style="padding:6px 10px;border:1px solid #ddd;background:#fff;">${altsHtml}</td></tr>`
        : "";
      
      // Alternating row colors + stronger separator between days
      const rowBg = sessionIdx % 2 === 0 ? "#ffffff" : "#FAF9F5";
      const daySeparator = sessionIdx > 0 ? "border-top:2px solid #E7E4DC;" : "";
      
      return `
      <tr class="session-row" style="background:${rowBg};${daySeparator}${s.isRest ? 'color:#97949F;' : ''}">
        ${hasDate ? `<td style="padding:6px 10px;border:1px solid #DAD6CC;white-space:nowrap;font-size:11px;color:#5C5966;vertical-align:top;font-weight:500;">${dateStr}</td>` : ""}
        <td style="padding:6px 10px;border:1px solid #DAD6CC;white-space:nowrap;vertical-align:top;font-weight:600;color:#2B2933;">${s.dayName}</td>
        <td style="padding:6px 10px;border:1px solid #DAD6CC;vertical-align:top;">${getSportBadge(s.sport)}</td>
        <td style="padding:6px 10px;border:1px solid #DAD6CC;font-weight:600;vertical-align:top;color:#14131A;">${renderTitleForPDF(s.title, fiche)}</td>
        <td style="padding:6px 10px;border:1px solid #DAD6CC;font-size:11px;vertical-align:top;word-wrap:break-word;color:#5C5966;line-height:1.5;white-space:pre-wrap;">${durationHtml ? `${durationHtml}<br>` : ''}${formatFicheText(s.details || "")}</td>
      </tr>
      ${ficheRow}
      ${altsRow}
    `;
    }).join("");

    const weekRangeStr = weekStart ? ` <span style="font-weight:normal;font-size:10px;color:#5555E0;margin-left:6px;">(${formatWeekRange(weekStart)})</span>` : "";
    // Add a visual separator stripe between weeks
    const weekSeparator = weekIdx > 0 ? "margin-top:32px;padding-top:16px;border-top:3px double #DAD6CC;" : "";

    const sessionsBlock = isPortrait
      ? `<div class="sessions-stack">${sessionRows}</div>`
      : `
        <table style="width:100%;border-collapse:collapse;font-size:12px;table-layout:fixed;border:1px solid #DAD6CC;">
          <colgroup>
            ${hasDate ? `<col style="width:8%;">` : ""}
            <col style="width:6%;">
            <col style="width:11%;">
            <col style="width:19%;">
            <col style="width:${hasDate ? "56%" : "64%"};">
          </colgroup>
          <thead>
            <tr style="background:#F2F0E9;">
              ${hasDate ? `<th style="padding:6px 10px;border:1px solid #DAD6CC;text-align:left;font-size:11px;font-weight:700;color:#2B2933;letter-spacing:0.3px;">Date</th>` : ""}
              <th style="padding:6px 10px;border:1px solid #DAD6CC;text-align:left;font-size:11px;font-weight:700;color:#2B2933;letter-spacing:0.3px;">Jour</th>
              <th style="padding:6px 10px;border:1px solid #DAD6CC;text-align:left;font-size:11px;font-weight:700;color:#2B2933;letter-spacing:0.3px;">Sport</th>
              <th style="padding:6px 10px;border:1px solid #DAD6CC;text-align:left;font-size:11px;font-weight:700;color:#2B2933;letter-spacing:0.3px;">Séance</th>
              <th style="padding:6px 10px;border:1px solid #DAD6CC;text-align:left;font-size:11px;font-weight:700;color:#2B2933;letter-spacing:0.3px;">Détails</th>
            </tr>
          </thead>
          <tbody>${sessionRows}</tbody>
        </table>`;

    const scheduledTime = weeklyTimeBreakdown(week.sessions);
    return `
      <div class="week-block" style="margin-bottom:28px;${weekSeparator}">
        <h3 style="margin:0 0 6px 0;font-size:15px;color:#14131A;background:#EDEDFC;padding:8px 12px;border-radius:6px;border-left:4px solid #5555E0;">
          Semaine ${week.weekNumber} — ${week.theme}${weekRangeStr}
          <span style="font-weight:normal;font-size:11px;color:#6E6B78;margin-left:8px;">${displayPhase(week.phase, phaseLabelMap)}</span>
        </h3>
        <p>Entraînement endurance : <strong>${formatScheduledMinutes(scheduledTime.endurance)}</strong>${scheduledTime.missing > 0 ? ` · ${scheduledTime.missing} durée(s) d’endurance à préciser` : ""} · Renforcement : <strong>${scheduledTime.strengthSessions} séance(s)</strong>${scheduledTime.competitionSessions > 0 ? ` · Compétition : <strong>${formatScheduledMinutes(scheduledTime.competition)}</strong> (à part de l’entraînement)` : ''}</p>
        ${sessionsBlock}
        ${week.coachNotes ? `<p style="margin:10px 0 0 0;font-size:11px;color:#5C5966;background:#fffbeb;padding:8px 12px;border-radius:6px;border-left:3px solid #C8860D;">⚡ ${week.coachNotes}</p>` : ""}
      </div>
    `;
  }).join("");

  const phasesSummary = plan.phases.map(p =>
    `<span style="display:inline-block;background:#e8f0fe;color:#5555E0;padding:2px 8px;border-radius:12px;font-size:11px;margin-right:6px;">${displayPhase(p.name, phaseLabelMap)} ${p.weeks ? `(S${p.weeks})` : ""}</span>`
  ).join("");

  return `<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <title>${plan.title}</title>
  ${cover ? `<style>${editionCSS}</style>
  <style>
    /* La page de garde reprend le style des rapports ; le reste du plan garde sa mise en page
       (fond blanc, largeur du plan, orientation du papier : le @page du plan vient après). */
    @media screen { body:has(.plan-cover) { background:#fff !important; max-width:${isPortrait ? "820px" : "1200px"} !important; padding:20px !important; } }
    .plan-cover { max-width:none; margin:0 0 18px; }
  </style>` : ""}
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: ${isPortrait ? "820px" : "1200px"}; margin: 0 auto; padding: 20px; color: #222; background: #fff; }
    h1 { font-size: 20px; margin-bottom: 4px; }
    h2 { font-size: 16px; color: #444; margin-top: 24px; border-bottom: 2px solid #5555E0; padding-bottom: 4px; }
    table { word-wrap: break-word; overflow-wrap: break-word; }
    td, th { word-wrap: break-word; overflow-wrap: break-word; }
    .session-card { page-break-inside: avoid; break-inside: avoid; }

    /* ===== Optimisations impression PDF ===== */
    @media print {
      .no-print { display: none !important; }
      @page { size: A4 ${isPortrait ? "portrait" : "landscape"}; margin: ${isPortrait ? "10mm 12mm" : "8mm 10mm"}; }
      /* Planification en un coup d'œil : une page à elle (la page de garde porte déjà le saut de page).
         Dans un PDF portrait, la frise est tournée d'un quart de tour pour occuper la page en paysage :
         Safari ignore les pages nommées (@page … { size: landscape }), une rotation CSS marche partout. */
      .plan-overview { break-inside: avoid; page-break-inside: avoid; }
      /* 240 × 176 mm : Safari réserve de la place à son en-tête et à son pied de page ; à 270 mm,
         le haut de la frise tournée débordait sur une deuxième page. */
      .plan-overview.turned { position: relative; width: 176mm; height: 240mm; overflow: hidden; }
      .plan-overview.turned > .turned-page { position: absolute; top: 0; left: 0; width: 240mm; height: 176mm; transform-origin: top left; transform: translateY(240mm) rotate(-90deg); }

      /* Couleurs fidèles (badges, fonds, séparateurs) */
      * { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; color-adjust: exact !important; }

      body { padding: 0 !important; max-width: none !important; font-size: 11px; line-height: 1.35; }
      h1 { font-size: 18px; }
      h2 { font-size: 14px; margin-top: 14px; page-break-after: avoid; break-after: avoid; }
      h3 { page-break-after: avoid; break-after: avoid; }

      /* Semaine : PAS de page-break-inside:avoid ici (retiré — retour coach
         "le PDF d'un plan de 34 semaines s'arrête visuellement au début de
         la semaine 30"). Une semaine chargée (élite, 11+ séances enrichies
         de leur fiche complète) dépasse régulièrement la hauteur d'une page
         A4 — forcer "insécable" sur un bloc dont la hauteur n'est jamais
         bornée pousse le moteur de pagination à répéter un rééquilibrage
         coûteux sur chaque semaine suivante (grands espaces blancs forcés),
         ce qui est le risque concret le plus probable derrière un rendu qui
         s'arrête avant la fin sur un document long. Le niveau "séance" ci-
         dessous (tr.session-row, fiche-row) reste insécable — lui est
         réellement borné à la taille d'une séance, jamais d'une semaine
         entière. */
      .week-block { margin-bottom: 14px !important; }

      /* Si une semaine déborde, on garde l'en-tête avec les premières lignes */
      table { page-break-inside: auto; }
      thead { display: table-header-group; } /* répète l'entête à chaque page */
      tfoot { display: table-footer-group; }
      tr { page-break-inside: avoid; break-inside: avoid; }

      /* Évite qu'une fiche se sépare de sa séance parente */
      tr.session-row { page-break-after: avoid; break-after: avoid; }
      tr.fiche-row, tr.alts-row { page-break-before: avoid; break-before: avoid; }

      /* Densification fiche / alternatives en print */
      .fiche-box { font-size: 9.5px !important; line-height: 1.3 !important; padding: 4px 6px !important; }
      .fiche-box ul, .fiche-box ol { margin: 2px 0 2px 14px !important; padding: 0 !important; }

      /* Cellules : éviter overflow et garder texte lisible */
      td, th { font-size: 10px !important; padding: 4px 6px !important; vertical-align: top; }
      th { background: #eef2f7 !important; }

      /* Séparation visuelle plus marquée entre les jours */
      tr.session-row { border-top: 1.5pt solid #97949F !important; }
      tr.session-row:first-child { border-top: none !important; }

      /* Récap stratégique : pas de coupure au milieu */
      .keep-together { page-break-inside: avoid; break-inside: avoid; }

      /* Liens propres */
      a { color: inherit; text-decoration: none; }

      footer { page-break-before: avoid; }
    }
  </style>
</head>
<body>
  <div class="no-print" style="background:#e3f2fd;padding:12px 16px;border-radius:8px;margin-bottom:20px;font-size:13px;">
    📄 Utilisez <strong>Ctrl+P</strong> (ou <strong>⌘+P</strong> sur Mac) → <strong>Imprimer en PDF</strong> pour exporter ce plan.
  </div>
  ${cover ? planCoverHTML(cover) : ""}
  ${cover?.overviewHTML ? `<section class="plan-overview${isPortrait ? " turned" : ""}" style="break-after:page;page-break-after:always;"><div class="turned-page">${cover.overviewHTML}</div></section>` : ""}
  ${incompleteWarningHTML}
  ${cover ? "" : `<h1>${plan.title}</h1>
  ${athleteName ? `<p style="color:#666;margin:0 0 8px 0;">Athlète : ${athleteName}</p>` : ""}
  <p style="color:#888;font-size:12px;margin:0 0 12px 0;">${completeness.actualWeeks}/${completeness.expectedWeeks} semaines • ${plan.phases.length} phases</p>`}
  <div style="margin-bottom:16px;">${phasesSummary}</div>
  ${plan.diagnostic ? `<div style="background:#f9f9f9;padding:10px 14px;border-radius:6px;font-size:12px;color:#555;margin-bottom:20px;border-left:3px solid #5555E0;"><strong>Diagnostic TFCL™</strong><br/>${plan.diagnostic.replace(/\n/g, "<br/>")}</div>` : ""}
  ${buildGapAmbitionHTML(gapContext)}

  ${plan.strategicRecap && plan.strategicRecap.limiters.length > 0 ? `
  <div style="background:#f0f7ff;padding:12px 14px;border-radius:6px;font-size:12px;color:#333;margin-bottom:20px;border-left:3px solid #e67e22;">
    <strong>🎯 Récapitulatif Stratégique</strong>
    <table style="width:100%;border-collapse:collapse;margin-top:8px;font-size:11px;">
      <tr style="background:#e8e8e8;"><th style="padding:4px 6px;text-align:left;">#</th><th style="padding:4px 6px;text-align:left;">Limiteur</th><th style="padding:4px 6px;text-align:left;">Statut</th><th style="padding:4px 6px;text-align:left;">Bloc</th><th style="padding:4px 6px;text-align:left;">Sem.</th><th style="padding:4px 6px;text-align:left;">Séances Clés 🔑</th></tr>
      ${plan.strategicRecap.limiters.map(l => `<tr style="border-bottom:1px solid #ddd;"><td style="padding:4px 6px;">${l.rank}</td><td style="padding:4px 6px;font-weight:600;">${l.name}</td><td style="padding:4px 6px;">${l.status}</td><td style="padding:4px 6px;">${l.block}</td><td style="padding:4px 6px;">${l.weeks}</td><td style="padding:4px 6px;">${l.keySessions}</td></tr>`).join("")}
    </table>
    ${plan.strategicRecap.synergies.length > 0 ? `<div style="margin-top:8px;font-size:10px;color:#555;"><strong>Synergies :</strong> ${plan.strategicRecap.synergies.map(s => `→ ${s}`).join(" | ")}</div>` : ""}
  </div>` : ""}
  ${cover?.overviewHTML ? "" : renderPlanTimelineHTML(plan, (p) => displayPhase(p, phaseLabelMap), startDate ? computeWeekStartDate(startDate, 1) : undefined)}
  <h2>${isCompact ? "Plan Condensé" : "Plan Détaillé"}</h2>
  ${weekRows}
  ${annexFiches.size > 0 ? `<h2 style="page-break-before:always;">Annexe — fiches de référence</h2>
  <p style="font-size:10.5px;color:#6E6B78;">La séance à réaliser est celle décrite dans le plan. Ces fiches expliquent le but, les repères et les erreurs à éviter ; leurs exemples ne s'ajoutent pas à la séance.</p>
  ${[...annexFiches.values()].sort((a, b) => a.id.localeCompare(b.id)).map(f => `<div class="fiche-box" style="margin-bottom:10px;page-break-inside:avoid;">${renderFicheHTML(f, plan.totalWeeks, gapContext?.objective)}</div>`).join("")}` : ""}
  <footer style="margin-top:32px;padding-top:12px;border-top:1px solid #ddd;font-size:10px;color:#aaa;text-align:center;">
    Plan généré par TFCL™ Plan Generator — ${new Date().toLocaleDateString("fr-FR")}
  </footer>
</body>
</html>`;
}
