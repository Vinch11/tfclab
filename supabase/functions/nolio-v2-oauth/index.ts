// Nolio API v2 — OAuth connection (team/partner app) + read-only probe.
// Actions (POST JSON {action}): start | exchange | status | probe | disconnect | training_history (Brief IA) | plan_templates | plan_template (plans IA rangés en modèles, déroulés relus avec cache navigateur) | athlete_targets (valeurs Nolio des cibles en %).
// Tokens never leave the server. Read-only: no write call to Nolio.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { ownsPersonalConnection, validPeriod, canReadTestSession, withOwnNolioProfile } from "./recordContract.ts";
import { handleCycles } from "./cycles.ts";
import { summarizeStreamsByMinute } from "./streamSummary.ts";
import { historyCompetitions, historyPeriodAllowed, historySessions } from "./trainingHistory.ts";
import { knownTrainingIds, readTemplateDetails, structuredTrainingIds, templateContent, templateSummaries } from "./planTemplate.ts";
import { readTerrainProfile } from "./terrainProfile.ts";
import { athleteTargetKeys, latestMetricValue, metricItemFor } from "./athleteTargets.ts";

const AUTHORIZE_URL = "https://www.nolio.io/api/authorize/";
const TOKEN_URL = "https://www.nolio.io/api/token/";
const API = "https://www.nolio.io/api/v2/";
const REDIRECT_URI = "https://tfcl.twoforcoaching.be/nolio-v2/callback";
const SCOPES = "metrics:read real:read planned:read settings:read team:read library:read";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, "Content-Type": "application/json" } });

function b64url(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function randomToken(n = 32) { const b = new Uint8Array(n); crypto.getRandomValues(b); return b64url(b); }
async function sha256(s: string) { return b64url(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))); }

async function tokenRequest(params: Record<string, string>) {
  const id = Deno.env.get("NOLIO_V2_CLIENT_ID")?.trim(), secret = Deno.env.get("NOLIO_V2_CLIENT_SECRET")?.trim();
  if (!id || !secret) throw new Error("missing_client_credentials");
  let res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Authorization: "Basic " + btoa(`${id}:${secret}`) },
    body: new URLSearchParams(params),
  });
  if (res.status === 401) {
    // Some OAuth servers only accept client credentials in the form body.
    await res.body?.cancel();
    res = await fetch(TOKEN_URL, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ ...params, client_id: id, client_secret: secret }),
    });
  }
  const text = await res.text();
  let body: Record<string, unknown> = {};
  try { body = JSON.parse(text); } catch { /* non-JSON */ }
  if (!res.ok) return { ok: false as const, status: res.status, error: String(body.error ?? text.slice(0, 200)) };
  return { ok: true as const, body };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  try {
    const auth = req.headers.get("Authorization");
    if (!auth?.startsWith("Bearer ")) return json({ error: "unauthorized" }, 401);
    const userClient = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, {
      global: { headers: { Authorization: auth } },
    });
    const { data: claims, error: cErr } = await userClient.auth.getClaims(auth.slice(7));
    const userId = claims?.claims?.sub;
    if (cErr || !userId) return json({ error: "unauthorized" }, 401);
    const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

    const body = await req.json().catch(() => ({}));
    const action = String(body?.action ?? "");

    // A shared personal key must never become accessible to another signed-in coach.
    const configuredPersonalKey = Deno.env.get("NOLIO_PERSONAL_TOKEN")?.trim();
    let personalKey: string | null = null;
    if (configuredPersonalKey) {
      const profileResponse = await fetch(API + "settings/profile/", { headers: { Authorization: `Bearer ${configuredPersonalKey}` } });
      const profile = await profileResponse.json().catch(() => null);
      if (profileResponse.ok && ownsPersonalConnection(claims?.claims?.email, profile?.email)) personalKey = configuredPersonalKey;
    }

    if (action === "start") {
      const state = randomToken(), verifier = randomToken(48);
      await admin.from("nolio_v2_oauth_states").delete().lt("expires_at", new Date().toISOString());
      const { error } = await admin.from("nolio_v2_oauth_states").insert({ state_hash: await sha256(state), user_id: userId, code_verifier: verifier });
      if (error) throw error;
      const u = new URL(AUTHORIZE_URL);
      u.searchParams.set("response_type", "code");
      u.searchParams.set("client_id", Deno.env.get("NOLIO_V2_CLIENT_ID") ?? "");
      u.searchParams.set("redirect_uri", REDIRECT_URI);
      u.searchParams.set("scope", SCOPES + (body.write_cycles === true ? " planned:write" : ""));
      u.searchParams.set("state", state);
      u.searchParams.set("code_challenge", await sha256(verifier));
      u.searchParams.set("code_challenge_method", "S256");
      return json({ url: u.toString() });
    }

    if (action === "exchange") {
      const code = String(body?.code ?? ""), state = String(body?.state ?? "");
      if (!code || !state || code.length > 2000 || state.length > 200) return json({ error: "invalid_request" }, 400);
      const hash = await sha256(state);
      const { data: row } = await admin.from("nolio_v2_oauth_states").select("*").eq("state_hash", hash).maybeSingle();
      await admin.from("nolio_v2_oauth_states").delete().eq("state_hash", hash);
      if (!row || row.user_id !== userId || new Date(row.expires_at) < new Date()) return json({ error: "invalid_state" }, 400);
      const t = await tokenRequest({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI, code_verifier: row.code_verifier });
      if (!t.ok) return json({ error: "token_exchange_failed", status: t.status, detail: t.error }, 502);
      const b = t.body;
      await admin.from("nolio_v2_connections").upsert({
        user_id: userId, access_token: String(b.access_token), refresh_token: b.refresh_token ? String(b.refresh_token) : null,
        expires_at: new Date(Date.now() + Number(b.expires_in ?? 86400) * 1000).toISOString(),
        scopes: b.scope ? String(b.scope) : null, updated_at: new Date().toISOString(),
      });
      return json({ connected: true, scopes: b.scope ?? null });
    }

    if (action === "personal_probe") {
      // Personal API key (nolio_sk_…): read-only GETs only, never returned to the client.
      const pk = personalKey;
      if (!pk) return json({ error: "missing_personal_token" }, 400);
      const get = async (path: string) => {
        const res = await fetch(API + path, { headers: { Authorization: `Bearer ${pk}`, Accept: "application/json" } });
        const text = await res.text();
        let data: unknown = null;
        try { data = JSON.parse(text); } catch { data = text.slice(0, 300); }
        return { status: res.status, data };
      };
      const [me, athletes, windows] = await Promise.all([get("me/"), get("me/athletes/?limit=100"), get("metrics/records/")]);
      const raw = athletes.data as { data?: Array<Record<string, unknown>>; results?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>;
      const coached = Array.isArray(raw) ? raw : raw?.data ?? raw?.results ?? [];
      const list = me.status === 200 ? withOwnNolioProfile(coached, me.data) : coached;
      return json({
        me: { status: me.status, error: me.status >= 400 ? me.data : undefined },
        athletes: { status: athletes.status, count: list.length, has_api_access: list.filter((a) => a.has_api_access).length,
          keys: list[0] ? Object.keys(list[0]) : [], error: athletes.status >= 400 ? athletes.data : undefined },
        records_windows: { status: windows.status, sample: windows.status < 400 ? JSON.stringify(windows.data).slice(0, 1500) : undefined,
          error: windows.status >= 400 ? windows.data : undefined },
      });
    }

    const { data: conn } = await admin.from("nolio_v2_connections").select("*").eq("user_id", userId).maybeSingle();

    if (action === "status") {
      if (!conn && personalKey) return json({ connected: true, scopes: "Clé personnelle Nolio (lecture seule)", mode: "personal" });
      return json({ connected: !!conn, scopes: conn?.scopes ?? null, expires_at: conn?.expires_at ?? null, mode: conn ? "oauth" : null });
    }

    if (action === "disconnect") {
      await admin.from("nolio_v2_connections").delete().eq("user_id", userId);
      return json({ connected: false });
    }

    if (action === "cycles" || action === "probe" || action === "records" || action === "catalogues" || action === "test_session" || action === "test_sessions" || action === "protocol_session" || action === "training_history" || action === "plan_templates" || action === "plan_template" || action === "athlete_targets" || action === "terrain_profile") {
      if (!conn && !personalKey) return json({ error: "not_connected" }, 400);
      let token = conn ? String(conn.access_token) : personalKey;
      if (!token) return json({ error: "not_connected" }, 403);
      if (conn && conn.expires_at && new Date(conn.expires_at).getTime() - Date.now() < 120_000 && conn.refresh_token) {
        const r = await tokenRequest({ grant_type: "refresh_token", refresh_token: conn.refresh_token });
        if (!r.ok) return json({ error: "reauthorization_required" }, 401);
        token = String(r.body.access_token);
        await admin.from("nolio_v2_connections").update({
          access_token: token, refresh_token: r.body.refresh_token ? String(r.body.refresh_token) : conn.refresh_token,
          expires_at: new Date(Date.now() + Number(r.body.expires_in ?? 86400) * 1000).toISOString(), updated_at: new Date().toISOString(),
        }).eq("user_id", userId);
      }
      if (action === 'cycles') {
        try {
          const result = await handleCycles(body, userClient, userId, token);
          return json(result, 'status' in result ? result.status : 200);
        } catch (e) {
          const detail = e instanceof Error ? e.message : 'Nolio a refusé la demande.';
          return json({ error: 'cycle_request_failed', detail }, 502);
        }
      }
      const get = async (path: string) => {
        const res = await fetch(API + path, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
        const text = await res.text();
        let data: unknown = null;
        try { data = JSON.parse(text); } catch { data = text.slice(0, 300); }
        return { status: res.status, data };
      };
      const collection = async (path: string) => {
        const items: Array<Record<string, unknown>> = [];
        for (let page = 0; page < 20; page++) {
          const separator = path.includes('?') ? '&' : '?';
          const last = items.at(-1)?.id;
          const result = await get(path + separator + 'limit=100' + (last ? '&starting_after=' + encodeURIComponent(String(last)) : ''));
          if (result.status >= 400) throw new Error('nolio_read_failed');
          const data = result.data as { data?: Array<Record<string, unknown>>; has_more?: boolean };
          if (!Array.isArray(data.data)) throw new Error('invalid_collection');
          items.push(...data.data);
          if (!data.has_more) return { items, complete: true };
          if (!data.data.length || !items.at(-1)?.id) break;
        }
        return { items, complete: false };
      };
      const readableAthletes = async () => {
        const [athletes, me] = await Promise.all([collection('me/athletes/'), get('me/')]);
        if (me.status >= 400) throw new Error('nolio_own_profile_unavailable');
        return { ...athletes, items: withOwnNolioProfile(athletes.items, me.data) };
      };
      if (action === 'catalogues') {
        const [athletes, sports, windows] = await Promise.all([readableAthletes(), collection('sports/'), get('metrics/records/')]);
        if (windows.status >= 400) return json({ error:'records_catalogue_unavailable' }, 502);
        return json({ athletes: athletes.items.map(a => ({id:a.id,name:a.name,has_api_access:a.has_api_access,is_self:a.is_self === true})), sports: sports.items.map(s => ({id:s.id,name:s.name,sport_base:s.sport_base})), windows:(windows.data as {windows?: unknown})?.windows, complete:athletes.complete && sports.complete });
      }
      if (action === 'test_sessions' || action === 'protocol_session') {
        if (!validPeriod(body.from, body.to) || typeof body.athlete !== 'string' || !/^usr_[A-Za-z0-9_-]+$/.test(body.athlete)) return json({error:'invalid_session_request'},400);
        if (action === 'protocol_session' && (typeof body.training !== 'string' || !/^trn_[A-Za-z0-9_-]+$/.test(body.training))) return json({error:'invalid_session_request'},400);
        const athletes = await readableAthletes();
        if (!athletes.complete || !athletes.items.some(a => a.id === body.athlete && a.has_api_access === true)) return json({error:'athlete_not_accessible'},403);
        const sessions = await collection('real/trainings/?' + new URLSearchParams({athlete:body.athlete,date_from:body.from,date_to:body.to}));
        if (!sessions.complete) return json({error:'incomplete_session_list'},502);
        if (action === 'test_sessions') {
          const sports = await collection('sports/');
          if (!sports.complete) return json({error:'incomplete_sports_list'},502);
          const bikeBase = sports.items.find(s => s.name === 'Vélo - Route')?.sport_base;
          const runBase = sports.items.find(s => s.name === 'Course à pied')?.sport_base;
          return json({complete:true,sessions:sessions.items.map(s => {
            const sport = sports.items.find(v => v.id === s.sport);
            const base = sport?.sport_base;
            return {id:s.id,name:s.name,date:s.date_start,sport:s.sport,sportName:sport?.name,
              sportBase:base && base === bikeBase ? 'cycling' : base && base === runBase ? 'running' : 'other'};
          }).filter(s => s.sportBase !== 'other')});
        }
        if (!canReadTestSession(body.athlete,body.training,athletes.items,sessions.items,true)) return json({error:'session_outside_athlete_period'},403);
        const response = await get(`real/trainings/${body.training}/streams/?` + new URLSearchParams({athlete:body.athlete}));
        if (response.status === 204) return json({available:false,streams:{}});
        if (response.status >= 400) {
          const code = (response.data as {error?:{code?:string}})?.error?.code;
          return json({error:'session_streams_unavailable',status:response.status,reason:typeof code === 'string' ? code : null},502);
        }
        // Never expose file URLs, GPS, access tokens or arbitrary metadata. Units are coach-confirmed.
        const payload = response.data as Record<string,unknown>;
        const measured = Object.fromEntries(Object.entries(payload ?? {}).filter(([key,value]) =>
          /^stream_(time|watts|power|speed|velocity)$/.test(key) && Array.isArray(value)
        ).map(([key,value]) => [key,(value as unknown[]).map(v => typeof v === 'number' && Number.isFinite(v) ? v : null)]));
        const minuteSummary = body.resolution === 'minute';
        const streams = minuteSummary ? summarizeStreamsByMinute(measured) : measured;
        return json({available:Object.keys(streams).length > 0,streams,resolution:minuteSummary ? 'minute' : 'original'});
      }
      if (action === 'test_session') {
        if (!validPeriod(body.from, body.to) || typeof body.athlete !== 'string' || !/^usr_[A-Za-z0-9_-]+$/.test(body.athlete) || typeof body.training !== 'string' || !/^trn_[A-Za-z0-9_-]+$/.test(body.training)) return json({error:'invalid_session_request'},400);
        const athletes=await readableAthletes();
        if(!athletes.complete||!athletes.items.some(a=>a.id===body.athlete&&a.has_api_access===true))return json({error:'athlete_not_accessible'},403);
        const query=new URLSearchParams({athlete:body.athlete,date_from:body.from,date_to:body.to});
        const sessions=await collection('real/trainings/?'+query);
        if(!sessions.complete)return json({error:'incomplete_session_list'},502);
        if(!canReadTestSession(body.athlete,body.training,athletes.items,sessions.items,athletes.complete&&sessions.complete))return json({error:'session_outside_athlete_period'},403);
        const laps=await get(`real/trainings/${body.training}/laps/?` + new URLSearchParams({athlete:body.athlete}));
        if(laps.status===204)return json({laps:[],available:false});
        if(laps.status>=400)return json({error:'session_laps_unavailable',status:laps.status},502);
        // Return measured lap data only, not signed file URLs or arbitrary metadata.
        const payload=laps.data as {data?:unknown[];laps?:unknown[]};
        const list=Array.isArray(laps.data)?laps.data:payload?.data??payload?.laps;
        if(!Array.isArray(list))return json({laps:[],available:false});
        const clean=(value:unknown):unknown=>{
          if(typeof value==='number')return Number.isFinite(value)?value:null;
          if(typeof value==='string')return /^[-+\d:.,% A-Za-z/²_-]{1,60}$/.test(value)&&!value.includes('http')?value:null;
          if(Array.isArray(value))return value.map(clean);
          if(value&&typeof value==='object')return Object.fromEntries(Object.entries(value).filter(([key])=>!/url|token|secret|email|name|description/i.test(key)).map(([key,v])=>[key,clean(v)]));
          return null;
        };
        return json({laps:list.map(clean),available:list.length>0});
      }
      if (action === 'plan_templates' || action === 'plan_template') {
        // Modèles de plan de la bibliothèque du coach (lecture seule, scope library:read).
        const scopeError = (status: number, data: unknown) => status === 403 && (data as {error?:{code?:string}})?.error?.code === 'missing_scope';
        if (action === 'plan_templates') {
          const first = await get('library/plan_frames/?limit=1');
          if (scopeError(first.status, first.data)) return json({error:'library_scope_missing'},403);
          let list;
          try { list = await collection('library/plan_frames/'); } catch { return json({error:'templates_read_failed'},502); }
          return json({ complete: list.complete, templates: templateSummaries(list.items) });
        }
        if (typeof body.template !== 'string' || !/^pfr_[A-Za-z0-9_-]+$/.test(body.template)) return json({error:'invalid_template_request'},400);
        const [header, content] = await Promise.all([get(`library/plan_frames/${body.template}/`), get(`library/plan_frames/${body.template}/content/`)]);
        if (scopeError(header.status, header.data) || scopeError(content.status, content.data)) return json({error:'library_scope_missing'},403);
        if (header.status === 404 || content.status === 404) return json({error:'template_not_found'},404);
        if (header.status >= 400 || content.status >= 400 || !content.data || typeof content.data !== 'object') return json({error:'template_read_failed'},502);
        let sports;
        try { sports = await collection('sports/'); } catch { return json({error:'template_read_failed'},502); }
        // Le contenu ne donne pas le déroulé des séances : on relit chaque séance structurée.
        // Le navigateur garde les déroulés déjà lus (cache par date de modification du modèle) :
        // si le modèle n'a pas changé, seules les séances qu'il n'a pas encore sont relues.
        const updatedAt = typeof (header.data as Record<string, unknown>)?.updated_at === 'string' ? String((header.data as Record<string, unknown>).updated_at) : null;
        const reuse = updatedAt != null && body.cached_updated_at === updatedAt;
        const known = reuse ? new Set(knownTrainingIds(body.known)) : new Set<string>();
        if (body.overview_only === true) {
          const t = templateContent(content.data as Record<string, unknown>, sports.items, header.data as Record<string, unknown>, new Map());
          return json({ complete: sports.complete, updatedAt, template: {id:t.id,name:t.name,nbWeeks:t.nbWeeks,cycles:t.cycles} });
        }
        const ids = structuredTrainingIds(content.data as Record<string, unknown>).filter(id => !known.has(id));
        const read = await readTemplateDetails(ids, async id => {
          const r = await fetch(API + `library/plan_frames/${body.template}/trainings/${id}/`, { headers: { Authorization: `Bearer ${token}`, Accept: "application/json" } });
          let data: unknown = null;
          try { data = await r.json(); } catch { data = null; }
          return { status: r.status, data };
        });
        return json({ complete: sports.complete, updatedAt, reused: reuse ? known.size : 0, stepsMissing: read.missing, rateLimited: read.rateLimited,
          template: templateContent(content.data as Record<string, unknown>, sports.items, header.data as Record<string, unknown>, read.details) });
      }
      if (action === 'terrain_profile') {
        if (!validPeriod(body.from, body.to) || Date.parse(body.to)-Date.parse(body.from)>180*864e5 || body.to>new Date().toISOString().slice(0,10) ||
          typeof body.athlete !== 'string' || !/^usr_[A-Za-z0-9_-]+$/.test(body.athlete)) return json({error:'invalid_terrain_request'},400);
        const athletes = await readableAthletes();
        if (!athletes.complete || !athletes.items.some(a=>a.id===body.athlete&&a.has_api_access===true)) return json({error:'athlete_not_accessible'},403);
        try { return json(await readTerrainProfile(get,collection,body.athlete,body.from,body.to)); }
        catch { return json({error:'terrain_read_incomplete'},502); }
      }
      if (action === 'athlete_targets') {
        // Valeurs Nolio de l'athlète sur lesquelles les cibles en % d'un plan se calculent (FTP, VMA…).
        if (typeof body.athlete !== 'string' || !/^usr_[A-Za-z0-9_-]+$/.test(body.athlete)) return json({error:'invalid_targets_request'},400);
        const keys = athleteTargetKeys(body.keys);
        if (!keys.length) return json({error:'invalid_targets_request'},400);
        const athletes = await readableAthletes();
        if (!athletes.complete || !athletes.items.some(a => a.id === body.athlete && a.has_api_access === true)) return json({error:'athlete_not_accessible'},403);
        const targets = await Promise.all(keys.map(async key => {
          const items = await get('metrics/items/?' + new URLSearchParams({athlete:body.athlete, q:key, limit:'20'}));
          if (items.status === 429) return { key, status: 'rate_limited' as const };
          if (items.status >= 400) return { key, status: 'unreadable' as const };
          const item = metricItemFor(items.data, key);
          if (!item) return { key, status: 'missing' as const };
          const values = await get('metrics/values/?' + new URLSearchParams({athlete:body.athlete, item:item.id, limit:'1'}));
          if (values.status === 429) return { key, status: 'rate_limited' as const };
          if (values.status >= 400) return { key, status: 'unreadable' as const };
          const v = latestMetricValue(values.data);
          return v ? { key, status: 'set' as const, value: v.value, date: v.date, unit: item.unit } : { key, status: 'missing' as const };
        }));
        return json({ targets });
      }
      if (action === 'training_history') {
        // Brief IA : séances et compétitions réalisées d'un athlète accessible, réduites à date / sport / durée / distance / charge.
        if (!validPeriod(body.from, body.to) || !historyPeriodAllowed(body.from, body.to) || typeof body.athlete !== 'string' || !/^usr_[A-Za-z0-9_-]+$/.test(body.athlete)) return json({error:'invalid_history_request'},400);
        const athletes = await readableAthletes();
        if (!athletes.complete || !athletes.items.some(a => a.id === body.athlete && a.has_api_access === true)) return json({error:'athlete_not_accessible'},403);
        const period = {athlete:body.athlete,date_from:body.from,date_to:body.to};
        let sessions, competitions, sports;
        try {
          [sessions, competitions, sports] = await Promise.all([
            collection('real/trainings/?' + new URLSearchParams({...period, fields:'id,date_start,sport,duration,distance,load'})),
            collection('real/competitions/?' + new URLSearchParams({...period, fields:'id,date_start,sport,duration,distance,name'})),
            collection('sports/'),
          ]);
        } catch {
          return json({error:'history_read_failed'},502);
        }
        return json({
          complete: sessions.complete && competitions.complete && sports.complete,
          sessions: historySessions(sessions.items, sports.items),
          competitions: historyCompetitions(competitions.items, sports.items),
        });
      }
      if (action === 'records') {
        if (!validPeriod(body.from, body.to) || typeof body.athlete !== 'string' || !/^usr_[A-Za-z0-9_-]+$/.test(body.athlete) || typeof body.sport !== 'string' || !/^spt_[A-Za-z0-9_-]+$/.test(body.sport) || !['ppr','phrr','par','ptr','pvar','pcadr'].includes(body.cat) || !['time','distance'].includes(body.record_type)) return json({error:'invalid_record_request'},400);
        const [athletes, sports] = await Promise.all([readableAthletes(), collection('sports/')]);
        if (!athletes.complete || !sports.complete || !athletes.items.some(a => a.id === body.athlete && a.has_api_access === true) || !sports.items.some(s => s.id === body.sport)) return json({error:'athlete_or_sport_not_accessible'},403);
        const query = new URLSearchParams({athlete:body.athlete,sports:body.sport,cat:body.cat,record_type:body.record_type,from:body.from,to:body.to,top:'1'});
        const result = await get('metrics/records/?' + query);
        if (result.status >= 400) return json({error:result.status === 429 ? 'nolio_rate_limit' : 'records_read_failed',status:result.status},502);
        const payload = result.data as {data?: Array<Record<string, unknown>>;has_more?: boolean};
        if (!Array.isArray(payload.data)) return json({error:'invalid_records_response'},502);
        return json({records:payload.data.map(r => ({value:r.value,unit:r.unit,date:r.date,cat:r.cat,record_type:r.record_type,inner_val:r.inner_val,source:r.source,training_id:r.training_id,training_name:r.training_name,sport_id:r.sport_id,sport_name:r.sport_name})),complete:payload.has_more === false});
      }
      const [me, athletes, windows] = await Promise.all([get("me/"), get("me/athletes/?limit=100"), get("metrics/records/")]);
      const rawList = athletes.data as { data?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>;
      const coached = Array.isArray(rawList) ? rawList : rawList?.data ?? [];
      const list = me.status === 200 ? withOwnNolioProfile(coached, me.data) : coached;
      return json({
        me: { status: me.status },
        athletes: { status: athletes.status, count: list.length,
          items: list.map((a) => ({ id: a.id, name: a.name ?? [a.first_name, a.last_name].filter(Boolean).join(" "), has_api_access: a.has_api_access })) },
        records_windows: { status: windows.status, windows: (windows.data as { windows?: unknown })?.windows ?? null,
          error: windows.status >= 400 ? windows.data : undefined },
      });
    }

    return json({ error: "unknown_action" }, 400);
  } catch (e) {
    console.error("nolio-v2-oauth error", e instanceof Error ? e.message : "unknown");
    return json({ error: "internal_error" }, 500);
  }
});
