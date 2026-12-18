import { z } from "zod";
import { TEST_ORDER, TESTS, type TestId } from "./protocol";

/** 0 = douleur, 1–3 = cotation, null = non coté. Une valeur absente n'est jamais 0. */
export type Score = 0 | 1 | 2 | 3;
export type Side = "left" | "right";
export const SIDES: Side[] = ["left", "right"];
export const SIDE_LABEL: Record<Side, string> = { left: "Gauche", right: "Droite" };
export const SIDE_SHORT: Record<Side, string> = { left: "G", right: "D" };

/** null = non fait, false = indolore, true = douleur. */
export type Clearing = boolean | null;
export type AnkleResult = "green" | "yellow" | "red" | "not_tested";

const score = z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]).nullable();
const clearing = z.boolean().nullable();
const note = z.string().max(600);
const cm = z.number().positive().max(60).nullable();

const testResult = z.object({
  score: score.optional(),
  left: score.optional(),
  right: score.optional(),
  clearing: clearing.optional(),
  clearingLeft: clearing.optional(),
  clearingRight: clearing.optional(),
  compensations: z.array(z.string().max(80)).max(12).optional(),
  note: note.optional(),
  handLengthCm: cm.optional(),
  gapLeftCm: z.number().min(0).max(120).nullable().optional(),
  gapRightCm: z.number().min(0).max(120).nullable().optional(),
});
export type TestResult = z.infer<typeof testResult>;

const ankleSide = z.object({
  result: z.enum(["green", "yellow", "red", "not_tested"]).nullable(),
  pain: z.boolean(),
});
export type AnkleSide = z.infer<typeof ankleSide>;

export const resultsSchema = z.object({
  schema: z.literal(1),
  tests: z.object({
    deep_squat: testResult,
    hurdle_step: testResult,
    inline_lunge: testResult,
    shoulder_mobility: testResult,
    aslr: testResult,
    trunk_pushup: testResult,
    rotary_stability: testResult,
  }),
  ankle: z.object({ left: ankleSide, right: ankleSide, note: note.optional() }),
  /** Pistes d'exercices génériques, éditées par le coach. */
  ideas: z.string().max(3000).optional(),
});
export type Results = z.infer<typeof resultsSchema>;

export function emptyResults(): Results {
  const tests = {} as Results["tests"];
  for (const id of TEST_ORDER) {
    const def = TESTS[id];
    const r: TestResult = def.bilateral ? { left: null, right: null } : { score: null };
    if (def.clearing?.kind === "single") r.clearing = null;
    if (def.clearing?.kind === "per_side") Object.assign(r, { clearingLeft: null, clearingRight: null });
    tests[id] = r;
  }
  return {
    schema: 1,
    tests,
    ankle: { left: { result: null, pain: false }, right: { result: null, pain: false } },
  };
}

/** Relit un bilan enregistré : une forme inconnue repart d'un bilan vide plutôt que d'inventer des scores. */
export function readResults(raw: unknown): Results {
  const base = emptyResults();
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const rawTests = obj.tests && typeof obj.tests === "object" ? (obj.tests as Record<string, unknown>) : {};
  const merged = {
    ...base,
    ...obj,
    schema: 1,
    tests: Object.fromEntries(TEST_ORDER.map((id: TestId) => [id, { ...base.tests[id], ...((rawTests[id] as object) ?? {}) }])),
    ankle: { ...base.ankle, ...((obj.ankle as object) ?? {}) },
  };
  const parsed = resultsSchema.safeParse(merged);
  return parsed.success ? parsed.data : base;
}

// ───────── Mesures au repos (facultatives) ─────────

export const HRV_METRICS = {
  rmssd_ms: { label: "RMSSD", unit: "ms" },
  sdnn_ms: { label: "SDNN", unit: "ms" },
  proprietary: { label: "Score d'appareil", unit: "" },
  other: { label: "Autre", unit: "" },
} as const;
export type HrvMetric = keyof typeof HRV_METRICS;

export const POSTURES = { supine: "Allongé", seated: "Assis", standing: "Debout" } as const;
export type Posture = keyof typeof POSTURES;

const optionalNumber = (min: number, max: number, label: string) =>
  z.number({ invalid_type_error: label + " : nombre attendu" }).min(min, `${label} : minimum ${min}`).max(max, `${label} : maximum ${max}`).nullable();

export const restingSchema = z
  .object({
    restMinutes: optionalNumber(0, 120, "Repos"),
    posture: z.enum(["supine", "seated", "standing"]).nullable(),
    device: z.string().max(120),
    hr: optionalNumber(25, 220, "Fréquence cardiaque"),
    hrvValue: optionalNumber(0.1, 1000, "Variabilité cardiaque"),
    hrvMetric: z.enum(["rmssd_ms", "sdnn_ms", "proprietary", "other"]).nullable(),
    hrvUnit: z.string().max(40),
    spo2: optionalNumber(50, 100, "Saturation"),
    systolic: optionalNumber(60, 260, "Tension systolique"),
    diastolic: optionalNumber(30, 160, "Tension diastolique"),
    sleepHours: optionalNumber(0, 24, "Sommeil"),
    fatigue: optionalNumber(1, 10, "Fatigue"),
    stress: optionalNumber(1, 10, "Stress"),
    hoursSinceMeal: optionalNumber(0, 48, "Dernier repas"),
    notes: z.string().max(1000),
  })
  .superRefine((r, ctx) => {
    const issue = (path: string, message: string) => ctx.addIssue({ code: z.ZodIssueCode.custom, path: [path], message });
    if (r.hrvValue != null && !r.hrvMetric) issue("hrvMetric", "Variabilité cardiaque : indiquer la métrique mesurée");
    if (r.hrvValue != null && (r.hrvMetric === "other" || r.hrvMetric === "proprietary") && !r.hrvUnit.trim())
      issue("hrvUnit", "Variabilité cardiaque : préciser l'appareil ou l'unité");
    if ((r.systolic == null) !== (r.diastolic == null)) issue("diastolic", "Tension : saisir systolique et diastolique");
    if (r.systolic != null && r.diastolic != null && r.diastolic >= r.systolic)
      issue("diastolic", "Tension : la diastolique doit être inférieure à la systolique");
    for (const key of ["fatigue", "stress"] as const)
      if (r[key] != null && !Number.isInteger(r[key])) issue(key, "Note de 1 à 10, sans décimale");
  });
export type Resting = z.infer<typeof restingSchema>;

export function emptyResting(): Resting {
  return {
    restMinutes: null, posture: null, device: "", hr: null, hrvValue: null, hrvMetric: null, hrvUnit: "",
    spo2: null, systolic: null, diastolic: null, sleepHours: null, fatigue: null, stress: null, hoursSinceMeal: null, notes: "",
  };
}

export function readResting(raw: unknown): Resting {
  const merged = { ...emptyResting(), ...(raw && typeof raw === "object" ? (raw as object) : {}) };
  const parsed = restingSchema.safeParse(merged);
  return parsed.success ? parsed.data : emptyResting();
}

/** Erreurs de saisie par champ ; aucune interprétation médicale. */
export function restingErrors(r: Resting): Record<string, string> {
  const parsed = restingSchema.safeParse(r);
  if (parsed.success) return {};
  const out: Record<string, string> = {};
  for (const i of parsed.error.issues) out[String(i.path[0])] ??= i.message;
  return out;
}

export function hasRestingData(r: Resting): boolean {
  return Object.entries(r).some(([, v]) => (typeof v === "string" ? v.trim() !== "" : v != null));
}

/** Texte de la variabilité cardiaque : la métrique reste attachée à la valeur, jamais convertie. */
export function hrvText(r: Resting): string | null {
  if (r.hrvValue == null || !r.hrvMetric) return null;
  const m = HRV_METRICS[r.hrvMetric];
  const unit = m.unit || r.hrvUnit.trim();
  return `${r.hrvValue} ${unit} (${m.unit ? m.label : m.label.toLowerCase()})`.replace(/\s+/g, " ");
}

// ───────── Partage avec l'athlète ─────────

/** Mesures au repos que le coach peut choisir de montrer dans le rapport de l'athlète. Les notes n'en font jamais partie. */
export const SHARED_RESTING = { hr: "Fréquence cardiaque", hrv: "Variabilité cardiaque", spo2: "Saturation (SpO₂)", bp: "Tension artérielle" } as const;
export type SharedResting = keyof typeof SHARED_RESTING;

export function readShared(raw: unknown): SharedResting[] {
  const keys = Object.keys(SHARED_RESTING) as SharedResting[];
  return Array.isArray(raw) ? keys.filter((k) => raw.includes(k)) : [];
}

/** Valeur d'une mesure partageable, ou null si elle n'a pas été relevée. */
export function sharedRestingValue(r: Resting, key: SharedResting): string | null {
  if (key === "hr") return r.hr != null ? `${r.hr} bpm` : null;
  if (key === "hrv") return hrvText(r);
  if (key === "spo2") return r.spo2 != null ? `${r.spo2} %` : null;
  return r.systolic != null && r.diastolic != null ? `${r.systolic}/${r.diastolic} mmHg` : null;
}
