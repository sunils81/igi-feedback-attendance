-- ============================================================
-- MIGRATION: International eLearning date filter (2026-12-02, per Sunil)
-- Dashboard, cohort report and the topic analysis can be limited to a period, by the date an associate was
-- ENROLLED (default) or by when they were last ACTIVE. Blank dates = everything. Read-only. Run once, after _7.
-- ============================================================
CREATE OR REPLACE FUNCTION el__rng(p_created TIMESTAMPTZ, p_seen TIMESTAMPTZ, p_from DATE, p_to DATE, p_mode TEXT) RETURNS BOOLEAN
LANGUAGE sql STABLE AS $$
  SELECT CASE WHEN p_from IS NULL AND p_to IS NULL THEN TRUE
    WHEN p_mode = 'active' THEN p_seen IS NOT NULL AND (p_from IS NULL OR p_seen::date >= p_from) AND (p_to IS NULL OR p_seen::date <= p_to)
    ELSE (p_from IS NULL OR p_created::date >= p_from) AND (p_to IS NULL OR p_created::date <= p_to) END
$$;
REVOKE EXECUTE ON FUNCTION el__rng(TIMESTAMPTZ, TIMESTAMPTZ, DATE, DATE, TEXT) FROM anon, authenticated, PUBLIC;

DROP FUNCTION IF EXISTS el_dashboard(UUID);
DROP FUNCTION IF EXISTS el_cohort_report(UUID);
DROP FUNCTION IF EXISTS el_topics(UUID, UUID);
DROP FUNCTION IF EXISTS el_assoc_topics(UUID);
DROP FUNCTION IF EXISTS el__hard(UUID);

CREATE OR REPLACE FUNCTION el__hard(p_cohort UUID, p_from DATE DEFAULT NULL, p_to DATE DEFAULT NULL, p_mode TEXT DEFAULT 'enrolled') RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(x ORDER BY (x ->> 'wrong_pct')::numeric DESC, (x ->> 'answers')::int DESC), '[]'::jsonb) FROM (
    SELECT jsonb_build_object('course', q.course, 'kind', q.kind, 'sec', q.sec, 'question', q.question,
             'answers', count(*), 'wrong', count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean),
             'wrong_pct', round(100.0 * count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) / count(*))) AS x
    FROM el_attempts a
    JOIN el_learners l ON l.id = a.learner_id
    CROSS JOIN LATERAL jsonb_array_elements(a.results) r
    JOIN el_questions q ON q.id = (r ->> 'id')::uuid
    WHERE a.results IS NOT NULL AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))
    GROUP BY q.id, q.course, q.kind, q.sec, q.question
    HAVING count(*) >= 3 AND count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) > 0
    ORDER BY 100.0 * count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) / count(*) DESC, count(*) DESC LIMIT 10) t;
$$;

CREATE OR REPLACE FUNCTION el_dashboard(p_cohort UUID DEFAULT NULL, p_from DATE DEFAULT NULL, p_to DATE DEFAULT NULL, p_mode TEXT DEFAULT 'enrolled') RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v JSONB;
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  WITH e AS (   -- one row per learner: status and average best score
    SELECT l.id AS lid, l.cohort_id AS cid, l.name AS lname, l.last_seen,
      CASE WHEN (SELECT count(*) FROM el_progress p WHERE p.learner_id = l.id) = 0 THEN 'not_started'
           WHEN cardinality(c.courses) > 0 AND (SELECT count(*) FROM el_progress p WHERE p.learner_id = l.id AND p.grade IS NOT NULL AND p.course = ANY (c.courses)) >= cardinality(c.courses) THEN 'completed'
           ELSE 'in_progress' END AS st,
      (SELECT avg(100.0 * p.best_score / nullif(p.best_total, 0)) FROM el_progress p WHERE p.learner_id = l.id AND p.best_total IS NOT NULL) AS pct
    FROM el_learners l JOIN el_cohorts c ON c.id = l.cohort_id
    WHERE (p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))
  SELECT jsonb_build_object(
    'tiles', jsonb_build_object(
      'cohorts', (SELECT count(*) FROM el_cohorts c WHERE c.status = 'Active' AND (p_cohort IS NULL OR c.id = p_cohort)),
      'learners', (SELECT count(*) FROM e),
      'started', (SELECT count(*) FROM e WHERE st <> 'not_started'),
      'completed', (SELECT count(*) FROM e WHERE st = 'completed'),
      'avg_pct', (SELECT round(avg(pct)) FROM e WHERE pct IS NOT NULL),
      'active_7d', (SELECT count(*) FROM e WHERE last_seen > NOW() - interval '7 days'),
      'never_opened', (SELECT count(*) FROM e WHERE last_seen IS NULL)),
    'cohorts', coalesce((SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'client', c.client, 'market', c.market, 'status', c.status,
        'learners', (SELECT count(*) FROM e WHERE e.cid = c.id),
        'not_started', (SELECT count(*) FROM e WHERE e.cid = c.id AND e.st = 'not_started'),
        'in_progress', (SELECT count(*) FROM e WHERE e.cid = c.id AND e.st = 'in_progress'),
        'completed', (SELECT count(*) FROM e WHERE e.cid = c.id AND e.st = 'completed'),
        'avg_pct', (SELECT round(avg(pct)) FROM e WHERE e.cid = c.id AND pct IS NOT NULL),
        'last_seen', (SELECT max(last_seen) FROM e WHERE e.cid = c.id)) ORDER BY c.created_at DESC)
      FROM el_cohorts c WHERE p_cohort IS NULL OR c.id = p_cohort), '[]'::jsonb),
    'funnel', coalesce((SELECT jsonb_agg(jsonb_build_object('course', k.code, 'title', k.title, 'sections', k.sections,
        'enrolled', (SELECT count(*) FROM el_learners l JOIN el_cohorts c ON c.id = l.cohort_id WHERE k.code = ANY (c.courses) AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
        'started', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
        'cleared', (SELECT coalesce(jsonb_agg(z.n ORDER BY z.s), '[]'::jsonb) FROM (
            SELECT s, (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.unlocked > s AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))) AS n
            FROM generate_series(1, k.sections) s) z),
        'quiz_tried', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.quiz_attempts > 0 AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
        'passed', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.grade IS NOT NULL AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
        'pass100', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.grade = 'pass100' AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)))
      ) ORDER BY k.sort) FROM el_courses k WHERE k.active), '[]'::jsonb),
    'stale', coalesce((SELECT jsonb_agg(jsonb_build_object('id', s.lid, 'name', s.lname, 'cohort', (SELECT name FROM el_cohorts WHERE id = s.cid), 'last_seen', s.last_seen) ORDER BY s.last_seen NULLS FIRST)
      FROM (SELECT * FROM e WHERE st = 'in_progress' AND (last_seen IS NULL OR last_seen < NOW() - interval '7 days') ORDER BY last_seen NULLS FIRST LIMIT 25) s), '[]'::jsonb)
  ) INTO v;
  RETURN jsonb_build_object('status', 'ok') || v || jsonb_build_object('hard', el__hard(p_cohort, p_from, p_to, p_mode));
END $$;

CREATE OR REPLACE FUNCTION el_cohort_report(p_cohort UUID, p_from DATE DEFAULT NULL, p_to DATE DEFAULT NULL, p_mode TEXT DEFAULT 'enrolled') RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE c el_cohorts; v_learners JSONB; v_courses JSONB;
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  SELECT * INTO c FROM el_cohorts WHERE id = p_cohort;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_found'); END IF;

  SELECT coalesce(jsonb_agg(jsonb_build_object('id', l.id, 'name', l.name, 'email', l.email, 'emp_id', l.emp_id, 'status', l.status, 'last_seen', l.last_seen,
      'progress', coalesce((SELECT jsonb_agg(jsonb_build_object('course', p.course, 'unlocked', p.unlocked, 'attempts', p.quiz_attempts,
          'best_score', p.best_score, 'best_total', p.best_total, 'grade', p.grade, 'passed_at', p.passed_at) ORDER BY p.course)
          FROM el_progress p WHERE p.learner_id = l.id), '[]'::jsonb)) ORDER BY l.name), '[]'::jsonb)
    INTO v_learners FROM el_learners l WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode));

  SELECT coalesce(jsonb_agg(jsonb_build_object('course', k.code, 'title', k.title, 'sections', k.sections,
      'enrolled', (SELECT count(*) FROM el_learners l WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
      'started', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND p.course = k.code),
      'at_quiz', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND p.course = k.code AND p.unlocked > k.sections AND p.grade IS NULL),
      'passed', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND p.course = k.code AND p.grade IS NOT NULL),
      'pass100', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND p.course = k.code AND p.grade = 'pass100'),
      'avg_pct', (SELECT round(avg(100.0 * p.best_score / nullif(p.best_total, 0))) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND p.course = k.code AND p.best_total IS NOT NULL),
      'avg_attempts', (SELECT round(avg(p.quiz_attempts), 1) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND p.course = k.code AND p.quiz_attempts > 0),
      'dist', (SELECT jsonb_build_array(
          count(*) FILTER (WHERE pc < 50), count(*) FILTER (WHERE pc >= 50 AND pc < 70), count(*) FILTER (WHERE pc >= 70 AND pc < 80),
          count(*) FILTER (WHERE pc >= 80 AND pc < 90), count(*) FILTER (WHERE pc >= 90 AND pc < 100), count(*) FILTER (WHERE pc >= 100))
        FROM (SELECT 100.0 * p.best_score / nullif(p.best_total, 0) AS pc FROM el_progress p JOIN el_learners l ON l.id = p.learner_id
              WHERE (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND p.course = k.code AND p.best_total IS NOT NULL) d)
    ) ORDER BY k.sort), '[]'::jsonb) INTO v_courses FROM el_courses k WHERE k.code = ANY (c.courses);

  RETURN jsonb_build_object('status', 'ok', 'generated_at', NOW(),
    'cohort', jsonb_build_object('id', c.id, 'name', c.name, 'client', c.client, 'market', c.market, 'lang', c.lang, 'pass_pct', c.pass_pct,
        'starts_on', c.starts_on, 'ends_on', c.ends_on, 'status', c.status, 'courses', c.courses),
    'courses', v_courses, 'learners', v_learners, 'hard', el__hard(p_cohort, p_from, p_to, p_mode));
END $$;

CREATE OR REPLACE FUNCTION el_topics(p_cohort UUID DEFAULT NULL, p_learner UUID DEFAULT NULL, p_from DATE DEFAULT NULL, p_to DATE DEFAULT NULL, p_mode TEXT DEFAULT 'enrolled') RETURNS JSONB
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
      AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND (p_learner IS NULL OR l.id = p_learner)
    GROUP BY q.course, q.sec) t;

  -- Of the people who took the quiz, how many passed on their first attempt.
  SELECT coalesce(jsonb_agg(jsonb_build_object('course', course, 'took', took, 'first_pass', fp) ORDER BY course), '[]'::jsonb) INTO v_first FROM (
    SELECT course, count(*) AS took, count(*) FILTER (WHERE passed) AS fp FROM (
      SELECT DISTINCT ON (a.learner_id, a.course) a.course, a.passed
      FROM el_attempts a JOIN el_learners l ON l.id = a.learner_id
      WHERE a.kind = 'quiz' AND a.submitted_at IS NOT NULL AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND (p_learner IS NULL OR l.id = p_learner)
      ORDER BY a.learner_id, a.course, a.submitted_at) f GROUP BY course) g;

  -- Average days from starting a lesson to passing it.
  SELECT coalesce(jsonb_agg(jsonb_build_object('course', course, 'days', d) ORDER BY course), '[]'::jsonb) INTO v_days FROM (
    SELECT p.course, greatest(round(avg(extract(epoch FROM (p.passed_at - p.started_at)) / 86400.0)::numeric, 1), 0) AS d
    FROM el_progress p JOIN el_learners l ON l.id = p.learner_id
    WHERE p.passed_at IS NOT NULL AND p.started_at IS NOT NULL AND ((p_cohort IS NULL OR l.cohort_id = p_cohort) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)) AND (p_learner IS NULL OR l.id = p_learner)
    GROUP BY p.course) z;

  -- Section names (from the films, else the video rows).
  SELECT coalesce(jsonb_agg(jsonb_build_object('course', course, 'sec', sec, 'title', title)), '[]'::jsonb) INTO v_titles FROM (
    SELECT DISTINCT ON (course, sec) course, sec, title FROM (
      SELECT course, sec, title, 1 AS pr FROM el_films WHERE lang = 'en' AND coalesce(title, '') <> ''
      UNION ALL SELECT course, sec, title, 2 FROM el_videos WHERE lang = 'en' AND coalesce(title, '') <> '') u
    ORDER BY course, sec, pr) s;

  RETURN jsonb_build_object('status', 'ok', 'topics', v_topics, 'first', v_first, 'days', v_days, 'titles', v_titles);
END $$;

CREATE OR REPLACE FUNCTION el_assoc_topics(p_cohort UUID, p_from DATE DEFAULT NULL, p_to DATE DEFAULT NULL, p_mode TEXT DEFAULT 'enrolled') RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v JSONB;
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  WITH t AS (
    SELECT l.id AS lid, q.course, q.sec, count(*) AS n, count(*) FILTER (WHERE (r ->> 'ok')::boolean) AS ok
    FROM el_attempts a
    JOIN el_learners l ON l.id = a.learner_id
    CROSS JOIN LATERAL jsonb_array_elements(a.results) r
    JOIN el_questions q ON q.id = (r ->> 'id')::uuid
    WHERE a.results IS NOT NULL AND q.sec IS NOT NULL AND (l.cohort_id = p_cohort AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))
    GROUP BY l.id, q.course, q.sec HAVING count(*) >= 2),
  w AS (SELECT DISTINCT ON (lid) lid, course, sec, round(100.0 * ok / n) AS pct FROM t ORDER BY lid, 1.0 * ok / n ASC, n DESC),
  s AS (SELECT DISTINCT ON (lid) lid, course, sec, round(100.0 * ok / n) AS pct FROM t ORDER BY lid, 1.0 * ok / n DESC, n DESC)
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', w.lid,
      'weak', jsonb_build_object('course', w.course, 'sec', w.sec, 'pct', w.pct),
      'strong', jsonb_build_object('course', s.course, 'sec', s.sec, 'pct', s.pct))), '[]'::jsonb)
    INTO v FROM w JOIN s ON s.lid = w.lid;
  RETURN jsonb_build_object('status', 'ok', 'rows', v);
END $$;

GRANT EXECUTE ON FUNCTION el_dashboard(UUID, DATE, DATE, TEXT), el_cohort_report(UUID, DATE, DATE, TEXT), el_topics(UUID, UUID, DATE, DATE, TEXT), el_assoc_topics(UUID, DATE, DATE, TEXT) TO anon;
REVOKE EXECUTE ON FUNCTION el__hard(UUID, DATE, DATE, TEXT) FROM anon, authenticated, PUBLIC;
