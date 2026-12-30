// Isolated research contract. No imports from Compass, plan engines or storage.
const pos = x => Number.isFinite(x) && x > 0;
const str = x => typeof x === 'string' && x.trim().length > 0;
const refs = x => Array.isArray(x) && x.length > 0 && x.every(str);
const unit = sport => sport === 'bike' ? 'W' : 'm/s';
const known = new Set(['5k','10k','half_marathon','marathon','bike_tt','70.3','ironman','ultra']);
const runObjectives = new Set(['5k','10k','half_marathon','marathon','ultra']);
const tri = new Set(['70.3','ironman']);
const relevant = (sport, objective) => known.has(objective) && (tri.has(objective) || (sport === 'run' ? runObjectives.has(objective) : objective === 'bike_tt'));
const anchorKinds = { bike: ['FTP','CP','LT2','MLSS','VT1'], run: ['CS','LT2','MLSS','VT1','threshold_speed'] };
const locked = (status, value = null, fields = {}) => ({status,value,...fields,usedForLimiter:false,usedForPlan:false});
function date(s) { return typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0,10) === s; }
function anchorOk(a,sport,day) { return a && anchorKinds[sport].includes(a.kind) && a.unit === unit(sport) && pos(a.value) && str(a.protocol) && date(a.date) && a.date < day && refs(a.evidenceRefs); }
function tte(r,sport) {
  if (!r) return locked('missing');
  if (r.kind === 'estimated') return locked('estimate_not_admitted');
  if (r.kind !== 'observed' || r.sport !== sport || r.context !== 'fresh' || !date(r.date) || !str(r.protocol) || !pos(r.minutes) || !refs(r.evidenceRefs) || !anchorOk(r.anchor,sport,r.date) || r.continuous !== true || r.atReference !== true || r.evidenceRefs.some(x=>r.anchor.evidenceRefs.includes(x))) return locked('review_required');
  const fields={unit:'min',reference:r.anchor.kind,referenceValue:r.anchor.value,referenceUnit:r.anchor.unit,protocol:r.protocol,evidenceRefs:[...new Set([...r.evidenceRefs,...r.anchor.evidenceRefs])]};
  if (r.stop === 'planned') return locked('lower_bound',r.minutes,fields);
  if (r.stop === 'exhaustion') return locked('observed_tte_unvalidated',r.minutes,fields);
  return locked('review_required');
}
const allowed = {bike:{critical_power:'W',mean_power:'W',vt1_power:'W',tte:'min'},run:{critical_speed:'m/s',mean_speed:'m/s',vt1_speed:'m/s',tte:'min'}};
function durability(r,sport,context) {
  if (!r) return locked('missing');
  if (r.sport !== sport || r.context !== context) return locked('review_required');
  if (r.kind === 'decoupling') return Number.isFinite(r.pct) && r.pct < 100 && str(r.protocol) && refs(r.evidenceRefs) && r.comparable === true && pos(r.preloadMinutes) && str(r.loadRef) ? locked('proxy_only',r.pct,{unit:'%',evidenceRefs:[...r.evidenceRefs,r.loadRef]}) : locked('review_required');
  const a=r.fresh,b=r.fatigued;
  if (r.kind !== 'paired' || !a || !b || !str(r.protocol) || !pos(r.preloadMinutes) || !str(r.loadRef) || r.comparable !== true || a.metric !== b.metric || !Object.hasOwn(allowed[sport],a.metric) || a.unit !== b.unit || a.unit !== allowed[sport][a.metric] || !pos(a.value) || !pos(b.value) || !refs(a.evidenceRefs) || !refs(b.evidenceRefs) || a.evidenceRefs.some(x=>b.evidenceRefs.includes(x)) || !str(a.protocol) || a.protocol !== b.protocol || !date(a.date) || !date(b.date) || a.date > b.date) return locked('review_required');
  if (['mean_power','mean_speed'].includes(a.metric) && (!pos(a.durationSec) || a.durationSec !== b.durationSec)) return locked('review_required');
  if (a.metric === 'tte' && (!anchorOk(a.anchor,sport,a.date) || !anchorOk(b.anchor,sport,b.date) || a.anchor.kind !== b.anchor.kind || a.anchor.value !== b.anchor.value || a.anchor.protocol !== b.anchor.protocol || JSON.stringify([...a.anchor.evidenceRefs].sort()) !== JSON.stringify([...b.anchor.evidenceRefs].sort()) || a.stop !== 'exhaustion' || b.stop !== 'exhaustion' || a.continuous !== true || b.continuous !== true || a.atReference !== true || b.atReference !== true)) return locked('review_required');
  const loss=100*(1-b.value/a.value);
  if (!Number.isFinite(loss)) return locked('review_required');
  return locked('paired_change_unvalidated',loss,{unit:'%',metric:a.metric,context,preloadMinutes:r.preloadMinutes,evidenceRefs:[...new Set([...a.evidenceRefs,...b.evidenceRefs,...(a.metric==='tte'?a.anchor.evidenceRefs:[]),...(a.metric==='tte'?b.anchor.evidenceRefs:[]),r.loadRef])]});
}
export function projectTteDurability(input={}) {
  if (!input || typeof input !== 'object') input={};
  const {sport,objective}=input;
  const understood=['bike','run'].includes(sport)&&relevant(sport,objective);
  const context=sport==='run'&&tri.has(objective)?'post_bike':'same_sport';
  const t=understood?tte(input.tte,sport):locked('scope_unknown');
  const d=understood?durability(input.durability,sport,context):locked('scope_unknown');
  const overlap=(t.evidenceRefs??[]).filter(x=>(d.evidenceRefs??[]).includes(x));
  return {sport,objective,context:understood?context:null,axes:{tte:t,durability:d},
    sharedEvidence:[...new Set(overlap)], independentEvidenceEstablished:false,
    question:understood?{tte:'tenue à une référence spécifique',durability:context==='post_bike'?'perte de capacité CAP après vélo':'perte de capacité après charge du même sport'}:null,
    priorityWeights:null,ranking:null,activationAllowed:false};
}
