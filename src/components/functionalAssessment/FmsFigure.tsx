import { useId } from "react";
import { ZoomIn } from "lucide-react";
import { Dialog, DialogTrigger, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { getFigurePhoto } from "@/lib/functionalAssessment/figurePhotos";
import { FIGURES, type Figure, type Shape } from "@/lib/functionalAssessment/figures";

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

/** Exact anatomical reference, independent of the demonstration photograph. */
function PushupHandPlacement({ diagram = false }: { diagram?: boolean }) {
  return (
    <div className="space-y-2 rounded-lg border bg-background p-3 text-sm text-foreground" aria-label="Repères de placement des pouces">
      <p className="font-semibold">Placement des pouces</p>
      {diagram && (
        <svg viewBox="0 0 300 154" role="img" aria-label="Repères anatomiques de profil : haut du front, menton et clavicules" className="mx-auto block h-auto w-full max-w-sm">
          {/* Upright anatomical profile, not a demonstration of the test position. */}
          <path d="M22 150V136Q25 124 48 118L65 111 66 91Q45 80 46 52 47 20 79 15 110 9 125 35L128 58 140 76 129 82 129 91 123 94 124 100Q120 108 108 107L103 122 129 135 137 150Z" fill="hsl(var(--muted))" stroke={NEAR} strokeWidth="2" strokeLinejoin="round" />
          <path d="M47 54Q40 21 73 13 106 5 124 35L115 38Q96 29 81 31L65 49 58 66Z" fill="hsl(var(--muted-foreground) / 0.42)" />
          <path d="M113 56h9M120 91l8 1M63 120q16-4 40 2" stroke={NEAR} strokeWidth="1.5" strokeLinecap="round" fill="none" />
          {([{ x: 122, y: 38, label: "Haut du front" }, { x: 111, y: 106, label: "Menton" }, { x: 82, y: 130, label: "Clavicules" }] as const).map(({ x, y, label }) => (
            <g key={label}>
              <line x1={x} y1={y} x2="165" y2={y} stroke={NEAR} strokeWidth="1.5" strokeDasharray="4 3" />
              <circle cx={x} cy={y} r="4" fill="hsl(var(--background))" stroke={NEAR} strokeWidth="2" />
              <text x="171" y={y + 4} fontSize="12" fontWeight="600" fill="hsl(var(--foreground))">{label}</text>
            </g>
          ))}
        </svg>
      )}
      <table className="w-full table-fixed text-left text-xs leading-snug sm:text-sm">
        <thead className="text-muted-foreground"><tr><th scope="col" className="w-12 pb-1">Score</th><th scope="col" className="pb-1 pr-1">Homme</th><th scope="col" className="pb-1">Femme</th></tr></thead>
        <tbody>
          <tr className="border-t"><th scope="row" className="py-2 font-semibold text-primary">3</th><td className="py-2 pr-1">Haut du front</td><td className="py-2">Menton</td></tr>
          <tr className="border-t"><th scope="row" className="py-2 font-semibold text-primary">2</th><td className="py-2 pr-1">Menton</td><td className="py-2">Clavicules</td></tr>
        </tbody>
      </table>
    </div>
  );
}

export function FmsFigure({ figure, large = false, showTitle = true }: { figure: Figure; large?: boolean; showTitle?: boolean }) {
  const photo = getFigurePhoto(figure);
  const pushupStart = figure === FIGURES.trunk_pushup[0];
  const widePhoto = FIGURES.trunk_pushup.includes(figure);
  return (
    <figure className="min-w-0 overflow-hidden rounded-xl border bg-card" data-testid="fms-figure">
      <Dialog>
        <DialogTrigger asChild>
          <button type="button" aria-label={`Agrandir : ${figure.title}`} className={cn("group relative flex w-full items-center justify-center overflow-hidden bg-muted/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary", widePhoto ? "aspect-[2/1] min-h-32" : large ? "h-[clamp(170px,29dvh,250px)]" : "aspect-[5/4]")}>
            {photo ? (
              <img src={photo} alt={figure.title} className="h-full w-full object-contain" loading="lazy" decoding="async" />
            ) : <ProtocolDiagram figure={figure} />}
            <span className="absolute bottom-2 right-2 flex size-11 items-center justify-center rounded-full bg-background/95 text-foreground shadow-sm"><ZoomIn className="size-5" aria-hidden="true" /></span>
          </button>
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-2rem-env(safe-area-inset-top)-env(safe-area-inset-bottom))] w-[calc(100vw-1rem)] max-w-3xl overflow-y-auto overscroll-contain rounded-xl p-4 sm:w-[94vw] sm:p-6 [&>button:last-child]:right-2 [&>button:last-child]:top-2 [&>button:last-child]:flex [&>button:last-child]:size-11 [&>button:last-child]:items-center [&>button:last-child]:justify-center">
          <DialogTitle className="pr-10">{figure.title}</DialogTitle>
          <DialogDescription>{figure.caption}</DialogDescription>
          {photo && <img src={photo} alt={figure.title} className="max-h-[56dvh] w-full rounded-lg bg-muted/50 object-contain" />}
          {pushupStart ? <PushupHandPlacement diagram /> : (
            <div className="rounded-lg border bg-card p-3">
              <p className="mb-1 text-xs font-medium text-muted-foreground">Schéma du protocole · placement et repères</p>
              <ProtocolDiagram figure={figure} />
            </div>
          )}
        </DialogContent>
      </Dialog>
      <figcaption className={cn("space-y-1 px-3 py-2 leading-relaxed text-muted-foreground", large ? "text-sm" : "text-xs")}>
        {showTitle && <p className="font-semibold text-foreground">{figure.title}</p>}
        <p>{figure.caption}</p>
        {pushupStart && <PushupHandPlacement />}
      </figcaption>
    </figure>
  );
}
