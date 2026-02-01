-- Migration 002: Add notification tracking
-- Adds last_notified_at field to track when users were last sent notifications

ALTER TABLE users
ADD COLUMN IF NOT EXISTS last_notified_at TIMESTAMPTZ;

COMMENT ON COLUMN users.last_notified_at IS 'Timestamp of the last notification sent to this user';
