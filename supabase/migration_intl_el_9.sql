-- International eLearning, part 9: Client and Country filters on the dashboard.
CREATE OR REPLACE FUNCTION el__in(p_cohort UUID, p_client TEXT, p_market TEXT, p_cid UUID) RETURNS BOOLEAN
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $f$
  SELECT (p_cohort IS NULL OR p_cid = p_cohort)
     AND (p_client IS NULL OR p_client = '' OR EXISTS (SELECT 1 FROM el_cohorts c WHERE c.id = p_cid AND c.client = p_client))
     AND (p_market IS NULL OR p_market = '' OR EXISTS (SELECT 1 FROM el_cohorts c WHERE c.id = p_cid AND c.market = p_market));
$f$;
DROP FUNCTION IF EXISTS el_dashboard(UUID, DATE, DATE, TEXT);
DROP FUNCTION IF EXISTS el__hard(UUID, DATE, DATE, TEXT);
CREATE OR REPLACE FUNCTION el__hard(p_cohort UUID, p_from DATE DEFAULT NULL, p_to DATE DEFAULT NULL, p_mode TEXT DEFAULT 'enrolled', p_client TEXT DEFAULT NULL, p_market TEXT DEFAULT NULL) RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(x ORDER BY (x ->> 'wrong_pct')::numeric DESC, (x ->> 'answers')::int DESC), '[]'::jsonb) FROM (
    SELECT jsonb_build_object('course', q.course, 'kind', q.kind, 'sec', q.sec, 'question', q.question,
             'answers', count(*), 'wrong', count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean),
             'wrong_pct', round(100.0 * count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) / count(*))) AS x
    FROM el_attempts a
    JOIN el_learners l ON l.id = a.learner_id
    CROSS JOIN LATERAL jsonb_array_elements(a.results) r
    JOIN el_questions q ON q.id = (r ->> 'id')::uuid
    WHERE a.results IS NOT NULL AND (el__in(p_cohort, p_client, p_market, l.cohort_id) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))
    GROUP BY q.id, q.course, q.kind, q.sec, q.question
    HAVING count(*) >= 3 AND count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) > 0
    ORDER BY 100.0 * count(*) FILTER (WHERE NOT (r ->> 'ok')::boolean) / count(*) DESC, count(*) DESC LIMIT 10) t;
$$;

CREATE OR REPLACE FUNCTION el_dashboard(p_cohort UUID DEFAULT NULL, p_from DATE DEFAULT NULL, p_to DATE DEFAULT NULL, p_mode TEXT DEFAULT 'enrolled', p_client TEXT DEFAULT NULL, p_market TEXT DEFAULT NULL) RETURNS JSONB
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
    WHERE el__in(p_cohort, p_client, p_market, l.cohort_id) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))
  SELECT jsonb_build_object(
    'tiles', jsonb_build_object(
      'cohorts', (SELECT count(*) FROM el_cohorts c WHERE c.status = 'Active' AND (el__in(p_cohort, p_client, p_market, c.id))),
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
      FROM el_cohorts c WHERE el__in(p_cohort, p_client, p_market, c.id)), '[]'::jsonb),
    'funnel', coalesce((SELECT jsonb_agg(jsonb_build_object('course', k.code, 'title', k.title, 'sections', k.sections,
        'enrolled', (SELECT count(*) FROM el_learners l JOIN el_cohorts c ON c.id = l.cohort_id WHERE k.code = ANY (c.courses) AND (el__in(p_cohort, p_client, p_market, l.cohort_id) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
        'started', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND (el__in(p_cohort, p_client, p_market, l.cohort_id) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
        'cleared', (SELECT coalesce(jsonb_agg(z.n ORDER BY z.s), '[]'::jsonb) FROM (
            SELECT s, (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.unlocked > s AND (el__in(p_cohort, p_client, p_market, l.cohort_id) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))) AS n
            FROM generate_series(1, k.sections) s) z),
        'quiz_tried', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.quiz_attempts > 0 AND (el__in(p_cohort, p_client, p_market, l.cohort_id) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
        'passed', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.grade IS NOT NULL AND (el__in(p_cohort, p_client, p_market, l.cohort_id) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode))),
        'pass100', (SELECT count(*) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE p.course = k.code AND p.grade = 'pass100' AND (el__in(p_cohort, p_client, p_market, l.cohort_id) AND el__rng(l.created_at, l.last_seen, p_from, p_to, p_mode)))
      ) ORDER BY k.sort) FROM el_courses k WHERE k.active), '[]'::jsonb),
    'stale', coalesce((SELECT jsonb_agg(jsonb_build_object('id', s.lid, 'name', s.lname, 'cohort', (SELECT name FROM el_cohorts WHERE id = s.cid), 'last_seen', s.last_seen) ORDER BY s.last_seen NULLS FIRST)
      FROM (SELECT * FROM e WHERE st = 'in_progress' AND (last_seen IS NULL OR last_seen < NOW() - interval '7 days') ORDER BY last_seen NULLS FIRST LIMIT 25) s), '[]'::jsonb)
  ) INTO v;
  RETURN jsonb_build_object('status', 'ok') || v || jsonb_build_object('hard', el__hard(p_cohort, p_from, p_to, p_mode, p_client, p_market));
END $$;
REVOKE EXECUTE ON FUNCTION el__in(UUID, TEXT, TEXT, UUID) FROM anon, authenticated, PUBLIC;
REVOKE EXECUTE ON FUNCTION el__hard(UUID, DATE, DATE, TEXT, TEXT, TEXT) FROM anon, authenticated, PUBLIC;
GRANT EXECUTE ON FUNCTION el_dashboard(UUID, DATE, DATE, TEXT, TEXT, TEXT) TO anon;
