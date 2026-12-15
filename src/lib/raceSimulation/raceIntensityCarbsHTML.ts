/**
 * Rendu imprimable du récapitulatif « Intensité et glucides en course » : le même tableau dans la
 * carte de course exportée et dans les rapports athlète. Quatre colonnes côte à côte, y compris
 * sur téléphone. Les valeurs viennent de `raceIntensityCarbs`, rien n'est calculé ici.
 */
import { esc } from "@/lib/reportKit";
import { INTENSITY_CARBS_COLUMNS, type IntensityCarbSummary, type IntensityCell } from "./raceIntensityCarbs";

export const INTENSITY_CARBS_CSS = `
.icr{margin:10px 0 14px;break-inside:avoid;page-break-inside:avoid;color:#1d1b2e}
.icr .icr-title{font-size:16px;margin:0 0 2px;font-weight:700}
.icr .icr-race{color:#6b6880;font-size:12px;margin:0 0 6px}
.icr table.icr-table{display:table;width:100%;table-layout:fixed;border-collapse:collapse;font-size:12.5px;font-variant-numeric:tabular-nums;overflow:visible}
.icr table.icr-table th{text-align:left;vertical-align:bottom;color:#6b6880;font-weight:600;font-size:10.5px;line-height:1.25;padding:5px 6px 5px 0;border:0;background:none}
.icr table.icr-table td{border:0;border-top:1px solid #ecebf3;padding:7px 6px 7px 0;vertical-align:top;overflow-wrap:anywhere;background:none}
.icr table.icr-table th:first-child{width:21%}.icr table.icr-table th:nth-child(2){width:29%}
.icr .icr-v{font-weight:700;font-size:13.5px}.icr .icr-s{color:#6b6880;font-style:italic}
.icr small{display:block;color:#6b6880;font-size:10.5px;line-height:1.3;font-weight:400;font-style:normal}
.icr .icr-notes{margin:6px 0 0;padding:0;list-style:none;color:#6b6880;font-size:11px;line-height:1.4}
@media (max-width:480px){.icr table.icr-table{font-size:11.5px}.icr table.icr-table th{font-size:9.5px}.icr .icr-v{font-size:12px}.icr small{font-size:9.5px}}
@media print{.icr table.icr-table tr{break-inside:avoid}}`;

const cell = (c: IntensityCell, extra?: string | null) =>
  `<td><span class="${c.known ? "icr-v" : "icr-s"}">${esc(c.text)}</span>${c.hint ? `<small>${esc(c.hint)}</small>` : ""}${extra ? `<small>${esc(extra)}</small>` : ""}</td>`;

export function intensityCarbsHTML(s: IntensityCarbSummary, o: { heading?: "h2" | "h3"; showRace?: boolean; showWhy?: boolean } = {}): string {
  const h = o.heading ?? "h2";
  return `<div class="icr" data-recap="intensity-carbs"><${h} class="icr-title">${esc(s.title)}</${h}>
    ${o.showRace ? `<p class="icr-race">${esc(s.raceLabel)}</p>` : ""}
    <table class="icr-table"><thead><tr>${INTENSITY_CARBS_COLUMNS.map(c => `<th>${esc(c)}</th>`).join("")}</tr></thead><tbody>
    ${s.rows.map(r => `<tr><td><b>${esc(r.discipline)}</b></td>${cell(r.intensity)}${cell(r.burn)}${cell(r.intake, o.showWhy ? r.intakeWhy : null)}</tr>`).join("")}
    </tbody></table>
    <ul class="icr-notes">${s.notes.map(n => `<li>${esc(n)}</li>`).join("")}</ul></div>`;
}
