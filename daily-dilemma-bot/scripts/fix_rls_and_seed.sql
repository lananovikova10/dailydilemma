-- Fix RLS policies and enable seeding
-- Run this in your Supabase SQL Editor

-- ============================================================================
-- Step 1: Drop existing policies to avoid conflicts
-- ============================================================================

DROP POLICY IF EXISTS "Service role has full access to dilemmas" ON dilemmas;
DROP POLICY IF EXISTS "Service role has full access to users" ON users;
DROP POLICY IF EXISTS "Service role has full access to votes" ON votes;

DROP POLICY IF EXISTS "Allow service role full access to dilemmas" ON dilemmas;
DROP POLICY IF EXISTS "Allow service role full access to users" ON users;
DROP POLICY IF EXISTS "Allow service role full access to votes" ON votes;

-- ============================================================================
-- Step 2: Create proper RLS policies for service_role
-- ============================================================================

-- Dilemmas: Service role can do everything
CREATE POLICY "Allow service role full access to dilemmas"
    ON dilemmas
    FOR ALL
    TO service_role
    USING (TRUE)
    WITH CHECK (TRUE);

-- Dilemmas: Authenticated users can read (for bot)
CREATE POLICY "Allow authenticated read dilemmas"
    ON dilemmas
    FOR SELECT
    TO authenticated
    USING (TRUE);

-- Users: Service role can do everything
CREATE POLICY "Allow service role full access to users"
    ON users
    FOR ALL
    TO service_role
    USING (TRUE)
    WITH CHECK (TRUE);

-- Users: Authenticated users can read (for bot)
CREATE POLICY "Allow authenticated read users"
    ON users
    FOR SELECT
    TO authenticated
    USING (TRUE);

-- Votes: Service role can do everything
CREATE POLICY "Allow service role full access to votes"
    ON votes
    FOR ALL
    TO service_role
    USING (TRUE)
    WITH CHECK (TRUE);

-- Votes: Authenticated users can read (for bot)
CREATE POLICY "Allow authenticated read votes"
    ON votes
    FOR SELECT
    TO authenticated
    USING (TRUE);

-- ============================================================================
-- Step 3: Grant necessary permissions
-- ============================================================================

-- Grant usage on schema
GRANT USAGE ON SCHEMA public TO service_role;
GRANT USAGE ON SCHEMA public TO authenticated;

-- Grant all privileges on tables to service_role
GRANT ALL ON TABLE dilemmas TO service_role;
GRANT ALL ON TABLE users TO service_role;
GRANT ALL ON TABLE votes TO service_role;

-- Grant select on tables to authenticated
GRANT SELECT ON TABLE dilemmas TO authenticated;
GRANT SELECT ON TABLE users TO authenticated;
GRANT SELECT ON TABLE votes TO authenticated;

-- Grant execute on functions
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO service_role;
GRANT EXECUTE ON ALL FUNCTIONS IN SCHEMA public TO authenticated;

-- ============================================================================
-- Step 4: Verify RLS is enabled
-- ============================================================================

-- Ensure RLS is enabled on all tables
ALTER TABLE dilemmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- Verification Query
-- ============================================================================

-- Run this to check policies are active
SELECT
    schemaname,
    tablename,
    policyname,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename IN ('dilemmas', 'users', 'votes')
ORDER BY tablename, policyname;
