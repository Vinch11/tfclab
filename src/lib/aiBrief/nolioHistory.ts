/**
 * Situation actuelle du Brief IA, lue dans Nolio (07/12/2026).
 *
 * Une question : d'où part l'athlète aujourd'hui ? Volumes récents par sport, dernière
 * séance par sport, coupures, plus grosse semaine de l'année et courses récentes.
 * Uniquement des faits comptés dans les séances réalisées : aucune estimation de forme,
 * aucune valeur inventée. Les séances classées « autre » (golf, randonnée, déplacements…)
 * sont signalées à part et ne comptent pas dans le volume d'entraînement.
 */

export type HistorySport = "swim" | "bike" | "run" | "strength" | "other";
export interface HistorySession { date: string; sport: HistorySport; durationSec: number | null; distanceKm: number | null; load: number | null }
export interface HistoryCompetition { date: string; name: string; sport: HistorySport; durationSec: number | null; distanceKm: number | null }
export interface NolioHistory { sessions: HistorySession[]; competitions: HistoryCompetition[]; from: string; to: string }

const DAY = 86400000;
const TRAINING: HistorySport[] = ["swim", "bike", "run", "strength"];
const LABEL: Record<HistorySport, string> = { swim: "natation", bike: "vélo", run: "course", strength: "force", other: "autre" };

const frDate = (iso: string) => iso.slice(0, 10).split("-").reverse().join("/");
const days = (a: string, b: string) => Math.round((Date.parse(b + "T00:00:00Z") - Date.parse(a + "T00:00:00Z")) / DAY);
const addDays = (iso: string, n: number) => new Date(Date.parse(iso + "T00:00:00Z") + n * DAY).toISOString().slice(0, 10);
const monday = (iso: string) => { const d = new Date(iso + "T00:00:00Z"); return addDays(iso, -((d.getUTCDay() + 6) % 7)); };
export function hoursText(sec: number): string {
  const min = Math.round(sec / 60);
  const h = Math.floor(min / 60), m = min % 60;
  return h ? `${h} h ${String(m).padStart(2, "0")}` : `${m} min`;
}
const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const dur = (s: HistorySession) => s.durationSec ?? 0;

export interface HistorySummary {
  weeks12: { perWeekSec: number; bySportSec: Partial<Record<HistorySport, number>>; sessionsPerWeek: number; loadPerWeek: number | null };
  weeks4PerWeekSec: number;
  biggestWeek: { start: string; sec: number } | null;
  lastBySport: Partial<Record<HistorySport, string>>;
  gaps: { from: string; to: string; days: number }[];
  otherSec12: number;
}

/** Comptes bruts sur la période lue, `today` inclus. */
export function summarizeHistory(h: NolioHistory, today: string): HistorySummary {
  const training = h.sessions.filter(s => TRAINING.includes(s.sport) && s.date <= today);
  const since = (n: number) => training.filter(s => days(s.date, today) < n);
  const last12 = since(84), last4 = since(28);
  const bySportSec: Partial<Record<HistorySport, number>> = {};
  for (const sport of TRAINING) { const t = sum(last12.filter(s => s.sport === sport).map(dur)); if (t > 0) bySportSec[sport] = t / 12; }
  const loads = last12.map(s => s.load).filter((l): l is number => typeof l === "number" && l > 0);
  const weekly = new Map<string, number>();
  for (const s of training) weekly.set(monday(s.date), (weekly.get(monday(s.date)) ?? 0) + dur(s));
  const biggest = [...weekly.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0];
  const lastBySport: Partial<Record<HistorySport, string>> = {};
  for (const s of training) if (!lastBySport[s.sport] || s.date > lastBySport[s.sport]!) lastBySport[s.sport] = s.date;
  // Coupures de 7 jours ou plus sur les 12 dernières semaines, jusqu'à aujourd'hui.
  const windowStart = addDays(today, -83);
  const dates = [...new Set(training.filter(s => s.date >= windowStart).map(s => s.date))].sort();
  const gaps: HistorySummary["gaps"] = [];
  let prev = addDays(windowStart, -1);
  for (const d of [...dates, addDays(today, 1)]) {
    const empty = days(prev, d) - 1;
    if (empty >= 7) gaps.push({ from: addDays(prev, 1), to: addDays(d, -1), days: empty });
    prev = d;
  }
  return {
    weeks12: { perWeekSec: sum(last12.map(dur)) / 12, bySportSec, sessionsPerWeek: last12.length / 12, loadPerWeek: loads.length ? sum(loads) / 12 : null },
    weeks4PerWeekSec: sum(last4.map(dur)) / 4,
    biggestWeek: biggest && biggest[1] > 0 ? { start: biggest[0], sec: biggest[1] } : null,
    lastBySport,
    gaps,
    otherSec12: sum(h.sessions.filter(s => s.sport === "other" && days(s.date, today) < 84 && s.date <= today).map(dur)),
  };
}

/** Texte de la section « Situation actuelle », prêt pour l'IA et relisible par le coach. */
export function nolioSituationText(h: NolioHistory, today: string): string {
  const s = summarizeHistory(h, today);
  const L: string[] = [];
  L.push(`Lu dans Nolio le ${frDate(today)}, séances réalisées du ${frDate(h.from)} au ${frDate(h.to)}.`);
  const bySport = TRAINING.filter(k => s.weeks12.bySportSec[k]).map(k => `${LABEL[k]} ${hoursText(s.weeks12.bySportSec[k]!)}`);
  L.push(`- 12 dernières semaines : ${hoursText(s.weeks12.perWeekSec)} par semaine en moyenne${bySport.length ? ` (${bySport.join(", ")})` : ""}, ${s.weeks12.sessionsPerWeek.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} séance(s) par semaine.`);
  L.push(`- 4 dernières semaines : ${hoursText(s.weeks4PerWeekSec)} par semaine en moyenne.`);
  if (s.weeks12.loadPerWeek != null) L.push(`- Charge Nolio sur 12 semaines : ${Math.round(s.weeks12.loadPerWeek)} TSS par semaine en moyenne.`);
  if (s.biggestWeek) L.push(`- Plus grosse semaine sur la période : ${hoursText(s.biggestWeek.sec)} (semaine du ${frDate(s.biggestWeek.start)}).`);
  const last = (["swim", "bike", "run", "strength"] as HistorySport[]).map(k => {
    const d = s.lastBySport[k];
    return d ? `${LABEL[k]} ${frDate(d)}${days(d, today) >= 14 ? ` (il y a ${days(d, today)} jours)` : ""}` : `${LABEL[k]} : aucune séance sur la période`;
  });
  L.push(`- Dernière séance par sport : ${last.join(" ; ")}.`);
  L.push(s.gaps.length
    ? `- Coupures de 7 jours ou plus sur les 12 dernières semaines : ${s.gaps.map(g => `du ${frDate(g.from)} au ${frDate(g.to)} (${g.days} jours)`).join(" ; ")}.`
    : "- Aucune coupure de 7 jours ou plus sur les 12 dernières semaines.");
  if (s.otherSec12 > 0) L.push(`- Autres activités non comptées (golf, randonnée, déplacements…) : ${hoursText(s.otherSec12)} sur 12 semaines.`);
  const races = h.competitions.filter(c => c.date <= today).slice(0, 6);
  if (races.length) L.push(`- Compétitions : ${races.map(c => `${c.name} (${frDate(c.date)}${c.durationSec ? `, ${hoursText(c.durationSec)}` : ""})`).join(" ; ")}.`);
  L.push("À compléter par le coach si besoin : blessures, maladie, contexte de vie, ressenti.");
  return L.join("\n");
}
