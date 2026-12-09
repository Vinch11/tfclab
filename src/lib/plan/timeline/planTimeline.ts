/**
 * Ligne du temps physiologique d'un plan généré.
 * Modèle pur (aucun calcul inventé) + rendu SVG partagé par l'écran,
 * l'impression et les exports. Domaines = doctrine TFCL (LT1 → MLSS → VO₂max).
 */
import type { ParsedPlan, ParsedSession } from "@/lib/aiPlanParser";
import type { MetabolicDomain } from "@/lib/zones/tfclDoctrine";
import { weeklyTimeBreakdown } from '../weeklyTimeBreakdown';
import { isRaceDaySession } from '../../../../supabase/functions/_shared/raceDayIdentity';

export type TimelineDomain = Extract<MetabolicDomain, "moderate" | "heavy" | "severe"> | "strength" | "unclassified";

export interface TimelineWeek {
  weekNumber: number;
  phase: string;
  volumeMin: number | null;
  competitionMin: number;
  domains: Record<TimelineDomain, number>; // minutes
  keySessions: number;
  isRecovery: boolean;
  isTaper: boolean;
  isRace: boolean;
}

const RECOVERY_RE = /(décharge|decharge|récupération|recuperation|deload|recovery|affûtage|affutage|taper)/i;

/**
 * Texte de prescription d'une séance, sans le déroulé détaillé relu dans Nolio
 * (« Déroulé : » ajouté par templateToPlan). Ce déroulé donne des % VMA à chaque pas,
 * échauffement et lignes droites compris : le lire classerait tout footing en « sévère ».
 */
export function prescriptionText(details: string | undefined): string {
  return (details ?? "").split(/\n+Déroulé :\n/)[0];
}

export function classifySession(s: ParsedSession): TimelineDomain {
  if (/strength|force|renfo/i.test(s.sport)) return "strength";
  const zones = (s.zones ?? []).map((z) => z.toUpperCase());
  if (zones.length) {
    if (zones.some((z) => /^Z(4B|5|6|7)/.test(z))) return "severe";
    if (zones.some((z) => /^Z(3|4A|4)/.test(z))) return "heavy";
    if (zones.some((z) => /^Z(1|2)/.test(z))) return "moderate";
  }
  const t = `${s.title} ${prescriptionText(s.details)}`;
  if (/(vo2|vo₂|vma|tabata|sprint|pma|map\b|\bz5\b|anaérob|anaerob)/i.test(t)) return "severe";
  // AS42 / AS21 : allure spécifique marathon / semi, notation courante des plans de course.
  if (/(seuil|threshold|tempo|mlss|sous-seuil|sweet|\bz3\b|\bz4|allure\s+(semi|marathon|course)|race[- ]pace|\bas\s?(42|21)\b)/i.test(t)) return "heavy";
  // EF : endurance fondamentale.
  if (/(endurance|footing|fondamental|easy|facile|récup|recup|lt1|\bz1\b|\bz2\b|technique|long|\bef\b)/i.test(t)) return "moderate";
  return "unclassified";
}

export function buildPlanTimeline(plan: ParsedPlan): TimelineWeek[] {
  const weeks = [...plan.weeks].sort((a, b) => a.weekNumber - b.weekNumber);
  const out: TimelineWeek[] = weeks.map((w) => {
    const domains: Record<TimelineDomain, number> = { moderate: 0, heavy: 0, severe: 0, strength: 0, unclassified: 0 };
    let keys = 0;
    let race = false;
    for (const s of w.sessions) {
      if (s.isRest) continue;
      if (s.isKeySession) keys++;
      if (isRaceDaySession(s)) { race = true; continue; }
      const d = typeof s.durationMin === "number" && s.durationMin > 0 ? s.durationMin : 0;
      if (d > 0) domains[classifySession(s)] += d;
    }
    const time = weeklyTimeBreakdown(w.sessions);
    const vol = time.missing > 0 ? null : time.endurance;
    return {
      weekNumber: w.weekNumber,
      phase: w.phase,
      volumeMin: vol,
      competitionMin: time.competition,
      domains,
      keySessions: keys,
      isRecovery: RECOVERY_RE.test(`${w.theme} ${w.phase}`),
      isTaper: /(affûtage|affutage|taper|pré-course|pre-race)/i.test(`${w.theme} ${w.phase}`),
      isRace: race,
    };
  });
  // Semaine allégée détectée par le volume (≥ 25 % sous la moyenne des 3 précédentes).
  out.forEach((w, i) => {
    if (w.isRecovery || w.volumeMin == null || i < 3) return;
    const prev = out.slice(i - 3, i).map((p) => p.volumeMin).filter((v): v is number => v != null);
    if (prev.length === 3) {
      const avg = prev.reduce((a, b) => a + b, 0) / 3;
      if (avg > 0 && w.volumeMin <= avg * 0.75) w.isRecovery = true;
    }
  });
  return out;
}

export interface TimelinePalette {
  text: string; muted: string; grid: string; bg: string;
  moderate: string; heavy: string; severe: string; strength: string; unclassified: string;
  recovery: string; race: string; phases: string[];
}

export const PRINT_TIMELINE_PALETTE: TimelinePalette = {
  text: "#14131A", muted: "#6E6B78", grid: "#E7E4DC", bg: "#FFFFFF",
  moderate: "#1F9D6B", heavy: "#D4711C", severe: "#D0433A", strength: "#5C5966", unclassified: "#C9C5BB",
  recovery: "#5555E0", race: "#14131A",
  phases: ["#EDEDFC", "#E6F4EE", "#FCEFE3", "#FBE7E5", "#F2F0E9", "#E8F0FE"],
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));
const fmtH = (m: number) => `${Math.floor(m / 60)}h${String(Math.round(m % 60)).padStart(2, "0")}`;

export const DOMAIN_LABELS: Record<TimelineDomain, string> = {
  moderate: "Endurance facile (sous LT1)",
  heavy: "Tempo / seuil (LT1 → MLSS)",
  severe: "Intense (au-delà de la MLSS, VO₂max)",
  strength: "Renforcement",
  unclassified: "Intensité non précisée",
};

export interface TimelinePhaseRange { name: string; weeks: string; objective?: string }

interface PhaseSegment { label: string; start: number; end: number; objective?: string }

/** Segments de phases : plages déclarées du plan si disponibles, sinon phase de chaque semaine. */
export function buildPhaseSegments(weeks: TimelineWeek[], ranges?: TimelinePhaseRange[], dp: (p: string) => string = (p) => p): PhaseSegment[] {
  const parsed = (ranges ?? []).map((r): PhaseSegment | null => {
    const nums = (r.weeks || "").match(/\d+/g)?.map(Number) ?? [];
    if (!nums.length) return null;
    return { label: r.name.replace(/^(Phase|Bloc)\s*\d+\s*[:\-–—]\s*/i, ""), start: nums[0], end: Math.max(nums[1] ?? nums[0], nums[0]), objective: r.objective };
  }).filter((x): x is PhaseSegment => !!x).sort((a, b) => a.start - b.start);
  if (parsed.length >= 2) return parsed;
  const out: PhaseSegment[] = [];
  for (const w of weeks) {
    const last = out[out.length - 1];
    const label = dp(w.phase || "—");
    if (last && last.label === label && last.end === w.weekNumber - 1) last.end = w.weekNumber;
    else out.push({ label, start: w.weekNumber, end: w.weekNumber });
  }
  return out;
}

const fmtVol = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 >= 5 ? String(Math.round(m % 60)).padStart(2, "0") : ""}` : `${Math.round(m)}'`);
export const wrap = (t: string, px: number, fs: number, maxLines: number): string[] => {
  const max = Math.max(3, Math.floor(px / (fs * 0.55)));
  const words = t.split(/\s+/); const lines: string[] = []; let cur = "";
  for (const w of words) { if (!cur) cur = w; else if ((cur + " " + w).length <= max) cur += " " + w; else { lines.push(cur); cur = w; } }
  if (cur) lines.push(cur);
  const out = lines.slice(0, maxLines).map((l) => (l.length > max ? l.slice(0, max - 1) + "…" : l));
  if (lines.length > maxLines) out[maxLines - 1] = clip(out[maxLines - 1] + "…", px, fs);
  return out;
};
export const clip = (t: string, px: number, fs: number) => { const max = Math.floor(px / (fs * 0.56)); return t.length <= max ? t : max <= 2 ? "" : t.slice(0, max - 1) + "…"; };

const MONTHS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const addDays = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const dLong = (d: Date) => `${d.getDate()} ${MONTHS[d.getMonth()]}`;
const dShort = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;

interface Chantier { rank: number; name: string; block: string; keySessions: string; start: number; end: number }
function readChantiers(plan: ParsedPlan): Chantier[] {
  return (plan.strategicRecap?.limiters ?? []).map((l): Chantier | null => {
    const nums = (l.weeks || "").match(/\d+/g)?.map(Number) ?? [];
    return nums.length ? { rank: l.rank, name: l.name, block: l.block, keySessions: l.keySessions, start: nums[0], end: Math.max(nums[nums.length > 1 ? 1 : 0], nums[0]) } : null;
  }).filter((x): x is Chantier => !!x).sort((a, b) => a.rank - b.rank);
}

/**
 * Frise à lignes nommées, lisible par coach et athlète :
 * Phases (avec dates) · Chantier de la semaine · Charge (courbe) · Repères (allège / affûte / course) · Semaines.
 * Pixels réels (colonne 44 px) à l'écran ; mode `fluid` pour l'impression.
 */
export function renderPlanTimelineSVG(
  plan: ParsedPlan,
  opts: { palette?: TimelinePalette; displayPhase?: (p: string) => string; phases?: TimelinePhaseRange[]; fluid?: boolean; startDate?: Date; width?: number; hideChantiers?:boolean; maxVolume?:number } = {},
): string {
  const P = opts.palette ?? PRINT_TIMELINE_PALETTE;
  const weeks = buildPlanTimeline(plan);
  if (weeks.length === 0) return "";
  const n = weeks.length;
  const labelW = 86;
  const colW = opts.fluid ? Math.max(18, 900 / n) : Math.max(52, opts.width ? (opts.width - 90) / n : 52);
  const fs = 12;
  const W = labelW + n * colW + 4;
  const rows = opts.hideChantiers
    ? {phase:[0,50],chantier:[56,0],charge:[64,120],marks:[190,22],week:[216,34]} as const
    : { phase: [0, 50], chantier: [56, 58], charge: [122, 120], marks: [248, 22], week: [274, 34] } as const;
  const H = opts.hideChantiers?254:312;
  const first = weeks[0].weekNumber;
  const xOf = (wk: number) => labelW + (wk - first) * colW;
  const wDate = (wk: number) => (opts.startDate ? addDays(opts.startDate, (wk - 1) * 7) : null);
  const o: string[] = [];
  o.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${opts.fluid ? 'width="100%"' : `width="${W}" height="${H}"`} role="img" aria-label="Timeline de la périodisation" style="font-family:-apple-system,'Segoe UI',sans-serif;display:block">`);
  // Libellés de lignes
  const rowLabel = (key: keyof typeof rows, t: string, sub?: string) => {
    const [y, h] = rows[key];
    o.push(`<text x="0" y="${y + h / 2 + (sub ? -2 : 4)}" font-size="${fs - 1}" font-weight="700" fill="${P.muted}" letter-spacing="0.4">${t}</text>`);
    if (sub) o.push(`<text x="0" y="${y + h / 2 + 11}" font-size="${fs - 3}" fill="${P.muted}">${sub}</text>`);
    o.push(`<line x1="${labelW - 6}" x2="${W}" y1="${y + h + 2}" y2="${y + h + 2}" stroke="${P.grid}" stroke-dasharray="2 3"/>`);
  };
  rowLabel("phase", "PHASES");
  if(!opts.hideChantiers)rowLabel("chantier", "CHANTIER", "de la semaine");
  rowLabel("charge", "CHARGE", "volume / semaine");
  rowLabel("marks", "REPÈRES");
  rowLabel("week", "SEMAINES");

  // 1. Phases avec dates
  buildPhaseSegments(weeks, opts.phases, opts.displayPhase).forEach((seg, i) => {
    const s0 = Math.max(seg.start, first), e0 = Math.min(seg.end, first + n - 1);
    if (e0 < s0) return;
    const [y, h] = rows.phase;
    const x = xOf(s0) + 1, w = (e0 - s0 + 1) * colW - 2;
    const d0 = wDate(seg.start), d1 = wDate(seg.end);
    const when = d0 && d1 ? `${dLong(d0)} → ${dLong(addDays(d1, 6))}` : seg.start === seg.end ? `S${seg.start}` : `S${seg.start}–S${seg.end}`;
    const nb = seg.end - seg.start + 1;
    o.push(`<g><title>${esc(seg.label)} — ${when} (${nb} sem)${seg.objective ? "\n" + esc(seg.objective) : ""}</title><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${P.phases[i % P.phases.length]}" stroke="${P.grid}"/>`);
    wrap(seg.label,w-12,fs,2).forEach((line,li)=>o.push(`<text x="${x + 7}" y="${y + 14 + li*13}" font-size="${fs}" font-weight="700" fill="${P.text}">${esc(line)}</text>`));
    o.push(`<text x="${x + 7}" y="${y + 44}" font-size="${fs - 1.5}" fill="${P.muted}">${esc(clip(`${when} · ${nb} sem`, w - 12, fs - 1.5))}</text></g>`);
  });

  // 2. Chantier prioritaire actif chaque semaine (segments fusionnés)
  const ch = readChantiers(plan);
  const active = weeks.map((w) => ch.filter((c) => w.weekNumber >= c.start && w.weekNumber <= c.end));
  if(!opts.hideChantiers) {
    const [y, h] = rows.chantier;
    let i = 0;
    if (!ch.length) {
      // Repli : chantier lu dans le thème de chaque semaine (« Build - Charge 2 : Densification Seuil & SFR »).
      const themes = plan.weeks.slice().sort((p1, p2) => p1.weekNumber - p2.weekNumber).map((wk) => {
        const t = (wk.theme || "").trim();
        const k = t.indexOf(":");
        return (k >= 0 ? t.slice(k + 1) : t.replace(/^(semaine|week|s)\s*\d+\s*[-–—]?\s*/i, "")).trim();
      });
      let a = 0;
      let any = false;
      while (a < n) {
        let b = a;
        while (b + 1 < n && themes[b + 1] === themes[a]) b++;
        if (themes[a]) {
          any = true;
          const x = xOf(weeks[a].weekNumber) + 1, w = (b - a + 1) * colW - 2;
          o.push(`<g><title>Chantier ${a === b ? `S${weeks[a].weekNumber}` : `S${weeks[a].weekNumber}–S${weeks[b].weekNumber}`} : ${esc(themes[a])}</title><rect x="${x}" y="${y + 2}" width="${w}" height="${h - 4}" rx="6" fill="${P.phases[0]}" stroke="${P.recovery}" stroke-opacity="${weeks[a].isRecovery || weeks[a].isTaper ? 0.3 : 0.8}"/><rect x="${x}" y="${y + 2}" width="4" height="${h - 4}" rx="2" fill="${P.recovery}" opacity="${weeks[a].isRecovery || weeks[a].isTaper ? 0.35 : 1}"/>`);
          const cfs = fs - 1.5, lines = wrap(themes[a], w - 12, cfs, 3), lh = cfs + 3, y0 = y + h / 2 - ((lines.length - 1) * lh) / 2 + cfs / 3;
          lines.forEach((ln, li) => o.push(`<text x="${x + 9}" y="${y0 + li * lh}" font-size="${cfs}" font-weight="600" fill="${P.text}">${esc(ln)}</text>`));
          o.push(`</g>`);
        }
        a = b + 1;
      }
      if (!any) o.push(`<text x="${labelW + 4}" y="${y + h / 2 + 4}" font-size="${fs - 1}" fill="${P.muted}">Aucun chantier identifiable dans ce plan</text>`);
    }
    while (ch.length && i < n) {
      const top = active[i][0];
      let j = i;
      while (j + 1 < n && (active[j + 1][0]?.rank ?? -1) === (top?.rank ?? -1)) j++;
      if (top) {
        const x = xOf(weeks[i].weekNumber) + 1, w = (j - i + 1) * colW - 2;
        const others = Array.from(new Set(active.slice(i, j + 1).flat().filter((c) => c !== top).map((c) => c.name)));
        o.push(`<g><title>Chantier prioritaire : ${esc(top.name)} (#${top.rank}) — ${esc(top.block)}${top.keySessions ? "\nSéances clés : " + esc(top.keySessions) : ""}${others.length ? "\nAussi entretenu : " + esc(others.join(", ")) : ""}</title>`);
        o.push(`<rect x="${x}" y="${y + 3}" width="${w}" height="${h - 6}" rx="${(h - 6) / 2}" fill="${P.recovery}" opacity="${top.rank === 1 ? 1 : 0.7}"/>`);
        o.push(`<text x="${x + 10}" y="${y + h / 2 + 4}" font-size="${fs - 0.5}" font-weight="600" fill="${P.bg === "transparent" ? "hsl(var(--primary-foreground))" : "#FFFFFF"}">${esc(clip(top.name + (others.length ? ` + ${others.length}` : ""), w - 18, fs - 0.5))}</text></g>`);
      }
      i = j + 1;
    }
  }

  // 3. Charge : courbe du volume
  {
    const [y, h] = rows.charge;
    const vols = weeks.map((w) => w.volumeMin);
    const maxVol = opts.maxVolume ?? Math.max(1, ...vols.map((v) => v ?? 0));
    const lo = opts.maxVolume ? 0 : Math.min(...vols.filter((v): v is number => v != null && v > 0), maxVol) * 0.6;
    const pt = (i: number) => [xOf(weeks[i].weekNumber) + colW / 2, y + h - 6 - Math.max(0, ((vols[i] ?? 0) - lo) / Math.max(1, maxVol - lo)) * (h - 28)] as const;
    const known = weeks.map((_, i) => i).filter((i) => vols[i] != null);
    if (known.length) {
      const line = known.map((i, k) => `${k ? "L" : "M"}${pt(i)[0].toFixed(1)},${pt(i)[1].toFixed(1)}`).join(" ");
      const [fx] = pt(known[0]), [lx] = pt(known[known.length - 1]);
      o.push(`<path d="${line} L${lx},${y + h} L${fx},${y + h} Z" fill="${P.moderate}" opacity="0.12"/>`);
      o.push(`<path d="${line}" fill="none" stroke="${P.moderate}" stroke-width="2.5" stroke-linejoin="round"/>`);
    }
    known.forEach((i) => {
      const w = weeks[i], [cx, cy] = pt(i), volume=vols[i];
      if(volume==null)return;
      const c = w.isRace ? P.race : w.isTaper ? P.heavy : w.isRecovery ? P.recovery : P.moderate;
      o.push(`<g><title>S${w.weekNumber} : ${fmtVol(volume)}${w.keySessions ? ` · ${w.keySessions} séance(s) clé(s)` : ""}</title><circle cx="${cx}" cy="${cy}" r="${w.isRecovery || w.isTaper ? 4.5 : 3.5}" fill="${w.isRecovery || w.isTaper ? (P.bg === "transparent" ? "hsl(var(--background))" : "#FFFFFF") : c}" stroke="${c}" stroke-width="2"/>`);
      if (colW >= 34) o.push(`<text x="${cx}" y="${cy - 8}" font-size="${fs - 2}" text-anchor="middle" fill="${P.text}">${fmtVol(volume)}</text>`);
      o.push(`</g>`);
    });
  }

  // 4. Repères + 5. Semaines
  weeks.forEach((w) => {
    const cx = xOf(w.weekNumber) + colW / 2;
    const [my, mh] = rows.marks;
    const mark = w.isRace ? ["🏁 course", P.race] : w.isTaper ? ["affûte", P.heavy] : w.isRecovery ? ["allège", P.recovery] : null;
    if (mark) o.push(`<text x="${cx}" y="${my + mh / 2 + 4}" font-size="${fs - 2}" font-weight="700" text-anchor="middle" fill="${mark[1]}">${colW >= 34 || mark[0].startsWith("🏁") ? mark[0].replace("🏁 course", colW >= 40 ? "🏁 course" : "🏁") : mark[0][0].toUpperCase()}</text>`);
    const [wy] = rows.week;
    const skip = colW < 24 && w.weekNumber % 2 === 0;
    if (!skip) {
      o.push(`<text x="${cx}" y="${wy + 14}" font-size="${fs - 1}" font-weight="700" text-anchor="middle" fill="${P.text}">S${w.weekNumber}</text>`);
      const d = wDate(w.weekNumber);
      if (d && colW >= 30) o.push(`<text x="${cx}" y="${wy + 28}" font-size="${fs - 3}" text-anchor="middle" fill="${P.muted}">${dShort(d)}</text>`);
    }
  });
  o.push(`</svg>`);
  return o.join("");
}

/** Légende HTML (partagée écran / impression). */
export function timelineLegendItems(P: TimelinePalette = PRINT_TIMELINE_PALETTE): { color: string; label: string }[] {
  return (["moderate", "heavy", "severe", "strength", "unclassified"] as TimelineDomain[]).map((d) => ({ color: P[d], label: DOMAIN_LABELS[d] }));
}

/** Bloc HTML imprimable : version imprimée de la « Timeline de la périodisation ». */
export function renderPlanTimelineHTML(plan: ParsedPlan, displayPhase?: (p: string) => string, startDate?: Date, options:{palette?:TimelinePalette;screen?:boolean;phases?:TimelinePhaseRange[]}={}): string {
  const weeks=buildPlanTimeline(plan);
  if(!weeks.length)return '';
  const P=options.palette??PRINT_TIMELINE_PALETTE;
  const phases=options.phases??plan.phases;
  const phaseRows=buildPhaseSegments(weeks,phases,displayPhase).map(p=>{
    const dates=startDate?`${dLong(addDays(startDate,(p.start-1)*7))} – ${dLong(addDays(startDate,p.end*7-1))}`:'';
    return `<li><strong>${esc(p.label)}</strong><span>S${p.start}–S${p.end}${dates?' · '+esc(dates):''}</span>${p.objective?`<small>${esc(p.objective)}</small>`:''}</li>`;
  }).join('');
  const maxVolume=Math.max(1,...weeks.map(w=>w.volumeMin??0));
  const ch=readChantiers(plan);
  const blocks:string[]=[];
  for(let i=0;i<weeks.length;i+=8){
    const window=weeks.slice(i,i+8),numbers=new Set(window.map(w=>w.weekNumber));
    const slice={...plan,weeks:plan.weeks.filter(w=>numbers.has(w.weekNumber))};
    const svg=renderPlanTimelineSVG(slice,{palette:P,displayPhase,phases,fluid:true,startDate,hideChantiers:true,maxVolume});
    const rows=window.map(w=>{
      const original=plan.weeks.find(x=>x.weekNumber===w.weekNumber);
      const active=ch.filter(c=>w.weekNumber>=c.start&&w.weekNumber<=c.end);
      const title=active.length?active.map(c=>c.name).join(' · '):original?.theme?.trim()||'Non renseigné';
      const date=startDate?`${dLong(addDays(startDate,(w.weekNumber-1)*7))} – ${dLong(addDays(startDate,(w.weekNumber-1)*7+6))}`:'';
      const mark=w.isRace?'Course':w.isTaper?'Affûtage':w.isRecovery?'Allégée':'';
      return `<tr><th scope="row">S${w.weekNumber}<small>${esc(date)}</small></th><td>${esc(title)}${mark?`<small>${mark}</small>`:''}</td><td>${w.volumeMin==null?'Non renseigné':fmtH(w.volumeMin)}${w.competitionMin>0?`<small>Compétition : ${fmtH(w.competitionMin)} (à part)</small>`:''}</td></tr>`;
    }).join('');
    blocks.push(`<section class="timeline-window" style="break-inside:avoid;page-break-inside:avoid;margin:0 0 24px"><h3 style="font-size:14px;margin:0 0 12px;color:${P.text}">S${window[0].weekNumber} – S${window[window.length-1].weekNumber}</h3><div class="timeline-chart" ${options.screen?'tabindex="0" role="region" aria-label="Courbe de charge, semaines '+window[0].weekNumber+' à '+window[window.length-1].weekNumber+'"':''}>${svg}</div><table aria-label="Chantiers et volumes hebdomadaires"><thead><tr><th scope="col">Semaine</th><th scope="col">Chantier / objectif</th><th scope="col">Volume</th></tr></thead><tbody>${rows}</tbody></table></section>`);
  }
  return `<div class="plan-timeline"><style>
  .plan-timeline table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:12px;color:${P.text}}
  .plan-timeline th,.plan-timeline td{padding:9px 8px;text-align:left;border-bottom:1px solid ${P.grid};vertical-align:top;overflow-wrap:anywhere}
  .plan-timeline th:first-child{width:24%}.plan-timeline th:last-child{width:16%}
  .plan-timeline small{display:block;margin-top:4px;font-size:11px;font-weight:400;color:${P.muted}}
  .plan-timeline .timeline-phases{list-style:none;padding:0;margin:0 0 20px;display:grid;gap:10px;color:${P.text};font-size:13px}
  .plan-timeline .timeline-phases li{border-left:3px solid ${P.recovery};padding-left:10px;overflow-wrap:anywhere}
  .plan-timeline .timeline-phases span{display:block;margin-top:3px;color:${P.muted};font-size:12px}
  .plan-timeline .timeline-chart{overflow-x:auto;margin-bottom:12px}.plan-timeline .timeline-chart svg{min-width:760px}
  .plan-timeline .timeline-chart:focus-visible{outline:2px solid ${P.recovery};outline-offset:2px}
  @media print{.plan-timeline .timeline-chart svg{min-width:0!important}.plan-timeline .timeline-chart{overflow:visible}}
  </style>${options.screen?'':'<h2>Timeline de la périodisation</h2>'}<ul class="timeline-phases" aria-label="Phases et dates du plan">${phaseRows}</ul>${blocks.join('')}</div>`;
}
