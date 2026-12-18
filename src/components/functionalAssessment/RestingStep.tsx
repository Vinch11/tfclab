import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { HRV_METRICS, POSTURES, restingErrors, type HrvMetric, type Posture, type Resting } from "@/lib/functionalAssessment/model";

type NumKey = "restMinutes" | "hr" | "hrvValue" | "spo2" | "systolic" | "diastolic" | "sleepHours" | "fatigue" | "stress" | "hoursSinceMeal";

export function RestingStep({ value, onChange }: { value: Resting; onChange: (patch: Partial<Resting>) => void }) {
  const errors = restingErrors(value);
  const num = (key: NumKey, label: string, unit: string, step = "1") => (
    <div className="min-w-0">
      <Label htmlFor={"rest-" + key} className="block min-h-10 text-sm leading-tight sm:min-h-0">{label}{unit && <span className="text-muted-foreground"> ({unit})</span>}</Label>
      <Input id={"rest-" + key} type="number" inputMode="decimal" step={step} className="h-12 min-w-0 text-base" aria-invalid={!!errors[key]}
        value={value[key] ?? ""} onChange={(e) => onChange({ [key]: e.target.value === "" || !Number.isFinite(Number(e.target.value)) ? null : Number(e.target.value) })} />
      {errors[key] && <p role="alert" className="mt-1 text-xs text-destructive">{errors[key]}</p>}
    </div>
  );
  return (
    <div className="space-y-5">
      <p className="text-sm text-muted-foreground">Facultatif. Mesurer après au moins 5 minutes de repos, avant les mouvements. Un champ vide reste « non mesuré ».</p>

      <section className="space-y-3 rounded-2xl border bg-card p-4" aria-label="Conditions de mesure">
        <h3 className="text-sm font-semibold">Conditions</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {num("restMinutes", "Repos avant mesure", "min")}
          <div className="min-w-0">
            <Label className="block min-h-10 text-sm leading-tight sm:min-h-0" htmlFor="rest-posture">Posture</Label>
            <Select value={value.posture ?? "none"} onValueChange={(v) => onChange({ posture: v === "none" ? null : (v as Posture) })}>
              <SelectTrigger id="rest-posture" className="h-12 min-w-0 text-base"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Non notée</SelectItem>
                {(Object.keys(POSTURES) as Posture[]).map((p) => <SelectItem key={p} value={p}>{POSTURES[p]}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <Label className="text-sm" htmlFor="rest-device">Matériel</Label>
            <Input id="rest-device" className="h-12 min-w-0 text-base" maxLength={120} placeholder="Ceinture, oxymètre, tensiomètre…" value={value.device} onChange={(e) => onChange({ device: e.target.value })} />
          </div>
        </div>
        {value.restMinutes != null && value.restMinutes < 5 && <p className="text-xs text-warning">Moins de 5 minutes de repos : mesure notée telle quelle.</p>}
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-4" aria-label="Mesures">
        <h3 className="text-sm font-semibold">Mesures</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {num("hr", "Fréquence cardiaque", "bpm")}
          {num("spo2", "Saturation SpO₂", "%")}
          {num("systolic", "Tension systolique", "mmHg")}
          {num("diastolic", "Tension diastolique", "mmHg")}
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {num("hrvValue", "Variabilité cardiaque", "", "0.1")}
          <div className="min-w-0">
            <Label className="block min-h-10 text-sm leading-tight sm:min-h-0" htmlFor="rest-hrv-metric">Métrique</Label>
            <Select value={value.hrvMetric ?? "none"} onValueChange={(v) => onChange({ hrvMetric: v === "none" ? null : (v as HrvMetric) })}>
              <SelectTrigger id="rest-hrv-metric" className="h-12 min-w-0 text-base" aria-invalid={!!errors.hrvMetric}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">À choisir</SelectItem>
                {(Object.keys(HRV_METRICS) as HrvMetric[]).map((m) => <SelectItem key={m} value={m}>{HRV_METRICS[m].label}{HRV_METRICS[m].unit && ` (${HRV_METRICS[m].unit})`}</SelectItem>)}
              </SelectContent>
            </Select>
            {errors.hrvMetric && <p role="alert" className="mt-1 text-xs text-destructive">{errors.hrvMetric}</p>}
          </div>
          {(value.hrvMetric === "other" || value.hrvMetric === "proprietary") && (
            <div className="col-span-2 sm:col-span-1">
              <Label className="text-sm" htmlFor="rest-hrv-unit">Appareil ou unité</Label>
              <Input id="rest-hrv-unit" className="h-12 min-w-0 text-base" maxLength={40} placeholder="Ex. score de l'appareil, ln RMSSD" aria-invalid={!!errors.hrvUnit}
                value={value.hrvUnit} onChange={(e) => onChange({ hrvUnit: e.target.value })} />
              {errors.hrvUnit && <p role="alert" className="mt-1 text-xs text-destructive">{errors.hrvUnit}</p>}
            </div>
          )}
        </div>
        <p className="text-xs text-muted-foreground">RMSSD, SDNN et scores d'appareil ne sont pas équivalents : la métrique reste attachée à la valeur.</p>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-4" aria-label="Contexte">
        <h3 className="text-sm font-semibold">Contexte</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {num("sleepHours", "Sommeil", "h", "0.5")}
          {num("fatigue", "Fatigue", "1–10")}
          {num("stress", "Stress", "1–10")}
          {num("hoursSinceMeal", "Dernier repas", "h avant", "0.5")}
        </div>
        <Textarea aria-label="Notes sur les mesures au repos" placeholder="Notes (facultatif)" className="text-base" maxLength={1000} rows={2} value={value.notes} onChange={(e) => onChange({ notes: e.target.value })} />
      </section>
      <p className="text-xs text-muted-foreground">Ces valeurs sont relevées telles quelles : aucune interprétation médicale n'est faite.</p>
    </div>
  );
}
