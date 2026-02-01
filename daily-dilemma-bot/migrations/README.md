# Database Migrations

This directory contains SQL migration files for the Daily Dilemma Bot Supabase database.

## How to Apply Migrations

### Method 1: Supabase Dashboard (Recommended)

1. Go to your [Supabase Dashboard](https://supabase.com/dashboard)
2. Select your project
3. Navigate to **SQL Editor** in the left sidebar
4. Click **New Query**
5. Copy and paste the contents of `001_initial_schema.sql`
6. Click **Run** or press `Ctrl/Cmd + Enter`

### Method 2: Supabase CLI

If you have the [Supabase CLI](https://supabase.com/docs/guides/cli) installed:

```bash
# Link your project
supabase link --project-ref your-project-ref

# Apply migration
supabase db push
```

### Method 3: psql Command Line

If you have direct database access:

```bash
psql -h your-db-host -U postgres -d postgres -f migrations/001_initial_schema.sql
```

## Migration Files

### `001_initial_schema.sql`

Initial database schema including:

#### Tables

- **dilemmas** - Daily dilemmas with options
- **users** - Telegram user profiles and statistics
- **votes** - User votes on dilemmas

#### Functions

- `get_today_dilemma()` - Retrieves today's active dilemma
- `get_vote_counts(dilemma_id)` - Returns vote statistics for a dilemma
- `get_user_vote(dilemma_id, user_id)` - Gets user's vote for a dilemma
- `upsert_user(...)` - Creates or updates user information
- `submit_vote(...)` - Submits vote and updates user streaks

#### Indexes

- `idx_votes_dilemma_id` - Fast lookups of votes by dilemma
- `idx_votes_user_id` - Fast lookups of votes by user
- `idx_dilemmas_date` - Fast lookups of dilemmas by date
- `idx_users_notifications` - Fast filtering of users with notifications enabled

## Verifying Migration Success

After running the migration, verify it was successful:

```sql
-- Check tables exist
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_name IN ('dilemmas', 'users', 'votes');

-- Check functions exist
SELECT routine_name
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name IN (
    'get_today_dilemma',
    'get_vote_counts',
    'get_user_vote',
    'upsert_user',
    'submit_vote'
  );

-- Check indexes exist
SELECT indexname
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('dilemmas', 'users', 'votes');
```

Expected output:
- 3 tables (dilemmas, users, votes)
- 5 functions
- 4+ indexes

## Testing the Schema

### 1. Insert a Test Dilemma

```sql
INSERT INTO dilemmas (date, option_a, option_b, category)
VALUES (
    CURRENT_DATE,
    'Test Option A',
    'Test Option B',
    'funny'
)
RETURNING *;
```

### 2. Create a Test User

```sql
SELECT * FROM upsert_user(
    123456789,          -- user_id
    'testuser',         -- username
    'Test',             -- first_name
    'en'                -- language_code
);
```

### 3. Submit a Test Vote

```sql
-- Get the dilemma ID from step 1
SELECT * FROM submit_vote(
    'your-dilemma-uuid',  -- dilemma_id
    123456789,            -- user_id
    'a'                   -- choice
);
```

### 4. Get Today's Dilemma

```sql
SELECT * FROM get_today_dilemma();
```

### 5. Get Vote Counts

```sql
SELECT * FROM get_vote_counts('your-dilemma-uuid');
```

### 6. Get User's Vote

```sql
SELECT get_user_vote('your-dilemma-uuid', 123456789);
```

## Database Schema Diagram

```
┌─────────────────┐
│   dilemmas      │
├─────────────────┤
│ id (PK)         │───┐
│ date (UNIQUE)   │   │
│ option_a        │   │
│ option_b        │   │
│ category        │   │
│ created_at      │   │
└─────────────────┘   │
                      │
                      │ FK
                      │
┌─────────────────┐   │    ┌──────────────────┐
│     users       │   │    │      votes       │
├─────────────────┤   │    ├──────────────────┤
│ user_id (PK)    │───┼───→│ id (PK)          │
│ username        │   │    │ dilemma_id (FK)  │←──┘
│ first_name      │   │    │ user_id (FK)     │
│ language_code   │   │    │ choice (a/b)     │
│ notifications   │   │    │ voted_at         │
│ current_streak  │   │    └──────────────────┘
│ longest_streak  │   │    UNIQUE(dilemma_id, user_id)
│ last_vote_date  │   │
│ created_at      │   │
└─────────────────┘   │
```

## Row Level Security (RLS)

The migration enables RLS on all tables with policies that:
- Grant full access to the `service_role`
- This is appropriate for a bot that uses the service role key

If you need to add anon/authenticated user policies, add them after the migration.

## Rollback

To rollback this migration (⚠️ **WARNING: This deletes all data**):

```sql
-- Drop functions
DROP FUNCTION IF EXISTS submit_vote(UUID, BIGINT, TEXT);
DROP FUNCTION IF EXISTS upsert_user(BIGINT, TEXT, TEXT, TEXT);
DROP FUNCTION IF EXISTS get_user_vote(UUID, BIGINT);
DROP FUNCTION IF EXISTS get_vote_counts(UUID);
DROP FUNCTION IF EXISTS get_today_dilemma();

-- Drop tables (CASCADE removes dependent objects)
DROP TABLE IF EXISTS votes CASCADE;
DROP TABLE IF EXISTS users CASCADE;
DROP TABLE IF EXISTS dilemmas CASCADE;
```

## Next Steps

After applying this migration:

1. Update the bot's `src/types/database.ts` with generated types:
   ```bash
   npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts
   ```

2. Load initial dilemmas:
   ```bash
   npm run seed
   ```

3. Start the bot:
   ```bash
   npm run dev
   ```

## Troubleshooting

### Error: "permission denied for schema public"

Make sure you're using a privileged user (postgres or service_role).

### Error: "relation already exists"

The migration uses `IF NOT EXISTS` clauses, so it should be safe to re-run. If you want a clean slate:
1. Drop all tables manually
2. Re-run the migration

### Functions not appearing

Check that you're connected to the correct database and schema:
```sql
SELECT current_database(), current_schema();
```

## Support

For issues with the migration, check:
- [Supabase Documentation](https://supabase.com/docs)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- Project issues on GitHub
