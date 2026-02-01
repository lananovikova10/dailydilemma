-- Migration 003: Add detailed statistics
-- Adds fields for tracking majority/minority votes and total votes

ALTER TABLE users
ADD COLUMN IF NOT EXISTS total_votes INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS majority_count INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS minority_count INTEGER DEFAULT 0;

COMMENT ON COLUMN users.total_votes IS 'Total number of votes submitted by the user';
COMMENT ON COLUMN users.majority_count IS 'Number of times user voted with the majority';
COMMENT ON COLUMN users.minority_count IS 'Number of times user voted with the minority';
