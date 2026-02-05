-- Allow authenticated users to manage lesson upload objects.
drop policy if exists lesson_uploads_admin_insert on storage.objects;
drop policy if exists lesson_uploads_admin_update on storage.objects;
drop policy if exists lesson_uploads_public_insert on storage.objects;
drop policy if exists lesson_uploads_public_update on storage.objects;

create policy lesson_uploads_auth_insert
on storage.objects
for insert
to authenticated
with check (bucket_id = 'lesson-uploads');

create policy lesson_uploads_auth_update
on storage.objects
for update
to authenticated
using (bucket_id = 'lesson-uploads')
with check (bucket_id = 'lesson-uploads');
