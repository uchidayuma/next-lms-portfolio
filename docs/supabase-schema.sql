-- Run these in Supabase SQL editor

-- Courses table
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Videos table
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  file_url text not null,
  provider text,
  provider_id text,
  created_at timestamptz not null default now()
);

-- Updated at trigger
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_courses_updated on public.courses;
create trigger trg_courses_updated
before update on public.courses
for each row execute function public.set_updated_at();

-- Enable RLS
alter table public.courses enable row level security;
alter table public.videos enable row level security;

-- Policies: allow read to anon, writes require service role (which bypasses RLS)
create policy if not exists "courses_read" on public.courses for select using (true);
create policy if not exists "videos_read" on public.videos for select using (true);

-- Storage bucket (create in Dashboard): videos
-- Ensure bucket is public, or create a policy allowing anon read.
