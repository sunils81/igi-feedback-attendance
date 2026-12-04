-- Instructor Scheduler (admin tab, assets/scheduler.js). Applied 2026-12-04 via MCP.
-- Seed: 12 instructors + 2,705 day-slot entries imported from Instructor_Schedule_1.xlsx
-- (Amit, Arjun and Piyush columns were not imported; history for the listed instructors only).
create table if not exists public.sched_instructors (
  name text primary key, full_name text, home_centre text,
  sort_order int not null default 100, is_active boolean not null default true,
  created_at timestamptz not null default now());
create table if not exists public.sched_entries (
  id bigint generated always as identity primary key,
  instructor text not null references public.sched_instructors(name) on update cascade,
  day date not null, slot text not null check (slot in ('AM','PM','FULL')),
  label text not null,
  kind text not null default 'Class' check (kind in ('Class','Leave','Event','Training','Travel','Other')),
  note text, source text not null default 'manual', created_by text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists sched_entries_day_idx on public.sched_entries(day);
create index if not exists sched_entries_instr_day_idx on public.sched_entries(instructor, day);
alter table public.sched_instructors enable row level security;
alter table public.sched_entries enable row level security;
revoke all on public.sched_instructors, public.sched_entries from anon, authenticated;
grant select, insert, update, delete on public.sched_instructors, public.sched_entries to anon, authenticated;
create policy sched_instr_read on public.sched_instructors for select to anon, authenticated using (public.app_is_staff());
create policy sched_instr_write on public.sched_instructors for all to anon, authenticated
  using (public.app_role() in ('Admin','AcademicHead')) with check (public.app_role() in ('Admin','AcademicHead'));
create policy sched_entries_read on public.sched_entries for select to anon, authenticated using (public.app_is_staff());
create policy sched_entries_write on public.sched_entries for all to anon, authenticated
  using (public.app_role() in ('Admin','AcademicHead')) with check (public.app_role() in ('Admin','AcademicHead'));
