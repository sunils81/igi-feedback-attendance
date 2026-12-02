-- ============================================================
-- MIGRATION: International eLearning, each associate's strongest and weakest topic (2026-12-02, per Sunil)
-- Feeds the associate scorecard in the cohort report. Read-only, staff only. Run once, after _6.
-- A topic counts once the associate has answered at least 2 questions in it.
-- ============================================================
CREATE OR REPLACE FUNCTION el_assoc_topics(p_cohort UUID) RETURNS JSONB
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
    WHERE a.results IS NOT NULL AND q.sec IS NOT NULL AND l.cohort_id = p_cohort
    GROUP BY l.id, q.course, q.sec HAVING count(*) >= 2),
  w AS (SELECT DISTINCT ON (lid) lid, course, sec, round(100.0 * ok / n) AS pct FROM t ORDER BY lid, 1.0 * ok / n ASC, n DESC),
  s AS (SELECT DISTINCT ON (lid) lid, course, sec, round(100.0 * ok / n) AS pct FROM t ORDER BY lid, 1.0 * ok / n DESC, n DESC)
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', w.lid,
      'weak', jsonb_build_object('course', w.course, 'sec', w.sec, 'pct', w.pct),
      'strong', jsonb_build_object('course', s.course, 'sec', s.sec, 'pct', s.pct))), '[]'::jsonb)
    INTO v FROM w JOIN s ON s.lid = w.lid;
  RETURN jsonb_build_object('status', 'ok', 'rows', v);
END $$;
GRANT EXECUTE ON FUNCTION el_assoc_topics(UUID) TO anon;
