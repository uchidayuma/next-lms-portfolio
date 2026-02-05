-- Unified schema initialization for Supabase project

create extension if not exists pgcrypto;

-- Enum for application roles
do $$
begin
  if not exists (select 1 from pg_type where typname = 'user_role') then
    create type public.user_role as enum ('user', 'admin');
  end if;
end
$$;

-- Utility trigger to maintain updated_at columns
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

-- Application-facing users table linked to auth.users
create table if not exists public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  email text unique,
  display_name text,
  avatar_path text,
  role public.user_role not null default 'user',
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_users_updated on public.users;
create trigger trg_users_updated
before update on public.users
for each row execute function public.set_updated_at();

alter table public.users enable row level security;

drop policy if exists users_select_self on public.users;
create policy users_select_self
  on public.users
  for select
  using (auth.uid() = id);

drop policy if exists users_update_self on public.users;
create policy users_update_self
  on public.users
  for update
  using (auth.uid() = id);

drop policy if exists users_insert_self on public.users;
create policy users_insert_self
  on public.users
  for insert
  with check (auth.uid() = id);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- Courses catalog
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  title text not null,
  description text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_courses_updated on public.courses;
create trigger trg_courses_updated
before update on public.courses
for each row execute function public.set_updated_at();

alter table public.courses enable row level security;

drop policy if exists courses_read on public.courses;
create policy courses_read
  on public.courses
  for select
  using (true);

drop policy if exists courses_insert_admin on public.courses;
create policy courses_insert_admin on public.courses for insert with check (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));
drop policy if exists courses_update_admin on public.courses;
create policy courses_update_admin on public.courses for update using (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));
drop policy if exists courses_delete_admin on public.courses;
create policy courses_delete_admin on public.courses for delete using (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));

-- Videos that belong to courses
create table if not exists public.videos (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  file_url text not null,
  provider text,
  provider_id text,
  is_free boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.videos enable row level security;

drop policy if exists videos_read on public.videos;
create policy videos_read
  on public.videos
  for select
  using (true);

drop policy if exists videos_insert_admin on public.videos;
create policy videos_insert_admin
  on public.videos
  for insert
  with check (
    exists (
      select 1
      from public.users
      where users.id = auth.uid() and users.role = 'admin'
    )
  );

drop policy if exists videos_update_admin on public.videos;
create policy videos_update_admin
  on public.videos
  for update
  using (
    exists (
      select 1
      from public.users
      where users.id = auth.uid() and users.role = 'admin'
    )
  );

drop policy if exists videos_delete_admin on public.videos;
create policy videos_delete_admin
  on public.videos
  for delete
  using (
    exists (
      select 1
      from public.users
      where users.id = auth.uid() and users.role = 'admin'
    )
  );


-- Learning content hierarchy
create table if not exists public.chapters (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  title text not null,
  description text,
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  unique (course_id, order_index)
);

create table if not exists public.lessons (
  id uuid primary key default gen_random_uuid(),
  chapter_id uuid not null references public.chapters(id) on delete cascade,
  title text not null,
  description text,
  content_type text not null default 'video',
  content_url text,
  duration integer,
  order_index integer not null default 0,
  is_free boolean not null default false,
  video_id uuid references public.videos(id) on delete set null,
  created_at timestamptz not null default timezone('utc', now()),
  unique (chapter_id, order_index)
);

create unique index if not exists lessons_video_id_idx
  on public.lessons(video_id) where video_id is not null;

create table if not exists public.learning_objectives (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  title text not null,
  description text,
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  unique (lesson_id, order_index)
);

create table if not exists public.objective_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  objective_id uuid not null references public.learning_objectives(id) on delete cascade,
  completed boolean not null default false,
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, objective_id)
);

create index if not exists objective_progress_objective_idx
  on public.objective_progress(objective_id);

alter table public.chapters enable row level security;
alter table public.lessons enable row level security;
alter table public.learning_objectives enable row level security;
alter table public.objective_progress enable row level security;

drop policy if exists chapters_select_all on public.chapters;
create policy chapters_select_all
  on public.chapters
  for select
  using (true);

drop policy if exists chapters_insert_admin on public.chapters;
create policy chapters_insert_admin on public.chapters for insert with check (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));
drop policy if exists chapters_update_admin on public.chapters;
create policy chapters_update_admin on public.chapters for update using (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));
drop policy if exists chapters_delete_admin on public.chapters;
create policy chapters_delete_admin on public.chapters for delete using (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));

drop policy if exists lessons_select_all on public.lessons;
create policy lessons_select_all
  on public.lessons
  for select
  using (true);

drop policy if exists objectives_select_all on public.learning_objectives;
create policy objectives_select_all
  on public.learning_objectives
  for select
  using (true);

drop policy if exists objectives_insert_admin on public.learning_objectives;
create policy objectives_insert_admin on public.learning_objectives for insert with check (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));
drop policy if exists objectives_update_admin on public.learning_objectives;
create policy objectives_update_admin on public.learning_objectives for update using (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));
drop policy if exists objectives_delete_admin on public.learning_objectives;
create policy objectives_delete_admin on public.learning_objectives for delete using (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));

drop policy if exists objective_progress_select_self on public.objective_progress;
create policy objective_progress_select_self
  on public.objective_progress
  for select
  using (auth.uid() = user_id);

drop policy if exists objective_progress_upsert_self on public.objective_progress;
create policy objective_progress_upsert_self
  on public.objective_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists objective_progress_update_self on public.objective_progress;
create policy objective_progress_update_self
  on public.objective_progress
  for update
  using (auth.uid() = user_id);

-- Per-lesson learning progress
create table if not exists public.learning_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  status text not null default 'in_progress' check (status in ('not_started', 'in_progress', 'completed')),
  last_position double precision not null default 0 check (last_position >= 0),
  completed_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, lesson_id)
);

create index if not exists learning_progress_lesson_idx
  on public.learning_progress (lesson_id);

create index if not exists learning_progress_status_idx
  on public.learning_progress (status);

alter table public.learning_progress enable row level security;

drop policy if exists learning_progress_select_self on public.learning_progress;
create policy learning_progress_select_self
  on public.learning_progress
  for select
  using (auth.uid() = user_id);

drop policy if exists learning_progress_insert_self on public.learning_progress;
create policy learning_progress_insert_self
  on public.learning_progress
  for insert
  with check (auth.uid() = user_id);

drop policy if exists learning_progress_update_self on public.learning_progress;
create policy learning_progress_update_self
  on public.learning_progress
  for update
  using (auth.uid() = user_id);

create or replace function public.touch_learning_progress_updated_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  new.updated_at = timezone('utc', now());
  return new;
end;
$$;

drop trigger if exists set_learning_progress_updated_at on public.learning_progress;
create trigger set_learning_progress_updated_at
before update on public.learning_progress
for each row execute function public.touch_learning_progress_updated_at();

drop policy if exists lessons_insert_admin on public.lessons;
create policy lessons_insert_admin
  on public.lessons
  for insert
  with check (
    exists (
      select 1
      from public.users
      where users.id = auth.uid() and users.role = 'admin'
    )
  );

drop policy if exists lessons_delete_admin on public.lessons;
create policy lessons_delete_admin
  on public.lessons
  for delete
  using (
    exists (
      select 1
      from public.users
      where users.id = auth.uid() and users.role = 'admin'
    )
  );

drop policy if exists lessons_update_admin on public.lessons;
create policy lessons_update_admin
  on public.lessons
  for update
  using (
    exists (
      select 1
      from public.users
      where users.id = auth.uid() and users.role = 'admin'
    )
  )
  with check (
    exists (
      select 1
      from public.users
      where users.id = auth.uid() and users.role = 'admin'
    )
  );

-- Public storage bucket for user avatars
insert into storage.buckets (id, name, public)
values ('avatars', 'avatars', true)
on conflict (id) do nothing;

-- Storage access policies for avatars bucket
do $$
begin
  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'Avatars public read'
  ) then
    create policy "Avatars public read"
      on storage.objects
      for select
      using (bucket_id = 'avatars');
  end if;

  if not exists (
    select 1
    from pg_policies
    where schemaname = 'storage' and tablename = 'objects' and policyname = 'Avatars manage own files'
  ) then
    create policy "Avatars manage own files"
      on storage.objects
      for all
      using (
        bucket_id = 'avatars'
        and owner = auth.uid()
        and split_part(name, '/', 1) = auth.uid()::text
      )
      with check (
        bucket_id = 'avatars'
        and owner = auth.uid()
        and split_part(name, '/', 1) = auth.uid()::text
      );
  end if;
end
$$;

-- Enrollment links between users and courses
create table if not exists public.enrollments (
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  status text not null default 'active',
  created_at timestamptz not null default timezone('utc', now()),
  primary key (user_id, course_id)
);

alter table public.enrollments enable row level security;

drop policy if exists enrollments_select_self on public.enrollments;
create policy enrollments_select_self
  on public.enrollments
  for select
  using (auth.uid() = user_id);

-- Payments and receipts
create table if not exists public.purchases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  provider text not null,
  provider_ref text,
  amount_cents integer,
  currency text,
  status text not null default 'succeeded',
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.purchases enable row level security;

drop policy if exists purchases_select_self on public.purchases;
create policy purchases_select_self
  on public.purchases
  for select
  using (auth.uid() = user_id);

-- Community discussions
create table if not exists public.community_topics (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  course_id uuid references public.courses(id),
  created_by uuid references public.users(id),
  pinned boolean not null default false,
  locked boolean not null default false,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists community_topics_course_id_idx
  on public.community_topics(course_id);

create index if not exists community_topics_created_by_idx
  on public.community_topics(created_by);

create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  topic_id uuid not null references public.community_topics(id) on delete cascade,
  user_id uuid not null references public.users(id),
  content text not null,
  parent_id uuid references public.community_posts(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz,
  last_editor_id uuid references public.users(id)
);

create index if not exists community_posts_topic_id_idx
  on public.community_posts(topic_id);

create index if not exists community_posts_user_id_idx
  on public.community_posts(user_id);

create index if not exists community_posts_parent_id_idx
  on public.community_posts(parent_id);

create index if not exists community_posts_last_editor_id_idx
  on public.community_posts(last_editor_id);

create table if not exists public.community_post_edits (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts(id) on delete cascade,
  editor_id uuid not null references public.users(id),
  prior_content text not null,
  updated_content text not null,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists community_post_edits_post_id_idx
  on public.community_post_edits(post_id);

alter table public.community_post_edits enable row level security;

drop policy if exists community_post_edits_select_authenticated on public.community_post_edits;
create policy community_post_edits_select_authenticated
  on public.community_post_edits
  for select
  using (auth.role() = 'authenticated');

drop policy if exists community_post_edits_insert_self on public.community_post_edits;
create policy community_post_edits_insert_self
  on public.community_post_edits
  for insert
  with check (auth.uid() = editor_id);