# Supabase Migrations

We use Supabase CLI–style SQL migrations in `supabase/migrations`.

## Local development

Prerequisites:
- Supabase CLI installed (`brew install supabase/tap/supabase`)
- Local Supabase running (`supabase start`)

Commands:
- Reset + apply migrations to local: `supabase db reset --local --workdir .`
- Push new migrations without reset: `supabase db push --local --workdir .`
- Create a new migration from current DB diff: `supabase db diff -f "<name>" --workdir .`

The local ports in `supabase/config.toml` match the defaults printed by `supabase start`.

## Cloud (GitHub Actions)

Set repository secrets:
- `SUPABASE_ACCESS_TOKEN` – from Account Settings → Access Tokens
- `SUPABASE_PROJECT_REF` – the project ref (subdomain prefix before `.supabase.co`)
- `SUPABASE_DB_PASSWORD` – found in Project Settings → Database

Workflow runs on pushes affecting `supabase/migrations/**` and will apply migrations to the linked project using `supabase db push`.

## Conventions
- Use `IF NOT EXISTS` for idempotency where possible.
- New changes → create a new `supabase/migrations/XXXX_description.sql`.
- Avoid destructive changes without explicit coordination.
