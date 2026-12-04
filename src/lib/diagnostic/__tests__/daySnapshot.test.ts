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
