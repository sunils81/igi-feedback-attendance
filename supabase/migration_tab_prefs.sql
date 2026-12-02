-- ============================================================
-- Tab layout per person (2026-12-02, per Sunil): re-arrange and hide tabs in the counsellor and instructor portals.
-- Identity comes from the portal session (app_session()), never from a name the browser sends.
-- Run once in the Supabase SQL editor. Safe to re-run.
-- ============================================================
CREATE TABLE IF NOT EXISTS portal_tab_prefs (
  user_name TEXT NOT NULL,
  portal    TEXT NOT NULL,               -- 'instructor' | 'counselor'
  order_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
  hidden    JSONB NOT NULL DEFAULT '[]'::jsonb,
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_name, portal)
);
ALTER TABLE portal_tab_prefs ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON portal_tab_prefs TO service_role;

CREATE OR REPLACE FUNCTION tp_get(p_portal TEXT) RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.auth_sessions := public.app_session(); r portal_tab_prefs;
BEGIN
  IF s.token IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'session'); END IF;
  SELECT * INTO r FROM portal_tab_prefs WHERE user_name = s.user_name AND portal = p_portal;
  IF r.user_name IS NULL THEN RETURN jsonb_build_object('status', 'ok', 'prefs', NULL); END IF;
  RETURN jsonb_build_object('status', 'ok', 'prefs', jsonb_build_object('order', r.order_ids, 'hidden', r.hidden));
END $$;

CREATE OR REPLACE FUNCTION tp_set(p_portal TEXT, p_order JSONB, p_hidden JSONB) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE s public.auth_sessions := public.app_session();
BEGIN
  IF s.token IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'session'); END IF;
  IF p_portal NOT IN ('instructor', 'counselor') THEN RETURN jsonb_build_object('status', 'error', 'reason', 'bad_portal'); END IF;
  IF jsonb_typeof(p_order) <> 'array' OR jsonb_typeof(p_hidden) <> 'array' THEN RETURN jsonb_build_object('status', 'error', 'reason', 'bad_value'); END IF;
  IF coalesce(p_order, '[]'::jsonb) = '[]'::jsonb AND coalesce(p_hidden, '[]'::jsonb) = '[]'::jsonb THEN
    DELETE FROM portal_tab_prefs WHERE user_name = s.user_name AND portal = p_portal;   -- reset to default
  ELSE
    INSERT INTO portal_tab_prefs (user_name, portal, order_ids, hidden, updated_at) VALUES (s.user_name, p_portal, p_order, p_hidden, NOW())
    ON CONFLICT (user_name, portal) DO UPDATE SET order_ids = EXCLUDED.order_ids, hidden = EXCLUDED.hidden, updated_at = NOW();
  END IF;
  RETURN jsonb_build_object('status', 'ok');
END $$;
GRANT EXECUTE ON FUNCTION tp_get(TEXT), tp_set(TEXT, JSONB, JSONB) TO anon;

-- John Pollard works on International eLearning, so the India-specific Session tab starts hidden for him
-- (he can bring it back from "Customize tabs").
INSERT INTO portal_tab_prefs (user_name, portal, order_ids, hidden) VALUES ('John Pollard', 'instructor', '[]'::jsonb, '["t-session"]'::jsonb)
ON CONFLICT (user_name, portal) DO NOTHING;
