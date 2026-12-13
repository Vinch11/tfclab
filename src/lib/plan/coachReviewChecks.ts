/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * REVUE COACH — points de structure à vérifier avant d'envoyer un plan
 * ═══════════════════════════════════════════════════════════════════════════════
 * Contrôles déterministes, recalculés sur le plan affiché (donc après chaque
 * modification du coach). Ils ne modifient jamais le plan : ils disent où
 * regarder, semaine et jour, avec la raison. Constatés sur le plan semi du
 * 07/12/2026 :
 *  - deux séances intenses du même sport deux jours de suite (S9, S10, S11) ;
 *  - semaine de décharge dont la sortie longue n'est pas réduite (S12 : 2h20) ;
 *  - durée affichée sans rapport avec le contenu (2h00 pour 40 min, 0h50 pour 1h50) ;
 *  - affûtage : volume divisé par plus de deux d'un coup, sans rappel d'allure course.
 * Le nombre de séances exigeantes par semaine n'est pas jugé ici (règle coach
 * existante : plus de 3 autorisées pour un athlète confirmé).
 * ═══════════════════════════════════════════════════════════════════════════════
 */
import { roadRunObjectiveDistanceKm } from "@/lib/plan/racePaceText";

export interface ReviewSessionLike {
  dayIndex: number;
  dayName?: string;
  sport?: string;
  title?: string;
  details?: string;
  isRest?: boolean;
  durationMin?: number;
  zones?: string[];
}
export interface ReviewWeekLike {
  weekNumber: number;
  phase?: string;
  sessions: ReviewSessionLike[];
}
export interface ReviewPlanLike {
  weeks: ReviewWeekLike[];
  weeklyQuotas?: Record<number, { weekType?: string } | undefined>;
}

export type CoachReviewRule =
  | "review_back_to_back_intensity"
  | "review_recovery_long_session"
  | "review_duration_content_mismatch"
  | "review_taper_abrupt_drop"
  | "review_taper_no_race_pace";

export interface CoachReviewIssue {
  rule: CoachReviewRule;
  severity: "warning";
  weekNumber: number;
  dayIndex?: number;
  message: string;
}

const DAY_NAMES = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];

type SportKey = "run" | "bike" | "swim" | "other";
function sportKey(s: string | undefined): SportKey {
  const v = (s ?? "").toLowerCase();
  if (/run|course|trail|cap\b|running/.test(v)) return "run";
  if (/bike|v[ée]lo|cycl|home\s*trainer/.test(v)) return "bike";
  if (/swim|natation|nage/.test(v)) return "swim";
  return "other";
}
const SPORT_LABEL: Record<SportKey, string> = { run: "course", bike: "vélo", swim: "natation", other: "" };

function isActive(s: ReviewSessionLike): boolean {
  return !s.isRest && !/^repos$|^rest$/i.test((s.sport ?? "").trim()) && (s.durationMin ?? 1) > 0;
}

function hm(min: number): string {
  const r = Math.round(min);
  return `${Math.floor(r / 60)}h${String(r % 60).padStart(2, "0")}`;
}

/** Texte du bloc principal (« Main : … » / « Corps de séance : … »), sinon tout le texte. */
function mainPart(details: string): string {
  const m = details.match(/(?:\bmain\b|corps(?:\s+de\s+s[ée]ance)?|s[ée]rie\s+principale)\s*:\s*([\s\S]*?)(?=\b(?:cool[\s-]?down|retour\s+au\s+calme|r[ée]cup[ée]ration\s+finale|notes?|r[ée]f[ée]rences?|coaching|alternatives?)\b\s*:|\||$)/i);
  return m ? m[1] : details;
}

const RACE_PACE_RX = /allure\s+(?:de\s+)?(?:semi(?:[\s-]?marathon)?|marathon|10\s?km|10\s?k|5\s?km|5\s?k|course|comp[ée]tition|objectif)(?![\p{L}\d])/iu;
const QUALITY_WORDS_RX = /\bseuil\b|\bmlss\b|\bvma\b|vo2|fractionn|intervalles?|juge\s+de\s+paix|simulation|\bc[ôo]tes?\b|cruise|norv[ée]gien|sweet\s*spot|\bpma\b|\bftp\b/i;
const STRIDES_ONLY_RX = /lignes?\s+droites?|acc[ée]l[ée]rations?|strides|gammes|[ée]ducatifs/i;
const HARD_ZONE_RX = /\bZ(?:4a|4b|4|5|6|7)\b/i;

/** Séance intense : travail au seuil ou au-dessus, ou allure spécifique, dans le bloc principal. */
export function isQualitySession(s: ReviewSessionLike): boolean {
  if (!isActive(s)) return false;
  if (sportKey(s.sport) === "other") return false;
  const main = mainPart(s.details ?? "");
  const head = `${s.title ?? ""} ${main}`;
  if (/r[ée]cup[ée]ration|footing\s+facile|endurance\s+fondamentale|sortie\s+facile/i.test(s.title ?? "") && !HARD_ZONE_RX.test(main)) return false;
  if (RACE_PACE_RX.test(head) || QUALITY_WORDS_RX.test(head)) {
    // Des accélérations dans un footing ne font pas une séance intense.
    return !(STRIDES_ONLY_RX.test(main) && !QUALITY_WORDS_RX.test(main) && !/\d\s*[x×]\s*\d+\s*(?:km|m\b|min|')/i.test(main.replace(STRIDES_ONLY_RX, "")));
  }
  if (HARD_ZONE_RX.test(main) && !STRIDES_ONLY_RX.test(main)) return true;
  const zones = (s.zones ?? []).filter(Boolean);
  return zones.length > 0 && zones.every((z) => HARD_ZONE_RX.test(z));
}

function weekType(plan: ReviewPlanLike, w: ReviewWeekLike): string {
  const q = plan.weeklyQuotas?.[w.weekNumber]?.weekType;
  if (q) return q;
  const p = (w.phase ?? "").toLowerCase();
  if (/aff[ûu]t|taper/.test(p)) return "taper";
  if (/r[ée]cup|d[ée]charge|deload|recovery/.test(p)) return "recovery";
  return "load";
}

function weekMinutes(w: ReviewWeekLike): number {
  return w.sessions.filter(isActive).reduce((a, s) => a + (s.durationMin ?? 0), 0);
}

function longest(w: ReviewWeekLike, sport: SportKey): ReviewSessionLike | null {
  let best: ReviewSessionLike | null = null;
  for (const s of w.sessions) {
    if (!isActive(s) || sportKey(s.sport) !== sport) continue;
    if (!best || (s.durationMin ?? 0) > (best.durationMin ?? 0)) best = s;
  }
  return best;
}

function dayLabel(s: ReviewSessionLike): string {
  return (s.dayName ?? DAY_NAMES[s.dayIndex] ?? "").toLowerCase();
}

// ── 1. Deux séances intenses du même sport, deux jours de suite ─────────────
function backToBack(plan: ReviewPlanLike): CoachReviewIssue[] {
  const out: CoachReviewIssue[] = [];
  const last = new Map<SportKey, { week: number; session: ReviewSessionLike }>();
  for (const w of [...plan.weeks].sort((a, b) => a.weekNumber - b.weekNumber)) {
    if (weekType(plan, w) === "race") continue;
    const q = w.sessions.filter(isQualitySession).sort((a, b) => a.dayIndex - b.dayIndex);
    for (const b of q) {
      const sp = sportKey(b.sport);
      const previous = last.get(sp);
      last.set(sp, { week: w.weekNumber, session: b });
      if (!previous) continue;
      const a = previous.session;
      if ((w.weekNumber - previous.week) * 7 + b.dayIndex - a.dayIndex !== 1) continue;
      const secondWeek = previous.week === w.weekNumber ? "" : `S${w.weekNumber} `;
      out.push({
        rule: "review_back_to_back_intensity", severity: "warning", weekNumber: w.weekNumber, dayIndex: b.dayIndex,
        message: `S${previous.week} ${dayLabel(a)} et ${secondWeek}${dayLabel(b)} : deux séances ${SPORT_LABEL[sp]} intenses d'affilée (« ${a.title} » puis « ${b.title} »). Espacer d'au moins 48 h ou alléger la seconde.`,
      });
    }
  }
  return out;
}

// ── 2. Semaine de décharge : la séance longue doit baisser ────────────────
const RECOVERY_LONG_RATIO_MAX = 0.85;
function recoveryLongSession(plan: ReviewPlanLike): CoachReviewIssue[] {
  const out: CoachReviewIssue[] = [];
  for (let i = 1; i < plan.weeks.length; i++) {
    const w = plan.weeks[i];
    if (weekType(plan, w) !== "recovery") continue;
    // Dernière semaine de charge avant cette décharge.
    let prev: ReviewWeekLike | null = null;
    for (let j = i - 1; j >= 0; j--) if (weekType(plan, plan.weeks[j]) === "load") { prev = plan.weeks[j]; break; }
    if (!prev) continue;
    for (const sp of ["run", "bike"] as const) {
      const cur = longest(w, sp), ref = longest(prev, sp);
      const c = cur?.durationMin ?? 0, r = ref?.durationMin ?? 0;
      if (!cur || r < 60 || c < 60) continue;
      if (c > r * RECOVERY_LONG_RATIO_MAX) {
        out.push({
          rule: "review_recovery_long_session", severity: "warning", weekNumber: w.weekNumber, dayIndex: cur.dayIndex,
          message: `S${w.weekNumber} (décharge) ${dayLabel(cur)} : sortie longue ${SPORT_LABEL[sp]} de ${hm(c)}, contre ${hm(r)} en S${prev.weekNumber}. En décharge, viser environ ${hm(Math.round((r * 0.7) / 5) * 5)} au plus.`,
        });
      }
    }
  }
  return out;
}

// ── 3. Durée affichée ≠ contenu de la séance ───────────────────────────────
const PART_RX = /\b(warm[\s-]?up|[ée]chauffement|main|corps(?:\s+de\s+s[ée]ance)?|cool[\s-]?down|retour\s+au\s+calme)\s*:\s*/gi;
/** Durée lue en tête d'un bloc (« 15 min », « 1h30 », « 40-50' ») ; null si répétitions ou distance. */
function leadingMinutes(part: string): number | null {
  const head = part.trim().slice(0, 40);
  if (/^\s*\d+\s*[x×]/.test(head)) return null;
  const h = head.match(/^~?\s*(\d{1,2})\s*h\s*(\d{2})?(?!\s*[x×])/i);
  if (h) return Number(h[1]) * 60 + Number(h[2] ?? 0);
  const r = head.match(/^~?\s*(\d{1,3})\s*(?:[-–à]\s*(\d{1,3}))?\s*(?:min\b|'|′)(?!\s*[x×])/i);
  if (r) return r[2] ? (Number(r[1]) + Number(r[2])) / 2 : Number(r[1]);
  return null;
}
export function contentMinutes(details: string): number | null {
  const parts: { name: string; text: string }[] = [];
  const marks = [...details.matchAll(PART_RX)];
  for (let i = 0; i < marks.length; i++) {
    const start = (marks[i].index ?? 0) + marks[i][0].length;
    const end = i + 1 < marks.length ? marks[i + 1].index ?? details.length : details.length;
    parts.push({ name: marks[i][1].toLowerCase(), text: details.slice(start, end) });
  }
  const main = parts.find((p) => /^(main|corps)/.test(p.name));
  if (!main) return null;
  const mainMin = leadingMinutes(main.text);
  if (mainMin == null) return null;
  let total = mainMin;
  for (const p of parts) if (p !== main) total += leadingMinutes(p.text) ?? 0;
  return total;
}
function durationMismatch(plan: ReviewPlanLike): CoachReviewIssue[] {
  const out: CoachReviewIssue[] = [];
  for (const w of plan.weeks) {
    for (const s of w.sessions) {
      if (!isActive(s) || !s.durationMin || sportKey(s.sport) === "other") continue;
      const c = contentMinutes(s.details ?? "");
      if (c == null || c < 15) continue;
      const d = s.durationMin;
      if (Math.abs(c - d) < 30) continue;
      if (c < d * 0.6 || c > d * 1.5) {
        out.push({
          rule: "review_duration_content_mismatch", severity: "warning", weekNumber: w.weekNumber, dayIndex: s.dayIndex,
          message: `S${w.weekNumber} ${dayLabel(s)} « ${s.title} » : durée affichée ${hm(d)}, mais le contenu décrit environ ${hm(c)}. Ajuster la durée ou la séance avant l'envoi.`,
        });
      }
    }
  }
  return out;
}

// ── 4. Affûtage ────────────────────────────────────────────────────────────
const TAPER_MIN_RATIO = 0.45;
const TAPER_RACE_PACE_MIN = 8;
const ASSUMED_RACE_PACE_MIN_PER_KM = 4.5;
function racePaceMinutes(details: string): number {
  const text = details;
  let total = 0;
  // « 3 x 8 min allure semi », « 3×2 km à allure course », « 4x30s allure course (…) »
  for (const m of text.matchAll(/(\d{1,2})\s*[x×]\s*(\d+(?:[.,]\d+)?)\s*(km|m\b|min\b|'|′|s\b|sec\b|'')([^|.;]{0,40})/gi)) {
    if (!RACE_PACE_RX.test(m[4])) continue;
    const n = Number(m[1]), v = Number(m[2].replace(",", "."));
    const unit = m[3].toLowerCase();
    const min = unit === "km" ? v * ASSUMED_RACE_PACE_MIN_PER_KM
      : unit === "m" ? (v / 1000) * ASSUMED_RACE_PACE_MIN_PER_KM
      : /^(s|sec|'')$/.test(unit) ? v / 60 : v;
    total += n * min;
  }
  // « 12 min à allure semi », « 5 km allure course »
  for (const m of text.matchAll(/(?<![x×]\s*)(?<![\d.,])(\d{1,2}(?:[.,]\d)?)\s*(km|min\b|'|′)\s*(?:à|a|en)?\s*(allure\s+(?:de\s+)?\S+)/gi)) {
    if (!RACE_PACE_RX.test(m[3])) continue;
    const v = Number(m[1].replace(",", "."));
    total += m[2].toLowerCase() === "km" ? v * ASSUMED_RACE_PACE_MIN_PER_KM : v;
  }
  return total;
}
function taper(plan: ReviewPlanLike, objective: string | null | undefined): CoachReviewIssue[] {
  const out: CoachReviewIssue[] = [];
  const idx = plan.weeks.findIndex((w) => weekType(plan, w) === "taper");
  if (idx <= 0) return out;
  let prev: ReviewWeekLike | null = null;
  for (let j = idx - 1; j >= 0; j--) if (weekType(plan, plan.weeks[j]) === "load") { prev = plan.weeks[j]; break; }
  const first = plan.weeks[idx];
  if (prev) {
    const a = weekMinutes(prev), b = weekMinutes(first);
    if (a >= 180 && b < a * TAPER_MIN_RATIO) {
      out.push({
        rule: "review_taper_abrupt_drop", severity: "warning", weekNumber: first.weekNumber,
        message: `S${first.weekNumber} (affûtage) : ${hm(b)} contre ${hm(a)} en S${prev.weekNumber}, soit −${Math.round((1 - b / a) * 100)} % d'un coup. Un affûtage progressif (environ −30 à −50 % sur 2 semaines, intensité maintenue) préserve mieux la forme.`,
      });
    }
  }
  if (roadRunObjectiveDistanceKm(objective)) {
    const taperWeeks = plan.weeks.slice(idx).filter((w) => ["taper", "race"].includes(weekType(plan, w)));
    const minutes = taperWeeks.flatMap((w) => w.sessions)
      .filter((s) => isActive(s) && sportKey(s.sport) === "run" && !/jour\s+de\s+course|race\s*day|\bcourse\s*[-–:]\s*objectif|^objectif\b/i.test(s.title ?? ""))
      .reduce((a, s) => a + racePaceMinutes(`${s.title ?? ""} ${s.details ?? ""}`), 0);
    if (taperWeeks.length > 0 && minutes < TAPER_RACE_PACE_MIN) {
      out.push({
        rule: "review_taper_no_race_pace", severity: "warning", weekNumber: taperWeeks[0].weekNumber,
        message: `Affûtage (S${taperWeeks[0].weekNumber}-S${taperWeeks[taperWeeks.length - 1].weekNumber}) : environ ${Math.round(minutes)} min à allure course au total. Garder une séance courte à allure course (ex. 3 × 8 min) dans la dernière quinzaine.`,
      });
    }
  }
  return out;
}

/** Tous les points de structure à vérifier, triés par semaine puis par jour. */
export function coachReviewIssues(plan: ReviewPlanLike | null | undefined, objective?: string | null): CoachReviewIssue[] {
  if (!plan?.weeks?.length) return [];
  const all = [...backToBack(plan), ...recoveryLongSession(plan), ...durationMismatch(plan), ...taper(plan, objective)];
  return all.sort((a, b) => a.weekNumber - b.weekNumber || (a.dayIndex ?? -1) - (b.dayIndex ?? -1));
}
