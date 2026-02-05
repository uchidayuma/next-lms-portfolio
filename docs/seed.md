# Seeding Local Data

Seeds sample courses and videos (with mock HLS URLs) for development.

## Commands
- Reset + apply migrations + seed:
  - `npm run db:local:reset`
- Apply migrations only:
  - `npm run db:local:push` (does not run seed)

## Seed contents
- Courses: next-basics, ts-fundamentals, css-tailwind
- Each course has 3 videos:
  - 1 free (is_free = true)
  - 2 gated (is_free = false) — require enrollment to view
- Videos use provider = `mock` and a public test HLS URL.

## Notes
- Create enrollments via Admin → Enrollments or the payment webhook to unlock gated videos.
- Update seed as needed when schema evolves.


## Users seeding (admin + user)
- Ensure env has `SUPABASE_URL` (or `NEXT_PUBLIC_SUPABASE_URL`) and `SUPABASE_SERVICE_ROLE_KEY`.
- Run: `npm run seed:users`
  - Creates:
    - admin@example.com / password (role: admin)
    - user@example.com / password (role: user)
  - Enrolls user@example.com into `next-basics`.
