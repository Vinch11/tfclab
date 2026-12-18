// Read-only, bounded Nolio terrain evidence; no prescriptions, tokens or raw health files.
import { sportMap } from './trainingHistory.ts';
type Raw = Record<string, unknown>;
type Collection = { items: Raw[]; complete: boolean };
type Get = (path: string) => Promise<{ status: number; data: unknown }>;
export const TERRAIN_KEYS = ['POIDS','FCREPOS','VO2MAX','RMSSD','SOMMEIL','SCORESOMMEIL','GARMINBODYBATTERY','FTP','VMA','FCMAX','PMA','FTPRUNNING','VITESSECRITIQUENATATION'] as const;
const str = (v: unknown): string => typeof v === 'string' ? v : v && typeof v === 'object' && typeof (v as Raw).untrusted_text === 'string' ? String((v as Raw).untrusted_text) : '';
const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const date = (v: unknown) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v) ? v.slice(0,10) : '';
export function terrainMetricItem(items: Raw[], key: string) {
  return items.find(i => str(i.key).toUpperCase() === key && /^mti_[A-Za-z0-9_-]+$/.test(String(i.id)) && !i.computation && (key !== 'SOMMEIL' || str(i.unit) === 'hh:mm:ss'));
}
export function terrainMetricValues(items: Raw[], from: string, to: string) {
  return items.filter(i => !i.restriction && num(i.value) && date(i.date_start) >= from && date(i.date_start) <= to)
    .map(i => ({ value: i.value as number, date: date(i.date_start), source: str(i.source) || 'nolio' })).sort((a,b) => b.date.localeCompare(a.date));
}
export function terrainSports(sports: Raw[], active: Set<string>) {
  const kinds = sportMap(sports);
  return sports.flatMap(s => {
    const id = String(s.id), kind = kinds.get(id), name = str(s.name), slug = str(s.slug);
    if (!active.has(id) || !/^spt_[A-Za-z0-9_-]+$/.test(id)) return [];
    // Open-water pace and trail/GPS gradients should not establish pool CSS or road VMA.
    const pool = kind === 'swim' && (slug === 'natation' || /^(natation|swimming)( - (piscine|pool))?$/i.test(name));
    const road = kind === 'run' && !/trail|mountain|montagne|treadmill|tapis/i.test(name + ' ' + slug);
    const sportBase = kind === 'bike' ? 'cycling' : road ? 'running' : pool ? 'swimming' : null;
    return sportBase ? [{id, name, sportBase}] : [];
  });
}
export async function readTerrainProfile(get: Get, collection: (path:string)=>Promise<Collection>, athlete: string, from: string, to: string) {
  const params = new URLSearchParams({athlete,date_from:from,date_to:to});
  const [catalogue,sessions,sports] = await Promise.all([
    collection('metrics/items/?'+new URLSearchParams({athlete})),
    collection('real/trainings/?'+params+'&fields=id,sport,date_start'),
    collection('sports/'),
  ]);
  if (!catalogue.complete || !sessions.complete || !sports.complete) throw new Error('incomplete_terrain_profile');
  const metrics = [], records: Raw[] = [];
  for (const key of TERRAIN_KEYS) {
    const item = terrainMetricItem(catalogue.items,key);
    if (!item) continue;
    const values = await collection('metrics/values/?'+new URLSearchParams({athlete,item:String(item.id),date_from:from,date_to:to}));
    if (!values.complete) throw new Error('incomplete_terrain_metrics');
    const eligible = terrainMetricValues(values.items,from,to);
    const restricted = values.items.some(i=>!!i.restriction);
    metrics.push({key,unit:str(item.unit),values:eligible.slice(0,30),restricted});
  }
  for (const sport of terrainSports(sports.items,new Set(sessions.items.map(s=>String(s.sport))))) {
    const queries = sport.sportBase === 'cycling' ? ['ppr'] : sport.sportBase === 'running' ? ['par','ppr','phrr'] : ['par'];
    for (const cat of queries) {
      const query = new URLSearchParams({athlete,sports:sport.id,cat,record_type:'time',from,to,top:'1'});
      const result = await get('metrics/records/?'+query);
      const payload = result.data as {data?:Raw[];has_more?:boolean}|null;
      if (result.status >= 400 || payload?.has_more !== false || !Array.isArray(payload.data)) throw new Error('incomplete_terrain_records');
      for (const r of payload.data) {
        if (!num(r.value) || !num(r.inner_val) || date(r.date) < from || date(r.date) > to || str(r.cat) !== cat || str(r.record_type) !== 'time') continue;
        records.push({value:r.value,unit:str(r.unit),date:date(r.date),cat,record_type:'time',inner_val:r.inner_val,training_id:typeof r.training_id==='string'?r.training_id:undefined,sport_id:sport.id,sport_name:sport.name,sportBase:sport.sportBase});
      }
    }
  }
  return {complete:true,athlete,from,to,metrics,records};
}
