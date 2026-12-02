-- ============================================================
-- MIGRATION: International eLearning dashboard and reports (2026-12-02, per Sunil)
-- Staff-only functions (Admin or co-admin) that feed the Dashboard, the printable cohort report and the
-- individual report. Also records which questions were answered wrongly (from now on) so the
-- "hard questions" list can fill in as people answer. Read-only, except the two submit functions
-- which now also save the per-question result. Run once in the Supabase SQL editor, after _4.
-- ============================================================
ALTER TABLE el_attempts ADD COLUMN IF NOT EXISTS results JSONB;   -- [{"id": question id, "ok": true|false}]

CREATE OR REPLACE FUNCTION el_gate_submit(p_attempt UUID, p_answers JSONB) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE a el_attempts; g JSONB; v_pass BOOLEAN; v_secs INT;
BEGIN
  SELECT * INTO a FROM el_attempts WHERE id = p_attempt AND kind = 'gate';
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_attempt'); END IF;
  g := el_grade(p_attempt, p_answers);
  IF g ->> 'status' <> 'ok' THEN RETURN g; END IF;
  v_pass := (g ->> 'score')::int = (g ->> 'total')::int;
  UPDATE el_attempts SET submitted_at = NOW(), score = (g ->> 'score')::int, total = (g ->> 'total')::int, passed = v_pass, results = g -> 'results' WHERE id = p_attempt;
  IF v_pass THEN
    SELECT sections INTO v_secs FROM el_courses WHERE code = a.course;
    UPDATE el_progress SET unlocked = least(greatest(unlocked, a.sec + 1), coalesce(v_secs, 5) + 1)
      WHERE learner_id = a.learner_id AND course = a.course;
  END IF;
  RETURN jsonb_build_object('status', 'ok', 'passed', v_pass, 'next_sec', CASE WHEN v_pass THEN a.sec + 1 ELSE a.sec END,
    'results', g -> 'results');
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
  UPDATE el_attempts SET submitted_at = NOW(), score = (g ->> 'score')::int, total = (g ->> 'total')::int, passed = (v_res <> 'fail'), results = g -> 'results' WHERE id = p_attempt;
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

-- The questions answered wrongly most often (needs at least 3 answers). p_cohort NULL = every cohort.
CREATE OR REPLACE FUNCTION el__hard(p_cohort UUID) RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(x ORDER BY (x ->> 'wrong_pct')::numeric DESC, (x ->> 'answers')::int DESC), '[]'::jsonb) FROM (
    SELECT jsonb_build_object('course', q.course, 'kind', q.kind, 'sec', q.sec, 'question', q.question,
             'answers', count(*), 'wrong', count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean),
             'wrong_pct', round(100.0 * count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) / count(*))) AS x
    FROM el_attempts a
    JOIN el_learners l ON l.id = a.learner_id
    CROSS JOIN LATERAL jsonb_array_elements(a.results) r
    JOIN el_questions q ON q.id = (r ->> 'id')::uuid
    WHERE a.results IS NOT NULL AND (p_cohort IS NULL OR l.cohort_id = p_cohort)
    GROUP BY q.id, q.course, q.kind, q.sec, q.question
    HAVING count(*) >= 3 AND count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) > 0
    ORDER BY 100.0 * count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) / count(*) DESC, count(*) DESC LIMIT 10) t;
$$;

-- Dashboard. p_cohort NULL = all cohorts.
CREATE OR REPLACE FUNCTION el_dashboard(p_cohort UUID DEFAULT NULL) RETURNS JSONB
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
    WHERE p_cohort IS NULL OR l.cohort_id = p_cohort)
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
        'enrolled', (SELECT count(*) FROM el_learners l JOIN el_cohorts c ON c.id = l.cohort_id WHERE k.code = ANY (c.courses) AND (p_cohort IS NULL OR l.cohort_id = p_cohort)),
        'started', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND (p_cohort IS NULL OR l.cohort_id = p_cohort)),
        'cleared', (SELECT coalesce(jsonb_agg(z.n ORDER BY z.s), '[]'::jsonb) FROM (
            SELECT s, (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.unlocked > s AND (p_cohort IS NULL OR l.cohort_id = p_cohort)) AS n
            FROM generate_series(1, k.sections) s) z),
        'quiz_tried', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.quiz_attempts > 0 AND (p_cohort IS NULL OR l.cohort_id = p_cohort)),
        'passed', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.grade IS NOT NULL AND (p_cohort IS NULL OR l.cohort_id = p_cohort)),
        'pass100', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.grade = 'pass100' AND (p_cohort IS NULL OR l.cohort_id = p_cohort))
      ) ORDER BY k.sort) FROM el_courses k WHERE k.active), '[]'::jsonb),
    'stale', coalesce((SELECT jsonb_agg(jsonb_build_object('id', s.lid, 'name', s.lname, 'cohort', (SELECT name FROM el_cohorts WHERE id = s.cid), 'last_seen', s.last_seen) ORDER BY s.last_seen NULLS FIRST)
      FROM (SELECT * FROM e WHERE st = 'in_progress' AND (last_seen IS NULL OR last_seen < NOW() - interval '7 days') ORDER BY last_seen NULLS FIRST LIMIT 25) s), '[]'::jsonb)
  ) INTO v;
  RETURN jsonb_build_object('status', 'ok') || v || jsonb_build_object('hard', el__hard(p_cohort));
END $$;

-- Printable cohort report data.
CREATE OR REPLACE FUNCTION el_cohort_report(p_cohort UUID) RETURNS JSONB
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
    INTO v_learners FROM el_learners l WHERE l.cohort_id = p_cohort;

  SELECT coalesce(jsonb_agg(jsonb_build_object('course', k.code, 'title', k.title, 'sections', k.sections,
      'enrolled', (SELECT count(*) FROM el_learners l WHERE l.cohort_id = p_cohort),
      'started', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code),
      'at_quiz', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.unlocked > k.sections AND p.grade IS NULL),
      'passed', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.grade IS NOT NULL),
      'pass100', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.grade = 'pass100'),
      'avg_pct', (SELECT round(avg(100.0 * p.best_score / nullif(p.best_total, 0))) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.best_total IS NOT NULL),
      'avg_attempts', (SELECT round(avg(p.quiz_attempts), 1) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.quiz_attempts > 0),
      'dist', (SELECT jsonb_build_array(
          count(*) FILTER (WHERE pc < 50), count(*) FILTER (WHERE pc >= 50 AND pc < 70), count(*) FILTER (WHERE pc >= 70 AND pc < 80),
          count(*) FILTER (WHERE pc >= 80 AND pc < 90), count(*) FILTER (WHERE pc >= 90 AND pc < 100), count(*) FILTER (WHERE pc >= 100))
        FROM (SELECT 100.0 * p.best_score / nullif(p.best_total, 0) AS pc FROM el_progress p JOIN el_learners l ON l.id = p.learner_id
              WHERE l.cohort_id = p_cohort AND p.course = k.code AND p.best_total IS NOT NULL) d)
    ) ORDER BY k.sort), '[]'::jsonb) INTO v_courses FROM el_courses k WHERE k.code = ANY (c.courses);

  RETURN jsonb_build_object('status', 'ok', 'generated_at', NOW(),
    'cohort', jsonb_build_object('id', c.id, 'name', c.name, 'client', c.client, 'market', c.market, 'lang', c.lang, 'pass_pct', c.pass_pct,
        'starts_on', c.starts_on, 'ends_on', c.ends_on, 'status', c.status, 'courses', c.courses),
    'courses', v_courses, 'learners', v_learners, 'hard', el__hard(p_cohort));
END $$;

-- Individual report data.
CREATE OR REPLACE FUNCTION el_learner_report(p_id UUID) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE l el_learners; c el_cohorts;
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  SELECT * INTO l FROM el_learners WHERE id = p_id;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_found'); END IF;
  SELECT * INTO c FROM el_cohorts WHERE id = l.cohort_id;
  RETURN jsonb_build_object('status', 'ok', 'generated_at', NOW(),
    'person', jsonb_build_object('id', l.id, 'name', l.name, 'email', l.email, 'emp_id', l.emp_id, 'status', l.status, 'added', l.created_at, 'last_seen', l.last_seen),
    'cohort', jsonb_build_object('id', c.id, 'name', c.name, 'client', c.client, 'market', c.market, 'pass_pct', c.pass_pct),
    'courses', coalesce((SELECT jsonb_agg(jsonb_build_object('course', k.code, 'title', k.title, 'sections', k.sections,
        'started', p.started_at, 'unlocked', coalesce(p.unlocked, 0), 'attempts', coalesce(p.quiz_attempts, 0), 'best_score', p.best_score, 'best_total', p.best_total,
        'grade', p.grade, 'passed_at', p.passed_at,
        'cfu', (SELECT coalesce(jsonb_agg(jsonb_build_object('sec', s, 'tries', t.n, 'wrong', t.w, 'cleared', coalesce(p.unlocked, 1) > s) ORDER BY s), '[]'::jsonb)
                FROM generate_series(1, k.sections) s
                LEFT JOIN LATERAL (SELECT count(*) AS n, count(*) FILTER (WHERE a.passed IS NOT TRUE) AS w FROM el_attempts a
                                   WHERE a.learner_id = l.id AND a.course = k.code AND a.kind = 'gate' AND a.sec = s AND a.submitted_at IS NOT NULL) t ON TRUE),
        'quiz', (SELECT coalesce(jsonb_agg(jsonb_build_object('at', a.submitted_at, 'score', a.score, 'total', a.total, 'passed', a.passed) ORDER BY a.submitted_at), '[]'::jsonb)
                 FROM el_attempts a WHERE a.learner_id = l.id AND a.course = k.code AND a.kind = 'quiz' AND a.submitted_at IS NOT NULL)
      ) ORDER BY k.sort)
      FROM el_courses k LEFT JOIN el_progress p ON p.learner_id = l.id AND p.course = k.code WHERE k.code = ANY (c.courses)), '[]'::jsonb));
END $$;

-- Search for a person across every cohort.
CREATE OR REPLACE FUNCTION el_find_person(p_q TEXT) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v_q TEXT := '%' || lower(trim(coalesce(p_q, ''))) || '%';
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  IF length(trim(coalesce(p_q, ''))) < 2 THEN RETURN jsonb_build_object('status', 'ok', 'rows', '[]'::jsonb); END IF;
  RETURN jsonb_build_object('status', 'ok', 'rows', coalesce((SELECT jsonb_agg(x) FROM (
    SELECT jsonb_build_object('id', l.id, 'name', l.name, 'email', l.email, 'emp_id', l.emp_id, 'status', l.status, 'last_seen', l.last_seen,
        'cohort_id', c.id, 'cohort', c.name, 'client', c.client,
        'passed', (SELECT count(*) FROM el_progress p WHERE p.learner_id = l.id AND p.grade IS NOT NULL AND p.course = ANY (c.courses)),
        'lessons', cardinality(c.courses)) AS x
    FROM el_learners l JOIN el_cohorts c ON c.id = l.cohort_id
    WHERE lower(l.name) LIKE v_q OR lower(l.email) LIKE v_q OR lower(l.emp_id) LIKE v_q
    ORDER BY l.name LIMIT 30) t), '[]'::jsonb));
END $$;

GRANT EXECUTE ON FUNCTION el_dashboard(UUID), el_cohort_report(UUID), el_learner_report(UUID), el_find_person(TEXT) TO anon;
REVOKE EXECUTE ON FUNCTION el__hard(UUID) FROM anon, authenticated, PUBLIC;
