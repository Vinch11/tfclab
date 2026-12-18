ALTER TABLE public.functional_assessments
  ADD COLUMN athlete_note text CHECK (athlete_note IS NULL OR length(athlete_note) <= 1500),
  ADD COLUMN shared_resting text[] NOT NULL DEFAULT '{}'::text[] CHECK (shared_resting <@ ARRAY['hr','hrv','spo2','bp']::text[]),
  ADD COLUMN next_review_date date;

COMMENT ON COLUMN public.functional_assessments.athlete_note IS 'Coach note written for the athlete report; separate from the confidential coach_notes.';
COMMENT ON COLUMN public.functional_assessments.shared_resting IS 'Resting measures the coach explicitly chose to show in the athlete report (hr, hrv, spo2, bp). Empty = nothing shared.';
COMMENT ON COLUMN public.functional_assessments.next_review_date IS 'Optional date of the next functional reassessment, shown in the athlete report.';