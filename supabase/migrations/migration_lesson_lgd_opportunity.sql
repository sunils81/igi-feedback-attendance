-- The LGD Opportunity (2026-11-30, per Sunil): the lab-grown diamond business masterclass for US retail
-- (John Pollard's course, 220 slides) in the Lesson Library, instead of a separate site and password.
--   * One deck, course 'The LGD Opportunity', day 1 part 1 (lessons-src/decks/lgd-opportunity, bundled from
--     IGI-LGD-Masterclass/09-lgd-opportunity-masterclass with bundle_html.py). Presenter version: notes (N),
--     presenter view (V), note editing (saved to lgd_notes in this database), phone remote (R), quizzes.
--   * It matches no batch course, so it never appears in a Lessons tab.
--   * The HOD (and the backup approver) see it in the Library; anyone else only when the HOD ticks
--     "The LGD Opportunity" on their Library access (per person, per period), e.g. John Pollard.
-- Only the two lists change; lesson_in_library(), lesson_ref_library(), lesson_authorize_open() and the
-- grant functions all read them. Bodies below = the live ones (migration_lesson_team_training.sql) + one line.

create or replace function public.lesson_ref_course(p_course text)
returns text language sql immutable as $function$
  select case
    when coalesce(p_course,'') like 'Diamond Graduate%' then 'Diamond Graduate'
    when coalesce(p_course,'') like 'Colored Stone Graduate%' then 'Colored Stone Graduate'
    when coalesce(p_course,'') = 'Jewelry Business Essentials' then 'Jewelry Business Essentials'
    when coalesce(p_course,'') = 'Gem-A Foundation Orientation' then 'Gem-A Foundation Orientation'
    when coalesce(p_course,'') = 'Gem-A Foundation' then 'Gem-A Foundation'
    when coalesce(p_course,'') = 'IGI Orientation' then 'IGI Orientation'
    when coalesce(p_course,'') = 'Retail Technical Training' then 'Retail Technical Training'
    when coalesce(p_course,'') = 'IGI Team Training' then 'IGI Team Training'
    when coalesce(p_course,'') = 'The LGD Opportunity' then 'The LGD Opportunity'
  end
$function$;

create or replace function public.lesson_ref_courses_all()
returns text[] language sql immutable as $function$
  select array['Diamond Graduate','Colored Stone Graduate','Jewelry Business Essentials','Gem-A Foundation Orientation','Gem-A Foundation','Retail Technical Training','IGI Team Training','The LGD Opportunity']
$function$;

-- check
select public.lesson_in_library('The LGD Opportunity') as in_library,
       'The LGD Opportunity' = any(public.lesson_ref_courses_all()) as grantable;
