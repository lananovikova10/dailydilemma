# Schema Update Guide

The Supabase schema has been designed with the following structure. This guide shows how to update the bot code to work with the new schema.

## Schema Changes Summary

### Key Differences from Initial Implementation

1. **UUID Primary Keys** - All tables use UUID instead of integer IDs
2. **Simplified Dilemma Scheduling** - Uses `date` field instead of `active_date`
3. **Database Functions** - Business logic moved to PostgreSQL functions
4. **User ID as Primary Key** - `users.user_id` is now the primary key (no separate `id`)

## Required Code Updates

### 1. Type Definitions (`src/types/index.ts`)

Update the `Dilemma` interface:

```typescript
export interface Dilemma {
  id: string;  // Changed from number to string (UUID)
  date: string | null;  // Changed from active_date
  option_a: string;
  option_b: string;
  category: DilemmaCategory;
  difficulty?: DilemmaDifficulty;  // Optional since not in new schema
  source?: string;  // Optional since not in new schema
  created_at: string;
}
```

Update the `User` interface:

```typescript
export interface User {
  user_id: number;  // Now the primary key (no separate id field)
  username?: string;
  first_name?: string;
  last_name?: string;
  language_code?: string;
  notifications_enabled: boolean;
  current_streak: number;
  longest_streak: number;
  last_vote_date: string | null;
  created_at: string;
}
```

Update the `Vote` interface:

```typescript
export interface Vote {
  id: string;  // Changed from number to string (UUID)
  user_id: number;
  dilemma_id: string;  // Changed from number to string (UUID)
  choice: 'a' | 'b';
  voted_at: string;
}
```

### 2. Dilemma Service (`src/services/dilemma.ts`)

Replace with database function calls:

```typescript
/**
 * Get today's active dilemma using database function
 */
export async function getTodaysDilemma(): Promise<Dilemma | null> {
  const { data, error } = await supabase
    .rpc('get_today_dilemma')
    .single();

  if (error) {
    console.error('Error fetching today\'s dilemma:', error);
    return null;
  }

  return data;
}

/**
 * Get dilemma by ID
 */
export async function getDilemmaById(id: string): Promise<Dilemma | null> {
  const { data, error } = await supabase
    .from('dilemmas')
    .select('*')
    .eq('id', id)
    .single();

  if (error) {
    console.error('Error fetching dilemma:', error);
    return null;
  }

  return data;
}

/**
 * Get a random unscheduled dilemma
 */
export async function getRandomUnscheduledDilemma(): Promise<Dilemma | null> {
  const { data, error } = await supabase
    .from('dilemmas')
    .select('*')
    .is('date', null)
    .limit(1)
    .single();

  if (error) {
    console.error('Error fetching random dilemma:', error);
    return null;
  }

  return data;
}

/**
 * Set dilemma as active for a specific date
 */
export async function setDilemmaActive(dilemmaId: string, date: string): Promise<boolean> {
  const { error } = await supabase
    .from('dilemmas')
    .update({ date })
    .eq('id', dilemmaId);

  if (error) {
    console.error('Error setting dilemma active:', error);
    return false;
  }

  return true;
}

/**
 * Schedule next dilemma for tomorrow
 */
export async function scheduleNextDilemma(): Promise<void> {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowDate = tomorrow.toISOString().split('T')[0];

  // Check if tomorrow already has a dilemma
  const { data: existing } = await supabase
    .from('dilemmas')
    .select('id')
    .eq('date', tomorrowDate)
    .single();

  if (existing) {
    console.log('Tomorrow\'s dilemma already scheduled');
    return;
  }

  // Get random unscheduled dilemma
  const dilemma = await getRandomUnscheduledDilemma();

  if (!dilemma) {
    console.error('No unscheduled dilemmas available');
    return;
  }

  // Schedule it for tomorrow
  await setDilemmaActive(dilemma.id, tomorrowDate);
  console.log(`Scheduled dilemma ${dilemma.id} for ${tomorrowDate}`);
}
```

### 3. User Service (`src/services/user.ts`)

Update to use database function for upsert:

```typescript
/**
 * Get or create user using database function
 */
export async function getOrCreateUser(
  telegramId: number,
  username?: string,
  firstName?: string,
  lastName?: string,
  languageCode?: string
): Promise<User | null> {
  const { data, error } = await supabase
    .rpc('upsert_user', {
      p_user_id: telegramId,
      p_username: username || null,
      p_first_name: firstName || null,
      p_language_code: languageCode || null,
    })
    .single();

  if (error) {
    console.error('Error upserting user:', error);
    return null;
  }

  return data;
}

/**
 * Get user by Telegram ID
 */
export async function getUserByTelegramId(telegramId: number): Promise<User | null> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('user_id', telegramId)
    .single();

  if (error) {
    console.error('Error fetching user:', error);
    return null;
  }

  return data;
}

/**
 * Get user streak information
 */
export async function getUserStreak(userId: number): Promise<UserStreak | null> {
  const user = await getUserByTelegramId(userId);

  if (!user) return null;

  return {
    current_streak: user.current_streak,
    longest_streak: user.longest_streak,
    last_vote_date: user.last_vote_date || '',
  };
}

/**
 * Toggle user notifications
 */
export async function toggleNotifications(
  userId: number,
  enabled: boolean
): Promise<boolean> {
  const { error } = await supabase
    .from('users')
    .update({ notifications_enabled: enabled })
    .eq('user_id', userId);

  if (error) {
    console.error('Error toggling notifications:', error);
    return false;
  }

  return true;
}

/**
 * Get all users with notifications enabled
 */
export async function getUsersWithNotifications(): Promise<User[]> {
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('notifications_enabled', true);

  if (error) {
    console.error('Error fetching users with notifications:', error);
    return [];
  }

  return data || [];
}
```

### 4. Vote Service (`src/services/vote.ts`)

Use database function for voting:

```typescript
/**
 * Submit a vote using database function
 * The function handles streak updates automatically
 */
export async function submitVote(
  userId: number,
  dilemmaId: string,
  choice: 'a' | 'b'
): Promise<{ success: boolean; newStreak: number }> {
  const { data, error } = await supabase
    .rpc('submit_vote', {
      p_dilemma_id: dilemmaId,
      p_user_id: userId,
      p_choice: choice,
    })
    .single();

  if (error) {
    console.error('Error submitting vote:', error);
    return { success: false, newStreak: 0 };
  }

  return {
    success: data.success,
    newStreak: data.new_streak,
  };
}

/**
 * Get user's vote for a specific dilemma using database function
 */
export async function getUserVoteForDilemma(
  userId: number,
  dilemmaId: string
): Promise<'a' | 'b' | null> {
  const { data, error } = await supabase
    .rpc('get_user_vote', {
      p_dilemma_id: dilemmaId,
      p_user_id: userId,
    });

  if (error) {
    console.error('Error fetching user vote:', error);
    return null;
  }

  return data;
}

/**
 * Get voting statistics for a dilemma using database function
 */
export async function getDilemmaStats(dilemmaId: string): Promise<DilemmaStats> {
  const { data, error } = await supabase
    .rpc('get_vote_counts', {
      p_dilemma_id: dilemmaId,
    })
    .single();

  if (error) {
    console.error('Error fetching dilemma stats:', error);
    return {
      dilemma_id: dilemmaId,
      total_votes: 0,
      votes_a: 0,
      votes_b: 0,
      percentage_a: 0,
      percentage_b: 0,
    };
  }

  return {
    dilemma_id: dilemmaId,
    total_votes: data.total,
    votes_a: data.a_count,
    votes_b: data.b_count,
    percentage_a: data.total > 0 ? (data.a_count / data.total) * 100 : 0,
    percentage_b: data.total > 0 ? (data.b_count / data.total) * 100 : 0,
  };
}

/**
 * Check if user has voted today
 */
export async function hasUserVotedToday(userId: number): Promise<boolean> {
  const user = await getUserByTelegramId(userId);

  if (!user || !user.last_vote_date) {
    return false;
  }

  const today = new Date().toISOString().split('T')[0];
  return user.last_vote_date === today;
}
```

### 5. Handler Updates

In handlers, update references to use string IDs:

```typescript
// In vote.ts handler
const dilemmaId = parts[1]; // Already a string UUID, no parseInt needed

// In stats.ts handler
const totalVotes = user.current_streak; // Adjust based on your stats needs
```

## Migration Checklist

- [ ] Apply SQL migration to Supabase
- [ ] Update type definitions in `src/types/index.ts`
- [ ] Update `src/types/database.ts` (generate from Supabase)
- [ ] Update `src/services/dilemma.ts`
- [ ] Update `src/services/user.ts`
- [ ] Update `src/services/vote.ts`
- [ ] Update handlers if needed
- [ ] Update seed script (already done)
- [ ] Test all functionality
- [ ] Deploy

## Testing After Migration

1. **Test dilemma retrieval:**
   ```typescript
   const dilemma = await getTodaysDilemma();
   console.log(dilemma);
   ```

2. **Test user creation:**
   ```typescript
   const user = await getOrCreateUser(123456, 'testuser', 'Test');
   console.log(user);
   ```

3. **Test voting:**
   ```typescript
   const result = await submitVote(123456, dilemmaId, 'a');
   console.log('Vote result:', result);
   ```

4. **Test stats:**
   ```typescript
   const stats = await getDilemmaStats(dilemmaId);
   console.log('Stats:', stats);
   ```

## Benefits of New Schema

1. **Performance** - Database functions reduce round trips
2. **Data Integrity** - Streak logic in database ensures consistency
3. **Scalability** - UUID primary keys are distributed-friendly
4. **Maintainability** - Business logic centralized in database
5. **Type Safety** - Supabase type generation works better with proper schema

## Notes

- The database functions handle streak calculation automatically
- UUID IDs are strings in TypeScript/JavaScript
- All database logic is atomic (no race conditions)
- Functions use PostgreSQL's native date handling
