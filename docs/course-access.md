# Course Access Model

- Enrollment is tracked per user per course in `public.enrollments (user_id, course_id, status)`.
- Videos carry the `is_free` flag:
  - `true`: visible to everyone (even if user is not enrolled)
  - `false`: visible only to enrolled users of that course

## Enforcement
- Playback uses signed HLS via `/api/stream/:guid`.
  - Server checks the parent course of the video by `videos.provider_id`.
  - If `videos.is_free = false`, the requester must be enrolled in that course.
  - If `videos.is_free = true`, playback is allowed for anyone.

## Admin Workflow
- Mark a video as free when uploading in Admin → Videos ("Make this video free").
- To grant access to a paid course, create an enrollment for the user:
  - via Admin → Enrollments
  - or via payment webhook (future integration)

## Tables
- `public.videos`: `id, course_id, title, file_url, provider, provider_id, is_free, sort_order, created_at`
- `public.enrollments`: `(user_id, course_id)` primary key, `status`, `created_at`
- `public.users`: `id (auth.users.id), email, role, ...`

## Next Steps
- Add payment webhook to upsert enrollment on successful purchase.
- Expose admin tooling to list/add/remove enrollments.
