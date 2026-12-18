/**
 * Schémas des mouvements en SVG autonome, pour les documents imprimables (couleurs fixes, sans thème).
 * Mêmes tracés que l'écran de passation (`figures.ts`).
 */
import type { Figure, Shape } from "./figures";
import { getFigureThumbnail } from "./figurePhotoThumbs";

const NEAR = "#135caa";
const FAR = "#a9c6e3";
const PROP = "#8fa3b5";
const STICK = "#c8860d";
const INK = "#45607a";
const ZONE = { good: "#2f9e75", mid: "#c8860d", low: "#d0433a" } as const;
const pts = (p: [number, number][]) => p.map((x) => x.join(",")).join(" ");

function shape(s: Shape, labels: boolean): string {
  switch (s.t) {
    case "limb":
      return `<polyline points="${pts(s.pts)}" fill="none" stroke="${s.far ? FAR : NEAR}" stroke-width="${s.far ? 5 : 6}" stroke-linecap="round" stroke-linejoin="round"/>`;
    case "head":
      return `<circle cx="${s.c[0]}" cy="${s.c[1]}" r="8.5" fill="#fff" stroke="${NEAR}" stroke-width="4"/>`;
    case "stick":
      return `<line x1="${s.a[0]}" y1="${s.a[1]}" x2="${s.b[0]}" y2="${s.b[1]}" stroke="${STICK}" stroke-width="3" stroke-linecap="round"/>`;
    case "stickEnd":
      return `<circle cx="${s.c[0]}" cy="${s.c[1]}" r="3.5" fill="${STICK}"/>`;
    case "board":
      return `<rect x="${s.x1}" y="${s.y ?? 140}" width="${s.x2 - s.x1}" height="${s.h ?? 4}" rx="1.5" fill="${PROP}"/>`;
    case "prop":
      return `<polyline points="${pts(s.pts)}" fill="none" stroke="${PROP}" stroke-width="3" stroke-linecap="round"/>`;
    case "ref":
      return `<line x1="${s.a[0]}" y1="${s.a[1]}" x2="${s.b[0]}" y2="${s.b[1]}" stroke="${INK}" stroke-width="1.2" stroke-dasharray="3 3"/>`;
    case "arc":
      return `<path d="M${s.a.join(" ")} Q${s.c.join(" ")} ${s.b.join(" ")}" fill="none" stroke="${INK}" stroke-width="1.4" stroke-dasharray="3 3"/>`;
    case "dot":
      return `<circle cx="${s.c[0]}" cy="${s.c[1]}" r="3" fill="#fff" stroke="#102e50" stroke-width="1.6"/>`;
    case "zone":
      return labels ? `<rect x="${s.x1}" y="146" width="${s.x2 - s.x1}" height="5" fill="${ZONE[s.tone]}"/>` : "";
    case "text":
      return "";
  }
}

/** Cadre serré autour de la silhouette et du matériel, pour une vignette lisible. */
function bounds(figure: Figure): string {
  const xs: number[] = [];
  const ys: number[] = [140];
  const add = (p: [number, number], r = 4) => { xs.push(p[0] - r, p[0] + r); ys.push(p[1] - r, p[1] + r); };
  for (const s of figure.shapes) {
    if (s.t === "limb" || s.t === "prop") s.pts.forEach((p) => add(p));
    else if (s.t === "head") add(s.c, 11);
    else if (s.t === "stick") { add(s.a); add(s.b); }
    else if (s.t === "stickEnd" || s.t === "dot") add(s.c);
    else if (s.t === "board") { add([s.x1, s.y ?? 140], 0); add([s.x2, (s.y ?? 140) + (s.h ?? 4)], 0); }
  }
  const pad = 6;
  let x1 = Math.min(...xs) - pad, x2 = Math.max(...xs) + pad;
  const y1 = Math.min(...ys) - pad, y2 = Math.max(...ys) + pad;
  // Proportion minimale 4:3 pour que les vignettes gardent la même hauteur de trait.
  const minW = ((y2 - y1) * 4) / 3;
  if (x2 - x1 < minW) { const mid = (x1 + x2) / 2; x1 = mid - minW / 2; x2 = mid + minW / 2; }
  return [x1, y1, x2 - x1, y2 - y1].map((v) => Math.round(v * 10) / 10).join(" ");
}

/** Silhouette seule (sans texte) : la légende est portée par le document autour. */
export function figureSVG(figure: Figure, opts: { zones?: boolean; fit?: boolean } = {}): string {
  const label = `${figure.title} : ${figure.caption}`.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c] as string);
  const photo = opts.fit && !opts.zones ? getFigureThumbnail(figure) : undefined;
  if (photo) return `<svg viewBox="0 0 120 90" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><image href="${photo}" x="0" y="0" width="120" height="90" preserveAspectRatio="xMidYMid meet"/></svg>`;
  return `<svg viewBox="${opts.fit ? bounds(figure) : "0 -12 200 166"}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg"><line x1="-40" y1="140" x2="240" y2="140" stroke="#cbddea" stroke-width="1.5"/>${figure.shapes.map((s) => shape(s, !!opts.zones)).join("")}</svg>`;
}
