import { saveDaySnapshot, type DaySaveMode } from "@/lib/diagnostic/daySnapshot";
import { DaySaveTarget, dayCampaignBase, daySaveLabel } from "@/components/DaySaveTarget";
import { NolioRestingHrHint } from "@/components/NolioRestingHrHint";
import { fitCriticalEfforts } from "@/lib/criticalEfforts";
import { bikeConfirmationKey, bikeCriticalEfforts, bikeRecordMetadata, bikePowerConfirmationKey, bikePowerEvidence, type BikePowerField, bike20ConfirmationKey, bike20MinuteEvidence,confirmedBikeReference,eligibleBikeReferenceReplacement, clearBikeRecord, decodeBikeRecords, exactBikeRecord, type BikeRecordField, type BikeRecords } from "@/lib/diagnostic/bikeDayCapture";
import { toStoredCritical } from "@/lib/criticalMetrics";
import { THRESHOLD_TO_CRITICAL } from "@/lib/zones/anchoredZoneGrid";
import { withThresholdOrigin, type ThresholdOrigin } from "@/lib/zones/thresholdOrigin";
import { DayBlockNav } from "@/components/DayBlockNav";
import { DurabilityDayLink } from "@/components/DurabilityDayLink";
/**
 * BikeTrackDayPage — TFCL Bike Day™
 * Protocole vélo : sprints (une séance) et puissance critique 12/5/3 min (une autre séance) → CP, W′, PMA, FTP, VLamax estimée.
 *
 * Références :
 *  - Coggan & Allen 2010 (FTP from 20min × 0.95)
 *  - Hawley & Noakes 1992 (ramp test → FTP × 0.75)
 *  - Jones & Vanhatalo 2017 (CP / W')
 *  - Mader 1976 (VLamax glycolytique)
 */

import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { SidebarLayout } from "@/components/SidebarLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Bike, Activity, Zap, Target, Heart, Save, ArrowLeft, Download } from "lucide-react";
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
import { computeVLamaxBikeV2Enhanced } from "@/lib/v2/vlamaxBikeV2Enhanced";

const num = (v: string): number => {
  const n = parseFloat((v || "").replace(",", "."));
  return Number.isFinite(n) ? n : 0;
};
const fmt = (n: number, d = 1) => (Number.isFinite(n) && n > 0 ? n.toFixed(d) : "—");

/** P = (m·g·sin(atan(slope%/100)) + 0.25·v²) · v  — v en m/s */
function powerFromSpeed(massKg: number, speedKmh: number, slopePct: number): number {
  if (massKg <= 0 || speedKmh <= 0) return 0;
  const v = speedKmh / 3.6;
  const grav = massKg * 9.81 * Math.sin(Math.atan(slopePct / 100));
  const aero = 0.25 * v * v;
  return Math.max(0, (grav + aero) * v);
}

export default function BikeTrackDayPage() {
  const { currentAthlete } = useAthletes();
  return <BikeTrackDayForm key={currentAthlete?.id ?? 'none'} />;
}

function BikeTrackDayForm() {
  const navigate = useNavigate();
  const { logoUrl } = useAppLogo();
  const { athletes, currentAthlete, setSelectedAthleteId } = useAthletes();
  const { addSnapshot, updateSnapshot, setActiveSnapshot, snapshots, updateAthlete } = useCloudDataContext() as any;

  const [activeTab, setActiveTab] = useState("diagnostic");
  const [staffMode, setStaffMode] = useState(() => localStorage.getItem("vlab-staff-mode") === "true");

  const [testDate, setTestDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [saveMode, setSaveMode] = useState<DaySaveMode>("complete");
  const saveBase = dayCampaignBase(snapshots, currentAthlete?.id, currentAthlete?.active_snapshot_id, testDate);
  const [setup, setSetup] = useState<"ht" | "route">("ht");
  const [tempC, setTempC] = useState("");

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
  const heightCm = num(heightCmManual);
  const fcRepos = num(fcReposManual);
  const fcMax = effectiveRefs.fcMax ?? num(fcMaxManual);

  // Bloc 1 — sprints (HT puissance directe OU route vitesse+pente)
  const [p5s, setP5s] = useState("");
  const [p10s, setP10s] = useState("");
  const [p30s, setP30s] = useState("");
  const [p60s, setP60s] = useState("");
  const [v10s, setV10s] = useState(""); const [s10s, setS10s] = useState("");
  const [v30s, setV30s] = useState(""); const [s30s, setS30s] = useState("");
  const [v60s, setV60s] = useState(""); const [s60s, setS60s] = useState("");

  // Bloc 2 — Aérobie
  const [p12min, setP12min] = useState("");
  const [approvedCp, setApprovedCp] = useState<string | null>(null);
  const [powerDates,setPowerDates]=useState<Partial<Record<BikePowerField,string>>>({});
  const [approvedPower,setApprovedPower]=useState<Partial<Record<BikePowerField,string>>>({});
  const [adoptCpKey,setAdoptCpKey]=useState<string|null>(null);
  const [map5min, setMap5min] = useState("");
  const [fcMaxTest, setFcMaxTest] = useState("");
  const [cp3min, setCp3min] = useState("");

  // Bloc 3 — Seuil
  const [p20min, setP20min] = useState("");
  const [p20Date,setP20Date]=useState("");
  const [approvedP20,setApprovedP20]=useState<string|null>(null);
  const [fc20Moy, setFc20Moy] = useState("");
  const [rampeLast, setRampeLast] = useState("");

  // Bloc 4 — Aérobie basse
  const [fcDebutZ2, setFcDebutZ2] = useState("");
  const [fcFinZ2, setFcFinZ2] = useState("");
  const [puissanceZ2, setPuissanceZ2] = useState("");

  // ─── Import Nolio ─────────────────────────────────────────────────────
  const [nolioLoading, setNolioLoading] = useState(false);
  const [recordStore, setRecordStore] = useState("{}");
  const records = useMemo(() => decodeBikeRecords(recordStore), [recordStore]);
  const criticalCapture = useMemo(() => ({ testDate, setup, tempC, values: {p12min,map5min,cp3min}, records }), [testDate,setup,tempC,p12min,map5min,cp3min,records]);
  const confirmationKey = bikeConfirmationKey(criticalCapture);
  const cpConfirmed = confirmationKey !== null && approvedCp === confirmationKey;
  const p20ConfirmationKey=bike20ConfirmationKey({testDate,effortDate:p20Date,setup,tempC,input:p20min,records});
  const p20Confirmed=p20ConfirmationKey!==null&&p20ConfirmationKey===approvedP20;
  const p20Evidence=bike20MinuteEvidence(records,p20min,testDate,{effortDate:p20Date,setup,tempC,approvedKey:approvedP20});
  const measuredPowerRows=([
    {field:"p5s",column:"pmax_5s",label:"5 s",input:p5s},
    {field:"p30s",column:"p30s_w",label:"30 s",input:p30s},
    {field:"p60s",column:"p60s_w",label:"60 s",input:p60s},
    {field:"map5min",column:"map5min_w",label:"5 min",input:map5min},
  ] as const).filter(row=>num(row.input)>0&&(setup==="ht"||row.field==="p5s"||row.field==="map5min")).map(row=>{
    const fromCp=row.field==="map5min"&&cpConfirmed;
    const manualDate=typeof powerDates[row.field]==="string"?powerDates[row.field]!:"";
    const capture={field:row.field,testDate,effortDate:fromCp?testDate:manualDate,setup,tempC,input:row.input,records};
    const record=exactBikeRecord(records,row.field,row.input);
    const key=bikePowerConfirmationKey(capture);
    const approvedKey=fromCp?key:approvedPower[row.field]??null;
    return {...row,capture,key,record,fromCp,confirmed:key!==null&&key===approvedKey,evidence:bikePowerEvidence(capture,approvedKey)};
  });
  const [nolioPeriodOpen, setNolioPeriodOpen] = useState(false);

  // ─── Persistance localStorage par athlète ─────────────────────
  const todayISO = () => new Date().toISOString().slice(0, 10);
  const storageKey = currentAthlete ? `tfcl_test_bikeday_${currentAthlete.id}` : null;
  const { clear: clearForm, clearStorageOnly, ready: formReady, isCurrentScope } = useTestFormPersistence(storageKey, {
    testDate: { value: testDate, set: setTestDate, default: todayISO() },
    recordStore: { value: recordStore, set: setRecordStore, default: "{}" },
    powerDates:{value:powerDates,set:setPowerDates,default:{}},
    setup: { value: setup, set: setSetup, default: "ht" },
    tempC: { value: tempC, set: setTempC, default: "" },
    weightKgManual: { value: weightKgManual, set: setWeightKgManual, default: "" },
    heightCmManual: { value: heightCmManual, set: setHeightCmManual, default: "" },
    fcReposManual: { value: fcReposManual, set: setFcReposManual, default: "" },
    fcMaxManual: { value: fcMaxManual, set: setFcMaxManual, default: "" },
    p5s: { value: p5s, set: setP5s, default: "" },
    p10s: { value: p10s, set: setP10s, default: "" },
    p30s: { value: p30s, set: setP30s, default: "" },
    p60s: { value: p60s, set: setP60s, default: "" },
    v10s: { value: v10s, set: setV10s, default: "" },
    s10s: { value: s10s, set: setS10s, default: "" },
    v30s: { value: v30s, set: setV30s, default: "" },
    s30s: { value: s30s, set: setS30s, default: "" },
    v60s: { value: v60s, set: setV60s, default: "" },
    s60s: { value: s60s, set: setS60s, default: "" },
    p12min: { value: p12min, set: setP12min, default: "" },
    map5min: { value: map5min, set: setMap5min, default: "" },
    fcMaxTest: { value: fcMaxTest, set: setFcMaxTest, default: "" },
    cp3min: { value: cp3min, set: setCp3min, default: "" },
    p20min: { value: p20min, set: setP20min, default: "" },
    p20Date: { value:p20Date,set:setP20Date,default:"" },
    fc20Moy: { value: fc20Moy, set: setFc20Moy, default: "" },
    rampeLast: { value: rampeLast, set: setRampeLast, default: "" },
    fcDebutZ2: { value: fcDebutZ2, set: setFcDebutZ2, default: "" },
    fcFinZ2: { value: fcFinZ2, set: setFcFinZ2, default: "" },
    puissanceZ2: { value: puissanceZ2, set: setPuissanceZ2, default: "" },
  });

  const handleClearForm = () => {
    if (typeof window !== "undefined" && window.confirm("Effacer toutes les données du test ?")) {
      setApprovedCp(null);setAdoptCpKey(null);setApprovedP20(null);setApprovedPower({});
      clearForm();
    }
  };

  const editRecordValue = (field:BikeRecordField,set:(value:string)=>void,value:string) => {
    setRecordStore(prev=>clearBikeRecord(prev,field));
    if(field==="p12min"||field==="map5min"||field==="cp3min"){setApprovedCp(null);setAdoptCpKey(null);}
    if(field==="p20min"){setApprovedP20(null);setP20Date("");}
    if(field==="p5s"||field==="p30s"||field==="p60s"||field==="map5min"){
      setApprovedPower(prev=>({...prev,[field]:undefined}));setPowerDates(prev=>({...prev,[field]:""}));
    }
    set(value);
  };

  const importFromNolio = async (period: { dateFrom: string; dateTo: string }) => {
    if (!currentAthlete || !isCurrentScope()) return;
    setApprovedCp(null);setAdoptCpKey(null);setApprovedP20(null);setApprovedPower({});
    setNolioLoading(true);
    try {
      const { data, error } = await supabase
        .from("nolio_records" as any)
        .select("item_seconds, value, date_recorded, sport_id, cat, source")
        .eq("athlete_id", currentAthlete.id)
        .eq("cat", "ppr")
        .in("sport_id", [14, 18])
        .gte("date_recorded", period.dateFrom)
        .lte("date_recorded", period.dateTo);
      if (!isCurrentScope()) return;
      if (error) throw error;
      const rows = ((data ?? []) as unknown) as Array<{ item_seconds: number; value: number; date_recorded: string | null; source?: string }>;
      // Si plusieurs records pour la même métrique, le plus récent prime
      const bestBySec = new Map<number, { v: number; d: string | null; src: string }>();
      for (const r of rows) {
        if (!Number.isFinite(r.value) || r.value <= 0) continue;
        const cur = bestBySec.get(r.item_seconds);
        const cand = { v: r.value, d: r.date_recorded, src: r.source ?? "nolio" };
        if (!cur) { bestBySec.set(r.item_seconds, cand); continue; }
        const curT = cur.d ? new Date(cur.d).getTime() : 0;
        const newT = cand.d ? new Date(cand.d).getTime() : 0;
        if (newT >= curT) bestBySec.set(r.item_seconds, cand);
      }
      const pick = (sec: number) => bestBySec.get(sec) ?? null;
      const imported:BikeRecords = {};
      const applyRecord = (field:BikeRecordField, sec:number, set:(value:string)=>void) => {
        const r=pick(sec);
        if(!r)return;
        const enteredValue=String(Math.round(r.v));
        set(enteredValue);
        imported[field]={valueW:r.v,dateRecorded:r.d,origin:r.src,enteredValue};
      };
      applyRecord("p5s",5,setP5s);
      applyRecord("p10s",10,setP10s);
      applyRecord("p30s",30,setP30s);
      applyRecord("p60s",60,setP60s);
      applyRecord("p12min",720,setP12min);
      applyRecord("map5min",300,setMap5min);
      applyRecord("cp3min",180,setCp3min);
      applyRecord("p20min",1200,setP20min);
      setRecordStore(prev=>JSON.stringify({...decodeBikeRecords(prev),...imported}));
      // A repeated import invalidates the previous declaration even if watts match.
      setApprovedCp(null);setApprovedP20(null);setApprovedPower({});
      setPowerDates(prev=>Object.fromEntries(Object.entries(prev).filter(([field])=>!imported[field as BikeRecordField])));
      if(imported.p20min)setP20Date("");
      const count = Object.keys(imported).length;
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

  const nolioDates = Object.fromEntries((Object.keys(records) as BikeRecordField[]).map(key=>{
    const v=exactBikeRecord(records,key,{p5s,p10s,p30s,p60s,p12min,map5min,cp3min,p20min}[key]);
    return [key,v?`${v.origin==="manual"?"Manuel (Nolio)":"Nolio"} · ${v.dateRecorded??"date inconnue"}`:null];
  }));
  const fmtNolioDate = (d: string | null | undefined) => d || null;


  const calc = useMemo(() => {
    const p10 = setup === "ht" ? num(p10s) : powerFromSpeed(massKg, num(v10s), num(s10s));
    const p30 = setup === "ht" ? num(p30s) : powerFromSpeed(massKg, num(v30s), num(s30s));
    const p60 = setup === "ht" ? num(p60s) : powerFromSpeed(massKg, num(v60s), num(s60s));

    const map = num(map5min);
    const cp3 = num(cp3min);
    const ratioCp3Map = map > 0 && cp3 > 0 ? cp3 / map : 0;
    // Puissance critique : 12, 5 et 3 min maximaux, 30 min de récupération (régression travail–temps,
    // politique TFCL : 2 à 15 min, rapport ≥ 3). Remplace l'ancien W′ = (P3 − FTP) × 180.
    const cpEfforts = bikeCriticalEfforts(criticalCapture, approvedCp);
    const cpFit = cpEfforts.length >= 2 ? fitCriticalEfforts(cpEfforts, "cycling", testDate) : null;
    const cpValid = !!cpFit && cpFit.status !== "insufficient";
    const cp = cpValid ? cpFit!.critical : 0;
    const wPrime = cpValid ? cpFit!.reserve : 0;
    const ftpCp = cp > 0 ? cp / THRESHOLD_TO_CRITICAL.bike : 0; // FTP = CP × 0,965 (grille corrigée)
    const ftp20 = num(p20min) > 0 ? num(p20min) * 0.95 : 0;
    const ftpRampe = num(rampeLast) > 0 ? num(rampeLast) * 0.75 : 0;
    const ftp = ftpCp > 0 ? ftpCp : ftp20 > 0 ? ftp20 : ftpRampe;
    const ftpOrigin: ThresholdOrigin = ftpCp > 0 ? "cp_test" : ftp20 > 0 ? "test_20min" : "entered";
    const ftpKg = ftp > 0 && massKg > 0 ? ftp / massKg : 0;
    const fractUtil = map > 0 && ftp > 0 ? ftp / map : 0;

    const fcD = num(fcDebutZ2), fcF = num(fcFinZ2);
    const driftPct = fcD > 0 && fcF > 0 ? ((fcF - fcD) / fcD) * 100 : null;
    const ratioZ2Ftp = num(puissanceZ2) > 0 && ftp > 0 ? num(puissanceZ2) / ftp : 0;

    // VO2max estimé depuis la PMA 5 min — équation ACSM : VO2max ≈ PMA × 10,8 / poids + 7
    const vo2maxEst = map > 0 && massKg > 0 ? (map * 10.8) / massKg + 7 : 0;

    // VLamax vélo — moteur complet (Mader MLSS/TTE, CP/W', Score G avec
    // garde-fous physiologiques), pas une formule locale simplifiée. Avant
    // ce fix, Bike Day calculait son propre Score G ad-hoc et l'écrivait
    // directement dans le snapshot, sans jamais passer par ce moteur déjà
    // utilisé ailleurs dans l'app (vlamaxResolver.ts lit snapshot.vlamax
    // tel quel, sans jamais le recalculer) — la même "figeage d'une
    // estimation locale" que Track Day évite explicitement en déférant
    // à vlamaxCapEstimator plutôt que d'écrire sa propre estimation.
    const vlamaxResult = computeVLamaxBikeV2Enhanced({
      ftp,
      p30s_w: p30 > 0 ? p30 : null,
      p60s_w: p60 > 0 ? p60 : null,
      map5min_w: map > 0 ? map : null,
      tte_min: null,
      pmax_5s: num(p5s) || null,
      weight_kg: massKg > 0 ? massKg : null,
      vo2max: vo2maxEst > 0 ? vo2maxEst : null,
    });
    const vlamaxEst = vlamaxResult.value;

    return {
      p10, p30, p60, map, cp3, ratioCp3Map,
      cp, cpFit, cpEfforts, ftpCp, ftpOrigin,
      ftp20, ftpRampe, ftp, ftpKg, wPrime, fractUtil,
      vlamaxEst, vo2maxEst,
      vlamaxConfidence: vlamaxResult.confidence,
      vlamaxConfidenceLabel: vlamaxResult.confidenceLabel,
      vlamaxFormula: vlamaxResult.formulaLabel,
      vlamaxWarnings: vlamaxResult.warnings,
      driftPct, ratioZ2Ftp,
    };
  }, [setup, p5s, p10s, p30s, p60s, v10s, s10s, v30s, s30s, v60s, s60s, map5min, cp3min, p20min, rampeLast, testDate, criticalCapture, approvedCp, fcDebutZ2, fcFinZ2, puissanceZ2, massKg]);

  const oldCp=confirmedBikeReference(saveBase);
  const candidateCp=calc.cpFit&&calc.cp>0?toStoredCritical(calc.cpFit,calc.cpEfforts,cpConfirmed,testDate):null;
  const adoptionKey=oldCp&&cpConfirmed&&eligibleBikeReferenceReplacement(saveBase,candidateCp)&&confirmationKey
    ?JSON.stringify([saveBase?.id,saveBase?.ftp,oldCp.critical,oldCp.reserve,oldCp.latestEffortDate,confirmationKey]):null;
  const adoptConfirmedCp=adoptionKey!==null&&adoptCpKey===adoptionKey;
  const keepReference=!!oldCp&&calc.ftp>0&&!adoptConfirmedCp;
  const canCreate = formReady && !nolioLoading && !!currentAthlete && calc.ftp > 0;

  const handleCreate = async () => {
    if (!isCurrentScope() || nolioLoading) return;
    if (!currentAthlete) {
      toast({ title: "Sélectionnez un athlète", variant: "destructive" });
      return;
    }
    const fieldSources = withThresholdOrigin({}, "ftp", calc.ftpOrigin);
    for (const row of measuredPowerRows) if(row.evidence)fieldSources[row.column]=row.evidence;
    // The automatic mass is a reused value, not a new weighing. When the
    // exact current campaign reference supplies it, let the fusion carry
    // the field AND its original declaration, even if the Day date differs.
    const exactMassSource=effectiveRefs.snapshotUsed&&effectiveRefs.sources.weightKg==="snapshot"&&
      !effectiveRefs.carriedFrom?.weightKg&&effectiveRefs.weightKg===effectiveRefs.snapshotUsed.weight_kg&&massKg===effectiveRefs.weightKg
      ?effectiveRefs.snapshotUsed:null;
    const reuseCampaignMass=!!saveBase&&exactMassSource?.id===saveBase.id;
    if(exactMassSource&&!reuseCampaignMass){
      const sources=exactMassSource.field_sources;
      if(sources&&typeof sources==="object"&&!Array.isArray(sources)&&Object.prototype.hasOwnProperty.call(sources,"weight_kg"))
        fieldSources.weight_kg=sources.weight_kg;
    }
    if(setup==="route"){
      for(const [field,seconds,speed,slope,result] of [
        ["p30s_w",30,v30s,s30s,calc.p30],["p60s_w",60,v60s,s60s,calc.p60],
      ] as const)if(result>0)fieldSources[field]={source:"estimated",estimate:true,testDate,durationSec:seconds,unit:"W",speedKmh:num(speed),slopePct:num(slope),massKg};
    }
    if(calc.ftpOrigin==="test_20min" && num(p20min)>0){
      const imported=bikeRecordMetadata(records,"p20min",p20min);
      fieldSources.ftp={source:"test_20min",protocol:"FTP = P20 × 0,95",testDate:p20Evidence?p20Evidence.testDate:(imported?imported.testDate:testDate),
        durationSec:1200,measurement:"power",testPowerW:num(p20min),unit:"W",
        ...(p20Confirmed?{maximal:true,estimate:false,conditions:p20Evidence?.conditions,temperatureC:p20Evidence?.temperatureC}:{}),
        ...(imported?{recordValueW:imported.recordValueW,recordOrigin:imported.recordOrigin}: {})};
    }else if(calc.ftpOrigin==="cp_test"){
      const dates=calc.cpEfforts.map(e=>e.date);
      fieldSources.ftp={source:"cp_test",protocol:"FTP = CP × 0,965",testDate:dates.every(Boolean)?[...dates].sort().at(-1)??null:null};
    }
    const { snapshot: snap, carried, completed } = await saveDaySnapshot({
      day: {
      athlete_id: currentAthlete.id,
      date: testDate,
      source: "bike_track_day",
      weight_kg: !reuseCampaignMass&&massKg > 0 ? massKg : null,
      fc_repos: fcRepos > 0 ? fcRepos : null,
      fc_max: fcMax > 0 ? fcMax : null,
      ftp: calc.ftp ? Math.round(calc.ftp) : null,
      field_sources: fieldSources,
      critical_metrics: {
        ...(candidateCp?{cycling:candidateCp}:{}),
        bikeDayThresholdReview:{protocol:"tfcl-bike-threshold-review-v1",date:testDate,selectedOrigin:calc.ftpOrigin,
          proposedFtpW:Math.round(calc.ftp),p20:p20Evidence,
          ...(calc.ftpRampe>0?{ramp:{lastStepW:num(rampeLast),ftpConventionW:calc.ftpRampe}}:{}),
          adoptConfirmedCp},
      },
      vlamax: calc.vlamaxEst || null,
      pmax_5s: num(p5s) || null,
      vlamax_source: "estimated",
      vo2max: calc.vo2maxEst > 0 ? Math.round(calc.vo2maxEst * 10) / 10 : null,
      map5min_w: calc.map || null,
      // Bug réel corrigé (audit coach "câblage snapshot") : p30s_w recevait
      // calc.cp3 (test critical power 3 MIN) au lieu du vrai sprint 30s —
      // deux tests physiologiquement très différents (CP3' ≈ FTP, P30s
      // sprint >> FTP). Le vrai P30s (calc.p30, déjà calculé) n'était écrit
      // nulle part ; p60s_w (calc.p60) non plus. CP3' reste tracé dans
      // coach_notes (pas de colonne dédiée, même politique que Pool Day).
      p30s_w: calc.p30 || null,
      p60s_w: calc.p60 || null,

      coach_notes: `TFCL Bike Day™ — ${setup === "ht" ? "Home trainer" : "Route"} — T° ${tempC || "?"}°C — P12' ${fmt(num(p12min), 0)}W · PMA 5' ${fmt(calc.map, 0)}W · P3' ${fmt(calc.cp3, 0)}W · CP ${fmt(calc.cp, 0)}W · W' ${fmt(calc.wPrime, 0)}J · FTP ${calc.ftpOrigin === "cp_test" ? "= CP × 0,965" : calc.ftpOrigin === "test_20min" ? "test 20 min" : "rampe"} · VO2max est. ${fmt(calc.vo2maxEst, 1)}ml/kg/min · sprint 10 s ${fmt(calc.p10, 0)} W${heightCm > 0 ? ` · taille ${heightCm}cm` : ""} · VLamax [${calc.vlamaxFormula}, confiance ${calc.vlamaxConfidenceLabel.toLowerCase()}]${calc.vlamaxWarnings.length > 0 ? ` (⚠ ${calc.vlamaxWarnings.join(" · ")})` : ""}`,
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
        <div className="flex items-center gap-3">
          <Button variant="ghost" size="icon" onClick={() => navigate("/diagnostic")}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="p-2 rounded-xl bg-orange-600/10">
            <Bike className="h-5 w-5 sm:h-6 sm:w-6 text-orange-600" />
          </div>
          <div>
            <h1 className="text-lg sm:text-2xl font-bold">🚴 TFCL Bike Day™</h1>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Deux séances : sprints (45 min) et puissance critique 12/5/3 min (2 h, un autre jour)
            </p>
          </div>
          <Button
            variant="outline"
            size="sm"
            className="ml-auto"
            onClick={() => openDiagnosticProtocolPrint("bike-day", currentAthlete?.name, logoUrl)}
          >
            📄 Version papier
          </Button>
        </div>

        <DayBlockNav sport="bike" />
        <DurabilityDayLink sport="bike" />
        <TestSessionsNolioExport routes={['bike-day']} />

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Configuration</CardTitle>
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
                {athletes.map((a) => <option key={a.id} value={a.id}>{a.nom}</option>)}
              </select>
            </div>
            <div>
              <Label>Date</Label>
              <Input type="date" value={testDate} onChange={(e) => {setApprovedCp(null);setAdoptCpKey(null);setApprovedP20(null);setApprovedPower({});setTestDate(e.target.value);}} />
            </div>
            <div>
              <Label>Setup</Label>
              <select
                className="mt-1 w-full h-10 rounded-md border border-input bg-background px-3 text-sm"
                value={setup}
                onChange={(e) => {setApprovedCp(null);setAdoptCpKey(null);setApprovedP20(null);setApprovedPower({});setSetup(e.target.value as "ht" | "route");}}
              >
                <option value="ht">Home trainer (puissance)</option>
                <option value="route">Vélo route (vitesse + pente)</option>
              </select>
            </div>
            <div>
              <Label>Température (°C)</Label>
              <Input type="number" value={tempC} onChange={(e) => {setApprovedCp(null);setAdoptCpKey(null);setApprovedP20(null);setApprovedPower({});setTempC(e.target.value);}} placeholder="20" />
            </div>
          </CardContent>
        </Card>

        {/* Données de base */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Données de base</CardTitle>
            <CardDescription className="text-xs">Communes à tous les blocs — alimentent les calculs (VO2max, FTP/kg) et le snapshot.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <Label>
                Poids (kg) <span className="text-destructive">*</span>{" "}
                {effectiveRefs.weightKg != null && <span className="text-[10px] text-success">— auto</span>}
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
                FC max (bpm) {effectiveRefs.fcMax != null && <span className="text-[10px] text-success">— auto</span>}
              </Label>
              {effectiveRefs.fcMax != null ? (
                <Input type="number" value={effectiveRefs.fcMax} disabled />
              ) : (
                <Input type="number" value={fcMaxManual} onChange={(e) => setFcMaxManual(e.target.value)} placeholder="188" />
              )}
            </div>
            <div>
              <Label>Taille (cm) <span className="text-[10px] text-muted-foreground">— IMC</span></Label>
              <Input type="number" value={heightCmManual} onChange={(e) => setHeightCmManual(e.target.value)} placeholder="178" />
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


        {/* Bloc 1 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle id="day-block-1" className="scroll-mt-20 text-base flex items-center gap-2">
                <Zap className="h-4 w-4 text-yellow-500" /> Bloc 1 — Neuromusculaire
              </CardTitle>
              <Badge variant="secondary">15 min</Badge>
            </div>
            <CardDescription className="text-xs">
              Sprint 10s · 30s · 60s, récup complète entre chaque. {setup === "route" && "Sur route : saisis vitesse + pente, conversion auto en watts."}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {(["10s", "30s", "60s"] as const).map((d, i) => {
              const valW = setup === "ht" ? [p10s, p30s, p60s][i] : "";
              const setW = setup === "ht" ? [setP10s, setP30s, setP60s][i] : null;
              const valV = [v10s, v30s, v60s][i];
              const setV = [setV10s, setV30s, setV60s][i];
              const valS = [s10s, s30s, s60s][i];
              const setS = [setS10s, setS30s, setS60s][i];
              const result = [calc.p10, calc.p30, calc.p60][i];
              return (
                <div key={d} className="rounded-md border border-border/60 bg-background/40 p-2">
                  <div className="text-xs font-medium mb-2">Sprint {d} max</div>
                  {setup === "ht" ? (
                    <div className="grid grid-cols-2 gap-2 items-end">
                      <div>
                        <Label className="text-xs">Puissance moy (W)</Label>
                        <Input type="number" value={valW} onChange={(e) => {if(setW)editRecordValue(d==="10s"?"p10s":d==="30s"?"p30s":"p60s",setW,e.target.value);}} placeholder={d === "10s" ? "1200" : d === "30s" ? "800" : "500"} />
                        {(() => {
                          const key = d === "10s" ? "p10s" : d === "30s" ? "p30s" : "p60s";
                          const lbl = fmtNolioDate(nolioDates[key]);
                          return lbl ? <div className="text-[10px] text-muted-foreground/70 mt-0.5">{lbl}</div> : null;
                        })()}
                      </div>
                      <div className="text-xs text-yellow-700 dark:text-yellow-400 font-semibold text-right">
                        {result > 0 ? `${fmt(result, 0)} W (${fmt(result / Math.max(massKg, 1), 1)} W/kg)` : "—"}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-3 gap-2 items-end">
                      <div>
                        <Label className="text-xs">Vitesse (km/h)</Label>
                        <Input type="number" step="0.1" value={valV} onChange={(e) => setV(e.target.value)} placeholder="50" />
                      </div>
                      <div>
                        <Label className="text-xs">Pente (%)</Label>
                        <Input type="number" step="0.1" value={valS} onChange={(e) => setS(e.target.value)} placeholder="0" />
                      </div>
                      <div className="text-xs text-yellow-700 dark:text-yellow-400 font-semibold text-right">
                        {result > 0 ? `${fmt(result, 0)} W` : "—"}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <p className="text-[10px] text-muted-foreground border-t border-border/40 pt-2">
              <b>Réf :</b> Mader 1976 (VLamax glycolytique), Gardner et al. 2007 (sprint power).
            </p>
          </CardContent>
        </Card>

        {/* Bloc 2 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle id="day-block-2" className="scroll-mt-20 text-base flex items-center gap-2">
                <Activity className="h-4 w-4 text-orange-500" /> Bloc 2 — Puissance critique (12, 5 et 3 min)
              </CardTitle>
              <Badge variant="secondary">2 h · autre jour</Badge>
            </div>
            <CardDescription className="text-xs">
              Séance à part, reposé : <b>12 min max</b> — 30 min de récupération — <b>5 min max</b> (PMA) — 30 min — <b>3 min max</b>. Les trois puissances donnent la CP et W′ ; la FTP en découle (CP × 0,965).
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label htmlFor="bike-day-five-sec">Meilleure puissance sur 5 s, si enregistrée (W)</Label>
              <Input id="bike-day-five-sec" type="number" value={p5s} onChange={e => editRecordValue("p5s",setP5s,e.target.value)} />
              {nolioDates.p5s && <small>{nolioDates.p5s}</small>}
              <Label>Puissance 12 min (W)</Label>
              <Input type="number" value={p12min} onChange={(e) => editRecordValue("p12min",setP12min,e.target.value)} placeholder="270" />
              {fmtNolioDate(nolioDates.p12min) && <div className="text-[10px] text-muted-foreground/70 mt-0.5">{fmtNolioDate(nolioDates.p12min)}</div>}
              <Label>PMA 5 min (W)</Label>
              <Input type="number" value={map5min} onChange={(e) => editRecordValue("map5min",setMap5min,e.target.value)} placeholder="350" />
              {fmtNolioDate(nolioDates.map5min) && (
                <div className="text-[10px] text-muted-foreground/70 mt-0.5">{fmtNolioDate(nolioDates.map5min)}</div>
              )}
            </div>
            <div>
              <Label>FC max test (bpm)</Label>
              <Input type="number" value={fcMaxTest} onChange={(e) => setFcMaxTest(e.target.value)} placeholder="188" />
            </div>
            <div>
              <Label>Puissance 3 min (W)</Label>
              <Input type="number" value={cp3min} onChange={(e) => editRecordValue("cp3min",setCp3min,e.target.value)} placeholder="400" />
              {fmtNolioDate(nolioDates.cp3min) && <div className="text-[10px] text-muted-foreground/70 mt-0.5">{fmtNolioDate(nolioDates.cp3min)}</div>}
              {(nolioDates.p12min || nolioDates.map5min || nolioDates.cp3min) && <p className="text-[10px] text-amber-700 dark:text-amber-400 mt-1">Records Nolio : meilleures valeurs de la période, pas forcément des efforts maximaux. Ne cocher « Je confirme » que s'ils viennent d'une vraie séance de test.</p>}
            </div>
            <div className="sm:col-span-3 grid grid-cols-3 gap-2 text-xs">
              <Metric label="CP" value={fmt(calc.cp, 0)} unit="W" />
              <Metric label="W′" value={fmt(calc.wPrime / 1000, 1)} unit="kJ" />
              <Metric label="FTP (CP × 0,965)" value={fmt(calc.ftpCp, 0)} unit="W" />
              <label className="col-span-full flex items-center gap-2 text-sm"><input type="checkbox" checked={cpConfirmed} disabled={!confirmationKey || nolioLoading || !formReady} onChange={e => {setAdoptCpKey(null);setApprovedPower(prev=>({...prev,map5min:undefined}));setApprovedCp(e.target.checked ? confirmationKey : null);}} />Je confirme : trois efforts maximaux mesurés, dates et conditions exactes</label>
              {calc.cpFit && calc.cpFit.status === "eligible" && cpConfirmed && (
                <p className="col-span-full text-[11px] text-emerald-700 dark:text-emerald-400">Puissance critique confirmée sur 3 points. {oldCp?"Elle restera en attente sauf décision explicite de remplacer la référence.":"Elle sera utilisée par la grille de zones."}</p>
              )}
              {oldCp&&candidateCp&&<div className="col-span-full rounded-lg border border-border p-3 space-y-2" data-testid="bike-reference-review">
                <p className="text-sm font-medium">{keepReference?"Référence actuelle conservée":"Remplacement explicitement demandé"}</p>
                <div className="grid grid-cols-2 gap-2 text-xs"><div><p className="text-muted-foreground">CP de référence</p><b>{fmt(oldCp.critical,0)} W</b><p>{oldCp.latestEffortDate}</p></div><div><p className="text-muted-foreground">CP proposée</p><b>{fmt(candidateCp.critical,0)} W</b><p>{candidateCp.status==="confirmed"?"Efforts confirmés":"Ajustement provisoire"}</p></div></div>
                {saveBase?.ftp!=null&&<p className="text-xs">FTP du bilan : <b>{saveBase.ftp} W</b> · FTP proposée : {fmt(calc.ftp,0)} W</p>}
                <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={adoptConfirmedCp} disabled={!adoptionKey||nolioLoading||!formReady} onChange={e=>setAdoptCpKey(e.target.checked?adoptionKey:null)}/>Adopter cette nouvelle CP et sa FTP comme références du bilan</label>
                {keepReference&&<p className="text-xs text-muted-foreground">La proposition et ses efforts seront enregistrés séparément. La TTE reste liée au seuil de référence, sans nouvelle date de test.</p>}
              </div>}
              {calc.cpFit && [...calc.cpFit.errors, ...calc.cpFit.warnings].length > 0 && (
                <p className="col-span-full text-[11px] text-amber-700 dark:text-amber-400">{[...calc.cpFit.errors, ...calc.cpFit.warnings].join(" ")}</p>
              )}
            </div>
          </CardContent>
        </Card>

        {measuredPowerRows.length>0&&<Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Preuves des efforts enregistrés</CardTitle>
            <CardDescription className="text-xs">Facultatif · seulement les efforts réellement mesurés et maximaux. Aucun nouveau test exigé. Un record importé reste non confirmé sans déclaration du coach.</CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3" data-testid="bike-power-evidence">
            {measuredPowerRows.map(row=><div key={row.field} className="rounded-lg border border-border p-3 space-y-2">
              <div className="flex items-center justify-between gap-2"><p className="font-medium text-sm">{row.label} <span className="ml-1 text-muted-foreground font-normal">· {fmt(num(row.input),0)} W</span></p>
                <span className={row.confirmed?"text-xs text-emerald-700 dark:text-emerald-400":"text-xs text-muted-foreground"}>{row.confirmed?"Déclaré":"Non confirmé"}</span></div>
              {row.record||row.fromCp?<p className="text-xs text-muted-foreground">{row.record?"Date du record Nolio":"Date du test CP"} : {row.record?row.record.dateRecorded??"inconnue":testDate}</p>:<div>
                <Label className="text-xs" htmlFor={`bike-power-date-${row.field}`}>Date réelle de l'effort {row.label}</Label>
                <Input id={`bike-power-date-${row.field}`} type="date" max={testDate} value={row.capture.effortDate} onChange={e=>{
                  setApprovedPower(prev=>({...prev,[row.field]:undefined}));setPowerDates(prev=>({...prev,[row.field]:e.target.value}));}}/>
              </div>}
              <label className="flex items-start gap-2 text-xs"><input type="checkbox" checked={row.confirmed} disabled={!row.key||row.fromCp||nolioLoading||!formReady}
                onChange={e=>setApprovedPower(prev=>({...prev,[row.field]:e.target.checked?row.key??undefined:undefined}))}/>
                {row.fromCp?(row.confirmed?"Effort 5 min déclaré via la confirmation CP":"Date du 5 min à vérifier dans la déclaration CP"):`Je confirme : ${row.label} maximal mesuré, date et conditions exactes`}</label>
            </div>)}
          </CardContent>
        </Card>}

        {/* Bloc 3 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle id="day-block-3" className="scroll-mt-20 text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-blue-500" /> Bloc 3 — FTP 20 min (optionnel)
              </CardTitle>
              <Badge variant="secondary">contrôle</Badge>
            </div>
            <CardDescription className="text-xs">
              Inutile si la puissance critique est mesurée. Sinon : <b>20 min max</b> un autre jour, reposé (FTP = P20 × 0,95). Rampe (palier × 0,75) : dépannage seulement, estimation peu fiable.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <Label>P 20 min (W)</Label>
              <Input type="number" value={p20min} onChange={(e) => editRecordValue("p20min",setP20min,e.target.value)} placeholder="290" />
              {fmtNolioDate(nolioDates.p20min) && (
                <div className="text-[10px] text-muted-foreground/70 mt-0.5">{fmtNolioDate(nolioDates.p20min)}</div>
              )}
            </div>
            <div>
              <Label>FC moyenne 20' (bpm)</Label>
              <Input type="number" value={fc20Moy} onChange={(e) => setFc20Moy(e.target.value)} placeholder="172" />
            </div>
            {p20Evidence&&<div className="sm:col-span-2 rounded-lg border p-3 space-y-2">
              {!exactBikeRecord(records,"p20min",p20min)&&<div>
                <Label htmlFor="bike-p20-date">Date réelle de l'effort 20 min</Label>
                <Input id="bike-p20-date" type="date" value={p20Date} onChange={e=>{setApprovedP20(null);setP20Date(e.target.value);}}/>
              </div>}
              <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={p20Confirmed} disabled={!p20ConfirmationKey||nolioLoading||!formReady} onChange={e=>setApprovedP20(e.target.checked?p20ConfirmationKey:null)}/>Je confirme : effort 20 min maximal mesuré, date et conditions exactes</label>
              <p className="text-xs text-muted-foreground">{p20Confirmed?"Maximalité déclarée par le coach pour ce test précis. La FTP reste une convention calculée.":"Sans déclaration, la puissance est enregistrée sans qualification de maximalité."} {calc.ftpOrigin==="cp_test"?" Le P20 reste une preuve distincte de la FTP issue de CP.":""}</p>
            </div>}
            {keepReference&&!candidateCp&&<div className="sm:col-span-2 rounded-lg border p-3 space-y-2" data-testid="bike-reference-review">
              <p className="font-medium text-sm">Référence actuelle conservée</p>
              <div className="grid grid-cols-2 gap-2 text-xs"><div><p className="text-muted-foreground">FTP du bilan</p><b>{saveBase?.ftp??"—"} W</b></div><div><p className="text-muted-foreground">FTP proposée</p><b>{fmt(calc.ftp,0)} W</b></div></div>
              <p className="text-xs text-muted-foreground">CP et FTP confirmées conservées avec leur propre provenance. Le P20 ou la rampe restent distincts ; aucune TTE ne sera recalibrée sur cette proposition.</p>
            </div>}
            <div className="sm:col-span-2">
              <Label>Alternative — dernier palier rampe (W)</Label>
              <Input type="number" value={rampeLast} onChange={(e) => setRampeLast(e.target.value)} placeholder="380" />
            </div>
            <div className="sm:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
              <Metric label="FTP (20min)" value={fmt(calc.ftp20, 0)} unit="W" />
              <Metric label="FTP (rampe)" value={fmt(calc.ftpRampe, 0)} unit="W" />
              <Metric label={keepReference?"FTP proposée":calc.ftpOrigin === "cp_test"?"FTP retenue (CP)":"FTP retenue"} value={fmt(calc.ftp, 0)} unit="W" />
              <Metric label="FTP/kg" value={fmt(calc.ftpKg, 2)} unit="W/kg" />
              <Metric label="FTP/MAP (fractUtil)" value={fmt(calc.fractUtil * 100, 0)} unit="%" />
            </div>
          </CardContent>
        </Card>

        {/* Bloc 4 */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle id="day-block-4" className="scroll-mt-20 text-base flex items-center gap-2">
                <Heart className="h-4 w-4 text-red-500" /> Bloc 4 — Aérobie Basse
              </CardTitle>
              <Badge variant="secondary">20 min</Badge>
            </div>
            <CardDescription className="text-xs">
              15 min Z2 stable (FC 65-72% FCmax) — mesure de la variation de fréquence cardiaque.
            </CardDescription>
          </CardHeader>
          <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <Label>FC début (bpm)</Label>
              <Input type="number" value={fcDebutZ2} onChange={(e) => setFcDebutZ2(e.target.value)} placeholder="135" />
            </div>
            <div>
              <Label>FC fin (bpm)</Label>
              <Input type="number" value={fcFinZ2} onChange={(e) => setFcFinZ2(e.target.value)} placeholder="142" />
            </div>
            <div>
              <Label>Puissance Z2 (W)</Label>
              <Input type="number" value={puissanceZ2} onChange={(e) => setPuissanceZ2(e.target.value)} placeholder="180" />
            </div>
            <div className="sm:col-span-3 grid grid-cols-3 gap-2 text-xs">
              <p className="col-span-full text-xs text-muted-foreground">La variation de fréquence cardiaque décrit cette séance. Les estimations de substrats se consultent dans 100 % Lab, avec leurs hypothèses.</p>
              <Metric label="Drift cardiaque" value={calc.driftPct == null ? "—" : calc.driftPct.toFixed(1)} unit="%" />
              <Metric label="Z2/FTP" value={fmt(calc.ratioZ2Ftp * 100, 0)} unit="%" />
            </div>
          </CardContent>
        </Card>

        <Card className="border-orange-500/30 bg-orange-500/5">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bike className="h-4 w-4 text-orange-600" /> Synthèse — Profil vélo
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
              <Metric label="FTP" value={fmt(calc.ftp, 0)} unit="W" big />
              <Metric label="FTP/kg" value={fmt(calc.ftpKg, 2)} unit="W/kg" big />
              <Metric label="PMA 5 min" value={fmt(calc.map, 0)} unit="W" big />
              <Metric label="CP" value={fmt(calc.cp, 0)} unit="W" big />
              <Metric label="W′" value={fmt(calc.wPrime / 1000, 1)} unit="kJ" big />
              <Metric label="VLamax est." value={fmt(calc.vlamaxEst, 2)} unit="mmol/L/s" big />
              <Metric label="VO2max est." value={fmt(calc.vo2maxEst, 1)} unit="ml/kg/min" big />
            </div>
            {calc.vlamaxEst > 0 && (
              <p className="text-[10px] text-amber-700 dark:text-amber-400">
                <b>VLamax</b> = {calc.vlamaxFormula} — <b>Estimé — confiance : {calc.vlamaxConfidenceLabel.toLowerCase()}</b>
                {calc.vlamaxWarnings.length > 0 && ` · ⚠ ${calc.vlamaxWarnings.join(" · ")}`}
              </p>
            )}
            {calc.vo2maxEst > 0 && (
              <p className="text-[10px] text-amber-700 dark:text-amber-400">
                <b>VO2max</b> = PMA 5 min × 10,8 / poids + 7 (équation ACSM) — <b>Estimé — à préférer à la VO₂max de montre</b>
              </p>
            )}
            {(() => {
              const fields = [
                { k: "Poids", ok: massKg > 0 },
                { k: "FC repos", ok: fcRepos > 0 },
                { k: "FC max", ok: fcMax > 0 },
                { k: "Taille", ok: heightCm > 0 },
                { k: "FTP", ok: calc.ftp > 0 },
                { k: "MAP", ok: calc.map > 0 },
                { k: "CP", ok: calc.cp > 0 },
                { k: "VLamax", ok: calc.vlamaxEst > 0 },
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
            <Button className="w-full" disabled={!canCreate} onClick={handleCreate}>
              <Save className="h-4 w-4" /> {daySaveLabel(saveMode, saveBase)}
            </Button>
            <button
              type="button"
              onClick={handleClearForm}
              className="w-full text-[11px] text-muted-foreground hover:text-destructive transition-colors flex items-center justify-center gap-1.5 py-1"
            >
              <Trash2 className="h-3 w-3" />
              Effacer le formulaire
            </button>
            <p className="text-[10px] text-muted-foreground border-t border-border/40 pt-2">
              <b>Références :</b> Coggan & Allen 2010, Hawley & Noakes 1992, Jones & Vanhatalo 2017, Mader 1976, Skiba 2012.
              Confiance VLamax estimée : <b>0.65-0.80</b> (sans mesure lactate).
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
