import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { readResting, readResults, resultsSchema, restingSchema, hasRestingData, type Resting, type Results } from "./model";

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
}

const COLUMNS = "id,athlete_id,assessment_date,status,protocol_version,results,resting,coach_notes,created_at,updated_at";

type Row = {
  id: string; athlete_id: string; assessment_date: string; status: string; protocol_version: string;
  results: Json; resting: Json | null; coach_notes: string | null; created_at: string; updated_at: string;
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
  createdAt: r.created_at,
  updatedAt: r.updated_at,
});

/** Valide avant tout envoi : un bilan mal formé n'est jamais enregistré. */
function toRow(input: AssessmentInput) {
  const results = resultsSchema.parse(input.results);
  const resting = restingSchema.parse(input.resting);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) throw new Error("Date du bilan invalide.");
  return {
    athlete_id: input.athleteId,
    assessment_date: input.date,
    status: input.status,
    protocol_version: input.protocolVersion,
    results: results as unknown as Json,
    resting: hasRestingData(resting) ? (resting as unknown as Json) : null,
    coach_notes: input.coachNotes.trim() ? input.coachNotes.slice(0, 4000) : null,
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
