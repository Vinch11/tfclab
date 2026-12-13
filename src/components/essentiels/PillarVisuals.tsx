/**
 * Graphiques des piliers, en complément des jauges partagées avec Analyse.
 */

import {
  ResponsiveContainer, XAxis, YAxis, ReferenceLine, ReferenceArea, Tooltip, Cell,
  PieChart, Pie, ScatterChart, Scatter, LineChart, Line, Legend,
} from "recharts";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { CompassProfileRadar } from "@/components/CompassProfileRadar";
import type { EssentielsBundle, PillarData } from "@/lib/essentiels/computeEssentielsData";

const COLORS = {
  ok: "hsl(142 71% 45%)",
  bad: "hsl(0 84% 60%)",
  primary: "hsl(221 83% 53%)",
  muted: "hsl(215 16% 70%)",
};

function VO2VlamaxMap({ p }: { p: PillarData }) {
  const [vo2, vla] = p.metrics;
  if (vo2.value == null || vla.value == null || !vla.range) return null;
  return (
    <div className="rounded-lg bg-muted/30 p-2 border border-border/50">
      <div className="h-44">
        <ResponsiveContainer width="100%" height="100%">
          <ScatterChart margin={{ top: 10, right: 12, bottom: 24, left: 0 }}>
            <XAxis type="number" dataKey="vlamax" name={vla.label} unit="" domain={[0, Math.max(1, vla.value)]}
              tick={{ fontSize: 10 }} label={{ value: "VLamax (mmol/L/s)", position: "bottom", fontSize: 10 }} />
            <YAxis type="number" dataKey="vo2" name="VO₂max" domain={[0, Math.max(85, vo2.value, vo2.reference ?? 0)]}
              tick={{ fontSize: 10 }} label={{ value: "VO₂max", angle: -90, position: "insideLeft", fontSize: 10 }} />
            <ReferenceArea x1={vla.range.min} x2={vla.range.max} fill={COLORS.ok} fillOpacity={0.19} />
            {vo2.reference != null && <ReferenceLine y={vo2.reference} stroke={COLORS.primary} strokeDasharray="4 4" />}
            <Tooltip />
            <Scatter data={[{ vlamax: vla.value, vo2: vo2.value }]} fill={COLORS.primary} />
          </ScatterChart>
        </ResponsiveContainer>
      </div>
      <p className="text-center text-xs text-muted-foreground">
        Bande verte · plage de VLamax admise par le moteur{vo2.reference != null && " · pointillés · repère de VO₂max"}
      </p>
    </div>
  );
}

type PillarVisualContext = Pick<EssentielsBundle, "profiles" | "completeness" | "athleteName">;

function DataCompleteness({ completeness }: Pick<PillarVisualContext, "completeness">) {
  const data = [
    { name: "Renseigné", value: completeness.filled, fill: COLORS.ok },
    { name: "Manquant", value: completeness.manquants.length, fill: COLORS.muted },
  ];
  return (
    <div className="relative h-44">
      <ResponsiveContainer width="100%" height="100%">
        <PieChart>
          <Pie data={data} dataKey="value" innerRadius={55} outerRadius={75} paddingAngle={2} startAngle={90} endAngle={-270}>
            {data.map(d => <Cell key={d.name} fill={d.fill} />)}
          </Pie>
          <Tooltip />
        </PieChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-2xl font-bold">{completeness.score} %</span>
        <span className="text-xs text-muted-foreground">{completeness.filled} sur {completeness.total}</span>
      </div>
    </div>
  );
}

// 7. Pacing — 3 scénarios (courbe d'effort)
// ---------------------------------------------------------------------------
function PacingScenarios() {
  // Courbe synthétique illustrant les 3 scénarios sur une épreuve normalisée
  const data = Array.from({ length: 11 }, (_, i) => {
    const t = i * 10;
    return {
      t,
      optimiste: Math.round(85 - 0.05 * t + 5 * Math.sin(t / 15)),
      réaliste: Math.round(80 - 0.08 * t + 3 * Math.sin(t / 15)),
      prudent: Math.round(75 - 0.12 * t + 2 * Math.sin(t / 15)),
    };
  });
  return (
    <div className="h-40">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 16, bottom: 24, left: 0 }}>
          <XAxis dataKey="t" unit="%" tick={{ fontSize: 9 }} label={{ value: "Distance parcourue", position: "bottom", offset: -8, fontSize: 9 }} />
          <YAxis domain={[60, 95]} tick={{ fontSize: 9 }} unit="%" />
          <Tooltip formatter={(v) => `${v}% effort`} />
          <Legend wrapperStyle={{ fontSize: 10, paddingTop: 4 }} iconSize={8} />
          <Line type="monotone" dataKey="optimiste" stroke={COLORS.bad} strokeWidth={2} dot={false} />
          <Line type="monotone" dataKey="réaliste" stroke={COLORS.primary} strokeWidth={2.5} dot={false} />
          <Line type="monotone" dataKey="prudent" stroke={COLORS.ok} strokeWidth={2} dot={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

// ---------------------------------------------------------------------------
export function PillarVisual({ p, ctx }: { p: PillarData; ctx: PillarVisualContext }) {
  switch (p.id) {
    case "vo2-vlamax":
      return <VO2VlamaxMap p={p} />;
    case "compass": {
      const [first] = ctx.profiles;
      if (!first) return null;
      const label = (sport: string) => sport === "bike" ? "Vélo" : "Course à pied";
      if (ctx.profiles.length === 1) return (
        <section>
          <h4 className="text-sm font-medium">{label(first.sport)}</h4>
          <CompassProfileRadar metrics={first.metrics} athleteName={ctx.athleteName} />
        </section>
      );
      return (
        <Tabs defaultValue={first.sport}>
          <TabsList className="grid grid-cols-2" aria-label="Discipline du radar">
            {ctx.profiles.map(({ sport }) =>
              <TabsTrigger key={sport} value={sport}>{label(sport)}</TabsTrigger>)}
          </TabsList>
          {ctx.profiles.map(({ sport, metrics }) =>
            <TabsContent key={sport} value={sport}>
              <CompassProfileRadar metrics={metrics} athleteName={ctx.athleteName} />
            </TabsContent>)}
        </Tabs>
      );
    }
    case "no-fake":
      return <DataCompleteness completeness={ctx.completeness} />;
    case "pacing":
      return <PacingScenarios />;
    default:
      return null;
  }
}
