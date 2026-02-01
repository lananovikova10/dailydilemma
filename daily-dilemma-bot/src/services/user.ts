import { supabase } from '../lib/supabase.js';
import type { User, UserStreak } from '../types/index.js';

/**
 * Get or create user
 */
export async function getOrCreateUser(
  telegramId: number,
  username?: string,
  firstName?: string,
  languageCode?: string
): Promise<User | null> {
  // Try to get existing user
  const { data: existing } = await supabase
    .from('users')
    .select('*')
    .eq('user_id', telegramId)
    .single();

  if (existing) {
    return existing;
  }

  // Create new user
  const { data: newUser, error } = await supabase
    .from('users')
    .insert({
      user_id: telegramId,
      username,
      first_name: firstName,
      language_code: languageCode,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating user:', error);
    return null;
  }

  return newUser;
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

  if (error && error.code !== 'PGRST116') {
    console.error('Error fetching user:', error);
    return null;
  }

  return data;
}

/**
 * Update user streak
 */
export async function updateUserStreak(userId: number): Promise<void> {
  const user = await getUserByTelegramId(userId);

  if (!user) return;

  const now = new Date();
  const lastVote = user.last_active ? new Date(user.last_active) : null;

  let newStreak = user.streak || 0;

  if (lastVote) {
    const daysDiff = Math.floor(
      (now.getTime() - lastVote.getTime()) / (1000 * 60 * 60 * 24)
    );

    if (daysDiff === 1) {
      // Consecutive day
      newStreak += 1;
    } else if (daysDiff > 1) {
      // Streak broken
      newStreak = 1;
    }
    // Same day: don't change streak
  } else {
    // First vote
    newStreak = 1;
  }

  await supabase
    .from('users')
    .update({
      streak: newStreak,
      last_active: now.toISOString(),
    })
    .eq('user_id', userId);
}

/**
 * Increment user's total votes
 */
export async function incrementUserVotes(userId: number): Promise<void> {
  const { data: user } = await supabase
    .from('users')
    .select('total_votes')
    .eq('user_id', userId)
    .single();

  if (user) {
    await supabase
      .from('users')
      .update({ total_votes: (user.total_votes || 0) + 1 })
      .eq('user_id', userId);
  }
}

/**
 * Get user streak information
 */
export async function getUserStreak(userId: number): Promise<UserStreak | null> {
  const user = await getUserByTelegramId(userId);

  if (!user) return null;

  // Calculate longest streak from vote history
  const { data: votes } = await supabase
    .from('votes')
    .select('voted_at')
    .eq('user_id', userId)
    .order('voted_at', { ascending: true });

  let longestStreak = 0;
  let currentCalculatedStreak = 0;
  let lastDate: Date | null = null;

  if (votes) {
    for (const vote of votes) {
      const voteDate = new Date(vote.voted_at);

      if (!lastDate) {
        currentCalculatedStreak = 1;
      } else {
        const daysDiff = Math.floor(
          (voteDate.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24)
        );

        if (daysDiff === 1) {
          currentCalculatedStreak += 1;
        } else if (daysDiff > 1) {
          longestStreak = Math.max(longestStreak, currentCalculatedStreak);
          currentCalculatedStreak = 1;
        }
      }

      lastDate = voteDate;
    }

    longestStreak = Math.max(longestStreak, currentCalculatedStreak);
  }

  return {
    current_streak: user.streak || 0,
    longest_streak: longestStreak,
    last_vote_date: user.last_active,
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
 * Update last notified timestamp
 */
export async function updateLastNotified(userId: number): Promise<void> {
  const { error } = await supabase
    .from('users')
    .update({ last_notified_at: new Date().toISOString() })
    .eq('user_id', userId);

  if (error) {
    console.error('Error updating last_notified_at:', error);
  }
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
