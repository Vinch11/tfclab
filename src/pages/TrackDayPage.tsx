import { saveDaySnapshot, type DaySaveMode } from "@/lib/diagnostic/daySnapshot";
import { DaySaveTarget, dayCampaignBase, daySaveLabel } from "@/components/DaySaveTarget";
import { NolioRestingHrHint } from "@/components/NolioRestingHrHint";
import { assessTrack } from "@/lib/diagnostic/trackAssessment";
import { PROFILE_IDS, TRACK_PROFILES, j2ForTime, parseTrackTime, suggestTrackProfile, trackDistances, trackProfile, trackLaps } from "@/lib/diagnostic/trackProtocol";
import { TrackDayModelGuide } from "@/components/TrackDayModelGuide";
import { RunQualitySummary } from "@/components/RunQualitySummary";
import { withThresholdOrigin } from "@/lib/zones/thresholdOrigin";
import { DayBlockNav } from "@/components/DayBlockNav";
import { DurabilityDayLink } from "@/components/DurabilityDayLink";
/**
 * TrackDayPage — TFCL Track Day™
 * Sprints, CS individualisée à distance et VMA indépendante.
 *
 * Références :
 *  - Billat 2001 (VMA & TTE)
 *  - Jones & Vanhatalo 2017 (CP/W')
 *  - Léger & Bouchard 1980 (VAM)
 *  - Skiba 2012 (W'bal)
 */

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Timer, Activity, Zap, Target, Heart, Save, ArrowLeft, Download } from "lucide-react";
import { useAthletes } from "@/contexts/AthleteContext";
import { useCloudDataContext } from "@/contexts/CloudDataContext";
import { toast } from "@/hooks/use-toast";
import { getEffectiveRefs } from "@/lib/effectiveRefs";
import { supabase } from "@/integrations/supabase/client";
import { openDiagnosticProtocolPrint } from "@/lib/diagnostic/buildDiagnosticProtocolHTML";
import { TestSessionsNolioExport } from '@/components/TestSessionsNolioExport';
import { useAppLogo } from "@/hooks/useAppLogo";
import { NolioImportPeriodDialog } from "@/components/NolioImportPeriodDialog";
import { useTestFormPersistence } from "@/hooks/useTestFormPersistence";
import { Trash2 } from "lucide-react";
import { decodeSprintRecord, trackDistanceSource } from "@/lib/diagnostic/trackDayCapture";
import { validTestDate } from "@/lib/testMeasurementReview";

// ──────────────────────────────────────────────────────────────
// Helpers
// ──────────────────────────────────────────────────────────────
const num = (v: string): number => {
  const n = parseFloat((v || "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};

const fmt = (n: number, d = 1) => (Number.isFinite(n) && n > 0 ? n.toFixed(d) : "—");

/** Puissance simplifiée pour la course : P = m × v² × 0.0025 × v (W/kg → ÷ m) */
const powerWperKg = (vKmh: number): number => {
  if (!vKmh || vKmh <= 0) return 0;
  const v = vKmh / 3.6; // m/s
  return v * v * 0.0025 * v; // W/kg approx (formule fournie par le coach)
};

const paceMinKm = (vKmh: number): string => {
  if (!vKmh || vKmh <= 0) return "—";
  const sPerKm = 3600 / vKmh;
  const m = Math.floor(sPerKm / 60);
  const s = Math.round(sPerKm - m * 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

export default function TrackDayPage() {
  const { currentAthlete } = useAthletes();
  return <TrackDayForm key={currentAthlete?.id ?? 'none'} />;
}

function TrackDayForm() {
  const navigate = useNavigate();
  const { logoUrl } = useAppLogo();
  const { athletes, currentAthlete, setSelectedAthleteId } = useAthletes();
  const { addSnapshot, updateSnapshot, setActiveSnapshot, snapshots, updateAthlete } = useCloudDataContext() as any;

  const [activeTab, setActiveTab] = useState("diagnostic");
  const [staffMode, setStaffMode] = useState(() => localStorage.getItem("vlab-staff-mode") === "true");

  // Header
  const [testDate, setTestDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saveMode, setSaveMode] = useState<DaySaveMode>("complete");
  const saveBase = dayCampaignBase(snapshots, currentAthlete?.id, currentAthlete?.active_snapshot_id, testDate);
  const [surface, setSurface] = useState<"piste" | "route">("piste");
  const [tempC, setTempC] = useState("");
  const [wind, setWind] = useState("");

  // Anthropométrie (poids/taille) — auto depuis snapshot, fallback manuel
  const effectiveRefs = useMemo(
    () => getEffectiveRefs(
      currentAthlete ? { id: currentAthlete.id, refs: currentAthlete.refs, active_snapshot_id: currentAthlete.active_snapshot_id } as any : null,
      (snapshots as any[]) || []
    ),
    [currentAthlete, snapshots]
  );
  const [weightKgManual, setWeightKgManual] = useState("");
  const [heightCmManual, setHeightCmManual] = useState("");
  const [fcReposManual, setFcReposManual] = useState("");
  const [fcMaxManual, setFcMaxManual] = useState("");
  const massKg = effectiveRefs.weightKg ?? num(weightKgManual);
  const heightM = num(heightCmManual) > 0 ? num(heightCmManual) / 100 : 0;
  const fcRepos = num(fcReposManual);
  const fcMax = effectiveRefs.fcMax ?? num(fcMaxManual);

  // Bloc 1 — Neuromusculaire (5 options indépendantes)
  const [t30m, setT30m] = useState("");
  const [t100m, setT100m] = useState("");
  const [t200m, setT200m] = useState("");
  const [cmjCm, setCmjCm] = useState("");
  const [bonds5m, setBonds5m] = useState("");
  const [sprint15sM, setSprint15sM] = useState(""); // distance parcourue en 15s max — alimente vlamaxCapEstimator

  // Dates propres aux efforts ; aucune qualification à partir de la date du bilan.
  const [sprintDate, setSprintDate] = useState("");
  const [sprintRecordRaw, setSprintRecordRaw] = useState("");
  const [d6Date, setD6Date] = useState("");
  const [d20Date, setD20Date] = useState("");
  const [approvedDistances, setApprovedDistances] = useState<Record<string, string>>({});
  const clearDistanceReview = (duration?: number) => setApprovedDistances(old => duration === undefined ? {} : { ...old, [duration]:"" });
  const clearReview = () => { clearDistanceReview(); setApprovedRun(""); };

  // Bloc 2 — Glycolytique
  const [t400m, setT400m] = useState("");
  const [t1000m, setT1000m] = useState("");
  const [t600m, setT600m] = useState("");

  // Un changement de série efface les temps associés aux anciennes distances.
  const [trackVariant, setTrackVariant] = useState("distance");
  const [series, setSeries] = useState("");
  const [times, setTimes] = useState<string[]>([]);
  const [approvedRun, setApprovedRun] = useState("");
  const [second30, setSecond30] = useState("");
  const [referenceTime, setReferenceTime] = useState("");
  const refSeconds = parseTrackTime(referenceTime);
  const invalidTime = !!referenceTime.trim() && refSeconds == null;
  const speedHint = refSeconds ? 10800 / refSeconds : effectiveRefs.vma;
  const recommendation = j2ForTime(refSeconds);
  const suggested = recommendation?.profile ?? suggestTrackProfile(speedHint);
  const outsideGuide = refSeconds != null && !recommendation;
  const profile = series ? trackProfile(series) : suggested;
  const express = trackVariant === 'express';
  const timed = trackVariant === 'timed';
  const distances = trackDistances(profile, express);
  const changeSeries = (next: string) => {
    setSeries(next);
    setTimes([]);
    setApprovedRun("");
  };
  const confirmationKey = JSON.stringify([profile, trackVariant, times, testDate, surface, tempC, wind]);
  const csConfirmed = approvedRun === confirmationKey;
  const [d6min, setD6min] = useState("");
  const [d20min, setD20min] = useState("");

  // Bloc 4 — Aérobie
  const [fcDebutZ2, setFcDebutZ2] = useState("");
  const [fcFinZ2, setFcFinZ2] = useState("");
  const [allureZ2SecKm, setAllureZ2SecKm] = useState("");

  // ─── Import Nolio ────────────────────────────────────────────
  const [nolioLoading, setNolioLoading] = useState(false);
  const [nolioDates, setNolioDates] = useState<Record<string, string | null>>({});
  const [nolioPeriodOpen, setNolioPeriodOpen] = useState(false);
  useEffect(() => { setNolioDates({}); setApprovedRun(""); }, [currentAthlete?.id]);

  // ─── Persistance localStorage par athlète ─────────────────────
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const storageKey = currentAthlete ? `tfcl_test_trackday_${currentAthlete.id}` : null;
  const { clear: clearForm, clearStorageOnly, ready: formReady, isCurrentScope } = useTestFormPersistence(storageKey, {
    testDate: { value: testDate, set: setTestDate, default: todayISO() },
    surface: { value: surface, set: setSurface, default: "piste" },
    tempC: { value: tempC, set: setTempC, default: "" },
    wind: { value: wind, set: setWind, default: "" },
    weightKgManual: { value: weightKgManual, set: setWeightKgManual, default: "" },
    heightCmManual: { value: heightCmManual, set: setHeightCmManual, default: "" },
    fcReposManual: { value: fcReposManual, set: setFcReposManual, default: "" },
    fcMaxManual: { value: fcMaxManual, set: setFcMaxManual, default: "" },
    t30m: { value: t30m, set: setT30m, default: "" },
    t100m: { value: t100m, set: setT100m, default: "" },
    t200m: { value: t200m, set: setT200m, default: "" },
    cmjCm: { value: cmjCm, set: setCmjCm, default: "" },
    bonds5m: { value: bonds5m, set: setBonds5m, default: "" },
    sprint15sM: { value: sprint15sM, set: setSprint15sM, default: "" },
    sprintDate: { value: sprintDate, set: setSprintDate, default: "" },
    sprintRecordRaw: { value: sprintRecordRaw, set: setSprintRecordRaw, default: "" },
    d6Date: { value: d6Date, set: setD6Date, default: "" },
    d20Date: { value: d20Date, set: setD20Date, default: "" },
    t400m: { value: t400m, set: setT400m, default: "" },
    t1000m: { value: t1000m, set: setT1000m, default: "" },
    t600m: { value: t600m, set: setT600m, default: "" },
    trackVariant: { value: trackVariant, set: setTrackVariant, default: "distance" },
    series: { value: series, set: setSeries, default: "" },
    times: { value: times, set: setTimes, default: [] },
    second30: { value: second30, set: setSecond30, default: "" },
    referenceTime: { value: referenceTime, set: setReferenceTime, default: "" },
    d6min: { value: d6min, set: setD6min, default: "" },
    d20min: { value: d20min, set: setD20min, default: "" },
    fcDebutZ2: { value: fcDebutZ2, set: setFcDebutZ2, default: "" },
    fcFinZ2: { value: fcFinZ2, set: setFcFinZ2, default: "" },
    allureZ2SecKm: { value: allureZ2SecKm, set: setAllureZ2SecKm, default: "" },
  });

  const handleClearForm = () => {
    if (typeof window !== "undefined" && window.confirm("Effacer toutes les données du test ?")) {
      clearReview();
      setNolioDates({});
      clearForm();
    }
  };

  const importFromNolio = async (period: { dateFrom: string; dateTo: string }) => {
    if (!currentAthlete || !isCurrentScope()) return;
    clearDistanceReview();
    setNolioLoading(true);
    try {
      const { data, error } = await supabase
        .from("nolio_records" as any)
        .select("item_seconds, value, date_recorded, sport_id, cat, source")
        .eq("athlete_id", currentAthlete.id)
        .eq("cat", "par")
        .in("sport_id", [2, 52])
        .gte("date_recorded", period.dateFrom)
        .lte("date_recorded", period.dateTo);
      if (!isCurrentScope()) return;
      if (error) throw error;
      const rows = ((data ?? []) as unknown) as Array<{ item_seconds: number; value: number; date_recorded: string | null; source?: string }>;
      // Si plusieurs records pour la même métrique, le plus récent prime
      const bestBySec = new Map<number, { v: number; d: string | null; src: string }>();
      for (const r of rows) {
        const cur = bestBySec.get(r.item_seconds);
        const cand = { v: r.value, d: r.date_recorded, src: r.source ?? "nolio" };
        if (!cur) { bestBySec.set(r.item_seconds, cand); continue; }
        const curT = cur.d ? new Date(cur.d).getTime() : 0;
        const newT = cand.d ? new Date(cand.d).getTime() : 0;
        if (newT >= curT) bestBySec.set(r.item_seconds, cand);
      }
      const pick = (sec: number) => bestBySec.get(sec) ?? null;
      const labelDate = (r: { d: string | null; src: string }) =>
        r.d ? `${r.src === "manual" ? "Manuel ✍️" : "Nolio"} · ${new Date(r.d).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "2-digit" })}` : (r.src === "manual" ? "Manuel ✍️" : "Nolio");
      const dates: Record<string, string | null> = {};
      // ⚠️ Nolio par/time : item_seconds = durée (s), value = vitesse moyenne (m/s)
      const r15 = pick(15);
      if (r15 && r15.v > 0) {
        const dist = r15.v * 15; // m parcourus en 15 s
        setSprint15sM(String(Math.round(dist * 10) / 10));
        setSprintRecordRaw(JSON.stringify({ speedMps: r15.v, date: validTestDate(r15.d) ? r15.d : null, origin: r15.src }));
        setSprintDate("");
        dates.sprint15s = labelDate(r15);
      }
      const r360 = pick(360);
      if (r360 && r360.v > 0) {
        const dist = r360.v * 360; // m parcourus en 6 min
        // Un record de 6 min peut provenir d'un autre effort. Il reste indicatif.
        dates.d6min = `Record de ${Math.round(dist)} m · ${labelDate(r360)}. Saisis uniquement un test indépendant à la date choisie.`;
      }
      const r75 = pick(75);
      if (r75 && r75.v > 0) {
        const t400 = 400 / r75.v; // temps estimé sur 400 m
        setT400m(String(Math.round(t400 * 10) / 10));
        dates.t400m = labelDate(r75);
      }
      setNolioDates(dates);
      const count = Object.keys(dates).length;
      const fmtFr = (s: string) => new Date(s).toLocaleDateString("fr-FR", { day: "2-digit", month: "short", year: "2-digit" });
      toast({
        title: "Records importés",
        description: `${count} record${count > 1 ? "s" : ""} importé${count > 1 ? "s" : ""} sur la période du ${fmtFr(period.dateFrom)} au ${fmtFr(period.dateTo)}.`,
      });
      setNolioPeriodOpen(false);
    } catch (e) {
      if (!isCurrentScope()) return;
      toast({ title: "Erreur import Nolio", description: (e as Error).message, variant: "destructive" });
    } finally {
      if (isCurrentScope()) setNolioLoading(false);
    }
  };

  const fmtNolioDate = (d: string | null | undefined) => d || null;


  // ──────────────── Calculs dérivés ────────────────
  const track = useMemo(() => timed ? null : assessTrack({
    profile, express, seconds: trackDistances(profile, express).map((_, i) => num(times[i])), date: testDate,
    today: todayISO(), surface, approved: csConfirmed,
  }), [timed, profile, express, times, testDate, surface, csConfirmed]);
  const calc = useMemo(() => {
    // ── Bloc 1 — Neuromusculaire (5 options indépendantes) ──
    // Option 1 : 30m → V max (km/h), facteur 1.12 (correction départ arrêté → lancé) — Ferro 2001
    const best30 = Math.min(...[num(t30m), num(second30)].filter(t => t > 0));
    const vMaxFrom30 = Number.isFinite(best30) ? (30 / best30) * 3.6 * 1.12 : 0;
    // Option 2 : 100m → P5s (W/kg) — Lockie 2011
    const P5sFrom100 = num(t100m) > 0 && massKg > 0
      ? massKg * Math.pow(100 / num(t100m), 2) * 0.0023
      : 0;
    // Option 3 : 200m → P30s (W/kg) — Morin 2011
    const P30sFrom200 = num(t200m) > 0 && massKg > 0
      ? massKg * Math.pow(200 / num(t200m), 2) * 0.0021
      : 0;
    // Option 4 : CMJ → P1s (W/kg) — Bosco 1983
    const P1sFromCmj = num(cmjCm) > 0
      ? 60.7 * Math.sqrt(num(cmjCm) / 100) + 45.3
      : 0;
    // Option 5 : 5 bonds horizontaux → Score_neuro — Maulder & Cronin 2005
    const scoreNeuroBonds = num(bonds5m) > 0 && heightM > 0
      ? num(bonds5m) / (heightM * 2.5)
      : 0;

    // P1s prioritaire CMJ, sinon dérivé de V max 30m (puissance approx)
    const P1s = P1sFromCmj > 0
      ? P1sFromCmj
      : (vMaxFrom30 > 0 ? powerWperKg(vMaxFrom30) : 0);
    const P5s = P5sFrom100;
    const P30s = P30sFrom200;

    // Score neuromusculaire global pondéré
    // P1s prioritaire (CMJ ou sprint), sinon bonds
    const neuroSamples: number[] = [];
    if (P1sFromCmj > 0) neuroSamples.push(Math.min(1, P1sFromCmj / 75));
    else if (scoreNeuroBonds > 0) neuroSamples.push(Math.min(1, scoreNeuroBonds / 1.6));
    if (vMaxFrom30 > 0) neuroSamples.push(Math.min(1, vMaxFrom30 / 35));
    if (P5s > 0) neuroSamples.push(Math.min(1, P5s / 18));
    if (P30s > 0) neuroSamples.push(Math.min(1, P30s / 12));
    const neuroScore = neuroSamples.length > 0
      ? neuroSamples.reduce((a, b) => a + b, 0) / neuroSamples.length
      : 0;
    const neuroCount = [t30m, t100m, t200m, cmjCm, bonds5m].filter((v) => num(v) > 0).length;

    // ── Bloc 2 — Glycolytique ──
    const v100 = num(t100m) > 0 ? (100 / num(t100m)) * 3.6 : 0;
    const v200 = num(t200m) > 0 ? (200 / num(t200m)) * 3.6 : 0;
    const v400 = num(t400m) > 0 ? (400 / num(t400m)) * 3.6 : 0;
    const v1km = num(t1000m) > 0 ? (1000 / num(t1000m)) * 3.6 : 0;
    const v600 = num(t600m) > 0 ? (600 / num(t600m)) * 3.6 : 0;
    const P60s = powerWperKg(v400);

    const vma400Raw = num(t400m) > 0 ? (400 / num(t400m)) * 3.6 * 1.05 : 0;
    const vma400 = vma400Raw > 30 ? 0 : vma400Raw;
    const vma400Warning = vma400Raw > 30;
    const vma6min = timed ? num(d6min) / 100 : 0;
    const fallback1500 = !timed && track?.reference && profile === 'standard' && !effectiveRefs.vma
      ? 5400 / track.trackDay.runs[1].sec : 0;
    const vmaConfirmee = vma6min || fallback1500 || effectiveRefs.vma || 0;
    const vSeuilKmh = timed ? num(d20min) * 0.003 : track?.estimatedThreshold ?? 0;
    const ratioSeuilVMA = vmaConfirmee > 0 && vSeuilKmh > 0 ? vSeuilKmh / vmaConfirmee : 0;

    // « TTE estimé » retiré (formule sans base) : le TTE se mesure (test TTE ou journée de durabilité).

    const fcD = num(fcDebutZ2);
    const fcF = num(fcFinZ2);
    const driftPct = fcD > 0 && fcF > 0 ? ((fcF - fcD) / fcD) * 100 : null;

    // « VLamax est. » (Score G : 60 % sprints, 40 % ratio seuil/VMA) retiré : pondération sans base.
    // La VLamax course est estimée par le moteur unifié à partir du sprint 15 s (vlamaxCapEstimator).

    // VO2max estimé depuis VMA — Léger & Mercier 1984 : VO2max ≈ VMA × 3.5
    const vo2maxEst = vma6min > 0 ? vma6min * 3.5 : 0;

    return {
      vMaxFrom30, P5sFrom100, P30sFrom200, P1sFromCmj, scoreNeuroBonds,
      neuroScore, neuroCount,
      v100, v200, v400, v600, v1km,
      P1s, P5s, P30s, P60s,
      vma400, vma400Warning, vma6min, vmaConfirmee,
      vSeuilKmh, ratioSeuilVMA, fallback1500,
      driftPct,
      vo2maxEst,
    };
  }, [t30m, second30, t100m, t200m, cmjCm, bonds5m, t400m, t1000m, t600m, timed, track, profile, effectiveRefs.vma, d6min, d20min, fcDebutZ2, fcFinZ2, massKg, heightM]);

  const sprintRecord = decodeSprintRecord(sprintRecordRaw, sprint15sM);
  const reviewKey = (duration: number, value: string, date: string) => JSON.stringify([duration, value, date, testDate, surface, tempC, wind]);
  const distanceReviewed = (duration: number, value: string, date: string) => approvedDistances[duration] === reviewKey(duration, value, date);
  const distanceReview = (duration: number, value: string, date: string, setDate: (v: string) => void) => (
    <div className="space-y-2 rounded-md border p-2 text-xs">
      <label className="block">Date réelle de l'effort {duration === 15 ? "15 s" : duration === 360 ? "6 min" : "20 min"}
        <Input type="date" max={todayISO()} value={date} onChange={e => { setDate(e.target.value); clearDistanceReview(duration); }} />
      </label>
      <label className="flex items-start gap-2"><input type="checkbox" className="mt-1"
        disabled={num(value) <= 0 || !validTestDate(date) || date > todayISO()}
        checked={distanceReviewed(duration,value,date)}
        onChange={e => setApprovedDistances(old => ({ ...old, [duration]: e.target.checked ? reviewKey(duration,value,date) : "" }))} />
        Je confirme : effort {duration === 15 ? "15 s lancé" : duration === 360 ? "6 min indépendant" : "20 min"} maximal, distance réellement mesurée.
      </label>
    </div>
  );

  const canCreateSnapshot =
    formReady && !nolioLoading && !!currentAthlete && !!testDate && testDate <= todayISO() &&
    (timed ? (calc.vma6min > 0 || calc.vSeuilKmh > 0) : times.some(Boolean)
      ? !!track?.stored : [t30m, second30, sprint15sM].some(t => num(t) > 0));


  const handleCreateSnapshot = async () => {
    if (!isCurrentScope() || !canCreateSnapshot) return;
    if (!currentAthlete) {
      toast({ title: "Sélectionnez un athlète", variant: "destructive" });
      return;
    }
    const sprintSource = trackDistanceSource({ value:sprint15sM, duration:15, date:sprintDate, approved:distanceReviewed(15,sprint15sM,sprintDate), surface, today:todayISO(), record:sprintRecord });
    const vmaSource = trackDistanceSource({ value:d6min, duration:360, date:d6Date, approved:distanceReviewed(360,d6min,d6Date), surface, today:todayISO() });
    const thresholdSource = trackDistanceSource({ value:d20min, duration:1200, date:d20Date, approved:distanceReviewed(1200,d20min,d20Date), surface, today:todayISO() });
    const exactMassSource=effectiveRefs.snapshotUsed&&effectiveRefs.sources.weightKg==="snapshot"&&
      !effectiveRefs.carriedFrom?.weightKg&&effectiveRefs.weightKg===effectiveRefs.snapshotUsed.weight_kg&&massKg===effectiveRefs.weightKg
      ?effectiveRefs.snapshotUsed:null;
    const reuseCampaignMass=!!saveBase&&exactMassSource?.id===saveBase.id;
    const massSources=exactMassSource?.field_sources;
    const exactMassMeta=!reuseCampaignMass&&massSources&&typeof massSources==="object"&&!Array.isArray(massSources)&&Object.prototype.hasOwnProperty.call(massSources,"weight_kg")?massSources.weight_kg:undefined;
    const { snapshot: snap, carried, completed } = await saveDaySnapshot({
      day: {
      athlete_id: currentAthlete.id,
      date: testDate,
      source: "track_day",
      critical_metrics: {
        ...([t30m, second30, sprint15sM].some(t => num(t) > 0) ? { trackSprints: {
          date: testDate, first30Sec: num(t30m) || null, second30Sec: num(second30) || null,
          flying15Metres: num(sprint15sM) || null, surface,
          ...(num(sprint15sM) > 0 ? { flying15Date: sprintSource.testDate } : {}),
        } } : {}),
        ...(timed ? { trackVma: { protocol: "6min_20min", date: testDate, metres6: num(d6min) || null, metres20: num(d20min) || null,
          ...(num(d6min)>0 ? { metres6Date:vmaSource.testDate } : {}), ...(num(d20min)>0 ? { metres20Date:thresholdSource.testDate } : {}) } } : {}),
        ...(track?.stored ? { trackDay: track.trackDay, running: track.stored } : {}),
      },
      weight_kg: !reuseCampaignMass&&massKg > 0 ? massKg : null,
      fc_repos: fcRepos > 0 ? fcRepos : null,
      fc_max: fcMax > 0 ? fcMax : null,
      vma: calc.vma6min || calc.fallback1500 || null,
      vo2max: calc.vo2maxEst > 0 ? Math.round(calc.vo2maxEst * 10) / 10 : null,
      // ⚠ Ne pas écrire vlamax_run depuis Track Day : la fusion multi-sources (vlamaxCapEstimator)
      // consomme sprint_15s_distance + vma + ratio seuil/VMA. Écrire vlamax_run ici court-circuite
      // le pipeline et fige une estimation locale. Voir memoire cap-sprint-15s-no-vlamax-write.


      pace_threshold_sec_per_km: calc.vSeuilKmh > 0 ? Math.round(3600 / calc.vSeuilKmh) : null,
      field_sources: {
        ...(exactMassMeta!==undefined?{weight_kg:exactMassMeta}:{}),
        ...(calc.vSeuilKmh > 0 ? (timed ? { pace_threshold_sec_per_km:thresholdSource } : withThresholdOrigin({}, "pace_threshold_sec_per_km", "track_day_cs")) : {}),
        ...(num(sprint15sM)>0 ? { sprint_15s_distance:sprintSource } : {}),
        ...(calc.vma6min > 0 ? { vma: vmaSource }
          : calc.fallback1500 > 0 ? { vma: { source: "estimated_1500", protocol: "VMA estimée sur le 1 500 m du test CS" } } : {}),
        ...(calc.vo2maxEst > 0 ? { vo2max: { ...vmaSource, source: "estimated", protocol: "Estimation TFCL (3,5 × VMA, Track Day)", estimate:true } } : {}),
      },
      sprint_15s_distance: num(sprint15sM) > 0 ? num(sprint15sM) : null,
      coach_notes: `TFCL Track Day™ — ${surface} — T° ${tempC || "?"}°C, vent ${wind || "?"} km/h${heightM > 0 ? ` — taille ${(heightM * 100).toFixed(0)}cm` : ""}`,
    } as any,
      snapshots: snapshots ?? [], activeSnapshotId: currentAthlete.active_snapshot_id, addSnapshot, updateSnapshot, setActiveSnapshot, mode: saveMode,
    });
    if (!isCurrentScope()) return;
    if (snap) {
      clearStorageOnly();
      toast(completed ? { title: "Bilan complété", description: "Les résultats de ce Day ont été ajoutés au bilan actuel, avec leur date de test." } : { title: "Nouveau bilan créé et activé", description: carried.length ? `${carried.length} valeur(s) du bilan précédent reprise(s).` : "Premier Day de la campagne." });
      navigate(`/athlete/${currentAthlete.id}`);
    } else {
      toast({ title: "Échec création snapshot", variant: "destructive" });
    }
  };

  return (
    <SidebarLayout
      activeTab={activeTab}
      onTabChange={setActiveTab}
      staffMode={staffMode}
      onStaffModeChange={setStaffMode}
    >
      <div className="max-w-4xl mx-auto space-y-4 sm:space-y-6 animate-fade-in pb-12">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/diagnostic")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="p-2 rounded-xl bg-purple-500/10">
            <Timer className="h-5 w-5 sm:h-6 sm:w-6 text-purple-500" />
          </div>
          <div>
            <h1 className="text-lg sm:text-2xl font-bold">TFCL Track Day™</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Piste de 400 m · Sprints, vitesse critique et VMA indépendante
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => openDiagnosticProtocolPrint("track-day", currentAthlete?.name, logoUrl, { profile, express })}
          >
            📄 Version papier
          </Button>
        </div>

        <section id="guide-j2" className="scroll-mt-20 rounded-2xl border bg-card p-4 space-y-3" aria-label="Choisir les distances du Track Day">
          <h2 className="font-semibold">Quel J2 choisir dans Nolio&nbsp;?</h2>
          <div className="grid gap-3 sm:grid-cols-2 text-sm">
            <label className="min-w-0">3 000 m prévu ou récent (facultatif)
              <Input type="text" autoComplete="off" maxLength={14} value={referenceTime} placeholder="12:30, 12’30 ou 750 s"
                aria-invalid={invalidTime} aria-describedby="track-time-help" onChange={e => setReferenceTime(e.target.value)} />
            </label>
            <label className="min-w-0">Série de distances
              <select aria-label="Série de distances" className="w-full min-h-11 rounded-md border bg-background px-2" value={series}
                onChange={e => changeSeries(e.target.value)}>
                <option value="">{invalidTime || outsideGuide ? "À vérifier" : "Auto"} · {TRACK_PROFILES[suggested].label}</option>
                {PROFILE_IDS.map(id => <option value={id} key={id}>{TRACK_PROFILES[id].label} · {trackDistances(id, express).join(' / ')} m</option>)}
              </select>
            </label>
          </div>
          <TrackDayModelGuide suggested={invalidTime || outsideGuide ? null : suggested}
            basis={refSeconds ? "time" : effectiveRefs.vma ? "vma" : "default"} selected={profile} invalidTime={invalidTime} />
          {speedHint && (distances[0] * 3.6 / speedHint > 900 || distances[distances.length - 1] * 3.6 / speedHint < 120) ?
            <p className="text-sm text-amber-700 dark:text-amber-300">Durée prévue hors plage. Change de série ou choisis les efforts de 3, 7 et 12 min dans les tests chronométrés.</p> : null}
          <ol className="grid gap-2 sm:grid-cols-3 text-sm">
            <li className="rounded-xl bg-muted p-3"><strong>J1 · Sprints</strong><br/>2 × 30 m puis 15 s lancé</li>
            <li className="rounded-xl bg-primary/10 p-3"><strong>48 à 72 h après J1</strong><br/>{distances.join(' → ')} m</li>
            <li className="rounded-xl bg-muted p-3"><strong>VMA · À part</strong><br/>6 min sur jambes fraîches</li>
          </ol>
          <p className="text-xs text-muted-foreground">{express ? "En suivi Express, vise 10 à 15 min et 3 à 4 min." : "Vise 10 à 15 min, 6 à 8 min et 3 à 4 min."} Enregistre chaque journée à sa date. Un changement de série efface les chronos en cours.</p>
        </section>
        <DayBlockNav sport="run" runMode={timed ? "vma" : express ? "express" : "distance"} />
        <DurabilityDayLink sport="run" />
        <TestSessionsNolioExport key={trackVariant} profile={profile} routes={express
          ? ['cs-day', 'track-day', 'track-vma'] : timed ? ['track-vma', 'track-day', 'cs-day']
          : ['track-day', 'track-sprint', 'track-series', 'cs-day', 'track-vma']} />

        {/* Setup */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Configuration du test</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Athlète</Label>
              <select
                className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={currentAthlete?.id ?? ""}
                onChange={(e) => setSelectedAthleteId(e.target.value)}
              >
                <option value="">— sélectionner —</option>
                {athletes.map((a) => (
                  <option key={a.id} value={a.id}>{a.nom}</option>
                ))}
              </select>
            </div>
            <div>
              <Label>Date du test</Label>
              <Input type="date" value={testDate} onChange={(e) => { setTestDate(e.target.value); clearReview(); }} />
            </div>
            <div>
              <Label>Surface</Label>
              <select
                className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={surface}
                onChange={(e) => { setSurface(e.target.value as "piste" | "route"); clearReview(); }}
              >
                <option value="piste">Piste 400m</option>
                <option value="route">Route plate</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label>Température (°C)</Label>
                <Input type="number" value={tempC} onChange={(e) => { setTempC(e.target.value); clearReview(); }} placeholder="18" />
              </div>
              <div>
                <Label>Vent (km/h)</Label>
                <Input type="number" value={wind} onChange={(e) => { setWind(e.target.value); clearReview(); }} placeholder="5" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Données de base */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Données de base</CardTitle>
            <CardDescription className="text-xs">Communes à tous les blocs — alimentent les calculs et le snapshot.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <Label>
                Poids (kg) <span className="text-destructive">*</span>{" "}
                {effectiveRefs.weightKg != null && (
                  <span className="text-[10px] text-success font-normal">— auto snapshot</span>
                )}
              </Label>
              {effectiveRefs.weightKg != null ? (
                <Input type="number" value={effectiveRefs.weightKg} disabled />
              ) : (
                <Input type="number" step="0.1" value={weightKgManual} onChange={(e) => setWeightKgManual(e.target.value)} placeholder="70" required />
              )}
            </div>
            <div>
              <Label>FC repos (bpm) <span className="text-[10px] text-muted-foreground">— optionnel</span></Label>
              <Input type="number" value={fcReposManual} onChange={(e) => setFcReposManual(e.target.value)} placeholder="52" />
              <NolioRestingHrHint athleteId={currentAthlete?.id} value={fcReposManual} onApply={setFcReposManual} />
            </div>
            <div>
              <Label>
                FC max (bpm){" "}
                {effectiveRefs.fcMax != null && <span className="text-[10px] text-success font-normal">— auto</span>}
              </Label>
              {effectiveRefs.fcMax != null ? (
                <Input type="number" value={effectiveRefs.fcMax} disabled />
              ) : (
                <Input type="number" value={fcMaxManual} onChange={(e) => setFcMaxManual(e.target.value)} placeholder="188" />
              )}
            </div>
            <div>
              <Label>Taille (cm) <span className="text-[10px] text-muted-foreground">— IMC</span></Label>
              <Input type="number" step="1" value={heightCmManual} onChange={(e) => setHeightCmManual(e.target.value)} placeholder="178" />
            </div>
          </CardContent>
        </Card>

        {/* Import Nolio */}
        <div className="flex justify-end">
          <Button variant="outline" size="sm" onClick={() => setNolioPeriodOpen(true)} disabled={nolioLoading || !currentAthlete || !formReady}>
            <Download className="h-4 w-4 mr-1" />
            {nolioLoading ? "Import..." : "📥 Importer depuis Nolio"}
          </Button>
        </div>
        <NolioImportPeriodDialog
          open={nolioPeriodOpen}
          onOpenChange={setNolioPeriodOpen}
          onConfirm={async (p) => {
            // Persiste la fenêtre choisie comme paramètre coach (utilisée par la calibration VLamax)
            if (currentAthlete && updateAthlete) {
              const refs = (currentAthlete.refs && typeof currentAthlete.refs === "object")
                ? { ...(currentAthlete.refs as Record<string, unknown>) }
                : {};
              refs.raceRecordsWindowMonths = p.windowMonths;
              try { await updateAthlete(currentAthlete.id, { refs: refs as any }); } catch { /* non-bloquant */ }
            }
            await importFromNolio({ dateFrom: p.dateFrom, dateTo: p.dateTo });
          }}
          defaultWindowMonths={
            (currentAthlete?.refs as any)?.raceRecordsWindowMonths === null
              ? null
              : ((currentAthlete?.refs as any)?.raceRecordsWindowMonths ?? 12)
          }
          loading={nolioLoading}
        />

        {/* Bloc 1 — Neuromusculaire (5 options indépendantes) */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle id="day-block-1" className="scroll-mt-20 text-base flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-500" />
                Bloc 1 — Neuromusculaire
              </CardTitle>
              <Badge variant="secondary">55 min</Badge>
            </div>
            <CardDescription className="text-xs leading-relaxed">
              J1 · Échauffement de 20 min puis 3 × 80 m progressifs. Note les deux 30 m départ arrêté à 3 min d’intervalle, puis la distance du 15 s lancé après récupération. Les autres mesures sont facultatives.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Option 1 — 30m */}
            <OptionRow
              num="1"
              title="Premier 30 m départ arrêté"
              refLabel="Ferro et al. 2001"
              input={
                <Input type="number" step="0.01" value={t30m} onChange={(e) => setT30m(e.target.value)} placeholder="4.20" />
              }
              unit="sec"
              result={calc.vMaxFrom30 > 0 ? `V max = ${fmt(calc.vMaxFrom30, 1)} km/h` : null}
            />
            <label className="block text-sm">Second 30 m départ arrêté (s)
              <Input type="number" step="0.01" value={second30} onChange={e => setSecond30(e.target.value)} placeholder="4.25" />
            </label>
            {/* Option 2 — 100m */}
            <OptionRow
              num="2"
              title="100m départ arrêté"
              refLabel="Lockie et al. 2011"
              input={
                <Input type="number" step="0.01" value={t100m} onChange={(e) => setT100m(e.target.value)} placeholder="13.20" />
              }
              unit="sec"
              result={
                calc.P5sFrom100 > 0
                  ? `P5s = ${fmt(calc.P5sFrom100, 2)} W/kg`
                  : num(t100m) > 0 && massKg <= 0
                    ? "⚠️ poids requis"
                    : null
              }
            />
            {/* Option 3 — 200m */}
            <OptionRow
              num="3"
              title="200m départ arrêté"
              refLabel="Morin et al. 2011"
              input={
                <Input type="number" step="0.01" value={t200m} onChange={(e) => setT200m(e.target.value)} placeholder="28.50" />
              }
              unit="sec"
              result={
                calc.P30sFrom200 > 0
                  ? `P30s = ${fmt(calc.P30sFrom200, 2)} W/kg`
                  : num(t200m) > 0 && massKg <= 0
                    ? "⚠️ poids requis"
                    : null
              }
            />
            {/* Option 4 — CMJ */}
            <OptionRow
              num="4"
              title="Saut vertical CMJ"
              refLabel="Bosco 1983"
              note="via app My Jump 2 ou tapis de saut"
              input={
                <Input type="number" step="0.1" value={cmjCm} onChange={(e) => setCmjCm(e.target.value)} placeholder="38" />
              }
              unit="cm"
              result={calc.P1sFromCmj > 0 ? `P1s = ${fmt(calc.P1sFromCmj, 1)} W/kg` : null}
            />
            {/* Option 5 — 5 bonds */}
            <OptionRow
              num="5"
              title="5 bonds horizontaux"
              refLabel="Maulder & Cronin 2005"
              input={
                <Input type="number" step="0.01" value={bonds5m} onChange={(e) => setBonds5m(e.target.value)} placeholder="14.50" />
              }
              unit="m"
              result={
                calc.scoreNeuroBonds > 0
                  ? `Score neuro = ${fmt(calc.scoreNeuroBonds, 2)}`
                  : num(bonds5m) > 0 && heightM <= 0
                    ? "⚠️ taille requise"
                    : null
              }
            />
            {/* Option 6 — Sprint 15s (distance) — alimente vlamaxCapEstimator */}
            <OptionRow
              num="6"
              title="Sprint 15s — distance max (m)"
              refLabel="Sprint lancé : mesurer la distance réellement parcourue pendant 15 secondes à effort maximal"
              input={
                <>
                  <Input type="number" step="0.1" value={sprint15sM} onChange={(e) => { setSprint15sM(e.target.value); setSprintRecordRaw(""); setSprintDate(""); clearDistanceReview(15); }} placeholder="115" />
                  {sprintRecord && <p className="text-xs text-muted-foreground">Record Nolio · {sprintRecord.date ?? "date inconnue"} · {sprintRecord.speedMps} m/s · distance convertie, maximalité non documentée. Pour déclarer un test mesuré, saisir sa distance réelle.</p>}
                </>
              }
              unit="m"
              result={
                num(sprint15sM) > 0
                  ? `V_15s = ${fmt((num(sprint15sM) / 15) * 3.6, 1)} km/h → snapshot.sprint_15s_distance`
                  : null
              }
            />

            {num(sprint15sM)>0 && !sprintRecord && distanceReview(15,sprint15sM,sprintDate,setSprintDate)}
            {/* Synthèse Profil Neuromusculaire */}
            <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-3 space-y-2">
              <div className="text-xs font-semibold flex items-center gap-2">
                <Zap className="h-3 w-3 text-yellow-500" />
                Profil Neuromusculaire
              </div>
              {calc.neuroCount === 0 ? (
                <p className="text-xs text-muted-foreground italic">
                  Optionnel — saisissez au moins une mesure.
                </p>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    {calc.vMaxFrom30 > 0 && <Metric label="V max" value={fmt(calc.vMaxFrom30, 1)} unit="km/h" />}
                    {calc.P1s > 0 && <Metric label="P1s" value={fmt(calc.P1s, 1)} unit="W/kg" />}
                    {calc.P5s > 0 && <Metric label="P5s" value={fmt(calc.P5s, 2)} unit="W/kg" />}
                    {calc.P30s > 0 && <Metric label="P30s" value={fmt(calc.P30s, 2)} unit="W/kg" />}
                    {calc.scoreNeuroBonds > 0 && <Metric label="Score bonds" value={fmt(calc.scoreNeuroBonds, 2)} unit="" />}
                    <Metric label="Score global" value={fmt(calc.neuroScore * 100, 0)} unit="/100" />
                  </div>
                  <p className="text-[10px] text-muted-foreground">
                    {calc.neuroCount}/5 mesure{calc.neuroCount > 1 ? "s" : ""} — pondération P1s prioritaire (CMJ {">"} bonds).
                  </p>
                </>
              )}
            </div>

            <p className="text-[10px] text-muted-foreground leading-relaxed pt-1 border-t border-border/40">
              <b>Références complètes :</b> Ferro et al. 2001 (J Sports Sci) — Lockie et al. 2011 (J Strength Cond Res) —
              Morin et al. 2011 (Eur J Appl Physiol) — Bosco 1983 (Eur J Appl Physiol) —
              Maulder & Cronin 2005 (Phys Ther Sport).
            </p>
          </CardContent>
        </Card>

        {/* Bloc 2 — Glycolytique */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle id="day-block-2" className="scroll-mt-20 text-base flex items-center gap-2">
                <Activity className="h-4 w-4 text-orange-500" />
                Bloc 2 — Glycolytique
              </CardTitle>
              <Badge variant="secondary">25 min</Badge>
            </div>
            <CardDescription className="text-xs leading-relaxed">
              • <b>400m max</b> départ arrêté
              <br />• <span className="text-muted-foreground italic">5 min de récupération entre le 400m et le 1000m</span>
              <br />• <b>1000m max</b> (optionnel — alimente la calibration M3)
              <br />• Récup 8 min
              <br />• <b>600m max</b>
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>Temps 400m (sec)</Label>
              <Input type="number" step="0.01" value={t400m} onChange={(e) => setT400m(e.target.value)} placeholder="62.0" />
              {fmtNolioDate(nolioDates.t400m) && (
                <div className="text-[10px] text-muted-foreground/70 mt-0.5">{fmtNolioDate(nolioDates.t400m)}</div>
              )}
              {calc.vma400Warning && (
                <div className="text-[10px] text-destructive mt-1">⚠️ Valeur aberrante — vérifier le temps saisi</div>
              )}
            </div>
            <div>
              <Label>Temps 1000m (sec)</Label>
              <Input type="number" step="0.1" value={t1000m} onChange={(e) => setT1000m(e.target.value)} placeholder="230.0" />
              <div className="text-[10px] text-muted-foreground/80 mt-1 leading-snug">
                Vitesse 1km = {calc.v1km > 0 ? `${fmt(calc.v1km, 1)} km/h` : "—"}
              </div>
              <div className="text-[10px] text-muted-foreground/80 mt-1 leading-snug italic">
                → Estimation VLamax course M3 (heuristique interne non calibrée) — ratio 400m/1km, à utiliser en dernier recours si aucune mesure labo n'est disponible
              </div>
            </div>
            <div>
              <Label>Temps 600m (sec)</Label>
              <Input type="number" step="0.01" value={t600m} onChange={(e) => setT600m(e.target.value)} placeholder="98.0" />
            </div>
            <div className="sm:col-span-2 grid grid-cols-4 gap-2 mt-1 text-xs">
              <Metric label="Vitesse 400m" value={fmt(calc.v400, 1)} unit="km/h" />
              <Metric label="Vitesse 1 000 m (au-dessus de la VMA)" value={fmt(calc.v1km, 1)} unit="km/h" />
              <Metric label="V 600m" value={fmt(calc.v600, 1)} unit="km/h" />
              <Metric label="P60s" value={fmt(calc.P60s, 2)} unit="W/kg" />
            </div>
          </CardContent>
        </Card>

        {/* Bloc 3 — Seuil */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle id="day-block-3" className="scroll-mt-20 text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-500" />
                {timed ? "Test indépendant de VMA" : express ? "CS Express" : "Bloc 3 — Vitesse critique"}
              </CardTitle>
              <Badge variant="secondary">{timed ? 'Test séparé' : express ? 'Express' : 'J2'}</Badge>
            </div>
            <CardDescription className="text-xs leading-relaxed">
              {timed ? "Sur jambes fraîches, cours 6 min à effort maximal régulier. Mesure la distance exacte. Saisis un ancien 20 min séparément, à sa propre date."
                : "Sur piste, vise le meilleur temps régulier. Entre les efforts, marche ou repose-toi 20 min puis trottine 10 min. Note les passages, le ressenti et les conditions."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="sm:col-span-2">Protocole réalisé
              <select className="block min-h-11 w-full rounded border bg-background p-2" value={trackVariant}
                onChange={e => { setTrackVariant(e.target.value); setApprovedRun(""); setTimes([]); }}>
                <option value="distance">J2 · Trois distances</option>
                <option value="express">CS Express · Deux distances</option>
                <option value="timed">VMA 6 min ou ancien test de 20 min</option>
              </select>
            </label>
            {timed ? <>
              <label>Distance en 6 min (m)<Input type="number" min="1" value={d6min} onChange={e => { setD6min(e.target.value); clearDistanceReview(360); }} />
                {fmtNolioDate(nolioDates.d6min) && <small>{fmtNolioDate(nolioDates.d6min)}</small>}
              </label>
              <label>Distance en 20 min (m, facultatif)<Input type="number" min="1" value={d20min} onChange={e => { setD20min(e.target.value); clearDistanceReview(1200); }} /></label>
              {num(d6min)>0 && distanceReview(360,d6min,d6Date,setD6Date)}
              {num(d20min)>0 && distanceReview(1200,d20min,d20Date,setD20Date)}
              <Metric label="VMA terrain" value={fmt(calc.vma6min, 1)} unit="km/h" />
              <Metric label="Vitesse sur 20 min" value={fmt(calc.vSeuilKmh, 1)} unit="km/h" />
            </> : <>
              {distances.map((metres, i) => <label key={metres}>{metres} m · {trackLaps(metres)} (s)
                <Input type="number" min="1" step="0.1" value={times[i] ?? ""} onChange={e => {
                  const value = e.target.value;
                  setApprovedRun("");
                  setSeries(profile);
                  setTimes(distances.map((_, j) => i === j ? value : times[j] ?? ""));
                }} />
              </label>)}
              {express && <p className="sm:col-span-2 text-sm">Deux chronos donnent une estimation de suivi. Les zones existantes sont conservées.</p>}
              {track && <>
                <div className="grid grid-cols-2 gap-2 sm:col-span-2">
                  <Metric label="CS" value={fmt(track.csKmh, 2)} unit="km/h" big />
                  <Metric label="D′" value={fmt(track.fit.reserve, 0)} unit="m" big />
                </div>
                <RunQualitySummary quality={track.fit.runQuality} />
                {[...track.fit.errors, ...track.fit.warnings].map(msg => <p key={msg} className="sm:col-span-2 text-sm text-amber-700 dark:text-amber-300">{msg}</p>)}
                {!express && <label className="flex items-start gap-2 text-sm sm:col-span-2"><input className="mt-1" type="checkbox" checked={csConfirmed}
                  disabled={!!(track.fit.errors.length || track.fit.warnings.length)}
                  onChange={e => setApprovedRun(e.target.checked ? confirmationKey : "")} />
                  Je confirme trois efforts maximaux dans les mêmes conditions et valide la CS pour les zones.</label>}
                <p className="sm:col-span-2 text-sm" role="status">{track.reference
                  ? "CS validée à enregistrer. L’allure seuil déduite (CS / 1,01) reste une estimation. Un seuil indépendant est conservé."
                  : track.stored ? "Estimation uniquement. Aucun changement de zones." : "Chronos à revoir. Choisis une autre série si nécessaire."}</p>
                {calc.fallback1500 > 0 && <p className="sm:col-span-2 text-sm">La VMA estimée sur 1 500 m reste indicative. Teste la VMA séparément avant de classer le ratio CS/VMA.</p>}
              </>}
            </>}
          </CardContent>
        </Card>

        {/* Bloc 4 — Aérobie */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle id="day-block-4" className="scroll-mt-20 text-base flex items-center gap-2">
                <Heart className="h-4 w-4 text-red-500" />
                Bloc 4 — Aérobie
              </CardTitle>
              <Badge variant="secondary">20 min</Badge>
            </div>
            <CardDescription className="text-xs leading-relaxed">
              <b>12 min</b> de course continue en Z2 stable (FC cible <b>65-72% FCmax</b>).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>FC début Z2 (bpm)</Label>
              <Input type="number" value={fcDebutZ2} onChange={(e) => setFcDebutZ2(e.target.value)} placeholder="135" />
            </div>
            <div>
              <Label>FC fin Z2 (bpm)</Label>
              <Input type="number" value={fcFinZ2} onChange={(e) => setFcFinZ2(e.target.value)} placeholder="142" />
            </div>
            <div>
              <Label>Allure Z2 (sec/km)</Label>
              <Input type="number" value={allureZ2SecKm} onChange={(e) => setAllureZ2SecKm(e.target.value)} placeholder="300" />
            </div>
            <div className="sm:col-span-3 grid grid-cols-2 gap-2 mt-1 text-xs">
              <p className="col-span-full text-xs text-muted-foreground">La variation de fréquence cardiaque décrit cette séance. Les estimations de substrats se consultent dans 100 % Lab, avec leurs hypothèses.</p>
              <Metric label="Drift cardiaque" value={calc.driftPct == null ? "—" : calc.driftPct.toFixed(1)} unit="%" />
            </div>
          </CardContent>
        </Card>

        {/* Synthèse */}
        <Card className="border-purple-500/30 bg-purple-500/5">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Timer className="h-4 w-4 text-purple-500" />
              Synthèse — Profil physiologique
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <Metric label={calc.fallback1500 ? "VMA estimée" : "VMA"} value={fmt(calc.vmaConfirmee, 1)} unit="km/h" big />
              <Metric label={timed ? "Allure sur 20 min" : "Seuil estimé"} value={paceMinKm(calc.vSeuilKmh)} unit="min/km" big />
              <Metric label={timed ? "20 min / VMA" : "CS / VMA"} value={fmt(timed ? calc.ratioSeuilVMA * 100 : track && calc.vmaConfirmee ? track.csKmh / calc.vmaConfirmee * 100 : 0, 1)} unit="%" big />
              <Metric label="VO2max est." value={fmt(calc.vo2maxEst, 1)} unit="ml/kg/min" big />
            </div>
            {(() => {
              const fields = [
                { k: "Poids", ok: massKg > 0 },
                { k: "FC repos", ok: fcRepos > 0 },
                { k: "FC max", ok: fcMax > 0 },
                { k: "Taille", ok: heightM > 0 },
                { k: "VMA", ok: calc.vmaConfirmee > 0 },
                { k: "Allure seuil", ok: calc.vSeuilKmh > 0 },
                { k: "Sprint 15s", ok: num(sprint15sM) > 0 },
                { k: "VO2max", ok: calc.vo2maxEst > 0 },
              ];
              const filled = fields.filter((f) => f.ok).length;
              return (
                <div className="rounded-md border border-border/60 bg-background/60 p-2 text-xs">
                  <b>{filled}/{fields.length}</b> champs renseignés
                  <span className="text-muted-foreground"> — {fields.filter(f => !f.ok).map(f => f.k).join(", ") || "complet ✓"}</span>
                </div>
              );
            })()}


            <DaySaveTarget base={saveBase} mode={saveMode} onModeChange={setSaveMode} />
            <Button
              variant="default"
              className="w-full"
              disabled={!canCreateSnapshot}
              onClick={handleCreateSnapshot}
            >
              <Save className="h-4 w-4" />
              {daySaveLabel(saveMode, saveBase)}
            </Button>

            <button
              type="button"
              onClick={handleClearForm}
              className="w-full text-[11px] text-muted-foreground hover:text-destructive transition-colors flex items-center justify-center gap-1.5 py-1"
            >
              <Trash2 className="h-3 w-3" />
              Effacer le formulaire
            </button>

            <p className="text-[10px] text-muted-foreground leading-relaxed pt-2 border-t border-border/40">
              <b>Références :</b> Billat 2001, Jones &amp; Vanhatalo 2017, Léger &amp; Bouchard 1980,
              Skiba 2012. La VLamax issue du sprint est une estimation de terrain.
            </p>
          </CardContent>
        </Card>
      </div>
    </SidebarLayout>
  );
}

function Metric({ label, value, unit, big }: { label: string; value: string; unit: string; big?: boolean }) {
  return (
    <div className={`rounded-md border border-border/60 bg-background/60 px-2 py-1.5 ${big ? "py-2" : ""}`}>
      <div className="text-[10px] uppercase tracking-wide text-muted-foreground">{label}</div>
      <div className={`font-semibold tabular-nums ${big ? "text-base" : "text-sm"}`}>
        {value} <span className="text-muted-foreground font-normal text-[10px]">{unit}</span>
      </div>
    </div>
  );
}

function OptionRow({
  num: n,
  title,
  refLabel: refStr,
  note,
  input,
  unit,
  result,
}: {
  num: string;
  title: string;
  refLabel: string;
  note?: string;
  input: React.ReactNode;
  unit: string;
  result: string | null;
}) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-[1fr_140px_1fr] gap-2 items-end rounded-md border border-border/60 bg-background/40 p-2">
      <div>
        <div className="text-xs font-medium">
          Option {n} — {title}
        </div>
        <div className="text-[10px] text-muted-foreground">
          Réf : {refStr}
          {note ? ` · ${note}` : ""}
        </div>
      </div>
      <div className="flex items-center gap-1">
        {input}
        <span className="text-[10px] text-muted-foreground">{unit}</span>
      </div>
      <div className="text-xs font-semibold text-yellow-700 dark:text-yellow-400 sm:text-right">
        {result ?? <span className="text-muted-foreground font-normal italic">—</span>}
      </div>
    </div>
  );
}
