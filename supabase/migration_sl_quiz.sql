-- ============================================================
-- MIGRATION: Smart Learning quizzes + videos (2026-11-29, per Sunil)
-- Module quiz: 5 questions drawn at random from a pool of 10, 4 right passes.
-- Weekly test (module_id 'week-N'): 20 drawn from ~40, 60% passes, max 3 attempts,
-- at least 24 hours between attempts. Results go to sl_progress (passed_at = gate open).
-- Answers live in sl_answer_keys, which anon cannot read: grading happens inside
-- sl_submit_quiz (SECURITY DEFINER), so a learner cannot read answers in the browser.
-- Run once in the Supabase SQL editor, then run supabase/sl_quiz_seed.sql.
-- ============================================================

CREATE TABLE IF NOT EXISTS sl_questions (
  id         UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  programme  TEXT NOT NULL DEFAULT 'DG',
  module_id  TEXT NOT NULL,                 -- e.g. 'dg-rough-sorting' or 'week-1'
  qno        INT  NOT NULL,
  question   TEXT NOT NULL,
  options    JSONB NOT NULL,                -- ["A text","B text","C text","D text"]
  explain    TEXT DEFAULT '',
  active     BOOLEAN DEFAULT TRUE,
  UNIQUE (programme, module_id, qno)
);
CREATE INDEX IF NOT EXISTS idx_sl_questions_module ON sl_questions(programme, module_id);

CREATE TABLE IF NOT EXISTS sl_answer_keys (
  question_id UUID PRIMARY KEY REFERENCES sl_questions(id) ON DELETE CASCADE,
  correct     INT NOT NULL                  -- index into options, 0-based
);

CREATE TABLE IF NOT EXISTS sl_quiz_attempts (
  id           UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id   TEXT NOT NULL,
  programme    TEXT NOT NULL,
  module_id    TEXT NOT NULL,
  question_ids UUID[] NOT NULL,
  started_at   TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  score        INT,
  total        INT,
  passed       BOOLEAN
);
CREATE INDEX IF NOT EXISTS idx_sl_attempts_student ON sl_quiz_attempts(student_id, programme, module_id);

CREATE TABLE IF NOT EXISTS sl_videos (
  programme  TEXT NOT NULL DEFAULT 'DG',
  module_id  TEXT NOT NULL,
  url        TEXT NOT NULL,                 -- Cloudflare R2 / any HTTPS mp4 or HLS URL
  poster     TEXT DEFAULT '',
  minutes    NUMERIC,
  PRIMARY KEY (programme, module_id)
);

ALTER TABLE sl_questions     ENABLE ROW LEVEL SECURITY;
ALTER TABLE sl_answer_keys   ENABLE ROW LEVEL SECURITY;
ALTER TABLE sl_quiz_attempts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sl_videos        ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sl_videos' AND policyname = 'anon_read_sl_videos') THEN
    EXECUTE 'CREATE POLICY anon_read_sl_videos ON sl_videos FOR SELECT TO anon USING (true)';
  END IF;
END $$;
-- No anon policy on sl_questions, sl_answer_keys, sl_quiz_attempts: only the functions below touch them.
GRANT SELECT ON public.sl_videos TO anon;
GRANT SELECT ON public.sl_questions, public.sl_answer_keys, public.sl_quiz_attempts, public.sl_videos TO service_role;

-- Start a quiz: checks access, enforces weekly-test attempt rules, draws the questions.
CREATE OR REPLACE FUNCTION sl_start_quiz(p_student TEXT, p_programme TEXT, p_module TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_sid TEXT := upper(trim(p_student));
  v_weekly BOOLEAN := p_module LIKE 'week-%';
  v_n INT := CASE WHEN p_module LIKE 'week-%' THEN 20 ELSE 5 END;
  v_ids UUID[];
  v_attempt UUID;
  v_last TIMESTAMPTZ;
  v_count INT;
  v_pass_at TIMESTAMPTZ;
  v_qs JSONB;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM sl_access a WHERE a.student_id = v_sid AND a.programme = p_programme
                 AND a.status = 'Active' AND a.starts_on <= CURRENT_DATE AND a.ends_on >= CURRENT_DATE) THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'no_access');
  END IF;

  IF v_weekly THEN
    SELECT count(*), max(submitted_at) INTO v_count, v_last FROM sl_quiz_attempts
      WHERE student_id = v_sid AND programme = p_programme AND module_id = p_module AND submitted_at IS NOT NULL;
    SELECT passed_at INTO v_pass_at FROM sl_progress WHERE student_id = v_sid AND programme = p_programme AND module_id = p_module;
    IF v_pass_at IS NULL THEN
      IF v_count >= 3 THEN
        RETURN jsonb_build_object('status', 'error', 'reason', 'attempts_used', 'attempts', v_count);
      END IF;
      IF v_last IS NOT NULL AND v_last > NOW() - INTERVAL '24 hours' THEN
        RETURN jsonb_build_object('status', 'error', 'reason', 'wait', 'next_at', v_last + INTERVAL '24 hours', 'attempts', v_count);
      END IF;
    END IF;
  END IF;

  SELECT array_agg(id) INTO v_ids FROM (
    SELECT id FROM sl_questions WHERE programme = p_programme AND module_id = p_module AND active
    ORDER BY random() LIMIT v_n) t;
  IF v_ids IS NULL OR array_length(v_ids, 1) < v_n THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'questions_not_ready');
  END IF;

  INSERT INTO sl_quiz_attempts (student_id, programme, module_id, question_ids)
    VALUES (v_sid, p_programme, p_module, v_ids) RETURNING id INTO v_attempt;

  SELECT jsonb_agg(jsonb_build_object('id', q.id, 'question', q.question, 'options', q.options)
                   ORDER BY array_position(v_ids, q.id)) INTO v_qs FROM sl_questions q WHERE q.id = ANY (v_ids);

  RETURN jsonb_build_object('status', 'ok', 'attempt_id', v_attempt, 'questions', v_qs, 'weekly', v_weekly,
    'pass_rule', CASE WHEN v_weekly THEN '60%' ELSE '4 of 5' END);
END $$;

-- Submit answers: p_answers = {"<question_id>": <option index>, ...}. Grades, records, updates sl_progress.
CREATE OR REPLACE FUNCTION sl_submit_quiz(p_attempt UUID, p_answers JSONB)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  a sl_quiz_attempts%ROWTYPE;
  v_weekly BOOLEAN;
  v_total INT;
  v_score INT := 0;
  v_pass BOOLEAN;
  v_pct INT;
  v_detail JSONB := '[]'::jsonb;
  r RECORD;
BEGIN
  SELECT * INTO a FROM sl_quiz_attempts WHERE id = p_attempt;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_attempt'); END IF;
  IF a.submitted_at IS NOT NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'already_submitted'); END IF;
  v_weekly := a.module_id LIKE 'week-%';
  v_total := array_length(a.question_ids, 1);

  FOR r IN SELECT q.id, q.explain, k.correct FROM sl_questions q JOIN sl_answer_keys k ON k.question_id = q.id
           WHERE q.id = ANY (a.question_ids) ORDER BY array_position(a.question_ids, q.id) LOOP
    IF (p_answers ->> r.id::text) IS NOT NULL AND (p_answers ->> r.id::text)::int = r.correct THEN v_score := v_score + 1; END IF;
    v_detail := v_detail || jsonb_build_array(jsonb_build_object('id', r.id,
      'ok', ((p_answers ->> r.id::text) IS NOT NULL AND (p_answers ->> r.id::text)::int = r.correct),
      'correct', CASE WHEN v_weekly THEN NULL ELSE r.correct END,
      'explain', CASE WHEN v_weekly THEN NULL ELSE r.explain END));
  END LOOP;

  v_pct := round(100.0 * v_score / v_total);
  v_pass := CASE WHEN v_weekly THEN v_pct >= 60 ELSE v_score >= 4 END;

  UPDATE sl_quiz_attempts SET submitted_at = NOW(), score = v_score, total = v_total, passed = v_pass WHERE id = p_attempt;

  INSERT INTO sl_progress (student_id, programme, module_id, quiz_best, quiz_attempts, passed_at, updated_at)
    VALUES (a.student_id, a.programme, a.module_id, CASE WHEN v_weekly THEN v_pct ELSE v_score END, 1,
            CASE WHEN v_pass THEN NOW() END, NOW())
  ON CONFLICT (student_id, programme, module_id) DO UPDATE SET
    quiz_best = GREATEST(COALESCE(sl_progress.quiz_best, 0), EXCLUDED.quiz_best),
    quiz_attempts = COALESCE(sl_progress.quiz_attempts, 0) + 1,
    passed_at = COALESCE(sl_progress.passed_at, EXCLUDED.passed_at),
    updated_at = NOW();

  RETURN jsonb_build_object('status', 'ok', 'score', v_score, 'total', v_total, 'percent', v_pct, 'passed', v_pass,
    'weekly', v_weekly, 'detail', CASE WHEN v_weekly THEN NULL ELSE v_detail END);
END $$;

REVOKE ALL ON FUNCTION sl_start_quiz(TEXT, TEXT, TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION sl_submit_quiz(UUID, JSONB) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sl_start_quiz(TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION sl_submit_quiz(UUID, JSONB) TO anon;

-- Modules with no quiz (e.g. Welcome): learner taps "Mark as watched". Refuses if the module has questions.
CREATE OR REPLACE FUNCTION sl_mark_watched(p_student TEXT, p_programme TEXT, p_module TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_sid TEXT := upper(trim(p_student));
BEGIN
  IF NOT EXISTS (SELECT 1 FROM sl_access a WHERE a.student_id = v_sid AND a.programme = p_programme
                 AND a.status = 'Active' AND a.starts_on <= CURRENT_DATE AND a.ends_on >= CURRENT_DATE) THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'no_access');
  END IF;
  IF p_module LIKE 'week-%' OR EXISTS (SELECT 1 FROM sl_questions WHERE programme = p_programme AND module_id = p_module AND active) THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'quiz_required');
  END IF;
  INSERT INTO sl_progress (student_id, programme, module_id, watched_pct, passed_at, updated_at)
    VALUES (v_sid, p_programme, p_module, 100, NOW(), NOW())
  ON CONFLICT (student_id, programme, module_id) DO UPDATE SET watched_pct = 100,
    passed_at = COALESCE(sl_progress.passed_at, NOW()), updated_at = NOW();
  RETURN jsonb_build_object('status', 'ok');
END $$;
REVOKE ALL ON FUNCTION sl_mark_watched(TEXT, TEXT, TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sl_mark_watched(TEXT, TEXT, TEXT) TO anon;
