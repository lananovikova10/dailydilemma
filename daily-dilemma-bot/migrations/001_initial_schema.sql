-- Daily Dilemma Bot - Initial Schema Migration
-- This migration creates all tables, functions, and indexes needed for the bot

-- ============================================================================
-- TABLES
-- ============================================================================

-- Table: dilemmas
-- Stores daily dilemmas with options and metadata
CREATE TABLE IF NOT EXISTS dilemmas (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE UNIQUE,
    option_a TEXT NOT NULL,
    option_b TEXT NOT NULL,
    category TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE dilemmas IS 'Daily dilemmas with two options for users to vote on';
COMMENT ON COLUMN dilemmas.date IS 'The date this dilemma is/was active (unique)';
COMMENT ON COLUMN dilemmas.option_a IS 'First option text';
COMMENT ON COLUMN dilemmas.option_b IS 'Second option text';
COMMENT ON COLUMN dilemmas.category IS 'Category: money, superpower, social, philosophical, practical, funny';

-- Table: users
-- Stores Telegram user information and statistics
CREATE TABLE IF NOT EXISTS users (
    user_id BIGINT PRIMARY KEY,
    username TEXT,
    first_name TEXT,
    language_code TEXT,
    notifications_enabled BOOLEAN DEFAULT TRUE,
    current_streak INTEGER DEFAULT 0,
    longest_streak INTEGER DEFAULT 0,
    last_vote_date DATE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

COMMENT ON TABLE users IS 'Telegram bot users with voting statistics';
COMMENT ON COLUMN users.user_id IS 'Telegram user ID (primary key)';
COMMENT ON COLUMN users.current_streak IS 'Current consecutive days voting streak';
COMMENT ON COLUMN users.longest_streak IS 'Longest consecutive days voting streak achieved';
COMMENT ON COLUMN users.last_vote_date IS 'Date of the last vote (for streak calculation)';

-- Table: votes
-- Stores user votes for dilemmas
CREATE TABLE IF NOT EXISTS votes (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    dilemma_id UUID NOT NULL REFERENCES dilemmas(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
    choice TEXT NOT NULL CHECK (choice IN ('a', 'b')),
    voted_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(dilemma_id, user_id)
);

COMMENT ON TABLE votes IS 'User votes for dilemmas';
COMMENT ON COLUMN votes.choice IS 'Vote choice: "a" or "b"';
COMMENT ON CONSTRAINT votes_dilemma_id_user_id_key ON votes IS 'One vote per user per dilemma';

-- ============================================================================
-- INDEXES
-- ============================================================================

-- Performance indexes for common queries
CREATE INDEX IF NOT EXISTS idx_votes_dilemma_id ON votes(dilemma_id);
CREATE INDEX IF NOT EXISTS idx_votes_user_id ON votes(user_id);
CREATE INDEX IF NOT EXISTS idx_dilemmas_date ON dilemmas(date);
CREATE INDEX IF NOT EXISTS idx_users_notifications ON users(notifications_enabled) WHERE notifications_enabled = TRUE;

-- ============================================================================
-- FUNCTIONS
-- ============================================================================

-- Function: get_today_dilemma
-- Returns today's dilemma or NULL if none exists
CREATE OR REPLACE FUNCTION get_today_dilemma()
RETURNS TABLE (
    id UUID,
    date DATE,
    option_a TEXT,
    option_b TEXT,
    category TEXT,
    created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    SELECT d.id, d.date, d.option_a, d.option_b, d.category, d.created_at
    FROM dilemmas d
    WHERE d.date = CURRENT_DATE
    LIMIT 1;
END;
$$;

COMMENT ON FUNCTION get_today_dilemma IS 'Returns today''s active dilemma';

-- Function: get_vote_counts
-- Returns vote counts for a specific dilemma
CREATE OR REPLACE FUNCTION get_vote_counts(p_dilemma_id UUID)
RETURNS TABLE (
    a_count BIGINT,
    b_count BIGINT,
    total BIGINT
)
LANGUAGE plpgsql
STABLE
AS $$
BEGIN
    RETURN QUERY
    SELECT
        COUNT(*) FILTER (WHERE choice = 'a') AS a_count,
        COUNT(*) FILTER (WHERE choice = 'b') AS b_count,
        COUNT(*) AS total
    FROM votes
    WHERE dilemma_id = p_dilemma_id;
END;
$$;

COMMENT ON FUNCTION get_vote_counts IS 'Returns vote counts (a, b, total) for a dilemma';

-- Function: get_user_vote
-- Returns user's vote choice for a specific dilemma, or NULL if not voted
CREATE OR REPLACE FUNCTION get_user_vote(p_dilemma_id UUID, p_user_id BIGINT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
AS $$
DECLARE
    v_choice TEXT;
BEGIN
    SELECT choice INTO v_choice
    FROM votes
    WHERE dilemma_id = p_dilemma_id AND user_id = p_user_id;

    RETURN v_choice;
END;
$$;

COMMENT ON FUNCTION get_user_vote IS 'Returns user''s vote choice (a/b) or NULL if not voted';

-- Function: upsert_user
-- Creates a new user or updates existing user information
CREATE OR REPLACE FUNCTION upsert_user(
    p_user_id BIGINT,
    p_username TEXT DEFAULT NULL,
    p_first_name TEXT DEFAULT NULL,
    p_language_code TEXT DEFAULT NULL
)
RETURNS TABLE (
    user_id BIGINT,
    username TEXT,
    first_name TEXT,
    language_code TEXT,
    notifications_enabled BOOLEAN,
    current_streak INTEGER,
    longest_streak INTEGER,
    last_vote_date DATE,
    created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
AS $$
BEGIN
    INSERT INTO users (user_id, username, first_name, language_code)
    VALUES (p_user_id, p_username, p_first_name, p_language_code)
    ON CONFLICT (user_id) DO UPDATE
    SET
        username = COALESCE(EXCLUDED.username, users.username),
        first_name = COALESCE(EXCLUDED.first_name, users.first_name),
        language_code = COALESCE(EXCLUDED.language_code, users.language_code);

    RETURN QUERY
    SELECT u.user_id, u.username, u.first_name, u.language_code,
           u.notifications_enabled, u.current_streak, u.longest_streak,
           u.last_vote_date, u.created_at
    FROM users u
    WHERE u.user_id = p_user_id;
END;
$$;

COMMENT ON FUNCTION upsert_user IS 'Creates or updates user, returning user record';

-- Function: submit_vote
-- Submits a vote and updates user streaks automatically
CREATE OR REPLACE FUNCTION submit_vote(
    p_dilemma_id UUID,
    p_user_id BIGINT,
    p_choice TEXT
)
RETURNS TABLE (
    success BOOLEAN,
    a_count BIGINT,
    b_count BIGINT,
    total BIGINT,
    new_streak INTEGER
)
LANGUAGE plpgsql
AS $$
DECLARE
    v_last_vote_date DATE;
    v_current_streak INTEGER;
    v_longest_streak INTEGER;
    v_new_streak INTEGER;
    v_today DATE := CURRENT_DATE;
    v_days_diff INTEGER;
BEGIN
    -- Get user's current streak data
    SELECT last_vote_date, current_streak, longest_streak
    INTO v_last_vote_date, v_current_streak, v_longest_streak
    FROM users
    WHERE user_id = p_user_id;

    -- Calculate new streak
    IF v_last_vote_date IS NULL THEN
        -- First vote ever
        v_new_streak := 1;
    ELSIF v_last_vote_date = v_today THEN
        -- Already voted today, keep current streak
        v_new_streak := v_current_streak;
    ELSE
        -- Calculate days difference
        v_days_diff := v_today - v_last_vote_date;

        IF v_days_diff = 1 THEN
            -- Consecutive day, increment streak
            v_new_streak := v_current_streak + 1;
        ELSE
            -- Streak broken, reset to 1
            v_new_streak := 1;
        END IF;
    END IF;

    -- Insert or update vote
    INSERT INTO votes (dilemma_id, user_id, choice)
    VALUES (p_dilemma_id, p_user_id, p_choice)
    ON CONFLICT (dilemma_id, user_id) DO UPDATE
    SET choice = EXCLUDED.choice,
        voted_at = NOW();

    -- Update user streak only if this is a new vote for today
    IF v_last_vote_date IS NULL OR v_last_vote_date < v_today THEN
        UPDATE users
        SET
            current_streak = v_new_streak,
            longest_streak = GREATEST(longest_streak, v_new_streak),
            last_vote_date = v_today
        WHERE user_id = p_user_id;
    END IF;

    -- Return success and vote counts
    RETURN QUERY
    SELECT
        TRUE AS success,
        COUNT(*) FILTER (WHERE choice = 'a') AS a_count,
        COUNT(*) FILTER (WHERE choice = 'b') AS b_count,
        COUNT(*) AS total,
        v_new_streak AS new_streak
    FROM votes
    WHERE dilemma_id = p_dilemma_id;
END;
$$;

COMMENT ON FUNCTION submit_vote IS 'Submits vote, updates streaks, returns counts and new streak';

-- ============================================================================
-- ROW LEVEL SECURITY (RLS)
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE dilemmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Policy: Allow service role to do everything
CREATE POLICY "Service role has full access to dilemmas"
    ON dilemmas
    FOR ALL
    TO service_role
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY "Service role has full access to users"
    ON users
    FOR ALL
    TO service_role
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY "Service role has full access to votes"
    ON votes
    FOR ALL
    TO service_role
    USING (TRUE)
    WITH CHECK (TRUE);

-- ============================================================================
-- SAMPLE DATA (Optional - for testing)
-- ============================================================================

-- Uncomment to insert a sample dilemma for testing
/*
INSERT INTO dilemmas (date, option_a, option_b, category)
VALUES (
    CURRENT_DATE,
    'Уметь читать мысли, но не иметь возможности выключить эту способность',
    'Быть невидимым, но только когда на тебя никто не смотрит',
    'superpower'
);
*/
