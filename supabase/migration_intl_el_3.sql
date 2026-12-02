-- ============================================================
-- MIGRATION: International eLearning sign-in by cohort + email + password  (2026-12-02, per Sunil)
-- One permanent sign-in page (el.html) for every cohort. The learner picks their cohort from a list,
-- types their roster email and, the first time, the cohort's common password (set by John/Admin).
-- They are then asked to create their own password/PIN; from then on that is what they use.
-- John resets a person's own password if forgotten. Personal links (?t=) keep working as a fallback.
-- Passwords are stored hashed (bcrypt via pgcrypto). 5 wrong attempts lock that person for 15 minutes.
-- Run once in the Supabase SQL editor (after migration_intl_el.sql and _2).
-- ============================================================
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;

ALTER TABLE el_cohorts  ADD COLUMN IF NOT EXISTS join_hash TEXT;                       -- hashed common password
ALTER TABLE el_cohorts  ADD COLUMN IF NOT EXISTS listed BOOLEAN NOT NULL DEFAULT TRUE; -- shown in the sign-in dropdown
ALTER TABLE el_learners ADD COLUMN IF NOT EXISTS pw_hash TEXT;                         -- learner's own password/PIN (hashed)
ALTER TABLE el_learners ADD COLUMN IF NOT EXISTS fail_count INT NOT NULL DEFAULT 0;
ALTER TABLE el_learners ADD COLUMN IF NOT EXISTS locked_until TIMESTAMPTZ;
CREATE INDEX IF NOT EXISTS idx_el_learners_email ON el_learners (cohort_id, lower(email));

-- Names for the dropdown. Only open cohorts that are switched on for the list; nothing else is revealed.
CREATE OR REPLACE FUNCTION el_cohorts_public() RETURNS JSONB
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name) ORDER BY c.name), '[]'::jsonb)
  FROM el_cohorts c
  WHERE c.status = 'Active' AND c.listed AND c.join_hash IS NOT NULL
    AND (c.starts_on IS NULL OR c.starts_on <= CURRENT_DATE) AND (c.ends_on IS NULL OR c.ends_on >= CURRENT_DATE);
$$;

-- Sign in. Returns the person's access token, plus must_set = true when they still have to create their own password.
CREATE OR REPLACE FUNCTION el_login(p_cohort UUID, p_email TEXT, p_secret TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE c el_cohorts; l el_learners; v_ok BOOLEAN := FALSE;
BEGIN
  SELECT * INTO c FROM el_cohorts WHERE id = p_cohort AND status = 'Active'
     AND (starts_on IS NULL OR starts_on <= CURRENT_DATE) AND (ends_on IS NULL OR ends_on >= CURRENT_DATE);
  IF NOT FOUND OR coalesce(trim(p_email), '') = '' OR coalesce(p_secret, '') = '' THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'bad_login');
  END IF;
  SELECT * INTO l FROM el_learners WHERE cohort_id = c.id AND lower(email) = lower(trim(p_email)) AND status = 'Active' LIMIT 1;
  IF NOT FOUND THEN RETURN jsonb_build_object('status', 'error', 'reason', 'bad_login'); END IF;
  IF l.locked_until IS NOT NULL AND l.locked_until > NOW() THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'locked');
  END IF;
  IF l.pw_hash IS NULL THEN
    v_ok := c.join_hash IS NOT NULL AND crypt(p_secret, c.join_hash) = c.join_hash;
  ELSE
    v_ok := crypt(p_secret, l.pw_hash) = l.pw_hash;
  END IF;
  IF NOT v_ok THEN
    UPDATE el_learners SET
       locked_until = CASE WHEN fail_count + 1 >= 5 THEN NOW() + interval '15 minutes' ELSE locked_until END,
       fail_count = CASE WHEN fail_count + 1 >= 5 THEN 0 ELSE fail_count + 1 END WHERE id = l.id;
    RETURN jsonb_build_object('status', 'error', 'reason', 'bad_login');
  END IF;
  UPDATE el_learners SET fail_count = 0, locked_until = NULL WHERE id = l.id;
  RETURN jsonb_build_object('status', 'ok', 'token', l.token, 'must_set', l.pw_hash IS NULL);
END $$;

-- First-time only: the learner creates their own password/PIN (at least 6 characters).
CREATE OR REPLACE FUNCTION el_set_password(p_token TEXT, p_new TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
DECLARE l el_learners;
BEGIN
  l := el_lrn(p_token);
  IF l.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'no_access'); END IF;
  IF l.pw_hash IS NOT NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'already_set'); END IF;
  IF length(coalesce(p_new, '')) < 6 THEN RETURN jsonb_build_object('status', 'error', 'reason', 'too_short'); END IF;
  UPDATE el_learners SET pw_hash = crypt(p_new, gen_salt('bf')) WHERE id = l.id;
  RETURN jsonb_build_object('status', 'ok');
END $$;

-- Staff: set/change the cohort's common password (NULL = leave unchanged) and the dropdown switch.
CREATE OR REPLACE FUNCTION el_cohort_access(p_id UUID, p_listed BOOLEAN, p_password TEXT) RETURNS JSONB
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, extensions AS $$
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  IF p_password IS NOT NULL AND length(trim(p_password)) < 6 THEN RETURN jsonb_build_object('status', 'error', 'reason', 'too_short'); END IF;
  UPDATE el_cohorts SET listed = coalesce(p_listed, listed),
         join_hash = CASE WHEN p_password IS NULL THEN join_hash ELSE crypt(trim(p_password), gen_salt('bf')) END
   WHERE id = p_id;
  RETURN jsonb_build_object('status', 'ok');
END $$;

-- Cohort list now also reports 'listed' and whether a common password is set.
CREATE OR REPLACE FUNCTION el_cohorts_list() RETURNS JSONB
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NOT el_staff_ok() THEN RETURN jsonb_build_object('status', 'error', 'reason', 'not_allowed'); END IF;
  RETURN jsonb_build_object('status', 'ok', 'rows', coalesce((
    SELECT jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'client', c.client, 'market', c.market, 'lang', c.lang,
      'courses', c.courses, 'starts_on', c.starts_on, 'ends_on', c.ends_on, 'pass_pct', c.pass_pct, 'status', c.status, 'note', c.note,
      'listed', c.listed, 'has_pw', c.join_hash IS NOT NULL,
      'learners', (SELECT count(*) FROM el_learners l WHERE l.cohort_id = c.id),
      'passed_any', (SELECT count(DISTINCT p.learner_id) FROM el_progress p JOIN el_learners l ON l.id = p.learner_id WHERE l.cohort_id = c.id AND p.grade IS NOT NULL))
      ORDER BY c.created_at DESC) FROM el_cohorts c), '[]'::jsonb));
END $$;

-- One person: adds 'resetpw' (forgot password: they create a new one with the cohort password) and 'unlock'.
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
  ELSIF p_action = 'resetpw' THEN UPDATE el_learners SET pw_hash = NULL, fail_count = 0, locked_until = NULL WHERE id = p_id;
  ELSIF p_action = 'unlock' THEN UPDATE el_learners SET fail_count = 0, locked_until = NULL WHERE id = p_id;
  ELSIF p_action = 'reset' THEN
    DELETE FROM el_progress WHERE learner_id = p_id AND (p_course IS NULL OR course = p_course);
  ELSE RETURN jsonb_build_object('status', 'error', 'reason', 'bad_action'); END IF;
  RETURN jsonb_build_object('status', 'ok');
END $$;
