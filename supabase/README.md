# Supabase (Load Vault)

## Apply the schema

### Option A — Dashboard (fastest)

1. Open [Supabase Dashboard](https://supabase.com/dashboard) → your project → **SQL Editor**.
2. **New query**, paste the full contents of [`migrations/20260409180000_initial_schema.sql`](./migrations/20260409180000_initial_schema.sql).
3. Click **Run** (once). If anything errors, fix forward (e.g. drop created objects) or use a fresh project.

### Option B — Supabase CLI

```bash
# from repo root, after: supabase link --project-ref YOUR_REF
supabase db push
```

## What this migration creates

| Piece | Purpose |
|--------|---------|
| `organizations` | One org per new user (name from email / metadata). |
| `profiles` | Links `auth.users` → `organizations` (`role`: `owner` \| `member`). |
| `loads` | Load folders (broker, reference, dates, units, `missing_pod`). |
| `documents` | File metadata + `storage_path` (see below). |
| Trigger on `auth.users` | Creates org + profile on signup. |
| Bucket `load-documents` | Private; **50 MB** per object; MIME list unrestricted (`null`). |
| RLS | All tables scoped by org; storage paths must start with `org_id`. |

## Storage path convention

Use:

`{org_id}/{load_id}/{unique_name}`

Example: `a1b2c3…/d4e5f6…/bol-page1.jpg`

The first segment **must** be the user’s `org_id` (UUID as text) so storage policies match `profiles.org_id`.

## Users who signed up *before* this migration

The signup trigger only runs for **new** `auth.users` rows. Existing users won’t have `profiles` / `organizations` until you backfill (one-off SQL), or they sign up again in a new project.

## Regenerate TypeScript types (optional)

```bash
supabase gen types typescript --project-id YOUR_REF > apps/web/lib/supabase/database.types.ts
```

Point the Supabase clients at these types when you want stricter queries.
