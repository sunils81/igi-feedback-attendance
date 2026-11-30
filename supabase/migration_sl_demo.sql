-- Smart Learning demo links for prospects (2026-11-30).
-- A counsellor makes a link for a prospect; the prospect opens demo.html?t=<token> (no login) and
-- watches the demo modules only. Links expire (default 7 days). Run once in the Supabase SQL editor.
-- The table has RLS on and NO policies: nothing reads it directly, only the functions below.

CREATE TABLE IF NOT EXISTS public.sl_demo_links (
  token           TEXT PRIMARY KEY,
  prospect_name   TEXT NOT NULL,
  phone           TEXT,
  programme       TEXT NOT NULL DEFAULT 'DG',
  created_by      TEXT NOT NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at      TIMESTAMPTZ NOT NULL,
  opens           INT NOT NULL DEFAULT 0,
  plays           INT NOT NULL DEFAULT 0,
  seconds_watched NUMERIC NOT NULL DEFAULT 0,
  first_opened_at TIMESTAMPTZ,
  last_opened_at  TIMESTAMPTZ
);
ALTER TABLE public.sl_demo_links ENABLE ROW LEVEL SECURITY;
CREATE INDEX IF NOT EXISTS sl_demo_links_by ON public.sl_demo_links (created_by, created_at DESC);

-- Modules a demo link may open. Welcome now; add 'dg-demo-sample' (a short sample lesson) later
-- by publishing a film with that id: it appears on the demo page automatically.
CREATE OR REPLACE FUNCTION sl_demo_modules() RETURNS TEXT[] LANGUAGE sql IMMUTABLE AS $$ SELECT ARRAY['dg-welcome','dg-demo-sample'] $$;

-- Counsellor: make a link. Returns {status, token, expires_at}.
CREATE OR REPLACE FUNCTION sl_demo_create(p_by TEXT, p_name TEXT, p_phone TEXT, p_days INT DEFAULT 7)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE t TEXT; d INT := LEAST(GREATEST(COALESCE(p_days, 7), 1), 30);
BEGIN
  IF length(trim(COALESCE(p_by, ''))) < 2 OR length(trim(COALESCE(p_name, ''))) < 2 THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'Enter the prospect''s name');
  END IF;
  t := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
  INSERT INTO sl_demo_links (token, prospect_name, phone, created_by, expires_at)
  VALUES (t, left(trim(p_name), 80), left(trim(COALESCE(p_phone, '')), 20), left(trim(p_by), 80), now() + make_interval(days => d));
  RETURN jsonb_build_object('status', 'ok', 'token', t, 'expires_at', now() + make_interval(days => d));
END $$;

-- Counsellor: their links, newest first.
CREATE OR REPLACE FUNCTION sl_demo_list(p_by TEXT)
RETURNS JSONB LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  SELECT COALESCE(jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC), '[]'::jsonb) FROM (
    SELECT token, prospect_name, phone, created_at, expires_at, opens, plays, round(seconds_watched / 60.0, 1) AS minutes, last_opened_at
    FROM sl_demo_links WHERE lower(created_by) = lower(trim(p_by)) ORDER BY created_at DESC LIMIT 100) x
$$;

-- Prospect page (service key only): p_module NULL = open the page (counts an open, returns what to show);
-- p_module set = a play (checked against the demo list, logged like every other film play).
CREATE OR REPLACE FUNCTION sl_demo_authorize(p_token TEXT, p_module TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE l public.sl_demo_links; f public.lesson_films; mods JSONB;
BEGIN
  SELECT * INTO l FROM sl_demo_links WHERE token = p_token;
  IF l.token IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'This demo link is not valid.'); END IF;
  IF l.expires_at < now() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'This demo link has expired. Ask your counsellor for a new one.'); END IF;
  IF p_module IS NULL THEN
    UPDATE sl_demo_links SET opens = opens + 1, first_opened_at = COALESCE(first_opened_at, now()), last_opened_at = now() WHERE token = p_token;
    SELECT COALESCE(jsonb_agg(jsonb_build_object('id', id, 'title', title, 'duration_s', duration_s) ORDER BY array_position(sl_demo_modules(), id)), '[]'::jsonb)
      INTO mods FROM lesson_films WHERE id = ANY (sl_demo_modules());
    RETURN jsonb_build_object('status', 'ok', 'name', l.prospect_name, 'by', l.created_by, 'expires_at', l.expires_at, 'modules', mods);
  END IF;
  IF NOT (p_module = ANY (sl_demo_modules())) THEN RETURN jsonb_build_object('status', 'error', 'reason', 'Video not available in the demo'); END IF;
  SELECT * INTO f FROM lesson_films WHERE id = p_module;
  IF f.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'Video not found'); END IF;
  UPDATE sl_demo_links SET plays = plays + 1 WHERE token = p_token;
  INSERT INTO lesson_film_log(film_id, opened_by, purpose) VALUES (f.id, 'demo:' || l.prospect_name, 'play');
  RETURN jsonb_build_object('status', 'ok', 'me', l.prospect_name,
    'film', jsonb_build_object('id', f.id, 'title', f.title, 'variants', f.variants, 'key', f.enc_key));
END $$;
REVOKE ALL ON FUNCTION sl_demo_authorize(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION sl_demo_authorize(TEXT, TEXT) TO service_role;

-- Prospect player: minutes watched (capped per ping, only for a live link).
CREATE OR REPLACE FUNCTION sl_demo_ping(p_token TEXT, p_secs NUMERIC)
RETURNS VOID LANGUAGE sql SECURITY DEFINER SET search_path = public AS $$
  UPDATE sl_demo_links SET seconds_watched = seconds_watched + LEAST(GREATEST(COALESCE(p_secs, 0), 0), 120)
  WHERE token = p_token AND expires_at > now()
$$;

REVOKE ALL ON FUNCTION sl_demo_create(TEXT, TEXT, TEXT, INT) FROM PUBLIC;
REVOKE ALL ON FUNCTION sl_demo_list(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION sl_demo_ping(TEXT, NUMERIC) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION sl_demo_create(TEXT, TEXT, TEXT, INT), sl_demo_list(TEXT), sl_demo_ping(TEXT, NUMERIC) TO anon, authenticated;
