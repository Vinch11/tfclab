import type { Figure, Shape } from "@/lib/functionalAssessment/figures";

const NEAR = "hsl(var(--primary))";
const FAR = "hsl(var(--primary) / 0.32)";
const PROP = "hsl(var(--muted-foreground) / 0.55)";
const STICK = "hsl(var(--warning))";
const ZONE = { good: "hsl(var(--success))", mid: "hsl(var(--warning))", low: "hsl(var(--destructive))" };

function draw(s: Shape, i: number) {
  switch (s.t) {
    case "limb":
      return <polyline key={i} points={s.pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={s.far ? FAR : NEAR} strokeWidth={s.far ? 5 : 6} strokeLinecap="round" strokeLinejoin="round" />;
    case "head":
      return <circle key={i} cx={s.c[0]} cy={s.c[1]} r={8.5} fill="hsl(var(--card))" stroke={NEAR} strokeWidth={4} />;
    case "stick":
      return <line key={i} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke={STICK} strokeWidth={3} strokeLinecap="round" />;
    case "stickEnd":
      return <circle key={i} cx={s.c[0]} cy={s.c[1]} r={3.5} fill={STICK} />;
    case "board":
      return <rect key={i} x={s.x1} y={s.y ?? 140} width={s.x2 - s.x1} height={s.h ?? 4} rx={1.5} fill={PROP} />;
    case "prop":
      return <polyline key={i} points={s.pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={PROP} strokeWidth={3} strokeLinecap="round" />;
    case "ref":
      return <line key={i} x1={s.a[0]} y1={s.a[1]} x2={s.b[0]} y2={s.b[1]} stroke="hsl(var(--foreground) / 0.55)" strokeWidth={1.2} strokeDasharray="3 3" />;
    case "arc":
      return <path key={i} d={`M${s.a.join(" ")} Q${s.c.join(" ")} ${s.b.join(" ")}`} fill="none" stroke="hsl(var(--foreground) / 0.6)" strokeWidth={1.4} strokeDasharray="3 3" markerEnd="url(#fms-arrow)" />;
    case "dot":
      return <circle key={i} cx={s.c[0]} cy={s.c[1]} r={3} fill="hsl(var(--card))" stroke="hsl(var(--foreground))" strokeWidth={1.6} />;
    case "zone":
      return (
        <g key={i}>
          <rect x={s.x1} y={146} width={s.x2 - s.x1} height={5} fill={ZONE[s.tone]} />
          {s.label && <text x={(s.x1 + s.x2) / 2} y={159} textAnchor="middle" fontSize={8} fontWeight={600} fill="hsl(var(--foreground))">{s.label}</text>}
        </g>
      );
    case "text":
      return <text key={i} x={s.p[0]} y={s.p[1]} textAnchor={s.anchor ?? "start"} fontSize={8} fill="hsl(var(--muted-foreground))">{s.s}</text>;
  }
}

/** Schéma d'une position : silhouette, matériel et repères anatomiques nommés. */
export function FmsFigure({ figure }: { figure: Figure }) {
  return (
    <figure className="min-w-0 rounded-xl border bg-card p-2" data-testid="fms-figure">
      <svg viewBox="0 -12 200 174" role="img" aria-label={`${figure.title} : ${figure.caption}`} className="block h-auto w-full">
        <defs>
          <marker id="fms-arrow" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M0 0L8 4L0 8z" fill="hsl(var(--foreground) / 0.6)" />
          </marker>
        </defs>
        <line x1={6} y1={140} x2={194} y2={140} stroke="hsl(var(--border))" strokeWidth={1.5} />
        {figure.shapes.map(draw)}
      </svg>
      <figcaption className="px-1 pb-1 text-xs leading-snug text-muted-foreground">
        <span className="font-semibold text-foreground">{figure.title}.</span> {figure.caption}
      </figcaption>
    </figure>
  );
}
