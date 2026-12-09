/**
 * Planification en un coup d'œil (09/12/2026) : une seule frise, une colonne par semaine,
 * qui aligne phases et chantiers, charge (heures par domaine d'intensité + RPE × min),
 * séances clés, repères (tests, allègement, course, hausses de volume) et limiteurs travaillés.
 * SVG en texte, partagé par l'écran (couleurs du thème) et l'impression (couleurs fixes).
 * Affichage seul : toutes les valeurs viennent de `buildPlanOverview`.
 */
import { clip, wrap } from "@/lib/plan/timeline/planTimeline";
import type { LimiterOverview, PlanOverview, WeekOverview } from "@/lib/nolioPlan/planOverview";

export interface BoardPalette {
  text: string; muted: string; grid: string; bg: string; accent: string; warn: string;
  moderate: string; heavy: string; severe: string; unclassified: string; strength: string;
  phases: string[];
}

const v = (t: string, a = 1) => (a === 1 ? `hsl(var(--${t}))` : `hsl(var(--${t}) / ${a})`);
export const SCREEN_BOARD_PALETTE: BoardPalette = {
  text: v("foreground"), muted: v("muted-foreground"), grid: v("border"), bg: v("background"), accent: v("primary"), warn: v("destructive"),
  moderate: v("success"), heavy: v("warning"), severe: v("destructive"), unclassified: v("muted-foreground", 0.3), strength: v("muted-foreground", 0.65),
  phases: [v("primary", 0.10), v("success", 0.12), v("warning", 0.14), v("destructive", 0.10), v("accent", 0.5), v("muted")],
};
export const PRINT_BOARD_PALETTE: BoardPalette = {
  text: "#14131A", muted: "#6E6B78", grid: "#E7E4DC", bg: "#FFFFFF", accent: "#5555E0", warn: "#D0433A",
  moderate: "#1F9D6B", heavy: "#D4711C", severe: "#D0433A", unclassified: "#C9C5BB", strength: "#8A8794",
  phases: ["#EDEDFC", "#E6F4EE", "#FCEFE3", "#FBE7E5", "#F2F0E9", "#E8F0FE"],
};

const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c] ?? c));
const fmtH = (min: number) => { const m = Math.round(min); return `${Math.floor(m / 60)}h${String(m % 60).padStart(2, "0")}`; };
const STATUS_TEXT: Record<LimiterOverview["status"], string> = { limiting: "limitant", acceptable: "sous-optimal", optimal: "dans la cible", unknown: "à confirmer" };

/** Chantier court d'une phase : première proposition de son texte Nolio. */
export function chantierLabel(description: string): string {
  const first = description.split(/\s*[.:;]\s|\s\(/)[0].trim();
  return first.length > 2 ? first : description.trim();
}

/** Séances clés d'une semaine : ≥ 4 min en sévère, sinon ≥ 10 min en lourd. */
export function keySessions(w: WeekOverview): { name: string; domain: "heavy" | "severe" }[] {
  return w.sessions.filter(s => s.sport !== "strength" && (s.domains.severe >= 4 || s.domains.heavy >= 10))
    .map(s => ({ name: s.name, domain: s.domains.severe >= 4 ? "severe" as const : "heavy" as const }));
}

export function renderPlanBoardSVG(o: PlanOverview, opts: { palette?: BoardPalette; start?: string | null; today?: string | null; width?: number } = {}): string {
  const P = opts.palette ?? PRINT_BOARD_PALETTE;
  const weeks = o.weeks;
  const n = weeks.length;
  if (!n) return "";
  const W = opts.width ?? 1120, L = 156, col = (W - L - 6) / n, fs = 11;
  const lim = o.limiters;
  const rows = { head: [0, 34], phase: [40, 62], charge: [110, 150], keys: [266, 30], marks: [300, 24], limHead: [330, 20] } as const;
  const limTop = rows.limHead[0] + rows.limHead[1] + 2, limH = 24;
  const H = limTop + Math.max(1, lim.length) * limH + 8;
  const x = (i: number) => L + i * col;
  const cx = (i: number) => x(i) + col / 2;
  const date = (i: number) => {
    if (!opts.start) return null;
    const d = new Date(`${opts.start}T12:00:00`); d.setDate(d.getDate() + i * 7); return d;
  };
  const dd = (d: Date) => `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
  const o2: string[] = [];
  o2.push(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="100%" role="img" aria-label="Planification en un coup d'œil" style="font-family:-apple-system,'Segoe UI',sans-serif;display:block">`);

  // Semaine en cours
  if (opts.start && opts.today) {
    const i = Math.floor((Date.parse(`${opts.today}T12:00:00`) - Date.parse(`${opts.start}T12:00:00`)) / (7 * 864e5));
    if (i >= 0 && i < n) o2.push(`<rect x="${x(i)}" y="0" width="${col}" height="${H}" fill="${P.accent}" opacity="0.08"/><text x="${cx(i)}" y="${H - 1}" font-size="8.5" text-anchor="middle" fill="${P.accent}">en cours</text>`);
  }

  // Libellés de lignes
  const label = (y: number, h: number, t: string, sub?: string) => {
    o2.push(`<text x="0" y="${y + h / 2 + (sub ? -2 : 4)}" font-size="${fs - 1}" font-weight="700" letter-spacing="0.4" fill="${P.muted}">${esc(t)}</text>`);
    if (sub) o2.push(`<text x="0" y="${y + h / 2 + 11}" font-size="${fs - 2.5}" fill="${P.muted}">${esc(sub)}</text>`);
  };
  label(rows.phase[0], rows.phase[1], "PHASES", "et chantier");
  label(rows.charge[0], rows.charge[1], "CHARGE", "barres h · courbe RPE×min");
  label(rows.keys[0], rows.keys[1], "SÉANCES CLÉS", "lourd · sévère · force");
  label(rows.marks[0], rows.marks[1], "REPÈRES");
  o2.push(`<text x="0" y="${rows.limHead[0] + 14}" font-size="${fs - 1}" font-weight="700" letter-spacing="0.4" fill="${P.muted}">LIMITEURS TRAVAILLÉS</text>`);
  for (const [y, h] of [rows.phase, rows.charge, rows.keys, rows.marks]) o2.push(`<line x1="0" x2="${W}" y1="${y + h + 3}" y2="${y + h + 3}" stroke="${P.grid}"/>`);

  // En-tête : semaines et dates
  weeks.forEach((w, i) => {
    o2.push(`<g><title>${esc(`S${w.week}${w.theme ? ` · ${w.theme}` : ""}`)}</title><text x="${cx(i)}" y="14" font-size="${fs}" font-weight="700" text-anchor="middle" fill="${P.text}">S${w.week}</text>`);
    const d = date(i);
    if (d && col >= 30) o2.push(`<text x="${cx(i)}" y="28" font-size="${fs - 2.5}" text-anchor="middle" fill="${P.muted}">${dd(d)}</text>`);
    o2.push(`</g>`);
  });

  // Phases : bande par bloc, nom + chantier ; séparateurs verticaux sur toute la hauteur
  o.blocks.forEach((b, k) => {
    const i0 = Math.max(0, b.start - 1), i1 = Math.min(n - 1, b.end - 1);
    if (i1 < i0) return;
    const [y, h] = rows.phase;
    const bx = x(i0) + 1, bw = (i1 - i0 + 1) * col - 2;
    const d0 = date(i0), d1 = date(i1);
    const when = d0 && d1 ? `${dd(d0)} → ${dd(new Date(d1.getTime() + 6 * 864e5))}` : `S${b.start}–S${b.end}`;
    o2.push(`<g><title>${esc(`${b.name} · ${when}\n${b.description}`)}</title><rect x="${bx}" y="${y}" width="${bw}" height="${h}" rx="7" fill="${P.phases[k % P.phases.length]}" stroke="${P.grid}"/>`);
    o2.push(`<text x="${bx + 7}" y="${y + 15}" font-size="${fs}" font-weight="700" fill="${P.text}">${esc(clip(b.name, bw - 12, fs))}</text>`);
    wrap(chantierLabel(b.description), bw - 12, fs - 1.5, 3).forEach((line, li) => o2.push(`<text x="${bx + 7}" y="${y + 29 + li * 11.5}" font-size="${fs - 1.5}" fill="${P.muted}">${esc(line)}</text>`));
    o2.push(`</g>`);
    if (k > 0) o2.push(`<line x1="${x(i0)}" x2="${x(i0)}" y1="${y}" y2="${H}" stroke="${P.muted}" stroke-opacity="0.35" stroke-dasharray="3 3"/>`);
  });

  // Charge : barres empilées (minutes) et courbe RPE × min, échelles propres
  {
    const [y, h] = rows.charge;
    const top = y + 14, hh = h - 14;
    const maxMin = Math.max(60, ...weeks.map(w => w.enduranceMin + w.strengthMin));
    const maxLoad = Math.max(1, ...weeks.map(w => w.foster));
    const step = maxMin > 720 ? 180 : maxMin > 360 ? 120 : 60;
    for (let m = step; m <= maxMin; m += step) {
      const gy = top + hh - (m / maxMin) * hh;
      o2.push(`<line x1="${L - 4}" x2="${W}" y1="${gy}" y2="${gy}" stroke="${P.grid}" stroke-dasharray="2 3"/><text x="${L - 7}" y="${gy + 3.5}" font-size="9" text-anchor="end" fill="${P.muted}">${m / 60} h</text>`);
    }
    const bw = Math.min(26, col * 0.6);
    weeks.forEach((w, i) => {
      let acc = 0;
      const segs: [number, string][] = [[w.domains.moderate, P.moderate], [w.domains.heavy, P.heavy], [w.domains.severe, P.severe], [w.unclassified, P.unclassified], [w.strengthMin, P.strength]];
      const tip = `S${w.week} · ${fmtH(w.enduranceMin)} d'endurance${w.strengthMin ? ` + ${fmtH(w.strengthMin)} de force` : ""}\nModéré ${fmtH(w.domains.moderate)} · lourd ${fmtH(w.domains.heavy)} · sévère ${fmtH(w.domains.severe)}${w.unclassified ? ` · non classé ${fmtH(w.unclassified)}` : ""}\nCharge ${Math.round(w.foster)} UA`;
      o2.push(`<g><title>${esc(tip)}</title>`);
      for (const [min, c] of segs) {
        if (min <= 0) continue;
        const y1 = top + hh - ((acc + min) / maxMin) * hh, y0 = top + hh - (acc / maxMin) * hh;
        acc += min;
        o2.push(`<rect x="${cx(i) - bw / 2}" y="${y1.toFixed(1)}" width="${bw}" height="${Math.max(0, y0 - y1).toFixed(1)}" fill="${c}"/>`);
      }
      if (col >= 34) o2.push(`<text x="${cx(i)}" y="${(top + hh - (acc / maxMin) * hh - 3).toFixed(1)}" font-size="9" text-anchor="middle" fill="${P.text}">${fmtH(w.enduranceMin)}</text>`);
      o2.push(`</g>`);
    });
    const ly = (f: number) => top + hh - (f / maxLoad) * hh;
    o2.push(`<path d="${weeks.map((w, i) => `${i ? "L" : "M"}${cx(i).toFixed(1)},${ly(w.foster).toFixed(1)}`).join(" ")}" fill="none" stroke="${P.accent}" stroke-width="2.2" stroke-linejoin="round"/>`);
    weeks.forEach((w, i) => o2.push(`<circle cx="${cx(i).toFixed(1)}" cy="${ly(w.foster).toFixed(1)}" r="2.8" fill="${P.bg}" stroke="${P.accent}" stroke-width="1.8"><title>S${w.week} : ${Math.round(w.foster)} UA</title></circle>`));
  }

  // Séances clés : une pastille par séance (orange lourd, rouge sévère), carré gris par séance de force
  weeks.forEach((w, i) => {
    const [y, h] = rows.keys;
    const keys = keySessions(w);
    const marks: string[] = [...keys.map(k => k.domain === "severe" ? P.severe : P.heavy), ...Array(w.strengthSessions).fill("strength")];
    if (!marks.length) return;
    const r = 4, gap = 10, perLine = Math.max(1, Math.floor((col - 4) / gap));
    const tip = [...keys.map(k => `${k.domain === "severe" ? "Sévère" : "Lourd"} · ${k.name}`), ...(w.strengthSessions ? [`Force · ${w.strengthSessions} séance${w.strengthSessions > 1 ? "s" : ""}`] : [])].join("\n");
    o2.push(`<g><title>${esc(`S${w.week}\n${tip}`)}</title>`);
    marks.forEach((c, k) => {
      const line = Math.floor(k / perLine), pos = k % perLine, count = Math.min(perLine, marks.length - line * perLine);
      const px = cx(i) - ((count - 1) * gap) / 2 + pos * gap, py = y + 9 + line * 11;
      if (py > y + h) return;
      o2.push(c === "strength" ? `<rect x="${px - r}" y="${py - r}" width="${2 * r}" height="${2 * r}" rx="1.5" fill="${P.strength}"/>` : `<circle cx="${px}" cy="${py}" r="${r}" fill="${c}"/>`);
    });
    o2.push(`</g>`);
  });

  // Repères : course, test, hausse de volume, semaine allégée
  weeks.forEach((w, i) => {
    const [y, h] = rows.marks;
    const tests = w.notes.filter(t => /test/i.test(t));
    const items: [string, string][] = [];
    if (w.race) items.push(["🏁", P.text]);
    if (tests.length) items.push(["test", P.accent]);
    if (w.rise != null && w.rise > 15 && !w.race) items.push([`+${w.rise}%`, P.warn]);
    if (w.lighter && !w.race) items.push(["allège", P.muted]);
    if (!items.length) return;
    const tip = [w.race ? `Course : ${w.race}` : "", ...w.notes, w.rise != null && w.rise > 15 ? `Volume +${w.rise} % vs le pic des 3 semaines précédentes` : "", w.lighter ? "Semaine allégée" : ""].filter(Boolean).join("\n");
    // Autant de repères que la colonne en laisse lire (le premier toujours), le reste dans l'infobulle.
    const shown: [string, string][] = [];
    for (const it of items) if (!shown.length || [...shown, it].reduce((a, [t]) => a + t.length + 1, 0) * 9.5 * 0.58 <= col - 4) shown.push(it);
    const spans = shown.map(([t, c], k) => `<tspan fill="${c}"${t === "🏁" ? ' font-size="13"' : ""}>${k ? " " : ""}${esc(shown.length === 1 ? (clip(t, col - 2, 9.5) || t.slice(0, 1)) : t)}</tspan>`).join("");
    o2.push(`<g><title>${esc(`S${w.week}\n${tip}`)}</title><text x="${cx(i)}" y="${y + h / 2 + 4}" font-size="9.5" font-weight="700" text-anchor="middle">${spans}</text></g>`);
  });

  // Limiteurs : une ligne par limiteur, une case par semaine
  if (!lim.length) o2.push(`<text x="${L}" y="${limTop + 15}" font-size="${fs - 1}" fill="${P.muted}">Aucun limiteur dans le diagnostic TFCL de l'athlète.</text>`);
  lim.forEach((l, r) => {
    const y = limTop + r * limH;
    const max = Math.max(1, ...l.perWeek);
    const dot = l.status === "limiting" ? P.severe : l.status === "acceptable" ? P.heavy : l.status === "optimal" ? P.moderate : P.unclassified;
    o2.push(`<g><title>${esc(`${l.rank}. ${l.metric} — ${STATUS_TEXT[l.status]}\n${l.sessions.length} séance(s). Compté : ${l.rule}.`)}</title><circle cx="5" cy="${y + limH / 2}" r="4" fill="${dot}"/><text x="14" y="${y + limH / 2 + 4}" font-size="${fs - 0.5}" fill="${P.text}"><tspan font-weight="700">${l.rank}</tspan> ${esc(clip(l.metric, L - 30, fs - 0.5))}</text></g>`);
    l.perWeek.forEach((c, i) => {
      const names = l.sessions.filter(s => s.week === weeks[i].week).map(s => s.name);
      o2.push(`<g><title>${esc(`${l.metric} · S${weeks[i].week} : ${c ? names.join(", ") : "non travaillé"}`)}</title><rect x="${x(i) + 1.5}" y="${y + 3}" width="${col - 3}" height="${limH - 6}" rx="3" fill="${c ? P.accent : P.grid}" opacity="${c ? (0.3 + 0.7 * (c / max)).toFixed(2) : 0.5}"/>${c && col >= 26 ? `<text x="${cx(i)}" y="${y + limH / 2 + 3.5}" font-size="9.5" font-weight="700" text-anchor="middle" fill="${c / max > 0.5 ? P.bg : P.text}">${c}</text>` : ""}</g>`);
    });
    if (l.sessions.length === 0) o2.push(`<text x="${W - 4}" y="${y + limH / 2 + 4}" font-size="9.5" text-anchor="end" fill="${P.warn}">non travaillé</text>`);
  });

  o2.push(`</svg>`);
  return o2.join("");
}

/** Légende commune écran / impression. */
export function boardLegend(P: BoardPalette): { color: string; label: string; shape: "bar" | "dot" | "line" | "square" }[] {
  return [
    { color: P.moderate, label: "Modéré (sous le 1er seuil)", shape: "bar" },
    { color: P.heavy, label: "Lourd (1er seuil → seuil critique)", shape: "bar" },
    { color: P.severe, label: "Sévère (au-dessus du seuil critique)", shape: "bar" },
    { color: P.unclassified, label: "Non classé", shape: "bar" },
    { color: P.strength, label: "Force", shape: "square" },
    { color: P.accent, label: "Charge RPE × min (UA) · limiteur travaillé (case foncée = plus de séances)", shape: "line" },
  ];
}

/** Page imprimable (paysage) : titre, frise aux couleurs fixes, légende et provenance des chiffres. Largeur 920 : texte plus grand sur la page. */
export function renderPlanBoardPrintHTML(o: PlanOverview, opts: { start?: string | null; gridNote: string }): string {
  const P = PRINT_BOARD_PALETTE;
  const legend = boardLegend(P).map(i => `<span style="display:inline-flex;align-items:center;gap:5px;margin-right:12px"><span style="display:inline-block;${i.shape === "line" ? "width:14px;height:2px" : "width:10px;height:10px;border-radius:2px"};background:${i.color}"></span>${esc(i.label)}</span>`).join("");
  return `<h2 style="margin:0 0 6px">Planification en un coup d'œil</h2>
${renderPlanBoardSVG(o, { palette: P, start: opts.start ?? null, width: 920 })}
<p style="font-size:9.5px;color:${P.muted};margin:6px 0 0;line-height:1.5">${legend}</p>
<p style="font-size:9.5px;color:${P.muted};margin:4px 0 0">${esc(opts.gridNote)} ${Math.round(o.structuredShare * 100)} % du volume calculé depuis les cibles du déroulé Nolio, le reste d'après le texte des séances. Charge = RPE de séance × minutes (UA). Séances clés : ≥ 10 min en lourd ou ≥ 4 min en sévère.</p>`;
}
