/**
 * Affichage de la carte de course (page Simulation et harnais e2e) : résumé, segments,
 * curseurs « et si », règles, détails coach et prévu / réel. Aucun calcul ici : tout vient de buildRaceCard.
 */
import React, { useEffect, useState } from "react";
import { Bike, ChevronDown, Flag, Footprints, Timer, Waves, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import type { SegmentFeed } from "@/lib/raceSimulation/raceDetail";
import { bikeWhatIf, runWhatIf, fmtDuration, fmtPace, isTriathlon, type RaceCard, type RaceSegment, type Confidence } from "@/lib/raceSimulation/raceCard";
import { COACH_LABEL, FORECAST_LABEL, INTENSITY_CARBS_COLUMNS, SCENARIO_COLUMNS, raceIntensityCarbs, type IntensityCell, type ScenarioCells } from "@/lib/raceSimulation/raceIntensityCarbs";
import type { PerformanceGoal } from "@/lib/coachingCompass/performanceComparison";
import { compareResult, fmtRaceTime, parseRaceTime, readRaceResults, snapshotPrediction, withRaceResult, withoutRaceResult } from "@/lib/raceSimulation/raceResults";

const SPORT_ICON = { swim: Waves, t1: Timer, bike: Bike, t2: Timer, run: Footprints } as const;
const CONFIDENCE: Record<Confidence, { label: string; cls: string }> = {
  measured: { label: "Mesuré", cls: "bg-emerald-500/10 text-emerald-700 border-emerald-500/30 dark:text-emerald-400" },
  estimated: { label: "Estimé", cls: "bg-amber-500/10 text-amber-700 border-amber-500/30 dark:text-amber-400" },
  missing: { label: "À compléter", cls: "bg-muted text-muted-foreground" },
};

/** Corps de la carte de course, sous le choix de la course et les données manquantes. */
export function RaceCardBody({ card, coachGoal, weightKg, athleteId, raceKey, raceDate, refs, onSaveRefs }: {
  /** Objectif personnel du Compass pour cette épreuve et cette ambition (affichage seul). */
  coachGoal?: PerformanceGoal | null;
  card: RaceCard; weightKg: number | null; athleteId: string | null; raceKey: string; raceDate: string | null;
  refs: unknown; onSaveRefs: (refs: Record<string, unknown>) => Promise<void>;
}) {
  return (
    <>
      <Card><CardContent className="p-4">
        {card.lcw ? (
          <p className="text-sm"><b>Long Course Weekend</b> : trois épreuves sur trois jours, chacune simulée comme une course à part.</p>
        ) : card.totalMin != null ? (
          <div>
            <p className="text-xs text-muted-foreground">Temps prévu · {card.label}</p>
            <p className="text-3xl font-bold tabular-nums" data-testid="race-total">{fmtDuration(card.totalMin)}</p>
            {card.totalRange && <p className="text-sm text-muted-foreground">Fourchette {fmtDuration(card.totalRange[0])} – {fmtDuration(card.totalRange[1])}{card.partial ? " · total partiel (données manquantes)" : ""}</p>}
          </div>
        ) : <p className="text-sm text-muted-foreground">Temps total indisponible : complète les données ci-dessus.</p>}
      </CardContent></Card>

      <IntensityCarbsCard card={card} coachGoal={coachGoal} />

      <div className="space-y-2">{card.segments.map((s, i) => <SegmentCard key={`${s.sport}-${i}`} s={s} />)}</div>

      {card.fuel.warning && <Card className="border-amber-500/40 bg-amber-500/5"><CardContent className="p-3 text-sm">{card.fuel.warning}</CardContent></Card>}

      <NutritionCard card={card} />

      <WhatIf card={card} weightKg={weightKg} />

      <Card><CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><Flag className="h-4 w-4 text-primary" />Les règles du jour</CardTitle></CardHeader>
        <CardContent className="pt-0"><ol className="list-decimal pl-5 space-y-1.5 text-sm">{card.rules.map(r => <li key={r}>{r}</li>)}</ol></CardContent></Card>

      <CoachDetails card={card} athleteId={athleteId} />

      <ResultCard card={card} raceKey={raceKey} raceDate={raceDate} refs={refs}
        snapshotChrono={card.run?.recorded && raceDate && card.run.recorded.date === raceDate ? card.run.recorded.timeSec : null}
        onSave={onSaveRefs} />
    </>
  );
}


/**
 * Récapitulatif « Intensité et glucides en course ». Prévision TFCL seule : une ligne par discipline,
 * quatre colonnes. Avec un objectif du coach : par discipline, les deux scénarios côte à côte,
 * chacun avec sa propre intensité, sa dépense et son apport (jamais fusionnés).
 */
function IntensityCarbsCard({ card, coachGoal }: { card: RaceCard; coachGoal?: PerformanceGoal | null }) {
  const summary = raceIntensityCarbs(card, undefined, coachGoal);
  if (!summary.rows.length) return null;
  const value = (c: IntensityCell) => (<>
    <span className={c.known ? "font-semibold tabular-nums" : "italic text-muted-foreground"}>{c.text}</span>
    {c.hint && <span className="block text-[10px] sm:text-xs leading-tight text-muted-foreground">{c.hint}</span>}
  </>);
  const cell = (c: IntensityCell) => <td className="py-2 pr-2 align-top break-words">{value(c)}</td>;
  const scenario = (label: string, c: ScenarioCells, coach: boolean) => (
    <div data-testid={coach ? "scenario-coach" : "scenario-forecast"} className={`min-w-0 rounded-lg border p-2 sm:p-3 ${coach ? "border-dashed border-primary/50 bg-primary/5" : "bg-muted/30"}`}>
      <p className={`text-[10px] sm:text-xs font-semibold uppercase tracking-wide ${coach ? "text-primary" : "text-muted-foreground"}`}>{label}</p>
      <dl className="mt-1 space-y-1.5 text-xs sm:text-sm break-words">
        {([[SCENARIO_COLUMNS[1], c.intensity], [SCENARIO_COLUMNS[2], c.burn], [SCENARIO_COLUMNS[3], c.intake]] as const).map(([name, v]) => (
          <div key={name}><dt className="text-[10px] sm:text-xs text-muted-foreground">{name}</dt><dd>{value(v)}</dd></div>
        ))}
      </dl>
    </div>
  );
  return (
    <Card data-testid="intensity-carbs"><CardHeader className="pb-2"><CardTitle className="text-base">{summary.title}</CardTitle></CardHeader>
      <CardContent className="pt-0 space-y-2">
        {summary.coach ? (
          <div className="space-y-3">{summary.rows.map(r => (
            <div key={r.discipline} data-testid="intensity-carbs-discipline" className="space-y-1.5">
              <p className="text-sm font-medium">{r.discipline}</p>
              <div className="grid grid-cols-2 gap-2">{scenario(FORECAST_LABEL, r, false)}{r.coach && scenario(COACH_LABEL, r.coach, true)}</div>
            </div>
          ))}</div>
        ) : (<>
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{FORECAST_LABEL}</p>
          <table className="w-full table-fixed text-xs sm:text-sm">
            <thead><tr className="text-left text-[10px] sm:text-xs text-muted-foreground">
              {INTENSITY_CARBS_COLUMNS.map((c, i) => <th key={c} className={`font-medium pb-1 pr-2 align-bottom ${i === 0 ? "w-[21%]" : i === 1 ? "w-[29%]" : ""}`}>{c}</th>)}
            </tr></thead>
            <tbody>{summary.rows.map(r => (
              <tr key={r.discipline} className="border-t">
                <td className="py-2 pr-2 align-top font-medium break-words">{r.discipline}</td>
                {cell(r.intensity)}{cell(r.burn)}{cell(r.intake)}
              </tr>
            ))}</tbody>
          </table>
        </>)}
        <ul className="space-y-0.5 text-xs text-muted-foreground">{summary.notes.map(n => <li key={n}>{n}</li>)}</ul>
      </CardContent></Card>
  );
}

function SegmentCard({ s }: { s: RaceSegment }) {
  const Icon = SPORT_ICON[s.sport];
  const transition = s.sport === "t1" || s.sport === "t2";
  if (transition) return (
    <div className="flex items-center justify-between rounded-xl border px-4 py-2 text-sm text-muted-foreground">
      <span className="flex items-center gap-2"><Icon className="h-4 w-4" />{s.label}</span>
      <span className="tabular-nums">≈ {s.timeMin != null ? fmtDuration(s.timeMin) : "—"} <span className="text-xs">(repère type)</span></span>
    </div>
  );
  const conf = CONFIDENCE[s.confidence];
  return (
    <Card><CardContent className="p-4 space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 font-medium text-sm"><Icon className="h-4 w-4 text-primary" />{s.day ? `Jour ${s.day} · ` : ""}{s.label}</span>
        <Badge variant="outline" className={`text-[10px] ${conf.cls}`}>{conf.label}</Badge>
      </div>
      {s.target ? (
        <div className="grid grid-cols-2 gap-3">
          <div><p className="text-xs text-muted-foreground">Cible</p><p className="text-xl font-bold tabular-nums">{s.target.text}</p></div>
          <div><p className="text-xs text-muted-foreground">Temps</p><p className="text-xl font-bold tabular-nums">{s.timeMin != null ? fmtDuration(s.timeMin) : "—"}</p>
            {s.timeRange && <p className="text-xs text-muted-foreground tabular-nums">{fmtDuration(s.timeRange[0])} – {fmtDuration(s.timeRange[1])}</p>}</div>
        </div>
      ) : <p className="text-sm text-muted-foreground">{s.source}</p>}
      {s.hr && <p className="text-sm"><span className="text-muted-foreground">FC repère</span> {s.hr}</p>}
      {s.carbs && (
        <div className="rounded-lg bg-muted/40 px-3 py-2">
          <p className="text-sm"><span className="text-muted-foreground">Glucides à prendre</span> <b className="tabular-nums">{s.carbs.text}</b></p>
          <p className="text-xs text-muted-foreground">{s.carbs.why}</p>
        </div>
      )}
      {s.note && <p className="text-xs text-muted-foreground">{s.note}</p>}
      {s.detail && <SegmentDetail s={s} />}
    </CardContent></Card>
  );
}

/** Détail repliable : terrain, passages, boire et manger (vélo et course). */
function SegmentDetail({ s }: { s: RaceSegment }) {
  const [open, setOpen] = useState(false);
  const { bike, run, feed } = s.detail!;
  const terrain = bike?.terrain ?? run?.terrain ?? [];
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <CollapsibleTrigger asChild>
        <Button variant="outline" className="w-full min-h-11 justify-between" aria-expanded={open}>
          {s.sport === "bike" ? "Détail vélo : terrain, boire, manger" : "Détail course : terrain, passages, boire, manger"}
          <ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 pt-3">
        {bike && (
          <div className="grid grid-cols-3 gap-2 text-center">
            <Mini label="NP visée" value={`${bike.npW} W`} hint={bike.wPerKg ? `${bike.wPerKg.toFixed(2).replace(".", ",")} W/kg` : undefined} />
            <Mini label="Moyenne" value={`${bike.avgW[0]}–${bike.avgW[1]} W`} hint={`NP / moyenne ≤ ${bike.viMax.toFixed(2).replace(".", ",")}`} />
            <Mini label="Vitesse" value={bike.speedKmh ? `${bike.speedKmh.toFixed(1).replace(".", ",")} km/h` : "—"} hint="parcours roulant" />
          </div>
        )}
        <div>
          <p className="text-sm font-medium mb-1">{bike ? "Puissance selon le terrain" : "Allure selon le terrain"}</p>
          <div className="divide-y rounded-lg border">
            {terrain.map(t => (
              <div key={t.terrain} className="px-3 py-2">
                <div className="flex items-baseline justify-between gap-2"><span className="text-sm">{t.terrain}</span><b className="text-sm tabular-nums whitespace-nowrap">{t.target}</b></div>
                <p className="text-xs text-muted-foreground">{t.how}</p>
              </div>
            ))}
          </div>
          {bike && <p className="mt-1 text-xs text-muted-foreground">Les watts de la carte sont la puissance normalisée (NP) : sur un parcours vallonné, la moyenne affichée par le compteur est plus basse, c'est normal.</p>}
        </div>
        {run && (
          <div>
            <p className="text-sm font-medium mb-1">Allure par portion</p>
            <div className="divide-y rounded-lg border">
              {run.splits.map(x => <div key={x.label} className="flex items-baseline justify-between gap-2 px-3 py-2 text-sm"><span>{x.label}</span><b className="tabular-nums whitespace-nowrap">{x.pace}</b></div>)}
            </div>
          </div>
        )}
        {(bike?.passages ?? run?.passages) && (
          <div>
            <p className="text-sm font-medium mb-1">Temps de passage{s.day ? "" : " (chrono depuis le départ)"}</p>
            <div className="flex flex-wrap gap-1.5">
              {bike?.passages.map(p => <span key={p.km} className="rounded-md bg-muted px-2 py-1 text-xs tabular-nums">km {p.km} · {p.clock}</span>)}
              {run?.passages.map(p => <span key={p.km} className="rounded-md bg-muted px-2 py-1 text-xs tabular-nums">km {p.km.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} · {s.day ? p.runTime : `${p.runTime} (${p.clock})`}</span>)}
            </div>
            {run && !s.day && <p className="mt-1 text-xs text-muted-foreground">Premier chiffre : temps de course à pied ; entre parenthèses : chrono depuis le départ.</p>}
          </div>
        )}
        {feed && <FeedPlan feed={feed} fromStart={!s.day} />}
      </CollapsibleContent>
    </Collapsible>
  );
}

function Mini({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return <div className="rounded-lg bg-muted/40 px-2 py-2"><p className="text-[11px] text-muted-foreground">{label}</p><p className="text-sm font-bold tabular-nums">{value}</p>{hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}</div>;
}

/** Boire et manger : repères par heure puis le plan minute par minute. */
function FeedPlan({ feed, fromStart }: { feed: SegmentFeed; fromStart: boolean }) {
  return (
    <div className="space-y-2">
      <p className="text-sm font-medium">Boire et manger</p>
      <div className="grid grid-cols-3 gap-2 text-center">
        <Mini label="Boire" value={`${feed.fluidMlH} ml/h`} hint={feed.sweatSource === "measured" ? `sueur testée ${feed.sweatMlH} ml/h` : `sueur estimée ≈ ${feed.sweatMlH} ml/h`} />
        <Mini label="Sodium" value={`${feed.sodiumMgH} mg/h`} hint={`prévu ≈ ${feed.sodiumPlannedMgH} mg/h`} />
        <Mini label="Glucides" value={feed.carbsTargetGH ? `${feed.carbsTargetGH} g/h` : "—"} hint={feed.carbsPlannedGH ? `prévu ≈ ${feed.carbsPlannedGH} g/h` : "course courte"} />
      </div>
      <p className="text-xs text-muted-foreground">{fromStart ? "Heures au chrono depuis le départ de la course." : "Heures depuis le départ de l'épreuve du jour."}</p>
      <ol className="relative space-y-2 border-l pl-4">
        {feed.events.map(e => (
          <li key={e.segMin} className="text-sm">
            <span className="absolute -left-[5px] mt-1.5 h-2.5 w-2.5 rounded-full bg-primary" aria-hidden />
            <b className="tabular-nums">{e.clock}</b> <span className="text-muted-foreground">·</span> {e.items.join(" · ")}
          </li>
        ))}
      </ol>
      <ul className="list-disc pl-5 space-y-1 text-xs text-muted-foreground">{feed.tips.map(t => <li key={t}>{t}</li>)}</ul>
    </div>
  );
}

/** À préparer : produits, quantités et avant le départ. */
function NutritionCard({ card }: { card: RaceCard }) {
  const n = card.nutrition;
  if (!n.shopping.length && !n.preRace.length) return null;
  return (
    <Card><CardHeader className="pb-2"><CardTitle className="text-base">Ravitaillement à préparer</CardTitle></CardHeader>
      <CardContent className="pt-0 space-y-3 text-sm">
        {n.products.length > 0 && <p className="text-xs text-muted-foreground">Produits : {n.products.map(p => `${p.label.toLowerCase()} ${p.custom ? p.text : `type ${p.text}`}`).join(" · ")}{n.products.some(p => !p.custom) ? ". Renseigne les produits de l'athlète dans sa fiche (Contexte) pour un plan exact." : "."}</p>}
        {n.shopping.length > 0 && <ul className="list-disc pl-5 space-y-1">{n.shopping.map(x => <li key={x}>{x}</li>)}</ul>}
        {n.preRace.length > 0 && (<div><p className="font-medium mb-1">Avant le départ</p><ul className="list-disc pl-5 space-y-1">{n.preRace.map(x => <li key={x}>{x}</li>)}</ul></div>)}
      </CardContent></Card>
  );
}

function WhatIf({ card, weightKg }: { card: RaceCard; weightKg: number | null }) {
  const [watts, setWatts] = useState(0);
  const [pace, setPace] = useState(0);
  useEffect(() => { setWatts(0); setPace(0); }, [card.kind, card.lcw]);
  const bike = card.bike ? bikeWhatIf(card, watts, weightKg) : null;
  const run = runWhatIf(card, pace);
  if (!bike && !run) return null;
  const verdict = bike ? { below: "Sous la charge visée : marge pour la course à pied.", ok: "Dans la charge visée : la course à pied reste jouable.", risky: "Au-dessus de la charge visée : la course à pied risque d'en souffrir.", high: "Bien au-dessus : marche probable sur la course à pied." }[bike.verdict] : null;
  return (
    <Card><CardHeader className="pb-2"><CardTitle className="text-base">Et si… ?</CardTitle></CardHeader>
      <CardContent className="pt-0 space-y-5">
        {bike && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm"><span>Vélo {watts > 0 ? "+" : ""}{watts} W</span><b className="tabular-nums">{bike.watts} W</b></div>
            <Slider min={-20} max={20} step={1} value={[watts]} onValueChange={v => setWatts(v[0])} aria-label="Écart de puissance vélo" />
            <p className="text-sm tabular-nums">Vélo en {fmtDuration(bike.timeMin)} ({bike.deltaMin <= 0 ? "−" : "+"}{Math.abs(Math.round(bike.deltaMin))} min) · charge {bike.tss} TSS (visée {bike.tssRange[0]}–{bike.tssRange[1]})</p>
            <p className={`text-sm ${bike.verdict === "risky" || bike.verdict === "high" ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`}>{verdict}</p>
          </div>
        )}
        {run && (
          <div className="space-y-2">
            <div className="flex justify-between text-sm"><span>Course {pace > 0 ? "+" : pace < 0 ? "−" : ""}{Math.abs(pace)} s/km</span><b className="tabular-nums">{fmtPace(run.paceSec)}/km</b></div>
            <Slider min={-20} max={20} step={1} value={[pace]} onValueChange={v => setPace(v[0])} aria-label="Écart d'allure course" />
            <p className="text-sm tabular-nums">Course en {fmtDuration(run.timeMin)} ({run.deltaMin <= 0 ? "−" : "+"}{Math.abs(Math.round(run.deltaMin))} min) · {Math.round(run.fractionOfCs * 100)} % de la vitesse critique</p>
            <p className={`text-sm ${run.risky ? "text-amber-700 dark:text-amber-400" : "text-muted-foreground"}`}>{run.risky ? "Trop rapide pour cette durée : risque nettement plus élevé de craquer en deuxième moitié." : "Allure tenable pour cette durée."}</p>
          </div>
        )}
      </CardContent></Card>
  );
}

function CoachDetails({ card, athleteId }: { card: RaceCard; athleteId: string | null }) {
  const [open, setOpen] = useState(false);
  const [nolioBest, setNolioBest] = useState<number | null>(null);
  const runKm = card.segments.find(s => s.sport === "run")?.distanceKm ?? null;
  useEffect(() => {
    setNolioBest(null);
    if (!open || !runKm || !athleteId || isTriathlon(card.kind)) return;
    let cancelled = false;
    (async () => {
      // Records Nolio (vitesse m/s ; record_type distance → item_seconds = mètres, time → secondes).
      const { data } = await supabase.from("nolio_records" as never).select("item_seconds, value, record_type").eq("athlete_id", athleteId).eq("cat", "par").in("sport_id", [2, 52]);
      const rows = ((data ?? []) as unknown as Array<{ item_seconds: number; value: number; record_type: string }>)
        .filter(r => r.value > 0 && r.item_seconds > 0)
        .map(r => r.record_type === "distance" ? { km: r.item_seconds / 1000, sec: r.item_seconds / r.value } : { km: (r.item_seconds * r.value) / 1000, sec: r.item_seconds })
        .filter(r => Math.abs(r.km - runKm) / runKm < 0.03);
      if (!cancelled && rows.length) setNolioBest(Math.min(...rows.map(r => r.sec)));
    })();
    return () => { cancelled = true; };
  }, [open, runKm, card.kind, athleteId]);
  return (
    <Collapsible open={open} onOpenChange={setOpen}>
      <Card><CollapsibleTrigger className="w-full flex items-center justify-between p-4 text-sm font-medium min-h-11">
        Détails du calcul (coach)<ChevronDown className={`h-4 w-4 transition-transform ${open ? "rotate-180" : ""}`} />
      </CollapsibleTrigger>
        <CollapsibleContent><CardContent className="pt-0 space-y-2 text-sm">
          {card.segments.filter(s => !s.sport.startsWith("t")).map((s, i) => <p key={i}><b>{s.label}</b> · {s.source}</p>)}
          {card.ambitionAssumed && <p className="text-amber-700 dark:text-amber-400">Ambition non renseignée : calcul fait en age-group.</p>}
          <FuelDetails card={card} />
          {card.run?.recorded && <p><b>Chrono enregistré dans la fiche</b> · {fmtRaceTime(card.run.recorded.timeSec)}{card.run.recorded.date ? ` (${card.run.recorded.date.split("-").reverse().join("/")})` : ""}</p>}
          {nolioBest && <p><b>Meilleur temps Nolio sur la distance</b> · {fmtRaceTime(nolioBest)}</p>}
          <p className="text-xs text-muted-foreground">Sources : course seule calée sur Smyth et Muniz-Pumares 2020 (25 000 marathoniens) ; vélo par la charge visée (TSS) et le modèle de vitesse ; natation CSS + 2 à 5 % ; glucides : dépense du modèle de Mader à la cible, plafonnée par la tolérance testée et les repères de Jeukendrup 2014 (jusqu'à 30, 60 ou 90 g/h selon la durée). Transitions : repères types.</p>
        </CardContent></CollapsibleContent>
      </Card>
    </Collapsible>
  );
}

function ResultCard({ card, raceKey, raceDate, refs, snapshotChrono, onSave }: {
  card: RaceCard; raceKey: string; raceDate: string | null; refs: unknown;
  snapshotChrono: number | null; onSave: (refs: Record<string, unknown>) => Promise<void>;
}) {
  const saved = readRaceResults(refs)[raceKey] ?? null;
  const tri = isTriathlon(card.kind);
  const [total, setTotal] = useState(""); const [swim, setSwim] = useState(""); const [bike, setBike] = useState(""); const [run, setRun] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setTotal(snapshotChrono ? fmtRaceTime(snapshotChrono) : ""); setSwim(""); setBike(""); setRun(""); }, [raceKey, snapshotChrono]);
  const comparison = saved ? compareResult(saved) : null;
  const save = async () => {
    const parts = [parseRaceTime(swim), parseRaceTime(bike), parseRaceTime(run)];
    // Long Course Weekend : pas de temps total enchaîné, la somme des trois jours sert de total.
    const totalSec = card.lcw ? (parts.every(Boolean) ? parts.reduce((a, b) => a! + b!, 0) : null) : parseRaceTime(total);
    if (!totalSec) { toast.error(card.lcw ? "Saisis les trois temps (par exemple 1:12:00)." : "Temps total illisible : écris par exemple 3:58:12 ou 3h58."); return; }
    setBusy(true);
    try {
      await onSave(withRaceResult(refs, { raceKey, kind: card.kind, date: raceDate, savedAt: new Date().toISOString(), predicted: snapshotPrediction(card),
        actual: { totalSec, swimSec: parseRaceTime(swim), bikeSec: parseRaceTime(bike), runSec: parseRaceTime(run) ?? (!tri ? totalSec : null) } }));
      toast.success("Résultat enregistré.");
    } finally { setBusy(false); }
  };
  return (
    <Card><CardHeader className="pb-2"><CardTitle className="text-base flex items-center gap-2"><CheckCircle2 className="h-4 w-4 text-primary" />Après la course : prévu / réel</CardTitle></CardHeader>
      <CardContent className="pt-0 space-y-3 text-sm">
        {comparison && saved ? (
          <>
            <table className="w-full tabular-nums"><thead><tr className="text-xs text-muted-foreground text-left"><th className="font-medium py-1">Segment</th><th className="font-medium">Prévu</th><th className="font-medium">Réel</th><th className="font-medium">Écart</th></tr></thead>
              <tbody>{comparison.rows.map(r => <tr key={r.label} className="border-t"><td className="py-1.5">{r.label}</td><td>{fmtDuration(r.predictedMin)}</td><td>{fmtRaceTime(r.actualMin * 60)}</td><td className={Math.abs(r.deltaPct) > 3 ? "text-amber-700 dark:text-amber-400" : ""}>{r.deltaPct > 0 ? "+" : ""}{r.deltaPct.toFixed(1).replace(".", ",")} %</td></tr>)}</tbody></table>
            <p>{comparison.reading}</p>
            <Button variant="outline" size="sm" className="h-9" disabled={busy} onClick={async () => { setBusy(true); try { await onSave(withoutRaceResult(refs, raceKey)); } finally { setBusy(false); } }}>Effacer ce résultat</Button>
          </>
        ) : (
          <>
            <p className="text-muted-foreground">Saisis le chrono réel : l'écart avec la prévision dira si les tests de référence sont justes.{snapshotChrono ? " Prérempli depuis le chrono de la fiche." : ""}</p>
            <div className="grid grid-cols-2 gap-2">
              {!card.lcw && <div className="col-span-2 space-y-1"><Label className="text-xs">Temps total</Label><Input className="h-11" inputMode="numeric" placeholder="3:58:12" value={total} onChange={e => setTotal(e.target.value)} /></div>}
              {tri && <>
                <div className="space-y-1"><Label className="text-xs">Natation</Label><Input className="h-11" placeholder="1:12:00" value={swim} onChange={e => setSwim(e.target.value)} /></div>
                <div className="space-y-1"><Label className="text-xs">Vélo</Label><Input className="h-11" placeholder="5:50:00" value={bike} onChange={e => setBike(e.target.value)} /></div>
                <div className="space-y-1"><Label className="text-xs">Course</Label><Input className="h-11" placeholder="4:20:00" value={run} onChange={e => setRun(e.target.value)} /></div>
              </>}
            </div>
            <Button size="sm" className="h-10" disabled={busy || (card.lcw ? !(swim.trim() && bike.trim() && run.trim()) : !total.trim())} onClick={save}>Enregistrer le résultat</Button>
          </>
        )}
      </CardContent></Card>
  );
}

/** Bilan glucides pour le coach : dépense, réserve, apport prévu. */
function FuelDetails({ card }: { card: RaceCard }) {
  const f = card.fuel;
  const burns = card.segments.filter(s => s.carbs?.burnGH != null);
  return (
    <div className="rounded-lg border p-3 space-y-1">
      <p className="font-medium">Glucides</p>
      {f.method === "individual"
        ? <p>Calculés pour cet athlète : glucides brûlés à sa cible ({burns.map(s => `${s.sport === "bike" ? "vélo" : "course"} ≈ ${Math.round(s.carbs!.burnGH!)} g/h`).join(", ")}), avec une marge si la VLamax est estimée.</p>
        : <p>Repère général par durée : VO₂max, VLamax ou poids manquant pour calculer la dépense.</p>}
      {f.needG != null && f.glycogenG != null && f.supplyG != null && (
        <p className="tabular-nums">Sur toute l'épreuve : dépense ≈ {Math.round(f.needG)} g · réserve de glycogène mobilisable ≈ {Math.round(f.glycogenG)} g · apport prévu ≈ {Math.round(f.supplyG - f.glycogenG)} g.</p>
      )}
      {f.notes.map(n => <p key={n} className="text-muted-foreground">{n}</p>)}
    </div>
  );
}
