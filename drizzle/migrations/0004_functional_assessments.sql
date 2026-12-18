CREATE TABLE public.functional_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  athlete_id uuid NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  coach_id uuid NOT NULL DEFAULT auth.uid(),
  assessment_date date NOT NULL,
  status text NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'completed')),
  protocol_version text NOT NULL CHECK (length(protocol_version) BETWEEN 1 AND 80),
  results jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (jsonb_typeof(results) = 'object'),
  resting jsonb CHECK (resting IS NULL OR jsonb_typeof(resting) = 'object'),
  coach_notes text CHECK (coach_notes IS NULL OR length(coach_notes) <= 4000),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.functional_assessments IS 'Coach-only functional movement screens (FMS) and optional resting measures. Display-only: never read by the Compass, limiter ranking, plan engines or Nolio exports.';

CREATE INDEX functional_assessments_athlete_date_idx ON public.functional_assessments (athlete_id, assessment_date DESC, created_at DESC);
CREATE INDEX functional_assessments_coach_idx ON public.functional_assessments (coach_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.functional_assessments TO authenticated;
GRANT ALL ON public.functional_assessments TO service_role;

ALTER TABLE public.functional_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY functional_assessments_select_own ON public.functional_assessments
  FOR SELECT TO authenticated USING (coach_id = auth.uid());

CREATE POLICY functional_assessments_insert_own ON public.functional_assessments
  FOR INSERT TO authenticated WITH CHECK (
    coach_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.athletes a WHERE a.id = athlete_id AND a.coach_id = auth.uid())
  );

CREATE POLICY functional_assessments_update_own ON public.functional_assessments
  FOR UPDATE TO authenticated USING (coach_id = auth.uid()) WITH CHECK (
    coach_id = auth.uid()
    AND EXISTS (SELECT 1 FROM public.athletes a WHERE a.id = athlete_id AND a.coach_id = auth.uid())
  );

CREATE POLICY functional_assessments_delete_own ON public.functional_assessments
  FOR DELETE TO authenticated USING (coach_id = auth.uid());

-- Stored scores are 0–3 or null; anything else is refused whatever the client sends.
CREATE OR REPLACE FUNCTION public.functional_assessment_validate()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  test_key text;
  test_value jsonb;
  side text;
  score jsonb;
BEGIN
  IF TG_OP = 'UPDATE' AND (NEW.coach_id <> OLD.coach_id OR NEW.athlete_id <> OLD.athlete_id) THEN
    RAISE EXCEPTION 'functional_assessment_owner_immutable';
  END IF;
  IF NEW.results ? 'tests' THEN
    IF jsonb_typeof(NEW.results -> 'tests') <> 'object' THEN
      RAISE EXCEPTION 'functional_assessment_invalid_tests';
    END IF;
    FOR test_key, test_value IN SELECT key, value FROM jsonb_each(NEW.results -> 'tests') LOOP
      IF test_key NOT IN ('deep_squat', 'hurdle_step', 'inline_lunge', 'shoulder_mobility', 'aslr', 'trunk_pushup', 'rotary_stability') THEN
        RAISE EXCEPTION 'functional_assessment_unknown_test: %', test_key;
      END IF;
      FOREACH side IN ARRAY ARRAY['score', 'left', 'right'] LOOP
        score := test_value -> side;
        IF score IS NOT NULL AND jsonb_typeof(score) <> 'null'
           AND NOT (jsonb_typeof(score) = 'number' AND score::text IN ('0', '1', '2', '3')) THEN
          RAISE EXCEPTION 'functional_assessment_invalid_score: % %', test_key, side;
        END IF;
      END LOOP;
    END LOOP;
  END IF;
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

CREATE TRIGGER functional_assessments_validate
  BEFORE INSERT OR UPDATE ON public.functional_assessments
  FOR EACH ROW EXECUTE FUNCTION public.functional_assessment_validate();