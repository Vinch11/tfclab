import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { readResting, readResults, readShared, resultsSchema, restingSchema, hasRestingData, type Resting, type Results, type SharedResting } from "./model";

export type AssessmentStatus = "draft" | "completed";

export interface Assessment {
  id: string;
  athleteId: string;
  date: string;
  status: AssessmentStatus;
  protocolVersion: string;
  results: Results;
  resting: Resting;
  coachNotes: string;
  /** Mot du coach destiné au rapport de l'athlète ; distinct du commentaire interne. */
  athleteNote: string;
  /** Mesures au repos que le coach a choisi de montrer à l'athlète ; vide = rien n'est partagé. */
  sharedResting: SharedResting[];
  nextReviewDate: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AssessmentInput {
  athleteId: string;
  date: string;
  status: AssessmentStatus;
  protocolVersion: string;
  results: Results;
  resting: Resting;
  coachNotes: string;
  athleteNote?: string;
  sharedResting?: SharedResting[];
  nextReviewDate?: string | null;
}

const COLUMNS = "id,athlete_id,assessment_date,status,protocol_version,results,resting,coach_notes,athlete_note,shared_resting,next_review_date,created_at,updated_at";

type Row = {
  id: string; athlete_id: string; assessment_date: string; status: string; protocol_version: string;
  results: Json; resting: Json | null; coach_notes: string | null;
  athlete_note: string | null; shared_resting: string[] | null; next_review_date: string | null; created_at: string; updated_at: string;
};

const fromRow = (r: Row): Assessment => ({
  id: r.id,
  athleteId: r.athlete_id,
  date: r.assessment_date,
  status: r.status === "completed" ? "completed" : "draft",
  protocolVersion: r.protocol_version,
  results: readResults(r.results),
  resting: readResting(r.resting),
  coachNotes: r.coach_notes ?? "",
  athleteNote: r.athlete_note ?? "",
  sharedResting: readShared(r.shared_resting),
  nextReviewDate: r.next_review_date ?? null,
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** Valide avant tout envoi : un bilan mal formé n'est jamais enregistré. */
function toRow(input: AssessmentInput) {
  const results = resultsSchema.parse(input.results);
  const resting = restingSchema.parse(input.resting);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("Date du bilan invalide.");
  const review = input.nextReviewDate || null;
  if (review && !/^\d{4}-\d{2}-\d{2}$/.test(review)) throw new Error("Date de réévaluation invalide.");
  return {
    athlete_id: input.athleteId,
    assessment_date: input.date,
    status: input.status,
    protocol_version: input.protocolVersion,
    results: results as unknown as Json,
    resting: hasRestingData(resting) ? (resting as unknown as Json) : null,
    coach_notes: input.coachNotes.trim() ? input.coachNotes.slice(0, 4000) : null,
    athlete_note: input.athleteNote?.trim() ? input.athleteNote.slice(0, 1500) : null,
    shared_resting: readShared(input.sharedResting),
    next_review_date: review,
  };
}

export async function listAssessments(athleteId: string): Promise<Assessment[]> {
  const { data, error } = await supabase
    .from("functional_assessments")
    .select(COLUMNS)
    .eq("athlete_id", athleteId)
    .order("assessment_date", { ascending: false })
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(200);
  if (error) throw new Error("Impossible de lire les bilans de cet athlète.");
  return (data as Row[]).map(fromRow);
}

/**
 * Bilans d'un athlète pour les rapports. Les règles d'accès de la base ne rendent que les bilans du coach
 * propriétaire ; toute ligne qui ne serait pas celle de l'athlète demandé est écartée ici aussi.
 */
export async function listReportAssessments(athleteId: string): Promise<Assessment[]> {
  if (!athleteId) return [];
  return (await listAssessments(athleteId)).filter((a) => a.athleteId === athleteId);
}

export async function getAssessment(id: string): Promise<Assessment | null> {
  const { data, error } = await supabase.from("functional_assessments").select(COLUMNS).eq("id", id).maybeSingle();
  if (error) throw new Error("Impossible de lire ce bilan.");
  return data ? fromRow(data as Row) : null;
}

export async function createAssessment(input: AssessmentInput): Promise<Assessment> {
  const row = toRow(input);
  const { data, error } = await supabase.from("functional_assessments").insert(row).select(COLUMNS).single();
  if (error || !data) throw new Error("Le bilan n'a pas été enregistré.");
  return fromRow(data as Row);
}

export async function updateAssessment(id: string, input: AssessmentInput): Promise<Assessment> {
  const { athlete_id: _athlete, ...changes } = toRow(input);
  const { data, error } = await supabase.from("functional_assessments").update(changes).eq("id", id).select(COLUMNS).single();
  if (error || !data) throw new Error("Les modifications n'ont pas été enregistrées.");
  return fromRow(data as Row);
}

export async function deleteAssessment(id: string): Promise<void> {
  const { error, count } = await supabase.from("functional_assessments").delete({ count: "exact" }).eq("id", id);
  if (error || count === 0) throw new Error("Le bilan n'a pas été supprimé.");
}
