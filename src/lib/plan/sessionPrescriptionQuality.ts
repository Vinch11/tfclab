import type { ParsedSession } from "@/lib/aiPlanParser";
import {
  parsePrescription, prescriptionPartsFromText, prescriptionSeconds,
} from "../../../supabase/functions/_shared/nolioPrescription";

// Content only. A catalogue ID cannot supply missing instructions or count as a target.
const MEASURE = /\b\d+(?:[.,]\d+)?\s*(?:h\d{0,2}\b|min(?:utes?)?\b|s(?:ec(?:ondes?)?)?\b|k?m\b|['"′″’])/i;
const TARGET = /\b(?:z(?:one)?\s*[1-7][abc]?|rpe\s*[:=]?\s*\d+|css|as\s*(?:5|10|21|42|semi|marathon)|allure\s+(?:de\s+)?(?:course|semi|marathon|5\s*km?|10\s*km?))\b|\d\s*%\s*(?:vma|vvo2|pma|ftp|cp|vc|cs|css|fc(?:\s*max)?|fcm|1rm)\b/i;
const INTERVAL = /\b(?:[2-9]|\d{2,})\s*[x×]\s*\(?\s*\d+(?:[.,]\d+)?\s*(?:min\b|minutes?\b|s(?:ec(?:ondes?)?)?\b|k?m\b|['"′″’])/i;
const RECOVERY = /(?:\br\b|\br[ée]cup(?:[ée]ration)?s?|\brepos|\btrot(?:tiner)?|\bfloat|\bd[ée]part(?:s)?(?:\s+toutes?\s+les)?|\brecovery|\/)\s*[:=]?\s*(?:(?:active?|passive?|au trot|facile|de)\s+)?\d+\s*(?:min|s\b|sec|k?m\b|['"′″’]|:\d\d)|\d+\s*(?:min|s|sec|k?m|['"′″’])\s*(?:de\s+)?(?:r[ée]cup|repos|trot|float|facile|marche|z1\b)|\b(?:sans pause|en continu)\b/i;

function inconsistentTotal(details: string, durationMin?: number): boolean {
  // Compare only complete, unambiguous timed protocols. Never invent a time for distance.
  if (!durationMin || !/(?:warm[- ]?up|[ée]chauffement)\s*:/i.test(details)
    || !/(?:main|corps(?: de séance)?)\s*:/i.test(details)
    || !/(?:cool[- ]?down|retour au calme)\s*:/i.test(details)) return false;
  try {
    const parts = prescriptionPartsFromText(details);
    if (new Set(parts.map(p => p.part)).size !== 3) return false;
    const seconds = prescriptionSeconds(parts.flatMap(p => parsePrescription(p.text)));
    return seconds !== null && Math.abs(seconds / 60 - durationMin) > 1;
  } catch {
    // Free prose is not necessarily a supported export grammar.
    return false;
  }
}

type Prescription = Pick<ParsedSession, "title" | "details" | "zones" | "durationMin">;

export function missingPrescriptionDetails(s: Prescription, sport: string): string[] {
  const clean = (v: string) => (v || "").replace(/\[(?:ID\s*:[^\]]*|Custom)\]/gi, "");
  const title = clean(s.title);
  const details = clean(s.details);
  const main = prescriptionPartsFromText(details).filter(part => part.part === "Main").map(part => part.text).join(" ");
  const text = title + " " + (main || details);
  const missing: string[] = [];
  const strength = sport === "Renfo" || /\b(?:mobilit[ée]|[ée]tirements?|yoga)(?=\s|$|[.,])/i.test(title);
  const test = /\b(?:tests?|track day|bike day|chrono max)\b/i.test(title);
  const short = /\b\d+\s*[x×]\s*\(?\s*\d+\s*\/\s*\d+\b/i.test(text);
  const intervals = INTERVAL.test(text);
  if (!(s.durationMin && s.durationMin > 0) && !MEASURE.test(title + " " + details) && !short && !intervals) {
    missing.push("durée ou distance");
  }
  if (strength) {
    if (!details.trim() || !/\d/.test(details)) missing.push("exercices et dosage");
    return missing;
  }
  if (!test && !TARGET.test(text) && !s.zones?.some(z => TARGET.test(z))) {
    missing.push("intensité cible");
  }
  if (!intervals && !short && !MEASURE.test(text)
    && /\b(?:seuil|vo2max|vma|pma|sweet spot|tempo|test)(?=\s|$|[.,])/i.test(title)) {
    missing.push("durée ou distance du bloc principal");
  }
  if (!intervals && !short && /\b(?:fractionn[ée]|intervalles?|r[ée]p[ée]titions?)\b/i.test(title)) {
    missing.push("nombre et durée ou distance des répétitions");
  }
  // Keep the pace denominator (CSS + 5 s/100 m) and the cool-down out of recovery checks.
  const intervalWork = text.replace(/(?:\bCSS\s*[+−-]\s*\d+\s*s|\d+[:'′]\d{2}"?)\s*\/\s*100\s*m\b/gi, "");
  if (intervals && !RECOVERY.test(intervalWork)) missing.push("récupération entre les répétitions");
  if (inconsistentTotal(details, s.durationMin)) missing.push("cohérence entre étapes et durée totale");
  return missing;
}

// Compare the prescribed dose, ignoring origin tags and changes to the coach's prose.
export function intervalDoses(details: string): string {
  return ((details || "").match(/\b\d+\s*[x×]\s*\d+(?:[.,]\d+)?\s*(?:min\b|s\b|k?m\b|['′’])/gi) ?? [])
    .join("|").toLowerCase().replace(/\s/g, "").replace(/×/g, "x").replace(/['′’]/g, "min");
}
