-- Create learning_objectives table
create table if not exists public.learning_objectives (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  title text not null,
  description text,
  order_index integer not null default 0,
  created_at timestamptz not null default timezone('utc', now()),
  unique (lesson_id, order_index)
);

-- Create objective_progress table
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

-- Enable RLS
alter table public.learning_objectives enable row level security;
alter table public.objective_progress enable row level security;

-- Policies for learning_objectives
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

-- Policies for objective_progress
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
