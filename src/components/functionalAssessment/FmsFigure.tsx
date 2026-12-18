import { useId } from "react";
import { ZoomIn } from "lucide-react";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { getFigurePhoto } from "@/lib/functionalAssessment/figurePhotos";
import type { Figure, Shape } from "@/lib/functionalAssessment/figures";

const NEAR = "hsl(var(--primary))";
const FAR = "hsl(var(--primary) / 0.32)";
const PROP = "hsl(var(--muted-foreground) / 0.55)";
const STICK = "hsl(var(--warning))";
const ZONE = { good: "hsl(var(--success))", mid: "hsl(var(--warning))", low: "hsl(var(--destructive))" };

function draw(s: Shape, i: number, markerId: string) {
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
      return <path key={i} d={`M${s.a.join(" ")} Q${s.c.join(" ")} ${s.b.join(" ")}`} fill="none" stroke="hsl(var(--foreground) / 0.6)" strokeWidth={1.4} strokeDasharray="3 3" markerEnd={`url(#${markerId})`} />;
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

/** Schematic landmarks are retained even when a demonstration photo is available. */
function ProtocolDiagram({ figure }: { figure: Figure }) {
  const markerId = useId();
  return (
    <svg viewBox="0 -12 200 174" role="img" aria-label={`${figure.title} : ${figure.caption}`} className="block h-auto w-full max-h-64">
      <defs>
        <marker id={markerId} viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M0 0L8 4L0 8z" fill="hsl(var(--foreground) / 0.6)" />
        </marker>
      </defs>
      <line x1={6} y1={140} x2={194} y2={140} stroke="hsl(var(--border))" strokeWidth={1.5} />
      {figure.shapes.map((shape, index) => draw(shape, index, markerId))}
    </svg>
  );
}

export function FmsFigure({ figure }: { figure: Figure }) {
  const photo = getFigurePhoto(figure);
  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border bg-card" data-testid="fms-figure">
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" aria-label={`Agrandir : ${figure.title}`} className="group relative flex aspect-[5/4] w-full items-center justify-center overflow-hidden bg-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary">
            {photo ? (
              <img src={photo} alt={figure.title} className="h-full w-full object-contain" loading="lazy" decoding="async" />
            ) : <ProtocolDiagram figure={figure} />}
            <span className="absolute bottom-2 right-2 rounded-full bg-background/90 p-2 text-foreground shadow-sm"><ZoomIn className="h-4 w-4" aria-hidden="true" /></span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] w-[94vw] max-w-3xl overflow-y-auto rounded-xl p-4 sm:p-6">
          <DialogTitle className="pr-10">{figure.title}</DialogTitle>
          <DialogDescription>{figure.caption}</DialogDescription>
          {photo && <img src={photo} alt={figure.title} className="max-h-[52dvh] w-full rounded-lg bg-muted/50 object-contain" />}
          <div className="rounded-lg border bg-card p-3">
            <p className="mb-1 text-xs font-medium text-muted-foreground">Schéma du protocole · placement et repères</p>
            <ProtocolDiagram figure={figure} />
          </div>
        </DialogContent>
      </Dialog>
      <figcaption className="space-y-1 px-3 py-2 text-xs leading-relaxed text-muted-foreground">
        <p className="font-semibold text-foreground">{figure.title}</p>
        <p>{figure.caption}</p>
      </figcaption>
    </figure>
  );
}
