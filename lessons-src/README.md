# Lesson decks (day-wise presentations)

Each syllabus day's lecture rebuilt as an animated HTML deck in the Diamond Masterclass
style, opened from the instructor portal's **📽 Lessons** tab.

## How access works
- **Opens straight away:** days the batch has already covered (recap), the batch's next
  day(s) while it is running, and whatever today's session recorded.
- **Everything else** (a future day, a different order) needs **Request access** with a
  reason. The HOD approves in the admin portal (📽 Lessons tab); Bhavin Patel is the backup
  approver in his Lessons tab. Both sides get a push notification.
- An approval lasts until the end of the chosen day (IST): today, +1, 3 or 7 days.
- Smart Learning courses (DG Integrated, Coloured Stone Integrated, SDA, iRES) are outside
  the lock: every deck of the parent course is open.
- Students never see decks. Files live in the **private** `lesson-decks` bucket and are
  served only through `/api/push/lesson-open`, which re-checks the rule in the database
  (`lesson_authorize_open`) and signs a 5-minute link. Every opening is logged in
  `lesson_access_log`.
- Today's deck is saved on the classroom laptop (Cache Storage `igi-lessons-v1`) as soon as
  the Lessons tab opens, so a Wi-Fi drop doesn't stop the class.

Rules and tables: `supabase/migrations/migration_lesson_decks.sql`.
Portal UI: `assets/lessons.js`. Server: `api/push/handler.js` (`lesson-open`, `lesson-notify`).

## Making or changing a deck
```
lessons-src/
  engine/          head.html + foot.html: the shared look, navigation, quiz, 3D crystals
  decks/<slug>/    deck.json (course, syllabus day, title) + scenes.html
                   media-src/  images taken from the original PowerPoint (not in git)
  dist/            built single-file decks (not in git)
```
1. `python3 lessons-src/build.py <slug>` (or `--all`). Images are resized and inlined, so
   each deck is one self-contained file. Open `dist/<slug>.html` in Chrome to check it;
   add `?all` to the address to show every hidden card at once.
2. Publish: `python3 lessons-src/upload.py <slug> --env <file with SUPABASE_URL and
   SUPABASE_SERVICE_ROLE_KEY>`. It uploads `<slug>-v<N>.html` and creates or bumps the
   `lesson_decks` row, so laptops holding an old copy fetch the new one. The service key
   is not available from `vercel env pull` (it is a secret); take it from the Supabase
   dashboard → Project settings → API, use it once, and delete the file.

Keys inside a deck: → / clicker reveal and advance, ← back, M sections, F full screen,
P laser, Esc / ✕ Exit returns to the portal.

## Published (2026-10-15)
| Course | Day | Deck | Source PowerPoint |
|---|---|---|---|
| Diamond Graduate | 1 | The Evolution of Diamonds (43 slides) | 1 new evolution of diamonds version 1.1.pptx |
| Diamond Graduate | 2 | Morphology of Rough (37 slides) | 05-Rough Morphology new.pptx |
| Diamond Graduate | 4 | Rough Diamond Sorting (24 slides) | 07-Rough Sorting new.pptx |

## Published (2026-10-17)
Sources: `7 Weeks DG` WeTransfer folder, mapped by topic to the 30-day portal syllabus.

| Day | Part | Slug | Deck |
|---|---|---|---|
| 3 | 1 | dg-origin-of-rough | Origin of Rough |
| 3 | 2 | dg-rough-trading | The Rough Diamond Trade |
| 6 | 1 | dg-clarity-inclusions | Clarity I · Inclusions & Blemishes |
| 7 | 1 | dg-clarity-grading | Clarity II · Grades & Plotting |
| 8 | 1 | dg-colour-grading | Colour Grading |
| 11 | 1 | dg-measurements | Measurements & Carat Weight |
| 12 | 1 | dg-proportions | Estimating Proportions |
| 13 | 1 | dg-cut-finish | Cut & Finish Grades |
| 16 | 1 | dg-fancy-shapes | Fancy Shapes (from Fancy Shapes.pdf) |
| 17 | 1 | dg-treatments | Colour & Clarity Treatments |
| 18 | 1 | dg-synthetics-imitations | Lab-Grown Diamonds & Imitations |
| 19 | 1 | dg-pricing | Diamond Pricing |
| 19 | 2 | dg-jewellery-business | Jewelry Business Essentials (full IGI masterclass, bundled from IGI-LGD-Masterclass with `bundle_html.py`) |
| 21 | 1 | dg-assortment | Small Diamond Assortment |
| 23 | 1 | dg-mounted-jewellery | Grading Mounted Jewellery |
| 23 | 2 | dg-settings | Settings in Jewellery |
| 23 | 3 | dg-metal-qa | IGI Metal Quality Assurance |


Full-day (3-week) batches use the same decks: the portal pairs syllabus days (Day N = syllabus 2N-1, 2N).
External HTML courses: `python3 lessons-src/bundle_html.py <course.html> <slug>` packs media/ and fonts/ into one file for the portal.

## January 2027 schedules (applied 2026-10-17)
DG and CSG batches starting on or after 2027-01-01 follow the plans in "7 Weeks & 3 Weeks GG Schedule.xlsx":
Full Day -> "<course> (3 Weeks)" (18 days, Mon-Sat), any other type -> "<course> (7 Weeks)" (35 days, Mon-Fri),
one syllabus day per session. Older batches keep the 30-day syllabus. The rule lives in three places that must
match: `syllabusKeyFor` in assets/shared.js and api/_lib/syllabi.cjs, and `lesson_syllabus_key()` in the database
(supabase/migrations/migration_lesson_syllabus_2027.sql, which also adds the deck rows for both DG plans).
The plan rows point at the same published files; `upload.py` moves every row sharing a file when a deck is republished.

## Colored Stone Graduate decks (published 2026-10-17)
Sources: `wetransfer_a-introdouction-crystallography-pptx` (CSG PowerPoints, extracted to `dist/_extract/csg/`), plus photos from the IGI Coloured Stone Masterclass in `shared-media/` (credited on the slides). Files: `lesson-decks/colored-stone-graduate/<slug>-v1.html`.

| Slug | Deck | 30-day (6 weeks) | 7 Weeks | 3 Weeks |
|---|---|---|---|---|
| csg-intro (v2) | Introduction to Gemology (crystal-system slides moved out) | 1.1 | 1.1 | 1.1 |
| csg-crystallography-1 | Crystallography Part 1 · structure and the seven systems (3D) | 1.2 | 1.2 | 1.2 |
| csg-crystallography-2 | Crystallography Part 2 · symmetry, habit, gallery, bench (3D) | 1.3 | 2.1 | 1.3 |
| csg-properties | Properties of Gemstones | 2.1 | 2.2 | 1.4 |
| csg-refractometer | The Refractometer | 2.2 | 3.1 | 2.1 |
| csg-polariscope | The Polariscope | 2.3 | 3.2 | 2.2 |
| csg-dichroscope | The Dichroscope | 3.1 | 4.1 | 2.3 |
| csg-spectroscope | The Spectroscope | 3.2 | 4.3 | 2.5 |
| csg-luminescence | Luminescence & UV | 4.2 | 4.2 | 2.4 |
| csg-microscope | The Microscope & Inclusions | 4.1, 6.1 | 5.1 | 3.1 |
| csg-corundum | Corundum: Ruby & Sapphire | 7.1 | 7.1 | 5.1 |
| csg-emerald | Emerald | 9.1 | 9.1 | 6.1 |
| csg-synthetics | Synthetic Production Methods | 11.1 | 13.1 | 8.1 |
| csg-treatments | Treatments in Gemstones | 12.1 | 11.1 | 7.1 |
| csg-sr | Singly Refractive Gemstones (Group I) | 14.1 | 16.1 | 9.1 |
| csg-uniaxial-1 | Uniaxial Gemstones 1 (Group II) | 16.1 | 18.1 | 10.1 |
| csg-uniaxial-2 | Uniaxial Gemstones 2 · Quartz | 16.2 | 18.2 | 10.2 |
| csg-biaxial-1 | Biaxial Gemstones 1 (Group III) | 18.1 | 21.1 | 11.1 |
| csg-biaxial-2 | Biaxial Gemstones 2 | 18.2 | 21.2 | 11.2 |
| csg-organics-1 | Organic Gemstones 1 · Pearl | 21.1 | 23.1, 31.1 | 13.1, 16.1 |
| csg-organics-2 | Organic Gemstones 2 | 21.2 | 23.2 | 13.2 |
| csg-pricing | Gemstone Value Factors | 22.1 | 34.1 | 17.1 |

Day.part numbers are portal syllabus days. Media for each deck is copied into `decks/<slug>/media-src/` from the extract (only files the deck uses).

## World gem map (globe-src/)

`python3 globe-src/make_globe.py` injects the interactive gem-origin globe into the CSG decks:
the full map (plus the look-alike, "Which one is the ruby?" and inclusion-fingerprint slides) in
`csg-intro`, and a filtered "Where it's found" slide in Corundum, Emerald, SR, Uniaxial 1–2,
Biaxial 1–2 and Organics 1–2. Edit localities, origin clues and chapter days in
`globe-src/gemdata.json`, then re-run the script and `build.py`. Re-running is safe (sections are
replaced by id). Libraries in `globe-src/libs/`: d3-array, d3-geo, topojson-client (ISC) and
world-atlas countries-50m/110m (ISC; Natural Earth, public domain). The inclusion photos
(`inc-*.jpg`) are copies of course photos placed in `shared-media/`.

## Jewelry Business Essentials day decks (prepared 2026-10-22)
Five half-day decks built by `IGI-LGD-Masterclass/08-jewelry-business-essentials/src/build.py` (Day-1 … Day-5.html) and packed with
`bundle_html.py` as `jbe-day-1` … `jbe-day-5`. The factory visit floats (`batches.visit_day`, 1–5, default 3; see
`supabase/migrations/migration_jbe_visit_day.sql`), so each deck appears on a different syllabus day in each of the five plans.
Each `deck.json` holds the default plan (visit on day 3) as `course`/`day`, and the other four plans in an `"also"` list;
`upload.py` creates or updates a row for every entry, all pointing at the same file.

| Slug | Deck | Visit day 1 | 2 | 3 (default) | 4 | 5 |
|---|---|---|---|---|---|---|
| jbe-day-1 | Foundations & the Product | 2 | 1 | 1 | 1 | 1 |
| jbe-day-2 | Materials & Design | 3 | 3 | 2 | 2 | 2 |
| jbe-day-3 | Factory Visit | 1 | 2 | 3 | 4 | 5 |
| jbe-day-4 | Costing, Pricing, Market & Merchandising | 4 | 4 | 4 | 3 | 3 |
| jbe-day-5 | Building the Business | 5 | 5 | 5 | 5 | 4 |

Publish: `python3 lessons-src/upload.py jbe-day-1 jbe-day-2 jbe-day-3 jbe-day-4 jbe-day-5 --env <file>`.
`dg-jewellery-business` (DG Day 19 part 2) is a separate, shortened 19-slide version (v4 live); it was left unchanged when the merchandising module was added.

## Keeping decks inside the portal (2026-10-22)
- **Portal lock** (`lock.py`): every published file starts with a script that shows "opens only inside the IGI
  School of Gemology portal" and stops the rest of the file from loading, unless it is playing in the portal's
  player (same-origin frame on igi-feedback-attendance.vercel.app or localhost). `upload.py` adds it on every
  publish; `lock_published.py --env <file>` adds it to decks already live (run once on 2026-10-22: 47 files,
  162 rows, each bumped one version). `dist/` copies stay unlocked for local checking. It stops casual
  sharing; it is not DRM.
- **Library copies are not saved on laptops**: no "Save all" in the Library, and reference openings are shown
  without being stored. "Save all" remains in the Lessons tab for the batch being taught (offline in class).
- **Saved decks are cleared when access ends**: after sign-in the instructor portal calls `lesson_keep_decks()`
  (migration_lesson_keep_decks.sql) and deletes every saved deck that is not the current version of a deck of a
  batch the person teaches (active, ended ≤ 21 days ago). The HOD keeps everything.
- Not done yet: a per-person watermark baked into each downloaded file (option 2).

## Retail Technical Training (published 2026-11-02)
`decks/rtt-retail-training` · course "Retail Technical Training" · Library only (HOD grants it per person: Library access → tick "Retail Technical Training (RTT)").
One deck for all RTT clients. ⚙ Settings (S key, or the slide after the title) sets the **track** (Natural / Lab-grown / Both: `data-aud` nat, lab, both, natonly, labonly),
the **focus** (Full 60/40 / Technical / Sales: `data-pitch` tech, sales), the centre and contact on the closing slide, and the client name. Elements inside a slide switch with `data-tk="nat lab both"`.
It uses `window.LESSON` (engine/foot.html) to apply the filter.

**Live phone quiz:** in Settings pick the client's RTT batch (corporate_batches, programme_type RTT) → Start live session. Phones join at `/rtt?c=CODE`
(rtt-join.html, no login). Every quiz slide opens the lobby automatically; → steps through countdown, question, reveal, leaderboard; the "The winners" slide shows the podium.
Results are saved per batch (rtt_live_sessions / players / questions / answers) and download as CSV from Settings. Engagement only, never a certificate criterion.
Rules and functions: `supabase/migrations/migration_rtt_live.sql` (applied). Question banks are in `decks/rtt-retail-training/scenes.html` (`window.DECK.quiz`, ids q0–q8 + n/l/b).
Sources: "RTT Natural.pdf" (images in media-src as rt-*), IGI Diamond Masterclass (mc-*).

## Films (2026-11-16)
The 11 IGI voice+music films stream inside the portal only (🎬 Films tab, and a "▶ Watch the
film" slide in 11 DG/CSG decks, added by `lessons-src/film_slides.py`).
- Encoded on the Mac by `~/Desktop/IGI_Films_HLS/encode.sh`: encrypted HLS (AES-128), 6-second
  pieces at 1080p / 720p / 480p, so a weak connection lowers the quality instead of freezing.
- Pieces live in **Cloudflare R2** (bucket `igi-films`, prefix `films/`), uploaded with
  `r2_upload.py` (keys in `r2.env`, never in git). R2 has no egress charge.
- `lesson_films` holds the playlists and AES keys (server only); `lesson_film_log` logs every
  play / prepare. `/api/push/film-play` checks the session (`lesson_film_authorize`) and signs
  3-hour R2 links (Vercel env R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET).
- Player: `assets/films.js` + `assets/hls.min.js` (1.5.17). "Prepare for class" keeps the 720p
  pieces, still encrypted, in Cache Storage `igi-lessons-films-v1` for 7 days.
- R2 bucket CORS must allow the portal origin (https://igi-feedback-attendance.vercel.app).

## IGI Team Training · Diamonds 101 (2026-11-17)
Two 2-hour internal sessions for new IGI colleagues (marketing and other teams), taken by the HOD:
`igi-team-diamonds-1` (Part 1 · From the Earth to the cutting wheel, 39 scenes, 4 films) and
`igi-team-diamonds-2` (Part 2 · The 4Cs and the IGI report, 34 scenes, 2 films). Course
`IGI Team Training`, day 1 and day 2. Source: `lessons-src/team_training/` (`deck1.py`, `deck2.py`,
shared `common.html` + `common.js.html`); run `python3 lessons-src/team_training/make.py`, then
`build.py`. No photos: every visual is SVG/CSS. Access (`migration_lesson_team_training.sql`): the
HOD sees them in the admin 🏛 Lesson Library; anyone else only if the HOD ticks
"IGI Team Training (internal)" on their Library access. The backup approver does not get them by default.

## IGI Team Training · BD briefing (2026-11-25)
`igi-team-bd-pitch` (course `IGI Team Training`, day 3): a 20-minute, 16-scene briefing the HOD gives Lata's and
Dinesh Kala's Business Development teams so they can pitch Retail Technical & Sales Training (₹2,500 per associate
per day) to retailers and the LGD Business Masterclass (India, online, Dec 9–11 2026, US$1,000) to people entering
lab-grown. Two-buyer split, what RTT covers, proof charts, format and testing, discovery questions, one-breath
pitches, objection flip cards, India LGD charts, a "which one do you pitch?" scenario game, a quick quiz and lead
hand-off to sunil.sharma@igi.org. Same access as Diamonds 101: the HOD sees it in the admin 🏛 Lesson Library;
others only with "IGI Team Training (internal)" ticked on their Library access. Photos from rtt-retail-training.
Publish: `python3 lessons-src/upload.py igi-team-bd-pitch --env <file>`.

## Presenter notes, presenter view and phone remote (2026-11-25)
Ported from The LGD Opportunity (IGI-LGD-Masterclass/09). Opt-in per deck: put `<aside class="notes">…</aside>` inside a
scene (cue tags `<span class="cue">[CLICK]</span>`, `<span class="ifask">If asked: …</span>`). Decks with notes get three
buttons in the bottom bar: **Notes** (N, panel at the bottom), **Presenter view** (V, a second window with the script, next
slide and a clock; share only the deck window on Zoom/Teams), **📱 Phone remote** (R, QR code for `/remote?c=CODE`,
`deck-remote.html`). The remote uses Supabase Realtime broadcast on channel `igi-deck-remote-CODE` (anon key, nothing
stored); it needs internet on both laptop and phone. Code: `engine/foot.html` and `engine/head.html`; decks without notes
are unchanged. First deck with notes: `igi-team-bd-pitch` (notes written by `team_training/bd_notes.py`).

## The LGD Opportunity (2026-11-30)
`lgd-opportunity` (course `The LGD Opportunity`, day 1): John Pollard's US lab-grown business masterclass, 220 slides, bundled
from `IGI-LGD-Masterclass/09-lgd-opportunity-masterclass/LGD-Opportunity-Masterclass.html` (presenter build) with
`bundle_html.py` (15.7 MB, videos dropped, posters kept). Keeps the course's own notes (N, live note edits from `lgd_notes` in
this database), presenter view (V), phone remote (R, served from igi-lgd-opportunity.netlify.app/remote) and quizzes.
Library only: the HOD sees it; anyone else when the HOD ticks "The LGD Opportunity (US)" on their Library access.
Access: `supabase/migrations/migration_lesson_lgd_opportunity.sql` (applied 2026-11-30).
Rebuild after deck edits: run `src/build.py` in the masterclass folder, then `bundle_html.py <that html> lgd-opportunity` and `upload.py lgd-opportunity`.
`bundle_html.py` now puts its Exit hook before the LAST `</body>` (the LGD presenter-view script contains a `</body>` string).
