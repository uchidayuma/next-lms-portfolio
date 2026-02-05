-- Reset lesson upload bucket policies and grants to support signed uploads.
drop policy if exists lesson_uploads_public_insert on storage.objects;
drop policy if exists lesson_uploads_public_update on storage.objects;
drop policy if exists lesson_uploads_public_select on storage.objects;
drop policy if exists lesson_uploads_auth_insert on storage.objects;
drop policy if exists lesson_uploads_auth_update on storage.objects;

create policy lesson_uploads_public_insert
on storage.objects
for insert
to anon, authenticated
with check (bucket_id = 'lesson-uploads');

create policy lesson_uploads_public_update
on storage.objects
for update
to anon, authenticated
using (bucket_id = 'lesson-uploads')
with check (bucket_id = 'lesson-uploads');

create policy lesson_uploads_public_select
on storage.objects
for select
to anon, authenticated
using (bucket_id = 'lesson-uploads');

grant usage on schema storage to anon, authenticated;
grant select, insert, update on storage.objects to anon, authenticated;
