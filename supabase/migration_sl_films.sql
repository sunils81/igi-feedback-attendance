-- Smart Learning video gate (2026-11-29). DG episodes are stored like the IGI films: encrypted HLS in R2,
-- playlists + AES key in lesson_films (is_active = false keeps them out of the instructors' Films tab).
-- /api/push/sl-film-play calls this with the service key, then signs 3-hour R2 links.
-- Lock order (previous module passed) is enforced in the student page; this gate checks active access only.
CREATE OR REPLACE FUNCTION sl_film_authorize(p_student TEXT, p_module TEXT)
RETURNS JSONB LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_sid TEXT := upper(trim(p_student)); f public.lesson_films;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM sl_access a WHERE a.student_id = v_sid AND a.status = 'Active'
                 AND a.starts_on <= CURRENT_DATE AND a.ends_on >= CURRENT_DATE) THEN
    RETURN jsonb_build_object('status', 'error', 'reason', 'Your Smart Learning access is not active.');
  END IF;
  SELECT * INTO f FROM public.lesson_films WHERE id = p_module AND id LIKE 'dg-%';
  IF f.id IS NULL THEN RETURN jsonb_build_object('status', 'error', 'reason', 'Video not found'); END IF;
  INSERT INTO public.lesson_film_log(film_id, opened_by, purpose) VALUES (f.id, 'student:' || v_sid, 'play');
  RETURN jsonb_build_object('status', 'ok', 'me', v_sid,
    'film', jsonb_build_object('id', f.id, 'title', f.title, 'variants', f.variants, 'key', f.enc_key));
END $$;
REVOKE ALL ON FUNCTION sl_film_authorize(TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION sl_film_authorize(TEXT, TEXT) TO service_role;
