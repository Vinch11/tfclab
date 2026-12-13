import { RACE_DAYS, strictRaceDate } from "./raceCalendarProtection.ts";

const DAY = 86_400_000;
const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

/** Offset and race protections use cycle-relative weeks. Anchor them to the same Monday. */
export function cycleStartDate(start: string | undefined, firstWeek: number): string | undefined {
  const ms = strictRaceDate(start);
  return ms === undefined ? start : iso(ms + (firstWeek - 1) * 7 * DAY);
}

interface Goal {
  objective?: string;
  priority?: string;
  raceName?: string;
  raceDate?: string;
  raceFormat?: string | null;
  targetTimeMinutes?: number | null;
  distanceKm?: number | null;
  elevationGainM?: number | null;
}
interface Calendar extends Goal {
  raceGoals?: Goal[];
  planStartDate?: string;
  globalWeekOffset?: number;
  weeksAvailable?: number;
  catalogObjective?: string;
}

/** Give each JSON call just the dates it owns. The other events explain the trajectory. */
export function windowCalendarPrompt(config: Calendar, first = 1, last = config.weeksAvailable ?? 12): string {
  const start = strictRaceDate(config.planStartDate);
  const monday = start === undefined ? undefined : start - ((new Date(start).getUTCDay() + 6) % 7) * DAY;
  const offset = config.globalWeekOffset ?? 0;
  const goals = [...(config.raceGoals ?? [])];
  if (config.raceDate && !goals.some(g => g.raceDate === config.raceDate)) goals.push(config);
  const lines = [
    "CALENDRIER DU BLOC · " + (config.catalogObjective || config.objective || "objectif non renseigné"),
    "Générer uniquement les weekNumber demandés. Suivre les phases, créneaux, plafonds et protections par semaine. La fin de la requête ne déclenche aucun affûtage.",
    "A désigne un objectif principal. B est une préparation avec allègement court. C est une séance contrôlée sans affûtage, activation dédiée ni effort maximal. Préserver la récupération prescrite.",
  ];
  if (monday !== undefined) {
    for (let week = first; week <= last; week++) {
      const ms = monday + (week + offset - 1) * 7 * DAY;
      lines.push(`S${week} locale · ${iso(ms)} → ${iso(ms + 6 * DAY)}`);
    }
  }
  for (const goal of goals) {
    const date = strictRaceDate(goal.raceDate);
    const week = date !== undefined && monday !== undefined ? Math.floor((date - monday) / (7 * DAY)) + 1 - offset : undefined;
    const label = [goal.priority || (goal === config ? "A" : "à classer"), goal.objective, goal.raceName, goal.raceFormat,
      goal.distanceKm && goal.distanceKm > 0 ? `${goal.distanceKm} km` : "",
      goal.elevationGainM && goal.elevationGainM > 0 ? `${goal.elevationGainM} m D+` : "",
      goal.targetTimeMinutes && goal.targetTimeMinutes > 0 ? `cible coach ${goal.targetTimeMinutes} min` : ""].filter(Boolean).join(" · ");
    if (week === undefined || date === undefined) {
      lines.push(`Repère sans semaine vérifiable · ${label} · ${date === undefined ? "date à confirmer" : iso(date)}. Ne pas inventer de jour.`);
    } else if (week >= first && week <= last) {
      lines.push(`Course S${week} locale · ${RACE_DAYS[(new Date(date).getUTCDay() + 6) % 7]} ${iso(date)} · ${label}`);
    } else {
      lines.push(`Hors bloc (${week < first ? "avant" : "après"}) · ${iso(date)} · ${label}. Ne pas replacer cette course.`);
    }
  }
  return lines.join("\n");
}

interface Session {
  day?: string;
  dayName?: string;
  sport: string;
  isRest?: boolean;
  durationMin?: number;
  isKeySession?: boolean;
  catalogId?: string | null;
  zones?: string[];
  title: string;
  details?: string;
}
interface Week { weekNumber: number; sessions: Session[] }

function discipline(sport: string) {
  if (/brick|encha[îi]n/i.test(sport)) return "brick";
  if (/run|course|trail|^cap$/i.test(sport)) return "course";
  if (/bike|v[ée]lo|cycl|home.trainer/i.test(sport)) return "vélo";
  if (/swim|natation|nage/i.test(sport)) return "natation";
  if (/strength|renfo|muscu|ppg/i.test(sport)) return "renforcement";
  return undefined;
}

/** Planned sessions only. Never pass on free text, infer missing minutes or count strength as endurance. */
export function plannedWeekHistory(weeks: readonly Week[]): string {
  const recent = [...weeks].sort((a, b) => a.weekNumber - b.weekNumber).slice(-4);
  if (!recent.length) return "";
  const history = recent.map((w, index) => {
    let minutes = 0, incomplete = false;
    const longest = new Map<string, number>();
    const keys: string[] = [];
    for (const s of w.sessions) {
      if (s.isRest || /^(rest|repos)$/i.test(s.sport)) continue;
      const sport = discipline(s.sport);
      const duration = Number.isFinite(s.durationMin) && (s.durationMin ?? 0) > 0 ? s.durationMin : undefined;
      if (sport !== "renforcement") {
        if (!sport || !duration) incomplete = true;
        else {
          minutes += duration;
          longest.set(sport, Math.max(longest.get(sport) ?? 0, duration));
        }
      }
      if (!sport || index < recent.length - 2 || !(s.isKeySession || /seuil|vo[₂2]|intervall|tempo|vma|fractionn|allure course/i.test(s.title))) continue;
      const day = RACE_DAYS.find(d => d === (s.dayName ?? s.day)?.toLowerCase());
      const dose = s.details?.match(/\b\d{1,2}\s*[x×]\s*\d{1,5}(?:[.,:]\d+)?\s*(?:min|km|m|s|['’"″])/i)?.[0];
      const id = s.catalogId && /^[a-z0-9_-]{1,90}$/i.test(s.catalogId) ? s.catalogId : "";
      const zones = s.zones?.filter(z => /^Z[1-7][ab]?$/i.test(z)).join("/");
      keys.push([day, sport, id, duration ? duration + " min" : "durée inconnue", dose, zones].filter(Boolean).join(" "));
    }
    const long = [...longest].map(([sport, n]) => sport + " " + n + " min").join(", ");
    return [`S${w.weekNumber} · endurance ${incomplete ? "inconnue (données incomplètes)" : minutes + " min"}`,
      long && "maxima " + long, keys.length && "clés " + keys.join(" / ")].filter(Boolean).join(" · ");
  });
  return ["Semaines planifiées précédentes, réalisation et tolérance inconnues", ...history,
    "Raccorder la dose et les sorties longues au bloc précédent. Varier les séances clés. Vérifier la récupération entre dimanche et lundi."].join("\n");
}
