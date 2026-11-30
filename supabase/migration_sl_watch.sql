-- Smart Learning: per-learner watch tracking (2026-11-30, per Sunil).
-- The film player pings sl_watch_ping while a module's film plays: plays, seconds watched, furthest point.
-- A module counts as watched at 90% of its length. Run once in the Supabase SQL editor.
CREATE TABLE IF NOT EXISTS sl_watch (
  id              UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  student_id      TEXT NOT NULL,
  programme       TEXT NOT NULL,
  module_id       TEXT NOT NULL,
  plays           INT DEFAULT 0,
  seconds_watched NUMERIC DEFAULT 0,
  max_pos         NUMERIC DEFAULT 0,
  duration        NUMERIC DEFAULT 0,
  first_played_at TIMESTAMPTZ DEFAULT NOW(),
  last_played_at  TIMESTAMPTZ DEFAULT NOW(),
  completed_at    TIMESTAMPTZ,
  UNIQUE (student_id, programme, module_id)
);
CREATE INDEX IF NOT EXISTS idx_sl_watch_student ON sl_watch(student_id);
ALTER TABLE sl_watch ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sl_watch' AND policyname = 'anon_read_sl_watch') THEN
    EXECUTE 'CREATE POLICY anon_read_sl_watch ON sl_watch FOR SELECT TO anon USING (true)';
  END IF;
END $$;
GRANT SELECT ON public.sl_watch TO anon;
GRANT SELECT ON public.sl_watch TO service_role;

CREATE OR REPLACE FUNCTION sl_watch_ping(p_student TEXT, p_programme TEXT, p_module TEXT,
  p_pos NUMERIC, p_dur NUMERIC, p_secs NUMERIC, p_new BOOLEAN)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_sid TEXT := upper(trim(p_student)); v_secs NUMERIC := GREATEST(0, LEAST(COALESCE(p_secs, 0), 120));
        v_pos NUMERIC := GREATEST(0, COALESCE(p_pos, 0)); v_dur NUMERIC := GREATEST(0, COALESCE(p_dur, 0)); v_max NUMERIC; v_d NUMERIC;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM sl_access a WHERE a.student_id = v_sid AND a.programme = p_programme
                 AND a.status = 'Active' AND a.starts_on <= CURRENT_DATE AND a.ends_on >= CURRENT_DATE) THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'no_access');
  END IF;
  INSERT INTO sl_watch (student_id, programme, module_id, plays, seconds_watched, max_pos, duration)
    VALUES (v_sid, p_programme, p_module, CASE WHEN p_new THEN 1 ELSE 0 END, v_secs, v_pos, v_dur)
  ON CONFLICT (student_id, programme, module_id) DO UPDATE SET
    plays = sl_watch.plays + CASE WHEN p_new THEN 1 ELSE 0 END,
    seconds_watched = sl_watch.seconds_watched + v_secs,
    max_pos = GREATEST(sl_watch.max_pos, v_pos),
    duration = CASE WHEN v_dur > 0 THEN v_dur ELSE sl_watch.duration END,
    last_played_at = NOW();
  SELECT max_pos, duration INTO v_max, v_d FROM sl_watch WHERE student_id = v_sid AND programme = p_programme AND module_id = p_module;
  IF v_d > 0 AND v_max >= 0.9 * v_d THEN
    UPDATE sl_watch SET completed_at = COALESCE(completed_at, NOW()) WHERE student_id = v_sid AND programme = p_programme AND module_id = p_module;
  END IF;
  IF v_d > 0 THEN
    INSERT INTO sl_progress (student_id, programme, module_id, watched_pct, updated_at)
      VALUES (v_sid, p_programme, p_module, LEAST(100, ROUND(100 * v_max / v_d)), NOW())
    ON CONFLICT (student_id, programme, module_id) DO UPDATE SET
      watched_pct = GREATEST(COALESCE(sl_progress.watched_pct, 0), LEAST(100, ROUND(100 * v_max / v_d))), updated_at = NOW();
  END IF;
  RETURN jsonb_build_object('status', 'ok');
END $$;
REVOKE ALL ON FUNCTION sl_watch_ping(TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, BOOLEAN) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sl_watch_ping(TEXT, TEXT, TEXT, NUMERIC, NUMERIC, NUMERIC, BOOLEAN) TO anon;
