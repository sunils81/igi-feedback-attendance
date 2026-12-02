-- ============================================================
-- MIGRATION: International eLearning report analysis (2026-12-02, per Sunil)
-- Strength and weakness by topic (lesson x section), first-attempt pass rate and days to finish, for the
-- cohort report and the individual report. Read-only, staff only. Run once, after _5.
-- Topic accuracy comes from the per-question results recorded from _5 onward, so it fills in as people answer.
-- ============================================================
CREATE OR REPLACE FUNCTION el_topics(p_cohort UUID DEFAULT NULL, p_learner UUID DEFAULT NULL) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_topics JSONB; v_first JSONB; v_days JSONB; v_titles JSONB;
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object('course', course, 'sec', sec, 'answers', n, 'correct', ok,
           'pct', round(100.0 * ok / n)) ORDER BY course, sec), '[]'::jsonb) INTO v_topics FROM (
    SELECT q.course, q.sec, count(*) AS n, count(*) FILTER (WHERE (r ->> 'ok')::boolean) AS ok
    FROM el_attempts a
    JOIN el_learners l ON l.id = a.learner_id
    CROSS JOIN LATERAL jsonb_array_elements(a.results) r
    JOIN el_questions q ON q.id = (r ->> 'id')::uuid
    WHERE a.results IS NOT NULL AND q.sec IS NOT NULL
      AND (p_cohort IS NULL OR l.cohort_id = p_cohort) AND (p_learner IS NULL OR l.id = p_learner)
    GROUP BY q.course, q.sec) t;

  -- Of the people who took the quiz, how many passed on their first attempt.
  SELECT coalesce(jsonb_agg(jsonb_build_object('course', course, 'took', took, 'first_pass', fp) ORDER BY course), '[]'::jsonb) INTO v_first FROM (
    SELECT course, count(*) AS took, count(*) FILTER (WHERE passed) AS fp FROM (
      SELECT DISTINCT ON (a.learner_id, a.course) a.course, a.passed
      FROM el_attempts a JOIN el_learners l ON l.id = a.learner_id
      WHERE a.kind = 'quiz' AND a.submitted_at IS NOT NULL AND (p_cohort IS NULL OR l.cohort_id = p_cohort) AND (p_learner IS NULL OR l.id = p_learner)
      ORDER BY a.learner_id, a.course, a.submitted_at) f GROUP BY course) g;

  -- Average days from starting a lesson to passing it.
  SELECT coalesce(jsonb_agg(jsonb_build_object('course', course, 'days', d) ORDER BY course), '[]'::jsonb) INTO v_days FROM (
    SELECT p.course, greatest(round(avg(extract(epoch FROM (p.passed_at - p.started_at)) / 86400.0)::numeric, 1), 0) AS d
    FROM el_progress p JOIN el_learners l ON l.id = p.learner_id
    WHERE p.passed_at IS NOT NULL AND p.started_at IS NOT NULL AND (p_cohort IS NULL OR l.cohort_id = p_cohort) AND (p_learner IS NULL OR l.id = p_learner)
    GROUP BY p.course) z;

  -- Section names (from the films, else the video rows).
  SELECT coalesce(jsonb_agg(jsonb_build_object('course', course, 'sec', sec, 'title', title)), '[]'::jsonb) INTO v_titles FROM (
    SELECT DISTINCT ON (course, sec) course, sec, title FROM (
      SELECT course, sec, title, 1 AS pr FROM el_films WHERE lang = 'en' AND coalesce(title, '') <> ''
      UNION ALL SELECT course, sec, title, 2 FROM el_videos WHERE lang = 'en' AND coalesce(title, '') <> '') u
    ORDER BY course, sec, pr) s;

  RETURN jsonb_build_object('status', 'ok', 'topics', v_topics, 'first', v_first, 'days', v_days, 'titles', v_titles);
END $$;
GRANT EXECUTE ON FUNCTION el_topics(UUID, UUID) TO anon;
