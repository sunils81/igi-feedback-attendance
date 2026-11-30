-- Smart Learning REVISION access for regular Diamond Graduate batches (2026-11-30, per Sunil).
-- The HOD or a counsellor switches revision On/Off per batch. On: every student in the batch gets an
-- sl_access row with kind = 'revision' (week 1 opens on the batch start date, week 2 seven days later, and so on;
-- quizzes optional, no weekly tests, no final). Off: those rows become 'Paused'. Run once in the Supabase SQL editor.

ALTER TABLE sl_access ADD COLUMN IF NOT EXISTS kind TEXT NOT NULL DEFAULT 'full';   -- 'full' | 'revision'

CREATE TABLE IF NOT EXISTS sl_batch_revision (
  batch_code  TEXT PRIMARY KEY,
  enabled     BOOLEAN NOT NULL DEFAULT false,
  weeks       INT NOT NULL DEFAULT 6,          -- 6 for batches up to March 2027, 7 from April 2027
  starts_on   DATE,
  ends_on     DATE,
  set_by      TEXT DEFAULT '',
  set_at      TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE sl_batch_revision ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE tablename = 'sl_batch_revision' AND policyname = 'anon_all_sl_batch_revision') THEN
    EXECUTE 'CREATE POLICY anon_all_sl_batch_revision ON sl_batch_revision FOR ALL TO anon USING (true) WITH CHECK (true)';
  END IF;
END $$;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.sl_batch_revision TO anon;
GRANT SELECT ON public.sl_batch_revision TO service_role;
