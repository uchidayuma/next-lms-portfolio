# Auth Users & Roles

- Table: `public.users` (linked to `auth.users.id`)
  - `role`: `user` | `admin` (default `user`)
  - `email`, `display_name`, `avatar_path` (Supabase Storage `avatars` bucket), timestamps
- Trigger `on_auth_user_created` provisions a user row on signup.
- RLS:
  - Users can select/update their own row.
  - Admin privileges are evaluated in app code by reading `users.role`.

## Promote a user to admin
Run in SQL editor:

update public.users set role = 'admin' where email = 'admin@example.com';

Then that user will pass `/admin/*` gate and protected API checks.
