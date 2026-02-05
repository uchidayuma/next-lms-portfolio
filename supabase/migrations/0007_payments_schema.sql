-- Payment domain schema for Stripe & bank transfer

-- Enumerations -------------------------------------------------------------

create type public.plan_status as enum ('draft', 'published', 'archived');

create type public.payment_method as enum ('card', 'bank_transfer');

create type public.order_item_type as enum ('course', 'consultation');

create type public.consultation_entitlement_status as enum ('pending', 'assigned', 'completed');

-- Tables -------------------------------------------------------------------

create table if not exists public.consultations (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  fulfillment_rule jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_consultations_updated on public.consultations;
create trigger trg_consultations_updated
before update on public.consultations
for each row execute function public.set_updated_at();

create table if not exists public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  price_jpy integer not null default 0,
  status public.plan_status not null default 'draft',
  default_installments integer not null default 1,
  featured boolean not null default false,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_plans_updated on public.plans;
create trigger trg_plans_updated
before update on public.plans
for each row execute function public.set_updated_at();

create table if not exists public.plan_installments (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans(id) on delete cascade,
  installments integer not null default 1,
  surcharge_jpy integer not null default 0,
  stripe_price_id text not null,
  notes text,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_plan_installments_updated on public.plan_installments;
create trigger trg_plan_installments_updated
before update on public.plan_installments
for each row execute function public.set_updated_at();

create unique index if not exists plan_installments_plan_installments_idx
  on public.plan_installments (plan_id, installments);

create table if not exists public.plan_courses (
  plan_id uuid not null references public.plans(id) on delete cascade,
  course_id uuid not null references public.courses(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (plan_id, course_id)
);

create table if not exists public.plan_consultations (
  plan_id uuid not null references public.plans(id) on delete cascade,
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  created_at timestamptz not null default timezone('utc', now()),
  primary key (plan_id, consultation_id)
);

create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.plans(id) on delete restrict,
  user_id uuid not null references auth.users(id) on delete restrict,
  status text not null default 'pending',
  amount_jpy integer not null default 0,
  installments integer not null default 1,
  payment_method public.payment_method not null default 'card',
  external_session_id text,
  provider_status text,
  customer_email text,
  customer_name text,
  email_sent_at timestamptz,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_orders_updated on public.orders;
create trigger trg_orders_updated
before update on public.orders
for each row execute function public.set_updated_at();

create unique index if not exists orders_external_session_id_idx
  on public.orders (external_session_id)
  where external_session_id is not null;

create index if not exists orders_user_id_idx
  on public.orders (user_id);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  item_type public.order_item_type not null,
  item_id uuid not null,
  metadata jsonb,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists order_items_order_id_idx
  on public.order_items (order_id);

create table if not exists public.consultation_entitlements (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  consultation_id uuid not null references public.consultations(id) on delete cascade,
  status public.consultation_entitlement_status not null default 'pending',
  assigned_to uuid references auth.users(id) on delete set null,
  notes jsonb,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_consultation_entitlements_updated on public.consultation_entitlements;
create trigger trg_consultation_entitlements_updated
before update on public.consultation_entitlements
for each row execute function public.set_updated_at();

-- Row Level Security ------------------------------------------------------

alter table public.consultations enable row level security;
alter table public.plans enable row level security;
alter table public.plan_installments enable row level security;
alter table public.plan_courses enable row level security;
alter table public.plan_consultations enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.consultation_entitlements enable row level security;

-- Utility predicate to detect admins
create or replace function public.is_admin()
returns boolean
language sql
stable
as $$
  select exists (
    select 1
    from public.users
    where users.id = auth.uid()
      and users.role = 'admin'
  );
$$;

-- Plans & related tables

drop policy if exists plans_select_published on public.plans;
create policy plans_select_published
  on public.plans
  for select
  using (status = 'published');

drop policy if exists plans_select_admin on public.plans;
create policy plans_select_admin
  on public.plans
  for select
  using (public.is_admin());

drop policy if exists plans_insert_admin on public.plans;
create policy plans_insert_admin
  on public.plans
  for insert
  with check (public.is_admin());

drop policy if exists plans_update_admin on public.plans;
create policy plans_update_admin
  on public.plans
  for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists plans_delete_admin on public.plans;
create policy plans_delete_admin
  on public.plans
  for delete
  using (public.is_admin());

-- Plan installments mirror plan visibility
drop policy if exists plan_installments_select on public.plan_installments;
create policy plan_installments_select
  on public.plan_installments
  for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.plans
      where plans.id = plan_installments.plan_id
        and plans.status = 'published'
    )
  );

drop policy if exists plan_installments_mutate_admin on public.plan_installments;
create policy plan_installments_mutate_admin
  on public.plan_installments
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- Plan course/consultation mappings
drop policy if exists plan_courses_select on public.plan_courses;
create policy plan_courses_select
  on public.plan_courses
  for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.plans
      where plans.id = plan_courses.plan_id
        and plans.status = 'published'
    )
  );

drop policy if exists plan_courses_mutate_admin on public.plan_courses;
create policy plan_courses_mutate_admin
  on public.plan_courses
  for all
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists plan_consultations_select on public.plan_consultations;
create policy plan_consultations_select
  on public.plan_consultations
  for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.plans
      where plans.id = plan_consultations.plan_id
        and plans.status = 'published'
    )
  );

drop policy if exists plan_consultations_mutate_admin on public.plan_consultations;
create policy plan_consultations_mutate_admin
  on public.plan_consultations
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- Consultations table (admin only for now)
drop policy if exists consultations_select on public.consultations;
create policy consultations_select
  on public.consultations
  for select
  using (public.is_admin());

drop policy if exists consultations_mutate_admin on public.consultations;
create policy consultations_mutate_admin
  on public.consultations
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- Orders
drop policy if exists orders_select_self on public.orders;
create policy orders_select_self
  on public.orders
  for select
  using (
    public.is_admin()
    or user_id = auth.uid()
  );

drop policy if exists orders_insert_admin on public.orders;
create policy orders_insert_admin
  on public.orders
  for insert
  with check (public.is_admin());

drop policy if exists orders_update_self on public.orders;
create policy orders_update_self
  on public.orders
  for update
  using (
    public.is_admin()
    or user_id = auth.uid()
  )
  with check (
    public.is_admin()
    or user_id = auth.uid()
  );

drop policy if exists orders_delete_admin on public.orders;
create policy orders_delete_admin
  on public.orders
  for delete
  using (public.is_admin());

-- Order items
drop policy if exists order_items_select_self on public.order_items;
create policy order_items_select_self
  on public.order_items
  for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders
      where orders.id = order_items.order_id
        and (orders.user_id = auth.uid() or public.is_admin())
    )
  );

drop policy if exists order_items_mutate_admin on public.order_items;
create policy order_items_mutate_admin
  on public.order_items
  for all
  using (public.is_admin())
  with check (public.is_admin());

-- Consultation entitlements
drop policy if exists consultation_entitlements_select on public.consultation_entitlements;
create policy consultation_entitlements_select
  on public.consultation_entitlements
  for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.orders
      where orders.id = consultation_entitlements.order_id
        and orders.user_id = auth.uid()
    )
  );

drop policy if exists consultation_entitlements_mutate_admin on public.consultation_entitlements;
create policy consultation_entitlements_mutate_admin
  on public.consultation_entitlements
  for all
  using (public.is_admin())
  with check (public.is_admin());
