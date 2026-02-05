-- Create a new public storage bucket for lesson attachments
insert into storage.buckets (id, name, public)
values ('lesson-attachments', 'lesson-attachments', true)
on conflict (id) do nothing;

-- Create a table to store lesson attachment metadata
create table if not exists public.lesson_attachments (
  id uuid primary key default gen_random_uuid(),
  lesson_id uuid not null references public.lessons(id) on delete cascade,
  file_name text not null,
  storage_path text not null,
  created_at timestamptz not null default now()
);

-- Add policies for the new bucket
-- Allow public read access
create policy "Public read access for lesson attachments"
on storage.objects for select
using ( bucket_id = 'lesson-attachments' );

-- Allow authenticated users to upload, update, and delete their own files
create policy "Allow authenticated users to manage attachments"
on storage.objects for insert with check (
  bucket_id = 'lesson-attachments' and
  auth.role() = 'authenticated'
);

create policy "Allow authenticated users to update attachments"
on storage.objects for update with check (
  bucket_id = 'lesson-attachments' and
  auth.role() = 'authenticated'
);

create policy "Allow authenticated users to delete attachments"
on storage.objects for delete using (
  bucket_id = 'lesson-attachments' and
  auth.role() = 'authenticated'
);

-- RLS for the lesson_attachments table
alter table public.lesson_attachments enable row level security;

create policy "Allow public read access to lesson attachments"
on public.lesson_attachments for select
using ( true );

create policy "Allow admin users to manage lesson attachments"
on public.lesson_attachments for all
using (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'))
with check (exists (select 1 from public.users where users.id = auth.uid() and users.role = 'admin'));
