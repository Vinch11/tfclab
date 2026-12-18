ALTER POLICY functional_assessments_select_own ON public.functional_assessments USING (coach_id = auth.uid() AND EXISTS (SELECT 1 FROM public.athletes a WHERE a.id = athlete_id AND a.coach_id = auth.uid()));
ALTER POLICY functional_assessments_delete_own ON public.functional_assessments USING (coach_id = auth.uid() AND EXISTS (SELECT 1 FROM public.athletes a WHERE a.id = athlete_id AND a.coach_id = auth.uid()));

CREATE OR REPLACE FUNCTION public.functional_assessment_validate()
RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
DECLARE
 k text; v jsonb; field text; score jsonb; side text; n numeric; lo numeric; hi numeric;
BEGIN
 IF TG_OP = 'UPDATE' AND (NEW.coach_id <> OLD.coach_id OR NEW.athlete_id <> OLD.athlete_id) THEN
  RAISE EXCEPTION 'functional_assessment_owner_immutable';
 END IF;
 IF NEW.results->>'schema' IS DISTINCT FROM '1' OR jsonb_typeof(NEW.results->'tests') IS DISTINCT FROM 'object' OR jsonb_typeof(NEW.results->'ankle') IS DISTINCT FROM 'object' THEN
  RAISE EXCEPTION 'functional_assessment_invalid_structure';
 END IF;
 FOREACH k IN ARRAY ARRAY['deep_squat','hurdle_step','inline_lunge','shoulder_mobility','aslr','trunk_pushup','rotary_stability'] LOOP
  IF jsonb_typeof(NEW.results->'tests'->k) IS DISTINCT FROM 'object' THEN RAISE EXCEPTION 'functional_assessment_missing_test: %', k; END IF;
 END LOOP;
 FOR k,v IN SELECT key,value FROM jsonb_each(NEW.results->'tests') LOOP
  IF k NOT IN ('deep_squat','hurdle_step','inline_lunge','shoulder_mobility','aslr','trunk_pushup','rotary_stability') THEN RAISE EXCEPTION 'functional_assessment_unknown_test'; END IF;
  FOREACH field IN ARRAY ARRAY['score','left','right'] LOOP
   score := v->field;
   IF score IS NOT NULL AND score <> 'null'::jsonb AND NOT (jsonb_typeof(score)='number' AND score::text IN ('0','1','2','3')) THEN RAISE EXCEPTION 'functional_assessment_invalid_score'; END IF;
  END LOOP;
  FOREACH field IN ARRAY ARRAY['clearing','clearingLeft','clearingRight'] LOOP
   IF v ? field AND v->field <> 'null'::jsonb AND jsonb_typeof(v->field) <> 'boolean' THEN RAISE EXCEPTION 'functional_assessment_invalid_clearing'; END IF;
  END LOOP;
  IF v ? 'note' AND (jsonb_typeof(v->'note') <> 'string' OR length(v->>'note')>600) THEN RAISE EXCEPTION 'functional_assessment_invalid_note'; END IF;
  IF v ? 'compensations' THEN
   IF jsonb_typeof(v->'compensations') <> 'array' OR jsonb_array_length(v->'compensations')>12 THEN RAISE EXCEPTION 'functional_assessment_invalid_compensations'; END IF;
   IF EXISTS (SELECT 1 FROM jsonb_array_elements(v->'compensations') x WHERE jsonb_typeof(x)<>'string' OR length(x #>> '{}')>80) THEN RAISE EXCEPTION 'functional_assessment_invalid_compensation'; END IF;
  END IF;
 END LOOP;
 FOREACH side IN ARRAY ARRAY['left','right'] LOOP
  v := NEW.results->'ankle'->side;
  IF jsonb_typeof(v) IS DISTINCT FROM 'object' OR jsonb_typeof(v->'pain') IS DISTINCT FROM 'boolean' OR NOT (v ? 'result') THEN RAISE EXCEPTION 'functional_assessment_invalid_ankle'; END IF;
  IF v->'result' <> 'null'::jsonb AND v->>'result' NOT IN ('green','yellow','red','not_tested') THEN RAISE EXCEPTION 'functional_assessment_invalid_ankle_result'; END IF;
 END LOOP;
 IF NEW.resting IS NOT NULL THEN
  FOREACH field IN ARRAY ARRAY['restMinutes','hr','hrvValue','spo2','systolic','diastolic','sleepHours','fatigue','stress','hoursSinceMeal'] LOOP
   v := NEW.resting->field;
   IF v IS NOT NULL AND v <> 'null'::jsonb THEN
    IF jsonb_typeof(v)<>'number' THEN RAISE EXCEPTION 'functional_assessment_invalid_rest_number'; END IF;
    n := v::text::numeric;
    SELECT CASE field WHEN 'hr' THEN 25 WHEN 'hrvValue' THEN 0.1 WHEN 'spo2' THEN 50 WHEN 'systolic' THEN 60 WHEN 'diastolic' THEN 30 WHEN 'fatigue' THEN 1 WHEN 'stress' THEN 1 ELSE 0 END,
           CASE field WHEN 'restMinutes' THEN 120 WHEN 'hr' THEN 220 WHEN 'hrvValue' THEN 1000 WHEN 'spo2' THEN 100 WHEN 'systolic' THEN 260 WHEN 'diastolic' THEN 160 WHEN 'sleepHours' THEN 24 WHEN 'fatigue' THEN 10 WHEN 'stress' THEN 10 ELSE 48 END INTO lo,hi;
    IF n<lo OR n>hi OR (field IN ('fatigue','stress') AND n<>trunc(n)) THEN RAISE EXCEPTION 'functional_assessment_rest_out_of_range: %',field; END IF;
   END IF;
  END LOOP;
  IF NEW.resting->'hrvValue' IS NOT NULL AND NEW.resting->'hrvValue' <> 'null'::jsonb THEN
   IF COALESCE(NEW.resting->>'hrvMetric','') NOT IN ('rmssd_ms','sdnn_ms','proprietary','other') THEN RAISE EXCEPTION 'functional_assessment_hrv_metric_required'; END IF;
   IF NEW.resting->>'hrvMetric' IN ('proprietary','other') AND length(trim(COALESCE(NEW.resting->>'hrvUnit','')))=0 THEN RAISE EXCEPTION 'functional_assessment_hrv_unit_required'; END IF;
  END IF;
  IF (NEW.resting->>'systolic' IS NULL) <> (NEW.resting->>'diastolic' IS NULL) THEN RAISE EXCEPTION 'functional_assessment_bp_pair_required'; END IF;
  IF NEW.resting->>'systolic' IS NOT NULL AND (NEW.resting->>'diastolic')::numeric >= (NEW.resting->>'systolic')::numeric THEN RAISE EXCEPTION 'functional_assessment_invalid_bp'; END IF;
 END IF;
 NEW.updated_at := now();
 RETURN NEW;
END;
$$;