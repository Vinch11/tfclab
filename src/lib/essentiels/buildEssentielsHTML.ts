import { editionCover, editionNav } from '../reportKit/editions';
import editionCSS from '../reportKit/editions.css?raw';
/**
 * buildEssentielsHTML — Export PDF imprimable des 8 piliers essentiels.
 */

import { formatNumber, formatPillarValue, type EssentielsBundle, type PillarData, type PillarMetric } from "./computeEssentielsData";

function esc(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

const STATUS_COLOR: Record<string, string> = {
  missing: "#97949F",
  info: "#5555E0",
};
const STATUS_LABEL: Record<string, string> = {
  missing: "Données insuffisantes",
  info: "Information",
};

function renderGauge(m: PillarMetric): string {
  const { reference, value, range } = m;
  if (reference == null || reference <= 0) return "";
  const caption = range
    ? "Plage " + formatNumber(range.min) + "–" + formatNumber(range.max)
    : "Repère TFCL " + formatNumber(reference);
  const label = '<div style="font-size:10px;color:#5C5966;margin-top:3px">' + caption + " " + esc(m.unit) + "</div>";
  if (value == null) return label;
  const max = Math.max(value, reference, range?.max ?? 0) * 1.16;
  const position = (n: number) => 100 * n / max;
  return `<svg viewBox="0 0 100 8" preserveAspectRatio="none" style="width:100%;height:14px;margin-top:4px;display:block">
    <rect x="0" y="2" width="100" height="4" fill="#F2F0E9" rx="2" />
    <rect x="0" y="2" width="${position(value)}" height="4" fill="#BCC6FA" rx="2" />
    ${range ? `<rect x="${position(range.min)}" y="1" width="${position(range.max - range.min)}" height="6" fill="#1F9D6B" opacity=".35"/>`
      : `<line x1="${position(reference)}" y1="0" x2="${position(reference)}" y2="8" stroke="#1F9D6B"/>`}
    <circle cx="${position(value)}" cy="4" r="1.6" fill="#14131A" />
  </svg>${label}`;
}

function renderPillar(p: PillarData): string {
  const color = STATUS_COLOR[p.status];
  const label = STATUS_LABEL[p.status];
  const metricsHTML = p.metrics
    .map(
      (m) => `
    <div style="margin-bottom:8px">
      <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;flex-wrap:wrap">
        <span style="font-size:12px;color:#5C5966">${esc(m.label)}</span>
        <span style="font-size:14px;color:#14131A"><strong>${m.value == null ? "Données insuffisantes" : esc(formatPillarValue(m))}</strong></span>
      </div>
      ${renderGauge(m)}
      ${m.source ? `<div style="font-size:10px;color:#5C5966">${esc(m.source)}</div>` : ""}
    </div>
  `,
    )
    .join("");

  return `
  <section id="pilier-${p.number}" class="pillar" style="page-break-inside:avoid;border:1px solid #E7E4DC;border-radius:12px;padding:16px;margin-bottom:14px;background:#ffffff">
    <header style="display:flex;align-items:center;gap:10px;margin-bottom:10px;border-bottom:1px solid #F2F0E9;padding-bottom:8px">
      <div style="width:32px;height:32px;border-radius:8px;background:${color}1a;color:${color};display:flex;align-items:center;justify-content:center;font-weight:700;font-size:14px">${p.number}</div>
      <div style="flex:1">
        <h2 style="margin:0;font-size:15px;color:#14131A;font-weight:600">${esc(p.title)}</h2>
        <div style="font-size:10px;color:${color};font-weight:600;margin-top:2px">${label}</div>
      </div>
    </header>

    <div style="display:grid;grid-template-columns:${p.metrics.length ? "1fr 1.4fr" : "1fr"};gap:16px">
      ${metricsHTML ? `<div>${metricsHTML}</div>` : ""}
      <div style="font-size:11.5px;color:#14131A;line-height:1.5">
        <p style="margin:0 0 8px 0;padding:8px 10px;background:#FAF9F5;border-left:3px solid ${color};border-radius:4px">
          <strong>Lecture ·</strong> ${esc(p.interpretation)}
        </p>
      </div>
    </div>

    <div style="margin-top:10px;display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;font-size:10.5px;line-height:1.45">
      <div>
        <div style="font-weight:600;color:#14131A;margin-bottom:3px">Définition</div>
        <div style="color:#5C5966">${esc(p.definition)}</div>
      </div>
      <div>
        <div style="font-weight:600;color:#14131A;margin-bottom:3px">Pourquoi c'est important</div>
        <div style="color:#5C5966">${esc(p.whyMatters)}</div>
      </div>
      <div>
        <div style="font-weight:600;color:#14131A;margin-bottom:3px">Comment on agit</div>
        <div style="color:#5C5966">${esc(p.howToAct)}</div>
      </div>
    </div>

    <div style="margin-top:8px;font-size:9px;color:#97949F;border-top:1px dashed #E7E4DC;padding-top:6px">
      Source · ${esc(p.source)}
    </div>
  </section>
  `;
}

export function buildEssentielsHTML(b: EssentielsBundle): string {
  return `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8" />
<title>Essentiels TFCL — ${esc(b.athleteName)}</title>
<style>
  @page { size: A4; margin: 14mm; }
  * { box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #14131A; background: #FAF9F5; margin: 0; padding: 16px; }
  h1 { font-size: 22px; margin: 0 0 4px 0; }
  .subtitle { color: #6E6B78; font-size: 12px; margin-bottom: 18px; }
  .header { background: linear-gradient(135deg, #5555E0 0%, #3C3CB8 100%); color: white; padding: 20px 24px; border-radius: 12px; margin-bottom: 18px; }
  .header h1 { color: white; }
  .header .subtitle { color: #DAD6CC; }
  .meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin-top: 14px; }
  .meta-grid .cell { background: rgba(255,255,255,0.08); padding: 8px 10px; border-radius: 6px; }
  .meta-grid .k { font-size: 10px; color: #97949F; text-transform: uppercase; letter-spacing: 0.5px; }
  .meta-grid .v { font-size: 14px; font-weight: 600; color: white; margin-top: 2px; }
  .footer { margin-top: 20px; padding-top: 12px; border-top: 1px solid #E7E4DC; font-size: 10px; color: #97949F; text-align: center; }
</style><style>${editionCSS}</style>
</head>
<body><main class="edition specialty">
  ${editionCover({label:"Essentiels",name:b.athleteName,title:"Les huit piliers du bilan",
    intro:"Les repères de l’analyse et leurs sources, avec les données qui restent à compléter.",
    meta:[["Objectif", b.athleteObjectif],["Bilan", b.snapshotDate ?? "À compléter"],["Édition du",b.generatedAt]]})}
  ${editionNav(b.pillars.map(p => [`pilier-${p.number}`,p.shortTitle]))}
  ${b.pillars.map(renderPillar).join("")}

  <div class="footer">
    Généré le ${esc(b.generatedAt)} — TFC Lab • Potentiel Physiologique TFCL™
  </div>
</main></body>
</html>`;
}
