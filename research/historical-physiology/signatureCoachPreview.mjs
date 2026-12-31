/** Isolated, deterministic, synthetic-only snapshot of four canonical coach views. */
import {createHash} from "node:crypto";
import {writeFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {coachPreviewTheme} from "./signatureCoachPreviewTheme.mjs";
import {generateCases,projectCoachPreview,VIEWS} from "./signatureCoachPresentation.mjs";
export {generateCases,projectCoachPreview,VIEWS};
function boot(){
 const data=JSON.parse(document.getElementById("data").textContent),select=document.getElementById("scenario"),tabs=[...document.querySelectorAll("[data-view]")],panel=document.getElementById("panel");
 let view="compass";
 const titles={compass:"Compass",testing:"Testing",briefLocal:"Brief coach local",hierarchy:"Hiérarchie des limiteurs"};
 const descriptions={compass:"Valeurs existantes et limites de leur interprétation.",testing:"Actions de recherche ou de revue avant toute décision de test.",
 briefLocal:"Observations communes, sans export vers un moteur de plan.",hierarchy:"Hiérarchie actuelle inchangée. Aucun nouveau classement."};
 const make=(tag,cls,txt)=>{const a=document.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=txt;return a;};
 for(const c of data){const option=make("option",null,c.label);option.value=c.id;select.append(option);}
 function render(){
  const c=data.find(x=>x.id===select.value)||data[0];
  const heading=document.getElementById("view-title");heading.textContent=titles[view];
  document.getElementById("view-note").textContent=descriptions[view];
  document.getElementById("ambition").textContent=c.ambition?"Ambition déclarée : "+(c.ambition.kind==="finish_time"?Math.floor(c.ambition.value/60)+" min "+c.ambition.value%60+" s":c.ambition.value+" "+c.ambition.unit)+" · pas une prévision":"Ambition non renseignée";
  tabs.forEach(b=>{b.setAttribute("aria-selected",String(b.dataset.view===view));b.setAttribute("data-state",b.dataset.view===view?"active":"inactive");});
  panel.replaceChildren();panel.dataset.activeView=view;
  const stats=make("div","summary",c.rows.filter(r=>r.count>0).length+" métriques avec observation · "+c.rows.length+" métriques suivies · aucun score ni classement");
  panel.append(stats);
  if(c.differential&&view!=="testing"){
   const d=c.differential,section=make("section","extra ui-card");section.dataset.differential="true";
   section.append(make("h3",null,"Lecture croisée des limiteurs · recherche"),
    make("h4",null,d.gIndex.label),make("p",null,d.gIndex.note));
   for(const axis of d.axes){
    section.append(make("h4",null,axis.label),make("p",null,axis.explain));
    for(const m of axis.metrics) section.append(make("p","status",m.label+" : "+m.value+" · "+m.status));
   }
   section.append(make("p",null,d.testingText));
   if(view==="briefLocal")section.append(make("h4",null,"Rapport coach · aperçu"),make("p",null,d.coachText),make("h4",null,"Rapport athlète · aperçu pédagogique"),make("p",null,d.athleteText));
   panel.append(section);
  }
  const grid=make("div","grid");
  for(const r of c.rows){
   const el=make("article","metric ui-card");
   Object.assign(el.dataset,{metric:r.id,state:r.state,value:r.value===null?"null":String(r.value),action:r.action,count:String(r.count)});
   const h=make("h3","ui-card-title",r.label),status=make("p","status ui-badge",r.stateLabel),val=make("p","value metric-value tabular-nums",r.formatted);
   val.setAttribute("data-primary","");el.append(h,status,val);
   if(r.sprintConditionLabel)el.append(make("p","status",r.sprintConditionLabel));
   for(const reason of r.reviewLabels??[])el.append(make("p","status",reason));
   const detail=make("p","action",r.actionLabel);detail.setAttribute("data-action-label","");el.append(detail);
   if(r.observations.length){
    const box=make("details","evidence"),s=make("summary",null,r.count+" observation"+(r.count>1?"s":""));if(view==="briefLocal")box.setAttribute("open","");box.append(s);
    const list=make("ul");for(const o of r.observations)list.append(make("li",null,o));box.append(list);el.append(box);
   }
   grid.append(el);
  }
  panel.append(grid);
  if(c.shortGroups.length){
   const groups=make("section","extra ui-card");groups.append(make("h3",null,"Records : activités sources distinctes"));
   for(const g of c.shortGroups){
    groups.append(make("h4",null,g.context),make("p",null,g.groups.map((w,i)=>"Activité "+(i+1)+" : "+w).join(" · ")+" — fenêtres d’une même activité non indépendantes."));
    const ul=make("ul");for(const x of g.cells)ul.append(make("li",null,x.duration+" s : "+x.state));groups.append(ul);
   }panel.append(groups);
  }
  if(c.dependencies.length||c.shared.length){
   const d=make("section","extra ui-card");d.append(make("h3",null,"Dépendances à ne pas compter deux fois"));
   for(const a of c.dependencies)d.append(make("p",null,a.metric+" dépend de "+a.from.join(" + ")));
   for(const a of c.shared)d.append(make("p",null,a.join(" + ")+" : source partagée"));panel.append(d);
  }
 }
 select.addEventListener("change",render);tabs.forEach(b=>{b.addEventListener("click",()=>{view=b.dataset.view;render();});b.addEventListener("keydown",ev=>{
  if(!["ArrowRight","ArrowLeft","Home","End"].includes(ev.key))return;ev.preventDefault();
  const i=tabs.indexOf(b),next=ev.key==="Home"?0:ev.key==="End"?tabs.length-1:(i+(ev.key==="ArrowRight"?1:-1)+tabs.length)%tabs.length;
  tabs[next].focus();tabs[next].click();
 });});render();
}
export function renderCoachPreview(){
 const cases=generateCases(),data=JSON.stringify(cases).replace(/</g,"\\u003c");
 const js="("+boot.toString()+")();",hash=createHash("sha256").update(js).digest("base64");
 const theme=coachPreviewTheme();
 return `<!doctype html><html lang="fr" class="bevel"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'sha256-${hash}'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; form-action 'none'; connect-src 'none'; object-src 'none'"><title>TFCL · Aperçu coach</title><style>${theme.css}</style></head><body><header class="workspace-toolbar"><div class="brand"><img class="tfcl-sidebar-logo" src="${theme.logo}" alt="Logo Two For Coaching"><span>TFCL 2.1</span></div><span class="ui-badge beta-badge">Bêta · lecture seule</span></header><main class="coach-dashboard" data-bevel-section="dashboard"><header class="coach-header"><div class="dashboard-masthead"><h1 class="workspace-title">Profil physiologique</h1><p class="notice">Aperçu coach · données fictives</p></div><div class="athlete-context"><div class="control"><label for="scenario">Scénario fictif</label><select class="ui-field" id="scenario"></select></div><div class="context-value"><span class="context-label">Objectif et ambition</span><p id="ambition"></p></div></div></header><nav class="workspace-tabs" role="tablist" aria-label="Vues du profil"><button type="button" role="tab" data-view="compass" data-state="active" aria-selected="true">Compass</button><button type="button" role="tab" data-view="testing" data-state="inactive" aria-selected="false">Testing</button><button type="button" role="tab" data-view="briefLocal" data-state="inactive" aria-selected="false">Brief coach</button><button type="button" role="tab" data-view="hierarchy" data-state="inactive" aria-selected="false">Limiteurs</button></nav><h2 id="view-title">Compass</h2><p id="view-note"></p><section id="panel" aria-labelledby="view-title"></section><footer>Aucun indice ou seuil de faiblesse validé. Aucun test prescrit ou dispensé, aucune modification du plan, aucun export.</footer></main><script type="application/json" id="data">${data}</script><script>${js}</script></body></html>\n`;
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 if(!process.argv[2])throw Error("Usage: node signatureCoachPreview.mjs output.html");
 writeFileSync(process.argv[2],renderCoachPreview());
}

