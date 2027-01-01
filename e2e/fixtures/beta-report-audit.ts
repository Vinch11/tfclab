import { buildBetaProjection,betaReportSectionsHTML } from "../../src/lib/beta/betaProjection";
import { REPORT_KIT_CSS, REPORT_KIT_SKIN_CSS } from "../../src/lib/reportKit";
import editionCSS from "../../src/lib/reportKit/editions.css?raw";
import { syntheticBikePowerEvidence, syntheticFtpEvidence } from "../../src/lib/beta/scenarios";
const date="2026-12-20";
const query=new URLSearchParams(location.search);
const p=query.has("complete")
 ? buildBetaProjection({date,ftp:270,weight_kg:80,pmax_5s:850,p30s_w:550,p60s_w:420,map5min_w:310,tte_observed_min:38,field_sources:{...syntheticBikePowerEvidence(date),ftp:syntheticFtpEvidence(date,270),weight_kg:{source:"manual",measurement:"mass",unit:"kg",estimate:false,testDate:date},tte_observed_min:{refW:270,testDate:date}}},{goal:"703",ambition:"competitor",today:"2026-12-30",stableHierarchy:["FTP/kg","VLamax","TTE"],stableLimiterDetails:[{metric:"FTP/kg",value:3.375,target:3.8,note:null}],performanceGoal:{minutes:300,swimMinutes:32,bikeMinutes:145,runMinutes:112,bikeWatts:210}})
 : buildBetaProjection({date,ftp:240,vma:15,weight_kg:80},{goal:"703",ambition:"competitor",today:"2026-12-30",stableHierarchy:["FTP/kg"],stableLimiterDetails:[{metric:"FTP/kg",value:3,target:3.7,note:null}]});
const audience=query.has("athlete")?"athlete":"coach";
const sections=betaReportSectionsHTML(p,audience,"decision");
document.head.insertAdjacentHTML("beforeend",`<style>${REPORT_KIT_CSS}</style>${REPORT_KIT_SKIN_CSS}<style>${editionCSS}</style>`);
document.getElementById("root")!.innerHTML=`<main class="edition ${audience==="coach"?"coach-edition":""}"><h1 style="font-size:20px">Aperçu de la section Bêta · dossier fictif</h1>${sections.decision}${sections.evidence}${sections.review}</main>`;
