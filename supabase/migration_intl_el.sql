-- ============================================================
-- MIGRATION: International eLearning (Diamond 101 series) — 2026-12-02, per Sunil
-- A separate product from Smart Learning and from every India table: its own tables (el_*),
-- own learners, own reports. Nothing here reads or writes students, batches, corporate_batches,
-- revenue or any sl_* table. Learners are corporate/overseas associates who sign in with a
-- personal link (token), not a portal password.
--
-- Flow (IGI eLearning Course Architecture and Flow): Section 1 video -> gate question(s) ->
-- Section 2 ... Section 5 video -> gate -> 12-question quiz -> result (below pass: try again;
-- 80%+ : pass; 100% : pass with 100%). A wrong gate answer sends the learner back to that
-- section's video. No waiting time between attempts. No cap on learners per cohort.
--
-- Answers live in el_answer_keys, closed to anon; grading happens inside SECURITY DEFINER
-- functions. Staff functions resolve the caller from the portal session (X-Portal-Session ->
-- app_session()): Admin role, or a name listed in el_staff.
-- Portable on purpose: plain tables + a small set of functions, so it can move to IGI's
-- Cloudflare later (export = COPY of these tables).
-- Run once in the Supabase SQL editor, then run supabase/el_seed_101.sql.
-- ============================================================

CREATE TABLE IF NOT EXISTS el_staff (name TEXT PRIMARY KEY, added_at TIMESTAMPTZ DEFAULT NOW());

CREATE TABLE IF NOT EXISTS el_courses (
  code TEXT PRIMARY KEY,               -- '101' .. '107'
  title TEXT NOT NULL,
  sort INT NOT NULL DEFAULT 0,
  sections INT NOT NULL DEFAULT 5,
  active BOOLEAN DEFAULT TRUE
);

CREATE TABLE IF NOT EXISTS el_videos (   -- one row per course, section and language
  course TEXT NOT NULL REFERENCES el_courses(code),
  sec INT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'en',
  title TEXT DEFAULT '',
  url TEXT NOT NULL DEFAULT '',        -- unused for encrypted films (see el_films); kept for plain mp4 fallbacks
  poster TEXT DEFAULT '',
  minutes NUMERIC,
  bullets JSONB DEFAULT '[]'::jsonb,   -- written bullets shown beside the video
  PRIMARY KEY (course, sec, lang)
);

CREATE TABLE IF NOT EXISTS el_questions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  course TEXT NOT NULL REFERENCES el_courses(code),
  sec INT NOT NULL,                    -- section whose gate asks it (also part of the final pool)
  qno INT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'en',
  question TEXT NOT NULL,
  options JSONB NOT NULL,
  active BOOLEAN DEFAULT TRUE,
  UNIQUE (course, lang, qno)
);
CREATE INDEX IF NOT EXISTS idx_el_q_course ON el_questions(course, lang, sec);

CREATE TABLE IF NOT EXISTS el_answer_keys (
  question_id UUID PRIMARY KEY REFERENCES el_questions(id) ON DELETE CASCADE,
  correct INT NOT NULL
);

CREATE TABLE IF NOT EXISTS el_cohorts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  client TEXT NOT NULL,                -- e.g. Swarovski
  market TEXT NOT NULL,                -- US, BE, CN, HK, AE, ME, OTHER (never India)
  lang TEXT NOT NULL DEFAULT 'en',
  courses TEXT[] NOT NULL,             -- course codes this cohort takes
  starts_on DATE, ends_on DATE,
  pass_pct INT NOT NULL DEFAULT 80,
  status TEXT NOT NULL DEFAULT 'Active',
  note TEXT DEFAULT '',
  created_by TEXT, created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS el_learners (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cohort_id UUID NOT NULL REFERENCES el_cohorts(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE DEFAULT replace(gen_random_uuid()::text, '-', ''),
  name TEXT NOT NULL,
  email TEXT DEFAULT '',
  emp_id TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Active',   -- Active | Paused
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_seen TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS idx_el_learners_cohort ON el_learners(cohort_id, name);
CREATE INDEX IF NOT EXISTS idx_el_learners_email ON el_learners(cohort_id, lower(email));
CREATE INDEX IF NOT EXISTS idx_el_learners_emp ON el_learners(cohort_id, emp_id);

CREATE TABLE IF NOT EXISTS el_progress (
  learner_id UUID NOT NULL REFERENCES el_learners(id) ON DELETE CASCADE,
  course TEXT NOT NULL,
  unlocked INT NOT NULL DEFAULT 1,     -- highest section open; 6 = quiz open
  started_at TIMESTAMPTZ DEFAULT NOW(),
  quiz_attempts INT NOT NULL DEFAULT 0,
  best_score INT, best_total INT,
  grade TEXT,                          -- NULL | 'pass' | 'pass100'
  passed_at TIMESTAMPTZ,
  PRIMARY KEY (learner_id, course)
);

CREATE TABLE IF NOT EXISTS el_attempts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  learner_id UUID NOT NULL REFERENCES el_learners(id) ON DELETE CASCADE,
  course TEXT NOT NULL,
  kind TEXT NOT NULL,                  -- 'gate' | 'quiz'
  sec INT,
  question_ids UUID[] NOT NULL,
  started_at TIMESTAMPTZ DEFAULT NOW(),
  submitted_at TIMESTAMPTZ,
  score INT, total INT, passed BOOLEAN
);
CREATE INDEX IF NOT EXISTS idx_el_att_learner ON el_attempts(learner_id, course, kind);

ALTER TABLE el_staff ENABLE ROW LEVEL SECURITY;      ALTER TABLE el_courses ENABLE ROW LEVEL SECURITY;
ALTER TABLE el_videos ENABLE ROW LEVEL SECURITY;     ALTER TABLE el_questions ENABLE ROW LEVEL SECURITY;
ALTER TABLE el_answer_keys ENABLE ROW LEVEL SECURITY; ALTER TABLE el_cohorts ENABLE ROW LEVEL SECURITY;
ALTER TABLE el_learners ENABLE ROW LEVEL SECURITY;   ALTER TABLE el_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE el_attempts ENABLE ROW LEVEL SECURITY;
-- No anon policies and no anon grants: every read and write goes through the functions below.
GRANT SELECT ON el_staff, el_courses, el_videos, el_questions, el_answer_keys, el_cohorts, el_learners, el_progress, el_attempts TO service_role;

CREATE OR REPLACE FUNCTION el_staff_ok() RETURNS BOOLEAN
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.auth_sessions;
BEGIN
  s := public.app_session();
  IF s.token IS NULL THEN RETURN FALSE; END IF;
  RETURN coalesce(s.role, '') = 'Admin' OR EXISTS (SELECT 1 FROM el_staff WHERE name = s.user_name);
END $$;

-- ---------------------------------------------------------------- learner side (token, anon)
CREATE OR REPLACE FUNCTION el_lrn(p_token TEXT) RETURNS el_learners
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE l el_learners; c el_cohorts;
BEGIN
  SELECT * INTO l FROM el_learners WHERE token = trim(p_token);
  IF NOT FOUND OR l.status <> 'Active' THEN RETURN NULL; END IF;
  SELECT * INTO c FROM el_cohorts WHERE id = l.cohort_id;
  IF NOT FOUND OR c.status <> 'Active' THEN RETURN NULL; END IF;
  IF c.starts_on IS NOT NULL AND c.starts_on > CURRENT_DATE THEN RETURN NULL; END IF;
  IF c.ends_on IS NOT NULL AND c.ends_on < CURRENT_DATE THEN RETURN NULL; END IF;
  RETURN l;
END $$;

CREATE OR REPLACE FUNCTION el_open(p_token TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l el_learners; c el_cohorts; v_courses JSONB;
BEGIN
  l := el_lrn(p_token);
  IF l.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_access'); END IF;
  SELECT * INTO c FROM el_cohorts WHERE id = l.cohort_id;
  UPDATE el_learners SET last_seen = NOW() WHERE id = l.id;
  SELECT jsonb_agg(jsonb_build_object('code', k.code, 'title', k.title, 'sections', k.sections,
           'unlocked', coalesce(p.unlocked, 1), 'quiz_attempts', coalesce(p.quiz_attempts, 0),
           'best_score', p.best_score, 'best_total', p.best_total, 'grade', p.grade,
           'section_titles', (SELECT jsonb_agg(jsonb_build_object('sec', v.sec, 'title', v.title, 'minutes', v.minutes) ORDER BY v.sec)
                              FROM el_videos v WHERE v.course = k.code AND v.lang = c.lang)) ORDER BY k.sort)
    INTO v_courses
    FROM el_courses k LEFT JOIN el_progress p ON p.learner_id = l.id AND p.course = k.code
    WHERE k.code = ANY (c.courses) AND k.active;
  RETURN jsonb_build_object('status', 'ok', 'name', l.name, 'client', c.client, 'cohort', c.name,
    'lang', c.lang, 'pass_pct', c.pass_pct, 'courses', coalesce(v_courses, '[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION el_video(p_token TEXT, p_course TEXT, p_sec INT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l el_learners; c el_cohorts; p el_progress; v el_videos;
BEGIN
  l := el_lrn(p_token);
  IF l.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_access'); END IF;
  SELECT * INTO c FROM el_cohorts WHERE id = l.cohort_id;
  IF NOT (p_course = ANY (c.courses)) THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_in_cohort'); END IF;
  INSERT INTO el_progress (learner_id, course) VALUES (l.id, p_course) ON CONFLICT DO NOTHING;
  SELECT * INTO p FROM el_progress WHERE learner_id = l.id AND course = p_course;
  IF p_sec > p.unlocked THEN RETURN jsonb_build_object('status', 'error', 'reason', 'locked'); END IF;
  SELECT * INTO v FROM el_videos WHERE course = p_course AND sec = p_sec AND lang IN (c.lang, 'en')
    ORDER BY (lang = c.lang) DESC LIMIT 1;
  IF v.url IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'video_not_ready'); END IF;
  RETURN jsonb_build_object('status', 'ok', 'url', v.url, 'poster', v.poster, 'title', v.title, 'bullets', v.bullets);
END $$;

CREATE OR REPLACE FUNCTION el_gate_start(p_token TEXT, p_course TEXT, p_sec INT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l el_learners; c el_cohorts; p el_progress; v_ids UUID[]; v_att UUID; v_qs JSONB; v_n INT;
BEGIN
  l := el_lrn(p_token);
  IF l.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_access'); END IF;
  SELECT * INTO c FROM el_cohorts WHERE id = l.cohort_id;
  INSERT INTO el_progress (learner_id, course) VALUES (l.id, p_course) ON CONFLICT DO NOTHING;
  SELECT * INTO p FROM el_progress WHERE learner_id = l.id AND course = p_course;
  IF p_sec > p.unlocked THEN RETURN jsonb_build_object('status', 'error', 'reason', 'locked'); END IF;
  SELECT array_agg(id ORDER BY qno) INTO v_ids FROM el_questions WHERE course = p_course AND sec = p_sec AND lang = c.lang AND active;
  IF v_ids IS NULL THEN SELECT array_agg(id ORDER BY qno) INTO v_ids FROM el_questions WHERE course = p_course AND sec = p_sec AND lang = 'en' AND active; END IF;
  IF v_ids IS NULL THEN   -- a section with no question passes straight through
    UPDATE el_progress SET unlocked = greatest(unlocked, p_sec + 1) WHERE learner_id = l.id AND course = p_course;
    RETURN jsonb_build_object('status', 'ok', 'auto', TRUE);
  END IF;
  INSERT INTO el_attempts (learner_id, course, kind, sec, question_ids) VALUES (l.id, p_course, 'gate', p_sec, v_ids) RETURNING id INTO v_att;
  SELECT jsonb_agg(jsonb_build_object('id', q.id, 'question', q.question, 'options', q.options) ORDER BY array_position(v_ids, q.id))
    INTO v_qs FROM el_questions q WHERE q.id = ANY (v_ids);
  RETURN jsonb_build_object('status', 'ok', 'attempt_id', v_att, 'questions', v_qs);
END $$;

-- p_answers = {"<question_id>": <option index>}. Gate passes only when every answer is right.
CREATE OR REPLACE FUNCTION el_grade(p_attempt UUID, p_answers JSONB) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a el_attempts; r RECORD; v_score INT := 0; v_total INT; v_res JSONB := '[]'::jsonb; v_ok BOOLEAN;
BEGIN
  SELECT * INTO a FROM el_attempts WHERE id = p_attempt;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_attempt'); END IF;
  IF a.submitted_at IS NOT NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'already_submitted'); END IF;
  v_total := array_length(a.question_ids, 1);
  FOR r IN SELECT q.id, k.correct FROM el_questions q JOIN el_answer_keys k ON k.question_id = q.id
           WHERE q.id = ANY (a.question_ids) ORDER BY array_position(a.question_ids, q.id) LOOP
    v_ok := (p_answers ->> r.id::text) IS NOT NULL AND (p_answers ->> r.id::text)::int = r.correct;
    IF v_ok THEN v_score := v_score + 1; END IF;
    v_res := v_res || jsonb_build_array(jsonb_build_object('id', r.id, 'ok', v_ok));
  END LOOP;
  RETURN jsonb_build_object('status', 'ok', 'score', v_score, 'total', v_total, 'results', v_res);
END $$;

CREATE OR REPLACE FUNCTION el_gate_submit(p_attempt UUID, p_answers JSONB) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a el_attempts; g JSONB; v_pass BOOLEAN; v_secs INT;
BEGIN
  SELECT * INTO a FROM el_attempts WHERE id = p_attempt AND kind = 'gate';
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_attempt'); END IF;
  g := el_grade(p_attempt, p_answers);
  IF g ->> 'status' <> 'ok' THEN RETURN g; END IF;
  v_pass := (g ->> 'score')::int = (g ->> 'total')::int;
  UPDATE el_attempts SET submitted_at = NOW(), score = (g ->> 'score')::int, total = (g ->> 'total')::int, passed = v_pass WHERE id = p_attempt;
  IF v_pass THEN
    SELECT sections INTO v_secs FROM el_courses WHERE code = a.course;
    UPDATE el_progress SET unlocked = least(greatest(unlocked, a.sec + 1), coalesce(v_secs, 5) + 1)
      WHERE learner_id = a.learner_id AND course = a.course;
  END IF;
  RETURN jsonb_build_object('status', 'ok', 'passed', v_pass, 'next_sec', CASE WHEN v_pass THEN a.sec + 1 ELSE a.sec END,
    'results', g -> 'results');
END $$;

CREATE OR REPLACE FUNCTION el_quiz_start(p_token TEXT, p_course TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l el_learners; c el_cohorts; p el_progress; v_secs INT; v_ids UUID[]; v_att UUID; v_qs JSONB; v_lang TEXT;
BEGIN
  l := el_lrn(p_token);
  IF l.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_access'); END IF;
  SELECT * INTO c FROM el_cohorts WHERE id = l.cohort_id;
  SELECT sections INTO v_secs FROM el_courses WHERE code = p_course;
  SELECT * INTO p FROM el_progress WHERE learner_id = l.id AND course = p_course;
  IF NOT FOUND OR p.unlocked <= coalesce(v_secs, 5) THEN RETURN jsonb_build_object('status', 'error', 'reason', 'locked'); END IF;
  v_lang := CASE WHEN EXISTS (SELECT 1 FROM el_questions WHERE course = p_course AND lang = c.lang AND active) THEN c.lang ELSE 'en' END;
  SELECT array_agg(id) INTO v_ids FROM (SELECT id FROM el_questions WHERE course = p_course AND lang = v_lang AND active ORDER BY random() LIMIT 12) t;
  IF v_ids IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'questions_not_ready'); END IF;
  INSERT INTO el_attempts (learner_id, course, kind, question_ids) VALUES (l.id, p_course, 'quiz', v_ids) RETURNING id INTO v_att;
  SELECT jsonb_agg(jsonb_build_object('id', q.id, 'question', q.question, 'options', q.options) ORDER BY array_position(v_ids, q.id))
    INTO v_qs FROM el_questions q WHERE q.id = ANY (v_ids);
  RETURN jsonb_build_object('status', 'ok', 'attempt_id', v_att, 'questions', v_qs, 'pass_pct', c.pass_pct);
END $$;

CREATE OR REPLACE FUNCTION el_quiz_submit(p_attempt UUID, p_answers JSONB) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a el_attempts; g JSONB; c el_cohorts; v_pct INT; v_res TEXT; v_old INT;
BEGIN
  SELECT * INTO a FROM el_attempts WHERE id = p_attempt AND kind = 'quiz';
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_attempt'); END IF;
  g := el_grade(p_attempt, p_answers);
  IF g ->> 'status' <> 'ok' THEN RETURN g; END IF;
  SELECT c2.* INTO c FROM el_cohorts c2 JOIN el_learners l ON l.cohort_id = c2.id WHERE l.id = a.learner_id;
  v_pct := round(100.0 * (g ->> 'score')::int / greatest((g ->> 'total')::int, 1));
  v_res := CASE WHEN v_pct >= 100 THEN 'pass100' WHEN v_pct >= c.pass_pct THEN 'pass' ELSE 'fail' END;
  UPDATE el_attempts SET submitted_at = NOW(), score = (g ->> 'score')::int, total = (g ->> 'total')::int, passed = (v_res <> 'fail') WHERE id = p_attempt;
  SELECT round(100.0 * best_score / greatest(best_total, 1)) INTO v_old FROM el_progress WHERE learner_id = a.learner_id AND course = a.course;
  UPDATE el_progress SET quiz_attempts = quiz_attempts + 1,
      best_score = CASE WHEN v_old IS NULL OR v_pct > v_old THEN (g ->> 'score')::int ELSE best_score END,
      best_total = CASE WHEN v_old IS NULL OR v_pct > v_old THEN (g ->> 'total')::int ELSE best_total END,
      grade = CASE WHEN v_res = 'pass100' THEN 'pass100' WHEN v_res = 'pass' AND coalesce(grade, '') <> 'pass100' THEN 'pass' ELSE grade END,
      passed_at = CASE WHEN v_res <> 'fail' AND passed_at IS NULL THEN NOW() ELSE passed_at END
    WHERE learner_id = a.learner_id AND course = a.course;
  RETURN jsonb_build_object('status', 'ok', 'score', (g ->> 'score')::int, 'total', (g ->> 'total')::int, 'pct', v_pct,
    'result', v_res, 'results', g -> 'results');
END $$;

GRANT EXECUTE ON FUNCTION el_open(TEXT), el_video(TEXT, TEXT, INT), el_gate_start(TEXT, TEXT, INT), el_gate_submit(UUID, JSONB),
  el_quiz_start(TEXT, TEXT), el_quiz_submit(UUID, JSONB) TO anon;
REVOKE EXECUTE ON FUNCTION el_lrn(TEXT), el_grade(UUID, JSONB) FROM anon, authenticated, PUBLIC;


-- ---------------------------------------------------------------- films (encrypted HLS in private R2)
-- Own table, apart from lesson_films (the India Films list never sees these). Pieces live in R2 under
-- el/<film id>/<variant>/<piece>; the page asks /api/push/el-film-play, which calls el_film_authorize()
-- (service_role only) and signs the pieces for 3 hours. film id = 'el-<course>-s<section>'.
CREATE TABLE IF NOT EXISTS el_films (
  id TEXT PRIMARY KEY,
  course TEXT NOT NULL REFERENCES el_courses(code),
  sec INT NOT NULL,
  lang TEXT NOT NULL DEFAULT 'en',
  title TEXT DEFAULT '',
  duration_s INT,
  variants JSONB NOT NULL,
  enc_key TEXT NOT NULL,               -- base64 AES-128 key
  UNIQUE (course, sec, lang)
);
ALTER TABLE el_films ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON el_films TO service_role;

CREATE OR REPLACE FUNCTION el_film_authorize(p_token TEXT, p_course TEXT, p_sec INT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l el_learners; c el_cohorts; p el_progress; f el_films; v_bul JSONB;
BEGIN
  l := el_lrn(p_token);
  IF l.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'This link is not active.'); END IF;
  SELECT * INTO c FROM el_cohorts WHERE id = l.cohort_id;
  IF NOT (p_course = ANY (c.courses)) THEN RETURN jsonb_build_object('status', 'error', 'reason', 'This lesson is not part of your course.'); END IF;
  INSERT INTO el_progress (learner_id, course) VALUES (l.id, p_course) ON CONFLICT DO NOTHING;
  SELECT * INTO p FROM el_progress WHERE learner_id = l.id AND course = p_course;
  IF p_sec > p.unlocked THEN RETURN jsonb_build_object('status', 'error', 'reason', 'This section is not open yet.'); END IF;
  SELECT * INTO f FROM el_films WHERE course = p_course AND sec = p_sec AND lang IN (c.lang, 'en') ORDER BY (lang = c.lang) DESC LIMIT 1;
  IF f.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'This section''s video is not available yet. Please check back soon.'); END IF;
  SELECT bullets INTO v_bul FROM el_videos WHERE course = p_course AND sec = p_sec AND lang = f.lang;
  RETURN jsonb_build_object('status', 'ok', 'me', l.name, 'bullets', coalesce(v_bul, '[]'::jsonb),
    'film', jsonb_build_object('id', f.id, 'title', f.title, 'variants', f.variants, 'key', f.enc_key));
END $$;
REVOKE ALL ON FUNCTION el_film_authorize(TEXT, TEXT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION el_film_authorize(TEXT, TEXT, INT) TO service_role;

-- ---------------------------------------------------------------- staff side (portal session)
CREATE OR REPLACE FUNCTION el_cohort_save(p JSONB) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_id UUID; s public.auth_sessions := public.app_session(); v_courses TEXT[];
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  IF upper(coalesce(p ->> 'market', '')) IN ('IN', 'IND', 'INDIA', '') THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'market_required_non_india');
  END IF;
  SELECT array_agg(x) INTO v_courses FROM jsonb_array_elements_text(p -> 'courses') x;
  IF (p ->> 'id') IS NULL THEN
    INSERT INTO el_cohorts (name, client, market, lang, courses, starts_on, ends_on, pass_pct, note, created_by)
    VALUES (p ->> 'name', p ->> 'client', upper(p ->> 'market'), coalesce(p ->> 'lang', 'en'), v_courses,
            nullif(p ->> 'starts_on', '')::date, nullif(p ->> 'ends_on', '')::date, coalesce((p ->> 'pass_pct')::int, 80),
            coalesce(p ->> 'note', ''), s.user_name) RETURNING id INTO v_id;
  ELSE
    v_id := (p ->> 'id')::uuid;
    UPDATE el_cohorts SET name = p ->> 'name', client = p ->> 'client', market = upper(p ->> 'market'),
      lang = coalesce(p ->> 'lang', lang), courses = v_courses, starts_on = nullif(p ->> 'starts_on', '')::date,
      ends_on = nullif(p ->> 'ends_on', '')::date, pass_pct = coalesce((p ->> 'pass_pct')::int, pass_pct),
      status = coalesce(p ->> 'status', status), note = coalesce(p ->> 'note', note) WHERE id = v_id;
  END IF;
  RETURN jsonb_build_object('status', 'ok', 'id', v_id);
END $$;

CREATE OR REPLACE FUNCTION el_cohorts_list() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  RETURN jsonb_build_object('status', 'ok', 'rows', coalesce((
    SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'client', c.client, 'market', c.market, 'lang', c.lang,
      'courses', c.courses, 'starts_on', c.starts_on, 'ends_on', c.ends_on, 'pass_pct', c.pass_pct, 'status', c.status, 'note', c.note,
      'learners', (SELECT count(*) FROM el_learners l WHERE l.cohort_id = c.id),
      'passed_any', (SELECT count(DISTINCT p.learner_id) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = c.id AND p.grade IS NOT NULL))
      ORDER BY c.created_at DESC) FROM el_cohorts c), '[]'::jsonb));
END $$;

-- Bulk add: p_rows = [{"name","email","emp_id"}, ...]. Any size; the browser sends batches of a few hundred.
-- A row is skipped when the same email or employee id is already in the cohort.
CREATE OR REPLACE FUNCTION el_roster_add(p_cohort UUID, p_rows JSONB) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_added INT; v_total INT;
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  SELECT count(*) INTO v_total FROM jsonb_array_elements(p_rows);
  WITH src AS (
    SELECT DISTINCT ON (coalesce(nullif(lower(trim(r.email)), ''), nullif(trim(r.emp_id), ''), trim(r.name)))
           trim(r.name) AS name, trim(coalesce(r.email, '')) AS email, trim(coalesce(r.emp_id, '')) AS emp_id
    FROM jsonb_to_recordset(p_rows) AS r(name TEXT, email TEXT, emp_id TEXT) WHERE trim(coalesce(r.name, '')) <> ''
  ), ins AS (
    INSERT INTO el_learners (cohort_id, name, email, emp_id)
    SELECT p_cohort, s.name, s.email, s.emp_id FROM src s
    WHERE NOT EXISTS (SELECT 1 FROM el_learners l WHERE l.cohort_id = p_cohort
        AND ((s.email <> '' AND lower(l.email) = lower(s.email)) OR (s.emp_id <> '' AND l.emp_id = s.emp_id)))
    RETURNING 1)
  SELECT count(*) INTO v_added FROM ins;
  RETURN jsonb_build_object('status', 'ok', 'received', v_total, 'added', v_added, 'skipped', v_total - v_added);
END $$;

CREATE OR REPLACE FUNCTION el_learners_page(p_cohort UUID, p_limit INT DEFAULT 50, p_offset INT DEFAULT 0, p_q TEXT DEFAULT '') RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_total INT; v_rows JSONB; v_q TEXT := '%' || lower(trim(coalesce(p_q, ''))) || '%';
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  SELECT count(*) INTO v_total FROM el_learners l WHERE l.cohort_id = p_cohort
    AND (p_q IS NULL OR p_q = '' OR lower(l.name) LIKE v_q OR lower(l.email) LIKE v_q OR lower(l.emp_id) LIKE v_q);
  SELECT coalesce(jsonb_agg(x ORDER BY x ->> 'name'), '[]'::jsonb) INTO v_rows FROM (
    SELECT jsonb_build_object('id', l.id, 'token', l.token, 'name', l.name, 'email', l.email, 'emp_id', l.emp_id,
      'status', l.status, 'last_seen', l.last_seen,
      'progress', coalesce((SELECT jsonb_agg(jsonb_build_object('course', p.course, 'unlocked', p.unlocked, 'attempts', p.quiz_attempts,
          'best_score', p.best_score, 'best_total', p.best_total, 'grade', p.grade) ORDER BY p.course)
          FROM el_progress p WHERE p.learner_id = l.id), '[]'::jsonb)) AS x
    FROM el_learners l WHERE l.cohort_id = p_cohort
      AND (p_q IS NULL OR p_q = '' OR lower(l.name) LIKE v_q OR lower(l.email) LIKE v_q OR lower(l.emp_id) LIKE v_q)
    ORDER BY l.name LIMIT least(greatest(p_limit, 1), 500) OFFSET greatest(p_offset, 0)) t;
  RETURN jsonb_build_object('status', 'ok', 'total', v_total, 'rows', v_rows);
END $$;

-- One person: pause | activate | delete | newtoken | reset (course) | pass-through for a single course.
CREATE OR REPLACE FUNCTION el_learner_set(p_id UUID, p_action TEXT, p_course TEXT DEFAULT NULL) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_tok TEXT;
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  IF p_action = 'pause' THEN UPDATE el_learners SET status = 'Paused' WHERE id = p_id;
  ELSIF p_action = 'activate' THEN UPDATE el_learners SET status = 'Active' WHERE id = p_id;
  ELSIF p_action = 'delete' THEN DELETE FROM el_learners WHERE id = p_id;
  ELSIF p_action = 'newtoken' THEN
    v_tok := replace(gen_random_uuid()::text, '-', '');
    UPDATE el_learners SET token = v_tok WHERE id = p_id;
    RETURN jsonb_build_object('status', 'ok', 'token', v_tok);
  ELSIF p_action = 'reset' THEN
    DELETE FROM el_progress WHERE learner_id = p_id AND (p_course IS NULL OR course = p_course);
  ELSE RETURN jsonb_build_object('status', 'error', 'reason', 'bad_action'); END IF;
  RETURN jsonb_build_object('status', 'ok');
END $$;

CREATE OR REPLACE FUNCTION el_cohort_summary(p_cohort UUID) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_n INT; v_c TEXT[];
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  SELECT courses INTO v_c FROM el_cohorts WHERE id = p_cohort;
  SELECT count(*) INTO v_n FROM el_learners WHERE cohort_id = p_cohort;
  RETURN jsonb_build_object('status', 'ok', 'learners', v_n, 'opened', (SELECT count(*) FROM el_learners WHERE cohort_id = p_cohort AND last_seen IS NOT NULL),
    'courses', coalesce((SELECT jsonb_agg(jsonb_build_object('course', k.code, 'title', k.title,
        'started', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code),
        'at_quiz', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.unlocked > k.sections AND p.grade IS NULL),
        'passed', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.grade IN ('pass', 'pass100')),
        'pass100', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.grade = 'pass100'))
        ORDER BY k.sort) FROM el_courses k WHERE k.code = ANY (v_c)), '[]'::jsonb));
END $$;

GRANT EXECUTE ON FUNCTION el_cohort_save(JSONB), el_cohorts_list(), el_roster_add(UUID, JSONB), el_learners_page(UUID, INT, INT, TEXT),
  el_learner_set(UUID, TEXT, TEXT), el_cohort_summary(UUID), el_staff_ok() TO anon;

INSERT INTO el_courses (code, title, sort, sections) VALUES
  ('101', 'Diamond 4Cs: Carat Weight', 1, 5), ('102', 'Diamond 4Cs: Color', 2, 5), ('103', 'Diamond 4Cs: Clarity', 3, 5),
  ('104', 'Diamond 4Cs: Cut', 4, 5), ('106', 'Lab Grown Diamonds', 6, 5), ('107', 'The Natural Diamond Story', 7, 5)
ON CONFLICT (code) DO NOTHING;
