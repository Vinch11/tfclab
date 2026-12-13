/**
 * ═══════════════════════════════════════════════════════════════════════════════
 * PHASE 2A.1 — Squelette jour-par-jour déterministe (le code assigne, le modèle
 * remplit). Consommé par le prompt et par la validation post-merge (layout_drift).
 * ═══════════════════════════════════════════════════════════════════════════════
 *
 * Fonction pure : (quota, floors, weekType) → 7 jours × 0-2 slots typés.
 *
 * Règles principales :
 *  - Lundi = jour de repos par défaut (si minFullRestDays ≥ 1).
 *  - Sortie longue vélo → samedi ; sortie longue CAP → dimanche.
 *  - Brick, si requis, placé weekend (Sam ou Dim selon SL présentes).
 *  - Le reste est réparti en round-robin Mar/Mer/Jeu/Ven, avec doublons
 *    autorisés (natation le matin + autre sport) si maxSessionsPerDay ≥ 2.
 *  - Renfo jamais la veille de la SL vélo (donc jamais vendredi).
 *  - Deux séances "qualité" du même sport pas à moins de 48h.
 * ═══════════════════════════════════════════════════════════════════════════════
 */
import { effectiveSessionQuota, hasWeeklyCalendarCapacity } from "../../../supabase/functions/_shared/sessionQuotaAccounting";
import type { SizingFloors, WeekType, WeeklyQuota } from "./sessionSizingMatrix";

export type LayoutSport = "swim" | "bike" | "run" | "brick" | "strength";
export type DayName = "lundi" | "mardi" | "mercredi" | "jeudi" | "vendredi" | "samedi" | "dimanche";

export interface DaySlot {
  sport: LayoutSport;
  isRaceEvent?: boolean;
  isLongSession?: boolean;
  isKeySession?: boolean;
  /**
   * Créneau "activation" (taper / semaine de course) : volume minimal,
   * fréquence préservée (Mujika & Padilla 2003 : on coupe le volume, pas la
   * fréquence ni l'intensité).
   */
  isActivation?: boolean;
  /** Durée plancher (min) pour SL, propagée depuis floors. */
  minDurationMin?: number;
  /** Durée plafond indicative (min) — utilisée pour les créneaux activation. */
  maxDurationMin?: number;
}


export interface DayLayout {
  dayName: DayName;
  isRest: boolean;
  slots: DaySlot[];
}

export interface WeeklySlotLayout {
  weekType: WeekType;
  requiredEvents?: Array<{dayName:DayName;sport:"run"|"brick"}>;
  days: DayLayout[]; // 7 entrées, ordre lundi → dimanche
  /** Compte cible par sport pour cette semaine (used for prompt & drift). */
  targetsBySport: Record<LayoutSport, number>;
}

const DAY_ORDER: DayName[] = ["lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi", "dimanche"];
/** Plafond de la sortie longue en semaine de décharge, en multiple du plancher décharge. */
const RECOVERY_LONG_CAP_FACTOR = 1.3;

function midpoint(r: { min: number; max: number }): number {
  return Math.round((r.min + r.max) / 2);
}

export interface SlotLayoutOptions {
  preferredRunDay?: DayName;
  maintenance?: boolean;
  /** Actual compatible catalogue coverage; never drops a mandatory minimum. */
  availableSports?: ReadonlySet<LayoutSport>;
  raceEvents?: Array<{dayName:DayName;sport:"run"|"brick"}>;
  dayBans?: ReadonlyArray<{ day: DayName; sport: "any" | "run" | "bike" | "swim" | "strength" }>;
  /**
   * Sport de l'épreuve décisive (dernière étape en LCW 3 jours).
   * En semaine de course, ce sport est servi EN PREMIER dans le round-robin.
   */
  finalStageSport?: LayoutSport;
  /**
   * Plancher de fréquence course en semaine taper/race (défaut 2).
   * Mettre 0 pour désactiver.
   */
  taperRunFrequencyFloor?: number;
}

/** Construit un layout hebdo déterministe à partir du quota et floors. */
function buildLayout(
  quota: WeeklyQuota,
  floors: SizingFloors,
  weekType: WeekType,
  opts: SlotLayoutOptions = {},
  useAvailableDays = false,
): WeeklySlotLayout {

  // Cibles par sport (midpoint clampé) — respecte floors nat / strength.
  const targets: Record<LayoutSport, number> = {
    swim: Math.max(floors.minSwimPerWeek ?? 0, quota.swim.min, midpoint(quota.swim)),
    bike: Math.max(quota.bike.min, midpoint(quota.bike)),
    run: Math.max(quota.run.min, midpoint(quota.run)),
    brick: Math.max(quota.brick.min, midpoint(quota.brick)),
    strength: Math.max(floors.minStrengthPerWeek, quota.strength.min, midpoint(quota.strength)),
  };
  // Clamp aux max
  targets.swim = Math.min(targets.swim, quota.swim.max);
  targets.bike = Math.min(targets.bike, quota.bike.max);
  targets.run = Math.min(targets.run, quota.run.max);
  targets.brick = Math.min(targets.brick, quota.brick.max);
  targets.strength = Math.min(targets.strength, quota.strength.max);

  // ─── ENFORCEMENT quota.totalSessions.max ─────────────────────────────────
  // Bug réel (audit "trop de séances empilées", ChatGPT sur le plan multi-
  // objectifs Séville→Sables d'Olonne) : chaque cible sport ci-dessus n'est
  // clampée qu'à SON PROPRE max — rien ne vérifiait la SOMME contre
  // `quota.totalSessions`, alors déclaré par la matrice (sessionSizingMatrix.ts)
  // comme le plafond hebdo voulu. Exemple concret : palier IM "competitor"
  // (swim 3-4, bike 3-4, run 3-4, brick 1, strength 2, totalSessions déclaré
  // 12) produit 4+4+4+1+2=15 séances via les midpoints — 3 de plus que le
  // plafond que la matrice elle-même déclare. Fix : si la somme dépasse
  // `totalSessions.max`, on retranche jusqu'à la respecter, jamais sous le
  // min propre de chaque sport ni sous les planchers coach (natation/renfo).
  // Priorité de retrait CAP > vélo > natation > renfo > brick — brick (SL
  // vélo/course) et renfo sont les stimuli les plus structurants/rares.
  if (opts.availableSports) {
    for (const sport of Object.keys(targets) as LayoutSport[]) {
      if (quota[sport].min === 0 && !opts.availableSports.has(sport)) targets[sport] = 0;
    }
  }
  for(const event of opts.raceEvents??[]) targets[event.sport]=Math.min(quota[event.sport].max, Math.max(targets[event.sport],(opts.raceEvents??[]).filter(e=>e.sport===event.sport).length));
  const sportFloor: Record<LayoutSport, number> = {
    swim: Math.max(floors.minSwimPerWeek ?? 0, quota.swim.min),
    bike: quota.bike.min,
    run: quota.run.min,
    brick: quota.brick.min,
    strength: Math.max(floors.minStrengthPerWeek, quota.strength.min),
  };
  for(const event of opts.raceEvents??[]) sportFloor[event.sport]=Math.max(sportFloor[event.sport],(opts.raceEvents??[]).filter(e=>e.sport===event.sport).length);
  const TRIM_ORDER: LayoutSport[] = ["run", "bike", "swim", "strength", "brick"];
  let totalTarget = targets.swim + targets.bike + targets.run + targets.brick + targets.strength;
  let trimGuard = 0;
  while (totalTarget > quota.totalSessions.max && trimGuard < 50) {
    trimGuard++;
    const trimmable = TRIM_ORDER.find((s) => targets[s] > sportFloor[s]);
    if (!trimmable) break; // planchers déjà atteints — on ne descend pas plus bas
    targets[trimmable]--;
    totalTarget--;
  }

  // Même comptage que réconciliation/validation : chaque brick remplace un
  // vélo autonome, même en taper/race où il n'est plus une sortie longue.
  // Appliqué après le clamp : celui-ci travaille sur les quotas nominaux.
  const days: DayLayout[] = DAY_ORDER.map(d => ({ dayName: d, isRest: false, slots: [] }));
  const findDay = (d: DayName) => days.find(x => x.dayName === d)!;
  const canAdd = (d: DayName, sport: LayoutSport): boolean =>
    findDay(d).slots.length < quota.maxSessionsPerDay && !findDay(d).isRest &&
    !(findDay(d).slots.length === 1 && quota.maxDoubleDaysPerWeek !== undefined &&
      days.filter(day => day.slots.length >= 2).length >= quota.maxDoubleDaysPerWeek) &&
    !(findDay(d).slots.some(s=>s.sport==="strength") && findDay(d).slots.length>=2) &&
    !(opts.dayBans ?? []).some(b => b.day === d &&
      (b.sport === "any" || b.sport === sport || (sport === "brick" && (b.sport === "bike" || b.sport === "run"))));
  const hasSportOn = (d: DayName, s: LayoutSport) => findDay(d).slots.some(x => x.sport === s);
  // Semaine de décharge : la sortie longue a aussi un plafond (plancher décharge × 1,3),
  // sinon le modèle reconduisait la SL des semaines de charge (2h20 en décharge).
  const recoveryLongCap = (min: number | undefined): number | undefined =>
    weekType === "recovery" && min && min > 0 ? Math.round((min * RECOVERY_LONG_CAP_FACTOR) / 5) * 5 : undefined;
  const hasAdjacentKeyRun = (d: DayName): boolean => {
    const i = DAY_ORDER.indexOf(d);
    return [DAY_ORDER[(i + 6) % 7], DAY_ORDER[(i + 1) % 7]].some(n =>
      findDay(n).slots.some(x => (x.sport === "run" || x.sport === "brick") && (x.isKeySession || x.isLongSession) && !x.isActivation));
  };
  const remaining: Record<LayoutSport, number> = { ...targets,
    bike: effectiveSessionQuota({ bike: { min: targets.bike, max: targets.bike } }, targets.brick).bike.min,
  };

  // 1) Lundi = repos si minFullRestDays ≥ 1
  for (const ban of opts.dayBans ?? []) if (ban.sport === "any") findDay(ban.day).isRest = true;
  if (quota.minFullRestDays >= 1 && !days.some(d => d.isRest)) {
    const restDay=DAY_ORDER.find(d=>!(opts.raceEvents??[]).some(e=>e.dayName===d));
    if(restDay)findDay(restDay).isRest = true;
  }

  for(const event of opts.raceEvents??[]) {
    if(remaining[event.sport]>0 && canAdd(event.dayName,event.sport) && !findDay(event.dayName).slots.some(s=>s.sport===event.sport || (event.sport==="brick"&&(s.sport==="run"||s.sport==="bike")) || (event.sport==="run"&&s.sport==="brick"))) {
      findDay(event.dayName).slots.push({sport:event.sport,isRaceEvent:true,isKeySession:true});
      remaining[event.sport]--;
    }
  }

  // PHASE 2A.4 — RÈGLE D'ALTERNANCE BRICK/SL VÉLO :
  //   Si un brick est requis ET longRideWeekly, le brick prend le samedi
  //   AVEC isLongSession=true, minDurationMin = slLongRideMin + 20 (le brick
  //   contient la sortie longue vélo). On NE programme PAS de SL vélo dédiée
  //   cette semaine-là, et la cible bike autonome est décrémentée de 1
  //   (le brick compte comme la sollicitation vélo longue).
  const longBikeDay = (["samedi", ...(useAvailableDays ? ["dimanche", "vendredi", "jeudi", "mercredi", "mardi", "lundi"] : [])] as DayName[])
    .find(d => canAdd(d, remaining.brick > 0 && !floors.dedicatedLongRide ? "brick" : "bike"));
  const brickAsSLBike =
    !floors.dedicatedLongRide && remaining.brick > 0 && !!floors.longRideWeekly && !!longBikeDay;

  if (brickAsSLBike) {
    const slBikeMin = floors.slLongRideMin ?? 0;
    findDay(longBikeDay).slots.push({
      sport: "brick",
      isLongSession: true,
      isKeySession: true,
      minDurationMin: slBikeMin > 0 ? slBikeMin + 20 : undefined,
    });
    remaining.brick--;
    // Le remplacement vélo/brick est déjà compté avant le placement.
  } else if (floors.longRideWeekly && remaining.bike > 0 && longBikeDay) {
    // 2) SL vélo samedi (cas sans brick requis)
    findDay(longBikeDay).slots.push({
      sport: "bike", isLongSession: true, isKeySession: true,
      minDurationMin: floors.slLongRideMin,
      maxDurationMin: recoveryLongCap(floors.slLongRideMin),
    });
    remaining.bike--;
  }
  // 3) SL CAP dimanche
  const longRunDay = (["dimanche", ...(useAvailableDays ? ["samedi", "vendredi", "jeudi", "mercredi", "mardi", "lundi"] : [])] as DayName[])
    .find(d => canAdd(d, "run") && !hasSportOn(d, "brick") && !findDay(d).slots.some(s => s.isLongSession));
  if (floors.longRunWeekly && remaining.run > 0 && longRunDay) {
    findDay(longRunDay).slots.push({
      sport: "run", isLongSession: true, isKeySession: true,
      minDurationMin: floors.slLongRunMin,
      maxDurationMin: recoveryLongCap(floors.slLongRunMin),
    });
    remaining.run--;
  }
  // 4) Brick(s) restant(s) — placer weekend, jamais même jour qu'un run,
  //    et JAMAIS même jour qu'un SL vélo dédié (règle 2A.4).
  while (remaining.brick > 0) {
    const brickOptions: DayName[] = ["samedi", "dimanche", ...(useAvailableDays || floors.dedicatedLongRide ? ["jeudi", "mardi", "mercredi", "vendredi", "lundi"] as DayName[] : [])];
    const brickDay = brickOptions.find(d => canAdd(d, "brick") && !hasSportOn(d, "run") && !hasSportOn(d, "bike") && !hasSportOn(d, "brick"));
    if (!brickDay) break;
    findDay(brickDay).slots.push({ sport: "brick", isKeySession: true });
    remaining.brick--;
  }
  // A replacement is earned by a brick actually placed, not a desired count.
  const actualBricks = days.flatMap(d => d.slots).filter(s => s.sport === "brick").length;
  remaining.bike = Math.max(0, effectiveSessionQuota({ bike: { min: targets.bike, max: targets.bike } }, actualBricks).bike.min
    - days.flatMap(d => d.slots).filter(s => s.sport === "bike").length);

  // ─── 4bis) PLANCHER FRÉQUENCE COURSE en semaine taper / course ─────────────
  // Mujika & Padilla 2003 / Bosquet 2007 : lors de l'affûtage on réduit le
  // VOLUME (−40 à −60 %) mais on PRÉSERVE la fréquence et l'intensité.
  // Or, en semaine comprimée, la CAP était servie en dernier dans le
  // round-robin et tombait souvent à 0 créneau → jambes "éteintes" le jour J.
  // On garantit ici un minimum de créneaux course courts (activation).
  const isTaperish = weekType === "taper" || weekType === "race";
  const runFloor = quota.run.max === 0 ? 0 : (opts.taperRunFrequencyFloor ?? 2);
  if (isTaperish && runFloor > 0) {
    const placedRun = days.reduce((n, d) => n + d.slots.filter(s => s.sport === "run").length, 0);
    const need = runFloor - (placedRun + remaining.run);
    if (need > 0) {
      remaining.run += need;
      targets.run += need;
    }
  }

  // ─── 5) Round-robin de remplissage ────────────────────────────────────────
  // Ordre de service : en semaine de course, le sport de l'épreuve décisive
  // passe EN PREMIER (sinon il est confisqué par les autres disciplines).
  // En taper/race, la CAP passe systématiquement devant le vélo.
  const midweek: DayName[] = ["mardi", "mercredi", "jeudi", "vendredi"];
  const rrSwim: DayName[] = ["mardi", "jeudi", "mercredi", "vendredi", "dimanche"];
  const rrBike: DayName[] = ["mardi", "jeudi", "mercredi", "vendredi"];
  const rrRun: DayName[] = isTaperish
    ? ["mardi", "jeudi", "mercredi", "vendredi", "samedi"]
    : ["mercredi", "vendredi", "mardi", "jeudi", "samedi"];
  // Le palier world_class peut exiger 7 CAP avec 0 repos imposé.
  // Ne pas rendre ce quota impossible en excluant systématiquement le lundi.
  // canAdd conserve les jours de repos et le plafond quotidien existants.
  if (quota.minFullRestDays === 0 && quota.run.min > 6) rrRun.push("lundi");

  if (useAvailableDays) {
    for (const d of DAY_ORDER) {
      if (!rrSwim.includes(d)) rrSwim.push(d);
      if (!rrBike.includes(d)) rrBike.push(d);
      if (!rrRun.includes(d)) rrRun.push(d);
    }
  }

  // Bug réel corrigé (audit "génération de plan IA", volet composition
  // hebdomadaire) : contrairement à fillBike/fillRun ci-dessous, cette
  // fonction ne posait jamais `isKeySession` sur aucun créneau — la natation
  // ne recevait donc jamais la consigne "séance de qualité" (tag "(qualité)")
  // dans le prompt envoyé à l'IA, asymétrie structurelle cohérente avec le
  // fait que la natation soit le sport le plus exposé aux semaines sans
  // contenu de qualité. Le premier créneau placé dans la semaine porte
  // désormais `isKeySession: true`, comme le fait bike/run pour leur créneau
  // non partagé avec l'autre discipline.
  const fillSwim = () => {
    let placed = 0;
    // En taper/race la CAP est placée d'abord. Répartir les nages entre les
    // jours de semaine les moins occupés évite de saturer les mêmes trois
    // jours et de perdre un vélo obligatoire, alors qu'une place existe.
    // Le dimanche reste le dernier recours ; canAdd/repos ne changent pas.
    const swimDays = isTaperish
      ? [...rrSwim.filter(d => midweek.includes(d)).sort((a,b) => findDay(a).slots.length - findDay(b).slots.length),
         ...rrSwim.filter(d => !midweek.includes(d))]
      : rrSwim;
    for (const d of swimDays) {
      if (remaining.swim <= 0) break;
      if (!canAdd(d, "swim") || hasSportOn(d, "swim")) continue;
      findDay(d).slots.push({ sport: "swim", isKeySession: placed === 0 });
      remaining.swim--;
      placed++;
    }
  };
  // Vélo restant (qualité) — jamais bike autonome le même jour qu'un brick.
  const fillBike = () => {
    for (const d of rrBike) {
      if (remaining.bike <= 0) break;
      if (opts.maintenance && days[(DAY_ORDER.indexOf(d) + 1) % 7].slots.some(s => s.sport === "run" && s.isLongSession)) continue;
      if (!canAdd(d, "bike") || hasSportOn(d, "bike") || hasSportOn(d, "brick")) continue;
      findDay(d).slots.push({ sport: "bike", isKeySession: !hasSportOn(d, "run") });
      remaining.bike--;
    }
  };
  // CAP restante — RÈGLE 2A.3 : jamais un run autonome le même jour qu'un brick.
  const fillRun = (candidates = rrRun) => {
    for (const d of candidates) {
      if (remaining.run <= 0) break;
      if (!canAdd(d, "run") || hasSportOn(d, "run") || hasSportOn(d, "brick")) continue;
      findDay(d).slots.push(
        isTaperish
          ? { sport: "run", isActivation: true, minDurationMin: 20, maxDurationMin: 30 }
          // Deux séances qualité course pas à moins de 48 h (règle d'en-tête) : un créneau
          // collé à une qualité ou à la sortie longue course reste une séance facile.
          : { sport: "run", isKeySession: !hasSportOn(d, "bike") && !hasAdjacentKeyRun(d) },
      );
      remaining.run--;
    }
  };

  const fillers: Record<"swim" | "bike" | "run", () => void> = {
    swim: fillSwim, bike: fillBike, run: fillRun,
  };
  let order: Array<"swim" | "bike" | "run"> = isTaperish
    ? ["run", "swim", "bike"]
    : ["swim", "bike", "run"];
  const stage = opts.finalStageSport;
  if (weekType === "race" && stage && (stage === "swim" || stage === "bike" || stage === "run")) {
    order = [stage, ...order.filter(s => s !== stage)];
  }
  // 8) Renfo — jour à ≤1 séance existante, JAMAIS vendredi (veille SL vélo),
  //    jamais sur un jour de brick (redondance charge).
  const fillStrength = () => {
  const rrStrength: DayName[] = ["mercredi", "mardi", "jeudi", "samedi", "dimanche", "lundi"];
  for (const d of rrStrength) {
    if (remaining.strength <= 0) break;
    if (d === "vendredi") continue;
    const nextDay = days[(DAY_ORDER.indexOf(d) + 1) % 7];
    if (nextDay.slots.some(s => s.isLongSession && (s.sport === "bike" || s.sport === "brick"))) continue;
    if (!canAdd(d, "strength") || hasSportOn(d, "strength") || hasSportOn(d, "brick")) continue;
    if (findDay(d).slots.length > 1) continue;
    findDay(d).slots.push({ sport: "strength" });
    remaining.strength--;
  }

  };

  // Reserve the track before optional cross-training. The existing fill routine
  // still enforces rest, spacing, long sessions, race slots and daily capacity.
  if (weekType === "load" && opts.preferredRunDay && rrRun.includes(opts.preferredRunDay)) {
    fillRun([opts.preferredRunDay]);
  }
  if (useAvailableDays) fillStrength();
  for (const s of (useAvailableDays ? ["run", "bike", "swim"] as const : order)) fillers[s]();
  if (!useAvailableDays) fillStrength();



  return { weekType, days, targetsBySport: targets, ...((opts.raceEvents?.length)?{requiredEvents:opts.raceEvents}:{}) };
}

/** Preserve the preferred schedule when feasible. Otherwise use the same
 * targets/floors on available days, reserving the scarce strength positions.
 * No session, athlete capacity or sporting ceiling is added by this fallback. */
export function buildWeeklySlotLayout(quota: WeeklyQuota, floors: SizingFloors, weekType: WeekType, opts: SlotLayoutOptions = {}): WeeklySlotLayout {
  const deficit = (layout: WeeklySlotLayout) => {
    const slots = layout.days.flatMap(d => d.slots);
    const effective = effectiveSessionQuota(quota, slots.filter(s => s.sport === "brick").length);
    return Math.max(0, effective.totalSessions.min - slots.length)
      + (["swim", "bike", "run", "brick", "strength"] as const).reduce((n, sport) =>
        n + Math.max(0, (sport === "bike" ? effective.bike.min : quota[sport].min)
          - slots.filter(s => s.sport === sport).length), 0);
  };
  const preferred = buildLayout(quota, floors, weekType, opts);
  if (deficit(preferred) === 0) return preferred;
  const available = buildLayout(quota, floors, weekType, opts, true);
  const best = deficit(available) < deficit(preferred) ? available : preferred;
  if (!deficit(best)) return best;
  return solveRequiredSlots(best, quota, opts) ?? best;
}

/** Bounded local fallback: solve only calendar placement of existing quota
 * ranges. Long-session anchors, rest days and sporting exclusions stay fixed.
 * No generated session is removed: this runs before any model output exists. */
function solveRequiredSlots(source: WeeklySlotLayout, quota: WeeklyQuota, opts: SlotLayoutOptions): WeeklySlotLayout | null {
  const days = source.days.map(d => ({ ...d, slots: d.slots.filter(s => s.isLongSession||s.isRaceEvent).map(s => ({ ...s })) }));
  const sports: LayoutSport[] = ["strength", "run", "bike", "swim", "brick"];
  const templates = source.days.flatMap(d => d.slots).filter(s => !s.isLongSession&&!s.isRaceEvent);
  // Strength and brick each occupy their own day, with at most one other
  // session under the existing placement rules. This is a capacity proof,
  // not a frequency/volume reduction.
  if(!hasWeeklyCalendarCapacity(quota,days.filter(d=>!d.isRest).length))return null;
  let nodes = 0;
  const visited = new Set<string>();
  const count = (sport: LayoutSport) => days.reduce((n,d) => n+d.slots.filter(s => s.sport===sport).length,0);
  const fits = (index: number, sport: LayoutSport) => {
    const day=days[index], slots=day.slots;
    if(slots.length===1 && quota.maxDoubleDaysPerWeek!==undefined && days.filter(d=>d.slots.length>=2).length>=quota.maxDoubleDaysPerWeek)return false;
    if(opts.maintenance && sport==="bike" && days[(index+1)%7].slots.some(s=>s.sport==="run"&&s.isLongSession))return false;
    if(day.isRest || slots.length>=quota.maxSessionsPerDay || slots.some(s=>s.sport===sport))return false;
    if((opts.dayBans??[]).some(b=>b.day===day.dayName && (b.sport==="any" || b.sport===sport || (sport==="brick" && (b.sport==="bike" || b.sport==="run")))))return false;
    if((sport==="run" || sport==="bike") && slots.some(s=>s.sport==="brick"))return false;
    if(sport==="brick" && slots.some(s=>s.sport==="run" || s.sport==="bike"))return false;
    if(slots.some(s=>s.sport==="strength") && slots.length>=2)return false;
    if(sport==="strength" && (slots.length>1 || slots.some(s=>s.sport==="brick") || day.dayName==="vendredi" || days[(index+1)%7].slots.some(s=>s.isLongSession && (s.sport==="bike" || s.sport==="brick"))))return false;
    if(sport==="brick" && slots.some(s=>s.sport==="strength"))return false;
    return true;
  };
  const search = (): boolean => {
    if(++nodes>50000)return false;
    const signature=days.map(d=>d.slots.map(s=>s.sport).sort().join(",")).join("|");
    if(visited.has(signature))return false;
    visited.add(signature);
    const effective=effectiveSessionQuota(quota,count("brick"));
    const total=days.reduce((n,d)=>n+d.slots.length,0);
    if(total>effective.totalSessions.max || days.filter(d=>d.slots.length>0).length>7-quota.minFullRestDays)return false;
    if(sports.some(s=>count(s)>(s==="bike"?effective.bike.max:quota[s].max)))return false;
    const needs=sports.map(sport=>({sport,need:Math.max(0,(sport==="bike"?effective.bike.min:quota[sport].min)-count(sport)),options:days.flatMap((_,i)=>fits(i,sport)?[i]:[])}));
    if(needs.some(s=>s.need>s.options.length))return false;
    const required=needs.filter(s=>s.need>0).sort((a,b)=>(a.options.length-a.need)-(b.options.length-b.need));
    if(!required.length && total>=effective.totalSessions.min)return true;
    const choices=required.length?[required[0]]:needs.filter(s=>count(s.sport)<Math.min(source.targetsBySport[s.sport],s.sport==="bike"?effective.bike.max:quota[s.sport].max));
    for(const choice of choices)for(const index of choice.options){
      const prototypes=templates.filter(s=>s.sport===choice.sport);
      const nonLongCount=days.flatMap(d=>d.slots).filter(s=>s.sport===choice.sport&&!s.isLongSession).length;
      const prototype=prototypes[nonLongCount];
      days[index].slots.push(prototype?{...prototype}:prototypes[0]?{...prototypes[0],isKeySession:false}:(choice.sport==="run"&&(source.weekType==="race"||source.weekType==="taper"))?{sport:"run",isActivation:true,minDurationMin:20,maxDurationMin:30}:{sport:choice.sport});
      if(search())return true;
      days[index].slots.pop();
    }
    return false;
  };
  return search()?{...source,days}:null;
}

const DAY_LABEL: Record<DayName, string> = {
  lundi: "Lun", mardi: "Mar", mercredi: "Mer", jeudi: "Jeu",
  vendredi: "Ven", samedi: "Sam", dimanche: "Dim",
};
const SPORT_LABEL: Record<LayoutSport, string> = {
  swim: "NAT", bike: "VÉLO", run: "CAP", brick: "BRICK", strength: "RENFO",
};

/** Sérialise le layout en ligne compacte pour le prompt. */
export function formatWeeklySlotLayoutLine(weekNumber: number, layout: WeeklySlotLayout): string {
  const parts = layout.days.map(d => {
    if (d.isRest) return `${DAY_LABEL[d.dayName]}: repos`;
    if (d.slots.length === 0) return `${DAY_LABEL[d.dayName]}: libre`;
    const inner = d.slots.map(s => {
      const tags: string[] = [SPORT_LABEL[s.sport]];
      if (s.isRaceEvent) tags.push("COMPÉTITION DÉCLARÉE — événement officiel (custom=true, catalogId=null), pas une activation ni une simulation");
      else if (s.isLongSession) tags.push(s.maxDurationMin ? `SL ${s.minDurationMin ?? "?"}-${s.maxDurationMin}min (décharge : ne pas reconduire la SL des semaines de charge)` : `SL ≥${s.minDurationMin ?? "?"}min`);
      else if (s.isActivation) tags.push(`(activation ${s.minDurationMin ?? 20}-${s.maxDurationMin ?? 30}min : Z1 + 4-5×30" allure course)`);
      else if (s.isKeySession) tags.push("(qualité) priorité : dose selon domaine/récupération, pas intensité obligatoire");
      return tags.join(" ");
    }).join(" + ");

    return `${DAY_LABEL[d.dayName]}: ${inner}`;
  });
  return `Semaine ${weekNumber} (${layout.weekType}) — structure IMPOSÉE : ${parts.join(" · ")}`;
}

/**
 * Construit le bloc LAYOUT complet pour un chunk (plusieurs semaines).
 * Formule d'injection : contrainte non-négociable dans le userPrompt.
 */
export function buildLayoutPromptBlock(
  weeksScope: number[],
  layoutsByWeek: Record<number, WeeklySlotLayout>,
): string {
  const lines: string[] = [];
  lines.push("📅 SQUELETTE JOUR (IMPOSÉ par le moteur — remplis chaque créneau avec une séance du catalogue du bon sport ; ne déplace, n'ajoute et ne retire AUCUN créneau) :");
  for (const w of weeksScope) {
    const l = layoutsByWeek[w];
    if (!l) continue;
    lines.push(formatWeeklySlotLayoutLine(w, l));
  }
  return lines.join("\n");
}

/**
 * Compare le layout attendu aux séances réellement générées sur la semaine.
 * Retourne les jours où le sport dominant diverge du slot attendu.
 * v1 : sportif seulement (on ne vérifie pas isLongSession ni durée ici — les
 * floors s'en chargent). Warning "layout_drift".
 *
 * Fix A5 (audit "génération de plan IA") : `observedKeyByDay`, quand fourni,
 * ajoute une seconde vérification — un jour marqué "qualité" au layout
 * (`slot.isKeySession`) mais dont AUCUNE séance observée n'est réellement
 * une séance clé (isKeySession structuré) est aussi signalé en drift. Ce
 * signal `isKeySession` du layout n'était jusqu'ici jamais lu en aval — la
 * comparaison ne portait que sur l'ensemble des sports présents par jour.
 * Vérifié seulement quand les sports du jour correspondent déjà (sinon la
 * divergence de sport, déjà détectée ci-dessus, suffit à expliquer le jour).
 */
export function diffLayoutVsWeek(
  layout: WeeklySlotLayout,
  observedByDay: Map<string, string[]>,
  observedKeyByDay?: Map<string, boolean>,
): Array<{ dayName: DayName; expected: string; observed: string }> {
  const drifts: Array<{ dayName: DayName; expected: string; observed: string }> = [];
  for (const d of layout.days) {
    // PHASE 2A.2 fix 1 — jour "libre" (slots vides, non-repos) : le modèle est
    // libre d'ajouter ou non une séance → pas de drift possible.
    if (!d.isRest && d.slots.length === 0) continue;
    const expected = d.isRest ? ["rest"] : d.slots.map(s => s.sport).sort();
    // Normalisation casse (Mardi / mardi) + accents inutile ici (ASCII).
    const dayKeyLower = d.dayName.toLocaleLowerCase("fr-FR");
    const raw = observedByDay.get(d.dayName) ?? observedByDay.get(dayKeyLower) ?? [];
    const observed = raw.length === 0 ? ["rest"] : [...raw].sort();
    // Comparaison ensembliste multi-slot (autoriser ordre différent)
    const sameSize = expected.length === observed.length;
    const sameSet = sameSize && expected.every((s, i) => s === observed[i]);
    if (!sameSet) {
      drifts.push({
        dayName: d.dayName,
        expected: expected.join("+"),
        observed: observed.join("+"),
      });
      continue;
    }
    if (observedKeyByDay && !d.isRest && d.slots.some(s => s.isKeySession)) {
      const hasObservedKey = observedKeyByDay.get(d.dayName) ?? observedKeyByDay.get(dayKeyLower) ?? false;
      if (!hasObservedKey) {
        drifts.push({
          dayName: d.dayName,
          expected: "qualité (isKeySession)",
          observed: "séance non-clé",
        });
      }
    }
  }
  return drifts;
}
