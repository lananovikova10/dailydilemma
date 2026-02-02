-- Temporary RLS bypass for seeding
-- This script disables RLS, seeds data, and re-enables it
-- Run this in your Supabase SQL Editor with the service_role connection

BEGIN;

-- Temporarily disable RLS for seeding
ALTER TABLE dilemmas DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE votes DISABLE ROW LEVEL SECURITY;

-- Clear existing data (optional - comment out if you want to keep existing)
TRUNCATE TABLE votes CASCADE;
TRUNCATE TABLE dilemmas CASCADE;
-- Note: We don't truncate users as they might have real user data

-- Re-enable RLS
ALTER TABLE dilemmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

COMMIT;

-- Now you can run: npm run seed
