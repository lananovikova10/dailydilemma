-- Manual seed script to add a dilemma for today
-- Run this directly in Supabase SQL Editor
-- This bypasses RLS since you're running as admin

-- First, let's check if we have any dilemmas
DO $$
DECLARE
  dilemma_count INTEGER;
BEGIN
  SELECT COUNT(*) INTO dilemma_count FROM dilemmas;
  RAISE NOTICE 'Current dilemmas in database: %', dilemma_count;
END $$;

-- Insert a few sample dilemmas if table is empty
INSERT INTO dilemmas (option_a, option_b, category)
SELECT * FROM (VALUES
  ('Иметь возможность летать, но только со скоростью ходьбы', 'Быть невидимым, но только когда никто не смотрит', 'superpower'),
  ('Знать дату своей смерти', 'Знать причину своей смерти', 'philosophical'),
  ('Получить 1 миллион рублей сейчас', 'Получать по 100 тысяч рублей каждый месяц до конца жизни', 'money'),
  ('Жить без музыки', 'Жить без телевизора и фильмов', 'practical'),
  ('Уметь говорить со всеми животными', 'Уметь говорить на всех человеческих языках', 'superpower')
) AS v(option_a, option_b, category)
WHERE NOT EXISTS (SELECT 1 FROM dilemmas LIMIT 1);

-- Schedule today's dilemma
DO $$
DECLARE
  dilemma_id UUID;
  today_date DATE := CURRENT_DATE;
BEGIN
  -- Check if today already has a dilemma
  IF EXISTS (SELECT 1 FROM dilemmas WHERE date = today_date) THEN
    RAISE NOTICE 'Today already has a dilemma scheduled';
  ELSE
    -- Get a random unscheduled dilemma
    SELECT id INTO dilemma_id
    FROM dilemmas
    WHERE date IS NULL
    ORDER BY RANDOM()
    LIMIT 1;

    IF dilemma_id IS NOT NULL THEN
      -- Schedule it for today
      UPDATE dilemmas
      SET date = today_date
      WHERE id = dilemma_id;

      RAISE NOTICE 'Successfully scheduled dilemma % for today (%)', dilemma_id, today_date;
    ELSE
      RAISE NOTICE 'ERROR: No unscheduled dilemmas available!';
    END IF;
  END IF;
END $$;

-- Verify today's dilemma
SELECT
  id,
  date,
  LEFT(option_a, 50) || '...' as option_a_preview,
  LEFT(option_b, 50) || '...' as option_b_preview,
  category
FROM dilemmas
WHERE date = CURRENT_DATE;
