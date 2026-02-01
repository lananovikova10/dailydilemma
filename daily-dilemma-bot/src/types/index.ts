/**
 * Type definitions for Daily Dilemma Bot
 */

export interface Dilemma {
  id: string;
  option_a: string;
  option_b: string;
  category: DilemmaCategory;
  date?: string;
  created_at?: string;
}

export type DilemmaCategory =
  | 'money'
  | 'superpower'
  | 'social'
  | 'philosophical'
  | 'practical'
  | 'funny';

export type DilemmaDifficulty = 'easy' | 'medium' | 'hard';

export interface User {
  user_id: number;
  username?: string;
  first_name?: string;
  language_code?: string;
  notifications_enabled: boolean;
  current_streak: number;
  longest_streak: number;
  last_vote_date?: string;
  created_at: string;
  total_votes: number;
  majority_count: number;
  minority_count: number;
  last_notified_at?: string;
}

export interface Vote {
  id: string;
  user_id: number;
  dilemma_id: string;
  choice: 'a' | 'b';
  voted_at: string;
}

export interface DilemmaStats {
  dilemma_id: string;
  total_votes: number;
  votes_a: number;
  votes_b: number;
  percentage_a: number;
  percentage_b: number;
}

export interface UserStreak {
  current_streak: number;
  longest_streak: number;
  last_vote_date: string;
}

export interface BotConfig {
  botToken: string;
  supabaseUrl: string;
  supabaseServiceKey: string;
  notificationCron: string;
  nodeEnv: string;
}
