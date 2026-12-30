/** Offline presentation adapter. Use TFCL's existing Daylight (Bevel) palette
 * and packaged brand assets; never introduce a separate beta design system.
 * The application integration must use its real React components/ThemeProvider.
 */
import {readFileSync} from "node:fs";
const source=path=>readFileSync(new URL("../../"+path,import.meta.url));
const rootRule=css=>{
 const rules=[...css.matchAll(/:root\.bevel\s*\{([^{}]+)\}/g)];
 if(rules.length===0)throw Error("TFCL Bevel root tokens unexpectedly changed; review design adapter");
 return rules.map(rule=>":root.bevel {"+rule[1]+"}").join("\n");
};
const image=(path,mime)=>"data:"+mime+";base64,"+source(path).toString("base64");
export function coachPreviewTheme(){
 const base=rootRule(source("src/styles/bevel.css").toString("utf8"));
 const overrides=rootRule(source("src/styles/bevel-sections.css").toString("utf8"));
 const masthead=image("src/assets/report-running-path.jpg","image/jpeg");
 const logo=image("src/assets/logo-2fc.png","image/png");
 return {logo,masthead,css:`
${base}
${overrides}
*{box-sizing:border-box}
html{font-family:var(--font-body);color:hsl(var(--foreground));background:hsl(var(--background));line-height:1.5}
body{margin:0;min-width:0}
main{width:100%;max-width:64rem;padding:clamp(.75rem,2.4vw,2rem);padding-bottom:calc(2rem + env(safe-area-inset-bottom,0px));margin:auto;min-width:0}
.workspace-toolbar{position:sticky;top:0;z-index:10;min-height:3rem;padding:env(safe-area-inset-top,0px) max(.75rem,env(safe-area-inset-right,0px)) 0 max(.75rem,env(safe-area-inset-left,0px));display:flex;align-items:center;justify-content:space-between;gap:.75rem;background:hsl(var(--card)/.94);border-bottom:1px solid hsl(var(--border));backdrop-filter:blur(12px)}
.brand{display:flex;align-items:center;gap:.65rem;min-width:0;font:650 .95rem var(--font-heading)}
.brand img{width:2.5rem;height:2.5rem;padding:.2rem;border-radius:.85rem;border:1px solid hsl(var(--border));background:white;object-fit:contain;flex-shrink:0}
.ui-badge{display:inline-flex;align-items:center;border:1px solid transparent;border-radius:999px;padding:.2rem .55rem;font-size:.75rem;font-weight:600;line-height:1.4;max-width:100%;overflow-wrap:anywhere;white-space:normal}
.beta-badge{background:var(--lavender);color:hsl(var(--primary));border-color:hsl(var(--primary)/.12)}
.coach-header{border-radius:1.5rem;overflow:hidden;background-color:#1e2c3a;background-image:linear-gradient(90deg,#162635eb 5%,#1e2f3eb8 52%,#17213250),url('${masthead}');background-position:center;background-size:cover;color:white}
.dashboard-masthead{display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-start;padding:clamp(1rem,3vw,2.4rem);min-height:clamp(6.5rem,13vw,10rem)}
h1,h2,h3,h4{font-family:var(--font-heading);letter-spacing:-.035em;overflow-wrap:anywhere}
h1{font-size:clamp(2rem,4.6vw,4.6rem);letter-spacing:-.065em;line-height:.98;font-weight:650;margin:.3rem 0;text-wrap:balance}
h2{font-size:clamp(1.3rem,2.4vw,1.8rem);line-height:1.2;font-weight:650;margin:1.25rem 0 .25rem}
h3{font-size:1.05rem;line-height:1.25;font-weight:600;margin:0 0 .4rem}
h4{font-size:1rem;margin:1rem 0 .25rem}
p{margin:.35rem 0}
.notice{color:#d0dae4;font-size:.875rem}
.athlete-context{display:flex;flex-wrap:wrap;align-items:flex-end;gap:.75rem 1.25rem;margin:0;border-top:1px solid #ffffff36;background:#edf6fcf5;color:#153854;padding:.8rem clamp(1rem,3vw,2.4rem) 1rem}
.control{display:flex;flex-direction:column;gap:.25rem;flex:1 1 16rem;min-width:0}
.control label,.context-label{font-size:.75rem;font-weight:500;color:#435e73}
.context-value{flex:1 1 12rem;min-width:0;font-size:.875rem;color:#153854;padding:.1rem 0}
select,button{font:inherit;max-width:100%;min-width:0}
.ui-field{width:100%;min-height:2.75rem;background:white;color:#183750;border:1px solid #bccfdf;border-radius:.75rem;padding:.5rem .75rem;font-weight:600;font-size:.875rem}
.workspace-tabs{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:.25rem;padding:.25rem;margin:clamp(.75rem,2vw,1.2rem) auto clamp(.9rem,2vw,1.6rem);background:color-mix(in srgb,#ebf3fa 72%,white);border:1px solid hsl(var(--border));border-radius:.95rem;max-width:64rem}
.workspace-tabs button{min-height:2.75rem;border-radius:.7rem;border:0;background:transparent;color:hsl(var(--muted-foreground));cursor:pointer;padding:.35rem .25rem;font-size:.875rem;font-weight:600;text-align:center;overflow-wrap:anywhere}
.workspace-tabs button[aria-selected="true"]{background:#2a4055;color:white;box-shadow:0 1px 4px rgb(38 30 68 / .13)}
button:focus-visible,select:focus-visible,summary:focus-visible{outline:2px solid hsl(var(--ring));outline-offset:2px}
#view-note{color:hsl(var(--muted-foreground));font-size:.875rem;margin-bottom:.75rem}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,16.5rem),1fr));gap:.8rem}
.ui-card{background:hsl(var(--card));border:1px solid hsl(var(--border)/.8);box-shadow:var(--shadow-card);border-radius:var(--panel-radius);padding:clamp(.8rem,2vw,1.3rem);min-width:0;overflow-wrap:anywhere}
.metric{display:flex;flex-direction:column;align-items:flex-start;gap:.25rem}
.status{background:hsl(var(--secondary));color:hsl(var(--muted-foreground));margin:.15rem 0}
[data-state="existing_descriptive"] .status{color:hsl(var(--primary));background:var(--lavender)}
[data-state="conflicting"] .status,[data-state="needs_review"] .status,[data-state="review_required"] .status{color:hsl(var(--warning));background:hsl(var(--warning)/.09)}
.metric-value{font-family:var(--font-heading);font-size:clamp(1.6rem,2.9vw,2.25rem);font-weight:650;color:hsl(var(--foreground));letter-spacing:-.045em;line-height:1.16;font-variant-numeric:tabular-nums;margin:.3rem 0}
[data-value="null"] .metric-value{color:hsl(var(--muted-foreground));font-weight:500}
.action{font-size:.875rem;color:hsl(var(--muted-foreground));margin:.2rem 0}
[data-active-view="testing"] .action{border-left:3px solid hsl(var(--primary));padding:.4rem .55rem;background:var(--lavender);color:hsl(var(--foreground));font-weight:600;border-radius:0 .6rem .6rem 0}
[data-active-view="briefLocal"] .grid{grid-template-columns:repeat(auto-fit,minmax(min(100%,22rem),1fr))}
[data-active-view="hierarchy"] .metric{border-left:3px solid hsl(var(--border))}
.summary{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:.5rem;border-radius:var(--panel-radius);padding:.8rem 1rem;background:linear-gradient(120deg,#e0efff,#f3f9fe);border:1px solid #bbd7eb;box-shadow:var(--shadow-card);font-size:.875rem;font-weight:500;margin:0 0 .85rem;color:#113659}
.extra{margin-top:1rem}
.evidence{width:100%;padding-top:.6rem;margin-top:.35rem;border-top:1px solid hsl(var(--border))}
summary{cursor:pointer;color:hsl(var(--primary));font-size:.875rem;font-weight:600;min-height:2rem;padding:.2rem 0}
ul{padding-left:1.2rem;margin:.5rem 0;font-size:.875rem}
li{margin:.25rem 0}
footer{margin-top:1.5rem;color:hsl(var(--muted-foreground));font-size:.825rem}
@media(max-width:640px){.workspace-tabs button{font-size:.75rem}.workspace-tabs{gap:.15rem}.athlete-context{gap:.6rem}.context-value,.control{flex-basis:100%}.dashboard-masthead{min-height:7rem}.grid{gap:.65rem}}
@media(max-width:360px){.workspace-tabs{grid-template-columns:repeat(2,minmax(0,1fr))}}
`};
}
