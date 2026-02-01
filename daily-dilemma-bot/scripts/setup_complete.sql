-- Complete Setup Script for Daily Dilemma Bot
-- Run this in Supabase SQL Editor to set up everything

-- ============================================================================
-- STEP 1: Apply all migrations if not already done
-- ============================================================================

-- Check if tables exist, if not create them
DO $$
BEGIN
    -- Create dilemmas table if it doesn't exist
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'dilemmas') THEN
        CREATE TABLE dilemmas (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            date DATE UNIQUE,
            option_a TEXT NOT NULL,
            option_b TEXT NOT NULL,
            category TEXT,
            created_at TIMESTAMPTZ DEFAULT NOW()
        );
    END IF;

    -- Create users table if it doesn't exist
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'users') THEN
        CREATE TABLE users (
            user_id BIGINT PRIMARY KEY,
            username TEXT,
            first_name TEXT,
            language_code TEXT,
            notifications_enabled BOOLEAN DEFAULT TRUE,
            current_streak INTEGER DEFAULT 0,
            longest_streak INTEGER DEFAULT 0,
            last_vote_date DATE,
            created_at TIMESTAMPTZ DEFAULT NOW(),
            total_votes INTEGER DEFAULT 0,
            majority_count INTEGER DEFAULT 0,
            minority_count INTEGER DEFAULT 0,
            last_notified_at TIMESTAMPTZ
        );
    END IF;

    -- Create votes table if it doesn't exist
    IF NOT EXISTS (SELECT FROM pg_tables WHERE schemaname = 'public' AND tablename = 'votes') THEN
        CREATE TABLE votes (
            id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
            dilemma_id UUID NOT NULL REFERENCES dilemmas(id) ON DELETE CASCADE,
            user_id BIGINT NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
            choice TEXT NOT NULL CHECK (choice IN ('a', 'b')),
            voted_at TIMESTAMPTZ DEFAULT NOW(),
            UNIQUE(dilemma_id, user_id)
        );
    END IF;
END $$;

-- ============================================================================
-- STEP 2: Temporarily disable RLS for seeding
-- ============================================================================

ALTER TABLE dilemmas DISABLE ROW LEVEL SECURITY;
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE votes DISABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 3: Clear existing data (optional - comment out if you want to keep)
-- ============================================================================

DELETE FROM votes;
DELETE FROM users;
DELETE FROM dilemmas;

-- ============================================================================
-- STEP 4: Insert all 30 dilemmas
-- ============================================================================

INSERT INTO dilemmas (option_a, option_b, category) VALUES
('Всегда знать, когда кто-то тебе врёт', 'Всегда уметь идеально врать самому', 'social'),
('Иметь возможность перемотать время на 10 минут назад раз в день', 'Увидеть на 10 минут вперёд раз в день', 'superpower'),
('Жить в мире без музыки', 'Жить в мире без фильмов и сериалов', 'philosophical'),
('Всегда застревать в пробках', 'Всегда получать медленный интернет', 'practical'),
('Уметь говорить со всеми животными', 'Уметь говорить на всех языках мира', 'superpower'),
('Получать 100000 рублей в месяц, но не работать', 'Работать на любимой работе за 50000 рублей', 'money'),
('Всегда быть на 10 минут раньше', 'Всегда находить лучшее парковочное место', 'practical'),
('Читать мысли других людей, но не уметь отключить это', 'Все люди могут читать твои мысли', 'superpower'),
('Жить 200 лет в среднем здоровье', 'Жить 80 лет в отличном здоровье', 'philosophical'),
('Находить 5000 рублей в кармане каждое утро', 'Находить 20000 рублей где-то в доме каждый день (хорошо спрятаны)', 'money'),
('Иметь возможность летать, но только со скоростью бега', 'Бегать со скоростью 200 км/ч', 'superpower'),
('Никогда не спать (и не уставать)', 'Спать сколько угодно без последствий для работы/учёбы', 'practical'),
('Быть самым умным человеком, но все считают тебя глупым', 'Быть средним по уму, но все считают тебя гением', 'social'),
('Есть всё что угодно и не толстеть', 'Нужно спать только 2 часа в день', 'practical'),
('Забыть все прочитанные книги и перечитать их заново', 'Забыть все просмотренные фильмы и пересмотреть их заново', 'philosophical'),
('Телефон всегда заряжен на 100%', 'Идеальный бесплатный интернет везде', 'practical'),
('Знать дату своей смерти', 'Знать причину своей смерти', 'philosophical'),
('Отменить одно своё решение из прошлого', 'Увидеть одно решение, которое ты примешь в будущем', 'philosophical'),
('Всегда выигрывать в спорах, но потерять всех друзей', 'Никогда не выигрывать в спорах, но иметь крепкую дружбу', 'social'),
('Уметь становиться невидимым', 'Уметь читать мысли', 'superpower'),
('Иметь домашнего дракона размером с кошку', 'Иметь домашнего единорога размером с лошадь', 'funny'),
('Жить в мире без боли, но и без удовольствий', 'Жить в мире с болью и удовольствиями как сейчас', 'philosophical'),
('Получить 10 миллионов рублей сейчас', 'Получать 150000 рублей каждый месяц пожизненно', 'money'),
('Все твои рубашки всегда идеально выглажены', 'Всегда находить вещи с первого раза', 'practical'),
('Мгновенно осваивать любой музыкальный инструмент', 'Мгновенно осваивать любой вид спорта', 'superpower'),
('Застрять в лифте с лучшим другом на 24 часа', 'Застрять в лифте с незнакомцем на 2 часа', 'social'),
('Жить без чувства голода (но надо есть)', 'Жить без чувства жажды (но надо пить)', 'practical'),
('Быть известным, но бедным', 'Быть богатым, но никому не известным', 'social'),
('Твои носки всегда сухие и тёплые', 'Твой кофе/чай всегда идеальной температуры', 'funny'),
('Путешествовать в прошлое, но не возвращаться', 'Путешествовать в будущее, но не возвращаться', 'philosophical');

-- ============================================================================
-- STEP 5: Set first dilemma as today's active dilemma
-- ============================================================================

UPDATE dilemmas
SET date = CURRENT_DATE
WHERE id = (SELECT id FROM dilemmas WHERE date IS NULL LIMIT 1);

-- ============================================================================
-- STEP 6: Re-enable RLS with proper policies
-- ============================================================================

-- Enable RLS
ALTER TABLE dilemmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if any
DROP POLICY IF EXISTS "Service role has full access to dilemmas" ON dilemmas;
DROP POLICY IF EXISTS "Service role has full access to users" ON users;
DROP POLICY IF EXISTS "Service role has full access to votes" ON votes;

DROP POLICY IF EXISTS "Public read access to dilemmas" ON dilemmas;
DROP POLICY IF EXISTS "Public read/write access to users" ON users;
DROP POLICY IF EXISTS "Public read/write access to votes" ON votes;

-- Create policies for service role (used by bot)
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

-- Create policies for anon role (public access - allows bot to work)
CREATE POLICY "Public read access to dilemmas"
    ON dilemmas
    FOR SELECT
    TO anon, authenticated
    USING (TRUE);

CREATE POLICY "Public read/write access to users"
    ON users
    FOR ALL
    TO anon, authenticated
    USING (TRUE)
    WITH CHECK (TRUE);

CREATE POLICY "Public read/write access to votes"
    ON votes
    FOR ALL
    TO anon, authenticated
    USING (TRUE)
    WITH CHECK (TRUE);

-- ============================================================================
-- STEP 7: Verify setup
-- ============================================================================

-- Count dilemmas
SELECT COUNT(*) as total_dilemmas FROM dilemmas;

-- Show today's dilemma
SELECT id, option_a, option_b, date FROM dilemmas WHERE date = CURRENT_DATE;

-- Show all dilemmas (first 5)
SELECT id, LEFT(option_a, 50) as option_a_preview, category, date
FROM dilemmas
ORDER BY created_at
LIMIT 5;

SELECT '✅ Setup complete!' as status;
