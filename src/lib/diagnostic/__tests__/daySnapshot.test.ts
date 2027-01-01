import { describe, expect, it, vi } from 'vitest';
import { campaignBase, completeDaySnapshot, saveDaySnapshot, CAMPAIGN_DAYS } from '../daySnapshot';

const bikeDay = {
  id: 'bike', athlete_id: 'a1', date: '2026-11-10', source: 'bike_track_day', created_at: '2026-11-10T10:00:00Z',
  ftp: 241, map5min_w: 300, pmax_5s: 900, weight_kg: 60, vlamax: 0.35, vlamax_source: 'estimated',
  field_sources: { ftp: { source: 'cp_test', protocol: 'Bike Day' } },
  critical_metrics: { cycling: { critical: 250, reserve: 18000, status: 'confirmed', efforts: [], warnings: [], latestEffortDate: '2026-11-10' } },
};

describe('bilan de campagne des Days', () => {
  it('le Track Day complète le bilan du Bike Day : valeurs vélo, CP et provenance conservées', () => {
    const day = { athlete_id: 'a1', date: '2026-11-12', source: 'track_day', vma: 14, pace_threshold_sec_per_km: 300,
      field_sources: { pace_threshold_sec_per_km: { source: 'track_day_cs' } },
      critical_metrics: { trackDay: { sec1500: 400 }, running: { critical: 3.3, reserve: 150, status: 'confirmed', efforts: [], warnings: [], latestEffortDate: '2026-11-12' } } };
    const base = campaignBase([bikeDay], 'a1', null, day.date);
    const { payload, carried } = completeDaySnapshot(day as never, base);
    expect(payload).toMatchObject({ vma: 14, ftp: 241, map5min_w: 300, pmax_5s: 900, vlamax: 0.35, vlamax_source: 'estimated' });
    expect(Object.keys(payload.critical_metrics as object).sort()).toEqual(['cycling', 'running', 'trackDay']);
    // Les valeurs de test reprises gardent la date de leur test (Bike Day du 10/11).
    expect(payload.field_sources).toEqual({ ftp: { source: 'cp_test', protocol: 'Bike Day', testDate: '2026-11-10' }, pace_threshold_sec_per_km: { source: 'track_day_cs' },
      map5min_w: { testDate: '2026-11-10' }, pmax_5s: { testDate: '2026-11-10' } });
    expect(carried).toEqual(expect.arrayContaining(['ftp', 'map5min_w', 'weight_kg']));
  });

  it("une FTP saisie sans provenance n'hérite pas de celle de l'ancienne, ni la VLamax de sa source", () => {
    const day = { athlete_id: 'a1', date: '2026-11-12', source: 'tri_test_day', ftp: 230, vlamax: 0.4 };
    const { payload } = completeDaySnapshot(day as never, bikeDay as never);
    expect(payload.ftp).toBe(230);
    expect((payload.field_sources as Record<string, unknown>).ftp).toBeUndefined();
    expect(payload.field_sources).toEqual({ map5min_w: { testDate: '2026-11-10' }, pmax_5s: { testDate: '2026-11-10' } });
    expect(payload.vlamax_source).toBeUndefined();
  });

  it('pas de reprise au-delà de la campagne ni depuis un bilan postérieur', () => {
    expect(campaignBase([bikeDay], 'a1', null, '2027-02-01')).toBeNull();
    expect(campaignBase([bikeDay], 'a1', null, '2026-11-01')).toBeNull();
    expect(CAMPAIGN_DAYS).toBe(42);
  });

  it('enregistre puis active le bilan créé', async () => {
    const addSnapshot = vi.fn(async () => ({ id: 'new' }));
    const setActiveSnapshot = vi.fn(async () => true);
    const res = await saveDaySnapshot({ day: { athlete_id: 'a1', date: '2026-11-12', source: 'swim_pool_day', css: 95 } as never,
      snapshots: [bikeDay], activeSnapshotId: 'bike', addSnapshot, setActiveSnapshot });
    expect(addSnapshot).toHaveBeenCalledWith(expect.objectContaining({ css: 95, ftp: 241 }));
    expect(setActiveSnapshot).toHaveBeenCalledWith('a1', 'new');
    expect(res.activated).toBe(true);
  });
});

describe("TTE reprise quand un Day change le seuil", () => {
  it("FTP recalibrée de plus de 5 % : la TTE reprise sort des calculs", async () => {
    const { completeDaySnapshot } = await import("../daySnapshot");
    const base = { id: "b", athlete_id: "a", date: "2026-11-12", source: "manual", ftp: 210, tte_observed_min: 19 } as never;
    const { payload } = completeDaySnapshot({ athlete_id: "a", date: "2026-11-25", source: "bike_track_day", ftp: 188 } as never, base);
    const p = payload as Record<string, unknown>;
    expect(p.tte_observed_min).toBeNull();
    expect((p.field_sources as Record<string, { value: number; refW: number }>).tte_observed_min_record).toMatchObject({ value: 19, refW: 210 });
  });
});

import { completeInPlace, fieldTestDates } from '../daySnapshot';
import { buildTestChecklist } from '../athleteTestChecklist';

describe('compléter le bilan actuel sans en créer un nouveau (04/12/2026)', () => {
  const base = { id: 'b1', athlete_id: 'a1', date: '2026-11-12', source: 'manual', vo2max: 52, ftp: 230, vma: 17, map5min_w: 300, coach_notes: 'Bilan labo',
    field_sources: { vo2max: { source: 'lab', protocol: 'Laboratoire' } } } as never;
  const day = { athlete_id: 'a1', date: '2026-12-04', source: 'track_day', vma: 18.2, pace_threshold_sec_per_km: 230, vo2max: 63.7, ftp: null,
    field_sources: { vo2max: { source: 'estimated', protocol: 'Estimation TFCL (3,5 × VMA, Track Day)' } }, coach_notes: 'Piste' } as never;

  it('écrit seulement les résultats du Day, avec leur date de test, sans toucher au reste ni à la date du bilan', () => {
    const patch = completeInPlace(day, base);
    expect(patch).not.toHaveProperty('date');
    expect(patch).not.toHaveProperty('source');
    expect(patch).toMatchObject({ vma: 18.2, pace_threshold_sec_per_km: 230 });
    // Une estimation (VO₂max = 3,5 × VMA) ne remplace pas la VO₂max de laboratoire.
    expect(patch.vo2max).toBe(52);
    // Rien n'est effacé : la FTP absente du Day n'est pas écrite à null.
    expect(patch.ftp === undefined || patch.ftp === 230).toBe(true);
    const sources = patch.field_sources as Record<string, Record<string, unknown>>;
    expect(sources.vma.testDate).toBe('2026-12-04');
    expect(sources.vo2max).toMatchObject({ source: 'lab' });
    expect(String(patch.coach_notes)).toMatch(/^Bilan labo — Complété par le Day du 2026-12-04 \(track_day\) : Piste$/);
  });

  it('la checklist date chaque test avec sa propre date : la VMA du jour n’est pas « à refaire »', () => {
    const patch = completeInPlace(day, base);
    const merged = { ...(base as object), ...patch } as { date: string; vma: number; field_sources: unknown };
    const dates = fieldTestDates(merged);
    expect(dates.vma).toBe('2026-12-04');
    const list = buildTestChecklist({ objectif: 'Marathon', sportFocus: 'run', snapshotDate: '2026-05-01', fieldTestDates: { vma: '2026-12-04' }, vma: 18.2, paceThresholdSecPerKm: 230 } as never, '2026-12-05');
    expect(list.items.find(i => i.key === 'vma-run')!.status).toBe('ok');
    expect(list.items.find(i => i.key === 'threshold-run')!.status).toBe('stale');
  });

  it('saveDaySnapshot « complete » met à jour le bilan existant au lieu d’en créer un', async () => {
    const addSnapshot = vi.fn(); const updateSnapshot = vi.fn(async () => true); const setActiveSnapshot = vi.fn(async () => true);
    const r = await saveDaySnapshot({ day, snapshots: [base], activeSnapshotId: 'b1', addSnapshot, updateSnapshot, setActiveSnapshot, mode: 'complete' });
    expect(r).toMatchObject({ completed: true, snapshot: { id: 'b1' } });
    expect(addSnapshot).not.toHaveBeenCalled();
    expect(updateSnapshot).toHaveBeenCalledWith('b1', expect.objectContaining({ vma: 18.2 }));
    const fresh = await saveDaySnapshot({ day, snapshots: [base], activeSnapshotId: 'b1', addSnapshot: vi.fn(async () => ({ id: 'n1' })), updateSnapshot, setActiveSnapshot, mode: 'new' });
    expect(fresh).toMatchObject({ completed: false, snapshot: { id: 'n1' } });
  });
});

describe("intégrité date et provenance du champ lors de la fusion", () => {
  const base = {id:"fictif",athlete_id:"fiction",date:"2026-12-01",source:"manual",
    ftp:250,p30s_w:610, pmax_5s:900,
    field_sources:{p30s_w:{source:"power_meter",testDate:"2026-11-28",measurement:"power",durationSec:30,maximal:true,estimate:false},
      pmax_5s:{source:"manual",testDate:null}}} as never;
  const incoming = (value:unknown,testDate:unknown) => ({athlete_id:"fiction",date:"2026-12-04",source:"bike_track_day",
    p30s_w:value,field_sources:{p30s_w:{source:"nolio",testDate,measurement:"power",durationSec:30,estimate:false}}} as never);
  it("conserve la date réelle déclarée dans les deux modes, même si elle précède la campagne",()=>{
    const day=incoming(620,"2026-11-28");
    const before=JSON.stringify([base,day]);
    const created=completeDaySnapshot(day,base).payload, completed=completeInPlace(day,base);
    for(const result of [created,completed]){
      expect(result.p30s_w).toBe(620);
      expect(result.field_sources).toMatchObject({p30s_w:{source:"nolio",testDate:"2026-11-28",durationSec:30}});
    }
    expect(completed).not.toHaveProperty("date");
    expect(JSON.stringify([base,day])).toBe(before);
  });
  it("ne substitue pas une date du formulaire à une déclaration inconnue ou malformée",()=>{
    for(const date of [null,"2026-02-31"]){
      const day=incoming(620,date);
      for(const result of [completeDaySnapshot(day,base).payload,completeInPlace(day,base)])
        expect(result.field_sources).toMatchObject({p30s_w:{testDate:date}});
    }
  });
  it("ne donne pas à une valeur reprise la provenance entrante orpheline",()=>{
    const day=incoming(null,"2026-12-04");
    for(const result of [completeDaySnapshot(day,base).payload,completeInPlace(day,base)]){
      expect(result.p30s_w).toBe(610);
      expect(result.pmax_5s).toBe(900);
      expect(result.field_sources).toMatchObject({p30s_w:{source:"power_meter",testDate:"2026-11-28",maximal:true},pmax_5s:{source:"manual",testDate:null}});
    }
  });
  it("supprime aussi la dernière provenance entrante orpheline quand aucune provenance historique n'existe",()=>{
    const old={id:"f",athlete_id:"fiction",date:"2026-12-01",source:"manual",weight_kg:75} as never;
    const day={athlete_id:"fiction",date:"2026-12-04",source:"bike_track_day",weight_kg:null,
      field_sources:{weight_kg:{source:"lab",testDate:"2026-12-04"}}} as never;
    for(const result of [completeDaySnapshot(day,old).payload,completeInPlace(day,old)]){
      expect(result.weight_kg).toBe(75);
      expect(result.field_sources).toEqual({});
    }
  });
  it("les deux voies de sauvegarde transmettent la même provenance sans autre écriture",async()=>{
    const day=incoming(620,"2026-11-28"), updateSnapshot=vi.fn(async()=>true),addSnapshot=vi.fn(async()=>({id:"nouveau"})),setActiveSnapshot=vi.fn(async()=>true);
    await saveDaySnapshot({day,snapshots:[base],activeSnapshotId:"fictif",addSnapshot,updateSnapshot,setActiveSnapshot,mode:"complete"});
    expect(updateSnapshot).toHaveBeenCalledTimes(1);
    expect(updateSnapshot).toHaveBeenCalledWith("fictif",expect.objectContaining({p30s_w:620,field_sources:expect.objectContaining({p30s_w:expect.objectContaining({testDate:"2026-11-28"})})}));
    expect(addSnapshot).not.toHaveBeenCalled();
    await saveDaySnapshot({day,snapshots:[base],activeSnapshotId:"fictif",addSnapshot,updateSnapshot,setActiveSnapshot,mode:"new"});
    expect(addSnapshot).toHaveBeenCalledTimes(1);
    expect(addSnapshot).toHaveBeenCalledWith(expect.objectContaining({p30s_w:620,field_sources:expect.objectContaining({p30s_w:expect.objectContaining({testDate:"2026-11-28"})})}));
    expect(updateSnapshot).toHaveBeenCalledTimes(1);
  });
});

it("sort une durée versionnée du calcul sans perdre la date d'effort, la fiche ni l'ancienne archive",()=>{
  const manual={source:"manual_tte",captureProtocol:"tfcl-manual-tte-v1",testId:"fictif",value:42,testDate:"2026-11-16",thresholdDate:"2026-11-10",refW:270,actualW:269,exhaustionConfirmed:true};
  const earlier={value:29,refW:250,date:"2026-10-10"};
  const base={...bikeDay,ftp:270,tte_observed_min:42,field_sources:{ftp:{source:"cp_test",testDate:"2026-11-10"},tte_observed_min:manual,tte_observed_min_record:earlier}};
  const day={athlete_id:"a1",date:"2026-11-25",source:"bike_track_day",ftp:300};
  const p=completeInPlace(day as never,base as never);
  expect(p.tte_observed_min).toBeNull();
  expect(p.field_sources).toMatchObject({tte_observed_min_record:{...manual,threshold:300,previousRecord:earlier}});
  expect(p.field_sources).not.toHaveProperty("tte_observed_min");
});
it("une ancienne durée sans date ni intensité propre ne reçoit pas la date du bilan",()=>{
  const base={...bikeDay,ftp:270,tte_observed_min:42};
  const day={athlete_id:"a1",date:"2026-11-25",source:"bike_track_day",ftp:300};
  const p=completeInPlace(day as never,base as never);
  expect(p.field_sources).toMatchObject({tte_observed_min_record:{value:42,refW:270,testDate:null,referenceInferred:true}});
  expect((p.field_sources as Record<string,unknown>).tte_observed_min_record).not.toHaveProperty("date");
});
it("une déclaration de date propre sous l'alias date ne peut pas recevoir une fausse deuxième date",()=>{
  const base={...bikeDay,field_sources:{ftp:{source:"cp_test",date:"2026-11-05"}}};
  const day={athlete_id:"a1",date:"2026-11-25",source:"track_day",vma:16,field_sources:{vma:{source:"vma_test",date:"2026-11-22"}}};
  const p=completeInPlace(day as never,base as never);
  const sources=p.field_sources as Record<string,unknown>;
  expect(sources.ftp).toEqual({source:"cp_test",date:"2026-11-05"});
  expect(sources.vma).toEqual({source:"vma_test",date:"2026-11-22"});
});

describe("Bike Day : une proposition de CP ne remplace pas une référence confirmée",()=>{
  const old={critical:285,reserve:18000,status:"confirmed",efforts:[],warnings:[],latestEffortDate:"2026-11-25"};
  const base={id:"base",athlete_id:"fiction",date:"2026-11-25",source:"bike_track_day",ftp:275,tte_observed_min:42,vlamax:0.31,vlamax_source:"estimated",
    critical_metrics:{cycling:old},
    field_sources:{ftp:{source:"cp_test",testDate:"2026-11-25"},tte_observed_min:{refW:275,testDate:"2026-11-26"}}};
  const day=(status:"estimate"|"confirmed",adopt=false,latestEffortDate="2026-12-10")=>({
    athlete_id:"fiction",date:"2026-12-10",source:"bike_track_day",ftp:241,vlamax:0.7,vlamax_source:"estimated",map5min_w:310,
    field_sources:{ftp:{source:"cp_test",testDate:"2026-12-10"}},
    critical_metrics:{cycling:{critical:250,reserve:18000,status,efforts:[],warnings:[],latestEffortDate},
      bikeDayThresholdReview:{protocol:"tfcl-bike-threshold-review-v1",proposedFtpW:241,p20:{valueW:270,ftpConventionW:256.5},adoptConfirmedCp:adopt}}
  });
  for(const [status,adopt,date] of [["estimate",false,"2026-12-10"],["estimate",true,"2026-12-10"],["confirmed",false,"2026-12-10"],["confirmed",true,"2026-11-20"]] as const){
    it(`conserve FTP, CP, TTE et dates : ${status}/${adopt}/${date}`,()=>{
      const proposal=day(status,adopt,date),prior=JSON.stringify(base);
      const {payload}=completeDaySnapshot(proposal as never,base as never);
      const patch=completeInPlace(proposal as never,base as never);
      for(const saved of [payload,patch]){
        expect(saved).toMatchObject({ftp:275,tte_observed_min:42,vlamax:0.31,map5min_w:310,
          field_sources:base.field_sources,critical_metrics:{cycling:old,cyclingCandidate:proposal.critical_metrics.cycling,
          bikeDayThresholdReview:{proposedFtpW:241,p20:{valueW:270,ftpConventionW:256.5},referenceKept:true,adoptConfirmedCp:false}}});
        expect(saved.field_sources).not.toHaveProperty("tte_observed_min_record");
      }
      expect(JSON.stringify(base)).toBe(prior);
    });
  }
  it("adopte une CP confirmée et non antérieure uniquement sur décision explicite ; archive alors la TTE",()=>{
    const proposal=day("confirmed",true);
    const previous={...base,critical_metrics:{cycling:old,cyclingCandidate:day("estimate").critical_metrics.cycling}};
    for(const saved of [completeDaySnapshot(proposal as never,previous as never).payload,completeInPlace(proposal as never,previous as never)]){
      expect(saved).toMatchObject({ftp:241,tte_observed_min:null,critical_metrics:{cycling:proposal.critical_metrics.cycling},
        field_sources:{ftp:{source:"cp_test",testDate:"2026-12-10"},tte_observed_min_record:{value:42,refW:275}}});
      expect(saved.critical_metrics).not.toHaveProperty("cyclingCandidate");
    }
  });
  it("un P20 ou une rampe sans nouvel ajustement CP ne remplacent pas la FTP confirmée ; ancienne proposition préservée",()=>{
    const earlier=day("estimate").critical_metrics.cycling;
    const previous={...base,critical_metrics:{cycling:old,cyclingCandidate:earlier}};
    for(const [origin,ftp] of [["test_20min",257],["entered",240]] as const){
      const proposal={...day("estimate"),ftp,field_sources:{ftp:{source:origin,testDate:"2026-12-10"}},
        critical_metrics:{bikeDayThresholdReview:{protocol:"tfcl-bike-threshold-review-v1",date:"2026-12-10",selectedOrigin:origin,proposedFtpW:ftp,adoptConfirmedCp:false}}};
      for(const saved of [completeDaySnapshot(proposal as never,previous as never).payload,completeInPlace(proposal as never,previous as never)]){
        expect(saved).toMatchObject({ftp:275,tte_observed_min:42,vlamax:0.31,field_sources:base.field_sources,
          critical_metrics:{cycling:old,cyclingCandidate:earlier,bikeDayThresholdReview:{referenceKept:true,proposedFtpW:ftp,selectedOrigin:origin}}});
        expect(saved.field_sources).not.toHaveProperty("tte_observed_min_record");
      }
    }
  });
  it("ne transforme pas un premier Bike Day en référence confirmée",()=>{
    const proposal=day("estimate");
    const {payload}=completeDaySnapshot(proposal as never,null);
    expect(payload).toEqual(proposal);
  });
});
