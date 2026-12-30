/** Offline read-only rendering. Input: canonical local source review, never raw Nolio. */
const labels=Object.freeze({
 run:"Course à pied",bike:"Vélo",route:"Route / extérieur",trainer:"Home trainer",
 sourced_observation_only:"Observation traçable",empty:"Pas de record dans la réponse",
 sport_absent:"Sport absent du catalogue actif",unavailable:"Source indisponible",
 conflict:"Source contradictoire",incomplete:"Source incomplète",invalid_scope:"Périmètre à vérifier",
 describe_existing_observation:"Décrire l'effort existant",retrieve_existing_activity:"Rechercher une activité existante",
 verify_access:"Vérifier l'accès",review_source:"Vérifier la source",
});
const own=(o,k)=>Object.hasOwn(o,k);
const label=x=>own(labels,x)?labels[x]:"À vérifier";
const escape=x=>String(x).replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const allowedContext=c=>c==="route"||c==="trainer";
function section(result,index){
 const p=result?.profile;
 if(result?.version!=="signature-nolio-source-review-v1"||!p||!["run","bike"].includes(p.sport)||
 result.scientificCandidate!==false||result.prescriptionAllowed!==false||result.activationAllowed!==false||
 result.externalPayload!==null||p.objective!=="observation_only")return '<section><h2>Profil non consultable</h2><p>Vérifier le périmètre.</p></section>';
 const m=p.metrics.find(x=>x.id===(p.sport==="run"?"record_pace_20min":"record_power_20min"));
 if(!m||!Array.isArray(m.sourceSearch)||!Array.isArray(m.observations))return '<section><h2>Source non consultable</h2></section>';
 let rows="";
 for(const s of m.sourceSearch){
  if(!allowedContext(s.context)||!own(labels,s.state)||!own(labels,s.action))continue;
  const v=m.observations.find(x=>x.context===s.context);
  const observed=s.state==="sourced_observation_only"&&v&&Number.isFinite(v.value)&&v.value>0&&
    v.unit===(p.sport==="run"?"s/km":"W")&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&
    v.sensorStatus==="not_verified"&&v.maximalityStatus==="not_verified";
  rows+='<article data-context="'+escape(s.context)+'" data-source-state="'+escape(s.state)+'" data-action="'+escape(s.action)+'"><h3>'+label(s.context)+'</h3><span class="status">'+label(s.state)+'</span>';
  if(observed){rows+='<p class="value"><span data-native-value>'+escape(v.value)+'</span> <small data-native-unit>'+escape(v.unit)+'</small></p><p>Date de l’effort : <time>'+escape(v.date)+'</time> · Nolio, meilleur effort retourné sur 1 200 s.</p><p>Capteur et maximalité non vérifiés.</p>'}
  else {rows+='<p data-no-observation>Observation non affichable dans ce périmètre.</p>';}
  rows+='<p class="action">'+label(s.action)+'</p></article>';
 }
 return '<section data-profile="'+index+'"><h2>'+label(p.sport)+'</h2><p class="muted">Historique du 19/09 au 17/12/2026 — palmarès partiel, pas l’ensemble des activités.</p><div class="sources">'+rows+'</div><details><summary>Repères physiologiques non validés</summary><p>CP/CS, PMA/VMA, VO₂peak, lactate/VLamax, TTE, durabilité, économie, G-Index et Goal Fit ne sont pas déduits d’un record de 20 min. Aucun classement ou plan modifié.</p></details></section>';
}
export function renderSignatureSourceReview(results,{demo=false}={}){
 if(!Array.isArray(results))throw new TypeError("expected canonical profiles");
 return '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; base-uri \'none\'; form-action \'none\'"><title>TFCL Signature — revue locale</title><style>body{margin:0;background:#f4f7fb;color:#13273b;font:16px/1.5 system-ui,sans-serif}main{max-width:920px;margin:auto;padding:28px 18px 55px}header{border-bottom:1px solid #c9d6e4;padding-bottom:18px}h1{font-size:clamp(1.7rem,5vw,2.4rem);margin:7px 0}h2{font-size:1.35rem;margin:0}h3{font-size:1.05rem;margin:0 0 8px}p{margin:8px 0}section{margin-top:22px;border:1px solid #c9d6e4;background:white;border-radius:12px;padding:18px}.sources{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:12px;margin:12px 0}article{border:1px solid #d6e0e9;background:#f8fbff;padding:14px;border-radius:8px}.status{font-size:.875rem;color:#355574}.value{font-size:1.9rem;font-weight:650;font-variant-numeric:tabular-nums;line-height:1.3}.value small{font-size:.95rem;font-weight:500}.action{font-weight:600;color:#174e83}.muted{color:#4b6175;font-size:.95rem}summary{cursor:pointer;color:#174e83;font-weight:600}summary:focus-visible{outline:2px solid #174e83}.notice{color:#274e76;font-weight:650}footer{margin-top:28px;color:#4b6175}</style></head><body><main><header><p class="notice">'+(demo?'Démonstration — données fictives':'Revue locale — ne pas transmettre')+'</p><h1>TFCL Signature</h1><p>Historique d’abord, recherche des preuves existantes avant tout test. Observation descriptive uniquement, sans estimation physiologique.</p></header>'+results.map(section).join("")+'<footer>Lecture commune Compass · bilans/testing · Brief local · hiérarchie. Recherche expérimentale hors production. Aucune dispense de test, prescription, export ou activation.</footer></main></body></html>';
}
