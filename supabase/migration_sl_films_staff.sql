-- Staff (instructors, academic heads, HOD) can play the Smart Learning episodes from the admin portal.
-- The episodes stay hidden from the Films tab (is_active = false); only dg-* ids bypass that flag.
CREATE OR REPLACE FUNCTION public.lesson_film_authorize(p_film text, p_purpose text default 'play')
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c jsonb; f public.lesson_films;
BEGIN
  c := public.lesson_caller();
  IF c IS NULL THEN RETURN jsonb_build_object('status','error','reason','session'); END IF;
  IF NOT public.lesson_film_allowed(c) THEN RETURN jsonb_build_object('status','error','reason','Films are for instructors'); END IF;
  SELECT * INTO f FROM public.lesson_films WHERE id = p_film AND (is_active OR id LIKE 'dg-%');
  IF f.id IS NULL THEN RETURN jsonb_build_object('status','error','reason','Film not found'); END IF;
  INSERT INTO public.lesson_film_log(film_id, opened_by, purpose)
  VALUES (f.id, c->>'name', CASE WHEN p_purpose IN ('prepare','offline') THEN p_purpose ELSE 'play' END);
  RETURN jsonb_build_object('status','ok','me', c->>'name', 'film', jsonb_build_object('id', f.id, 'title', f.title,
    'variants', f.variants, 'key', f.enc_key));
END $$;
REVOKE ALL ON FUNCTION public.lesson_film_authorize(text, text) FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.lesson_film_authorize(text, text) TO service_role;
