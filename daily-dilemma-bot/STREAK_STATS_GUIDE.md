# Streak Display and Statistics Guide

## Overview

Enhanced streak mechanics with milestone celebrations and comprehensive user statistics tracking.

## Streak Milestones

The bot celebrates special streak achievements with custom messages:

### Milestone Messages

1. **7 days (1 week)**
   ```
   🔥 7 дней — 1 неделя! 🎉
   🎉 Отлично! Ты решил 7 дилемм подряд! Вот это да!
   ```

2. **30 days (1 month)**
   ```
   🔥 30 дней — 1 месяц! 🏆
   🎉 Великолепно! Ты решил 30 дилемм подряд! А ты предан игре!
   ```

3. **100 days**
   ```
   🔥 100 дней — ЛЕГЕН (подождите) ДАРНО! 👑
   🎉 Невероятно! Ты решил 100 дилемм подряд! Ты настоящая легенда дилемм!
   ```

### Normal Streaks

For non-milestone streaks:
```
🔥 5 дней
🔥 12 дней
🔥 45 дней
```

## Enhanced /stats Command

Shows comprehensive user statistics:

```
📊 Твоя статистика

Текущая серия: 🔥 12 дней
Самая длинная серия: 🏆 23 дней
Всего ответов: 45
Участник игры с: Янв 15, 2025

Большинство голосов: 28 (62%)
Меньшинство голосов: 17 (38%)
```

### Statistics Tracked

- **Текущая серия**: Current consecutive days streak
- **Самая длинная серия**: Longest consecutive days streak achieved
- **Всего ответов**: Total number of votes submitted
- **Участник игры с**: User registration date
- **Большинство голосов**: Times user voted with the majority
- **Меньшинство голосов**: Times user voted with the minority

## Database Schema Changes

### New Fields in `users` Table

From migration 003:
```sql
total_votes INTEGER DEFAULT 0
majority_count INTEGER DEFAULT 0
minority_count INTEGER DEFAULT 0
```

From migration 002:
```sql
last_notified_at TIMESTAMPTZ
```

### Updated `submit_vote` Function

From migration 004:
- Automatically tracks majority/minority votes
- Updates `total_votes`, `majority_count`, `minority_count`
- Calculates if user's vote is with majority or minority
- Returns vote counts and user's new streak

## Implementation Details

### Streak Formatting (`src/lib/streaks.ts`)

```typescript
formatStreak(12)           // Returns: "🔥 12 дней"
formatStreak(7)            // Returns: "🔥 7 дней — 1 неделя! 🎉"
formatStreak(30)           // Returns: "🔥 30 дней — 1 месяц! 🏆"
formatStreak(100)          // Returns: "🔥 100 дней — ЛЕГЕН (подождите) ДАРНО! 👑"

getMilestoneCelebration(7)  // Returns celebration message
isMilestone(30)             // Returns true
```

### Russian Date Formatting

```typescript
formatRussianDate(new Date('2025-01-15'))
// Returns: "Янв 15, 2025"
```

### Russian Pluralization

Correctly handles Russian grammar for days:
- 1 день (1 day)
- 2, 3, 4 дня (2-4 days)
- 5, 6, ..., 20 дней (5-20 days)
- 21 день (21 day)
- 22, 23, 24 дня (22-24 days)
- And so on...

## Results Message Enhancement

When a user votes, the results message now shows:

**Before milestone:**
```
🤔 Я бы лучше...

🅰️ Находить 5000 рублей в кармане каждое утро
██████░░░░ 60% (6)

🅱️ Находить 20000 рублей где-то в доме каждый день
████░░░░░░ 40% (4)

✅ Ты выбрал: A
🔥 5 дней
```

**At milestone (7 days):**
```
🤔 Я бы лучше...

🅰️ Находить 5000 рублей в кармане каждое утро
██████░░░░ 60% (6)

🅱️ Находить 20000 рублей где-то в доме каждый день
████░░░░░░ 40% (4)

✅ Ты выбрал: A
🔥 7 дней — 1 неделя! 🎉

🎉 Отлично! Ты решил 7 дилемм подряд! Вот это да!
```

## Majority/Minority Calculation

The `submit_vote` function automatically determines if a vote is with the majority:

1. **After voting**, count all votes for the dilemma
2. If user voted 'a' and votes_a >= votes_b: **majority**
3. If user voted 'b' and votes_b >= votes_a: **majority**
4. Otherwise: **minority**
5. First voter has no majority/minority (not enough data)

## Setup Steps

1. **Run migrations in order**:
   ```sql
   -- In Supabase SQL Editor:
   -- 1. migrations/001_initial_schema.sql (already done)
   -- 2. migrations/002_add_notification_tracking.sql (already done)
   -- 3. migrations/003_add_detailed_statistics.sql
   -- 4. migrations/004_update_submit_vote_with_stats.sql
   ```

2. **Restart the bot**:
   ```bash
   npm run dev
   ```

3. **Test the features**:
   - Vote on a dilemma
   - Check results message shows streak
   - Run `/stats` to see comprehensive statistics
   - Reach milestone (7/30/100 days) to see celebration

## Testing Milestones

To test milestone celebrations without waiting:

1. **Manually set streak in database**:
   ```sql
   UPDATE users
   SET current_streak = 6,
       last_vote_date = CURRENT_DATE - INTERVAL '1 day'
   WHERE user_id = YOUR_TELEGRAM_ID;
   ```

2. **Vote on today's dilemma** - will increment to 7 and show milestone

3. **Check the results** - should show celebration message

## File Changes

### New Files
- `src/lib/streaks.ts` - Streak formatting and milestone utilities
- `migrations/003_add_detailed_statistics.sql` - Add stats fields
- `migrations/004_update_submit_vote_with_stats.sql` - Update vote function

### Modified Files
- `src/lib/formatters.ts` - Enhanced with milestone display
- `src/handlers/stats.ts` - Shows comprehensive statistics
- `src/types/index.ts` - Updated User interface

## Monitoring Statistics

Check user statistics in Supabase:

```sql
-- Users with longest streaks
SELECT user_id, username, current_streak, longest_streak
FROM users
ORDER BY longest_streak DESC
LIMIT 10;

-- Majority/minority distribution
SELECT
  SUM(majority_count) as total_majority,
  SUM(minority_count) as total_minority,
  ROUND(AVG((majority_count::float / NULLIF(total_votes, 0)) * 100), 2) as avg_majority_percent
FROM users
WHERE total_votes > 0;

-- Milestone achievements (users who hit milestones)
SELECT user_id, username, longest_streak,
  CASE
    WHEN longest_streak >= 100 THEN 'Legendary (100+)'
    WHEN longest_streak >= 30 THEN 'Monthly (30+)'
    WHEN longest_streak >= 7 THEN 'Weekly (7+)'
    ELSE 'Building'
  END as milestone_tier
FROM users
ORDER BY longest_streak DESC;
```
