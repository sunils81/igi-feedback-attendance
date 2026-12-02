-- ============================================================
-- International eLearning, part 2 (2026-12-02, per Sunil): co-admins + content review.
-- Run after migration_intl_el.sql. Safe to re-run.
--   * Co-admins (el_staff): same powers as Admin inside the International eLearning tab. Admin or any
--     co-admin can add or remove one. John Pollard is added below.
--   * Review: a co-admin can watch every section video and see every question with its correct answer,
--     without unlocking anything or recording progress, and sign each lesson off (Confirmed / Needs changes).
-- ============================================================

ALTER TABLE el_staff ADD COLUMN IF NOT EXISTS added_by TEXT;

CREATE TABLE IF NOT EXISTS el_reviews (
  course TEXT PRIMARY KEY REFERENCES el_courses(code),
  status TEXT NOT NULL,                -- 'confirmed' | 'changes'
  note TEXT DEFAULT '',
  reviewed_by TEXT, reviewed_at TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE el_reviews ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON el_reviews TO service_role;

CREATE OR REPLACE FUNCTION el_staff_list() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  RETURN jsonb_build_object('status', 'ok', 'rows', coalesce((SELECT jsonb_agg(jsonb_build_object('name', name, 'added_by', added_by, 'added_at', added_at) ORDER BY name) FROM el_staff), '[]'::jsonb),
    'candidates', coalesce((SELECT jsonb_agg(jsonb_build_object('name', u.name, 'role', u.role) ORDER BY u.name) FROM users_public u
                            WHERE u.is_active AND u.name NOT IN (SELECT name FROM el_staff)), '[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION el_staff_add(p_name TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.auth_sessions := public.app_session();
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  IF NOT EXISTS (SELECT 1 FROM users_public WHERE name = p_name AND is_active) THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_such_user'); END IF;
  INSERT INTO el_staff (name, added_by) VALUES (p_name, s.user_name) ON CONFLICT (name) DO NOTHING;
  RETURN jsonb_build_object('status', 'ok');
END $$;

CREATE OR REPLACE FUNCTION el_staff_remove(p_name TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  DELETE FROM el_staff WHERE name = p_name;
  RETURN jsonb_build_object('status', 'ok');
END $$;

-- Review outline: every lesson, its sections (video ready?), its questions with the correct answer, and the sign-off.
CREATE OR REPLACE FUNCTION el_review_outline() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  RETURN jsonb_build_object('status', 'ok', 'courses', coalesce((
    SELECT jsonb_agg(jsonb_build_object('code', k.code, 'title', k.title, 'sections', k.sections,
      'films', coalesce((SELECT jsonb_agg(jsonb_build_object('sec', f.sec, 'title', f.title, 'duration_s', f.duration_s) ORDER BY f.sec) FROM el_films f WHERE f.course = k.code AND f.lang = 'en'), '[]'::jsonb),
      'questions', coalesce((SELECT jsonb_agg(jsonb_build_object('sec', q.sec, 'qno', q.qno, 'question', q.question, 'options', q.options,
                  'correct', a.correct, 'active', q.active) ORDER BY q.sec, q.qno)
                  FROM el_questions q JOIN el_answer_keys a ON a.question_id = q.id WHERE q.course = k.code AND q.lang = 'en'), '[]'::jsonb),
      'review', (SELECT jsonb_build_object('status', r.status, 'note', r.note, 'by', r.reviewed_by, 'at', r.reviewed_at) FROM el_reviews r WHERE r.course = k.code))
      ORDER BY k.sort) FROM el_courses k WHERE k.active), '[]'::jsonb));
END $$;

CREATE OR REPLACE FUNCTION el_review_set(p_course TEXT, p_status TEXT, p_note TEXT DEFAULT '') RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.auth_sessions := public.app_session();
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  IF p_status NOT IN ('confirmed', 'changes') THEN RETURN jsonb_build_object('status', 'error', 'reason', 'bad_status'); END IF;
  INSERT INTO el_reviews (course, status, note, reviewed_by, reviewed_at) VALUES (p_course, p_status, coalesce(p_note, ''), s.user_name, NOW())
  ON CONFLICT (course) DO UPDATE SET status = EXCLUDED.status, note = EXCLUDED.note, reviewed_by = EXCLUDED.reviewed_by, reviewed_at = NOW();
  RETURN jsonb_build_object('status', 'ok');
END $$;

-- Staff preview of a film: no unlock check, no progress. Called by /api/push/el-film-review with the portal session forwarded.
CREATE OR REPLACE FUNCTION el_film_review(p_course TEXT, p_sec INT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE f el_films; v_bul JSONB;
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  SELECT * INTO f FROM el_films WHERE course = p_course AND sec = p_sec AND lang = 'en';
  IF f.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'No video for this section yet.'); END IF;
  SELECT bullets INTO v_bul FROM el_videos WHERE course = p_course AND sec = p_sec AND lang = 'en';
  RETURN jsonb_build_object('status', 'ok', 'me', 'review', 'bullets', coalesce(v_bul, '[]'::jsonb),
    'film', jsonb_build_object('id', f.id, 'title', f.title, 'variants', f.variants, 'key', f.enc_key));
END $$;
REVOKE ALL ON FUNCTION el_film_review(TEXT, INT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION el_film_review(TEXT, INT) TO service_role;

GRANT EXECUTE ON FUNCTION el_staff_list(), el_staff_add(TEXT), el_staff_remove(TEXT), el_review_outline(), el_review_set(TEXT, TEXT, TEXT) TO anon;


-- "Walk through as a learner": a hidden preview cohort for staff, with a personal link per staff member. Progress made there
-- never mixes with a client's cohort. p_unlock = TRUE opens every section and the quiz of every lesson (to jump anywhere);
-- FALSE resets to a fresh start so the real gate-by-gate flow can be tried.
CREATE OR REPLACE FUNCTION el_preview_link(p_unlock BOOLEAN DEFAULT FALSE) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.auth_sessions := public.app_session(); v_c UUID; v_l el_learners; v_codes TEXT[];
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  SELECT array_agg(code ORDER BY sort) INTO v_codes FROM el_courses WHERE active;
  SELECT id INTO v_c FROM el_cohorts WHERE client = 'IGI staff preview' LIMIT 1;
  IF v_c IS NULL THEN
    INSERT INTO el_cohorts (name, client, market, courses, created_by, note) VALUES ('Staff preview (not a client)', 'IGI staff preview', 'OTHER', v_codes, s.user_name, 'Hidden test cohort for walking through the flow') RETURNING id INTO v_c;
  ELSE UPDATE el_cohorts SET courses = v_codes, status = 'Active', starts_on = NULL, ends_on = NULL WHERE id = v_c; END IF;
  SELECT * INTO v_l FROM el_learners WHERE cohort_id = v_c AND name = s.user_name LIMIT 1;
  IF v_l.id IS NULL THEN INSERT INTO el_learners (cohort_id, name, email) VALUES (v_c, s.user_name, 'staff-preview') RETURNING * INTO v_l; END IF;
  DELETE FROM el_progress WHERE learner_id = v_l.id;
  IF p_unlock THEN
    INSERT INTO el_progress (learner_id, course, unlocked) SELECT v_l.id, k.code, k.sections + 1 FROM el_courses k WHERE k.active;
  END IF;
  RETURN jsonb_build_object('status', 'ok', 'token', v_l.token);
END $$;
GRANT EXECUTE ON FUNCTION el_preview_link(BOOLEAN) TO anon;

-- John Pollard: co-admin
INSERT INTO el_staff (name, added_by) VALUES ('John Pollard', 'Sunil') ON CONFLICT (name) DO NOTHING;
