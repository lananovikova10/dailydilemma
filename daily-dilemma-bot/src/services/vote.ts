import { supabase } from '../lib/supabase.js';
import type { Vote, DilemmaStats } from '../types/index.js';

interface SubmitVoteResult {
  success: boolean;
  newStreak: number;
  a_count: number;
  b_count: number;
  total: number;
}

/**
 * Submit a vote for a dilemma using database function
 */
export async function submitVote(
  userId: number,
  dilemmaId: string,
  choice: 'a' | 'b'
): Promise<SubmitVoteResult> {
  const { data, error } = await supabase
    .rpc('submit_vote', {
      p_dilemma_id: dilemmaId,
      p_user_id: userId,
      p_choice: choice,
    })
    .single();

  if (error) {
    console.error('Error submitting vote:', error);
    return {
      success: false,
      newStreak: 0,
      a_count: 0,
      b_count: 0,
      total: 0,
    };
  }

  return {
    success: data.success,
    newStreak: data.new_streak,
    a_count: data.a_count,
    b_count: data.b_count,
    total: data.total,
  };
}

/**
 * Get user's vote for a specific dilemma
 */
export async function getUserVoteForDilemma(
  userId: number,
  dilemmaId: string
): Promise<Vote | null> {
  const { data, error } = await supabase
    .from('votes')
    .select('*')
    .eq('user_id', userId)
    .eq('dilemma_id', dilemmaId)
    .single();

  if (error && error.code !== 'PGRST116') {
    // PGRST116 is "no rows returned", which is expected
    console.error('Error fetching user vote:', error);
  }

  return data || null;
}

/**
 * Get voting statistics for a dilemma
 */
export async function getDilemmaStats(dilemmaId: string): Promise<DilemmaStats> {
  const { data: votes, error } = await supabase
    .from('votes')
    .select('choice')
    .eq('dilemma_id', dilemmaId);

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

  const totalVotes = votes?.length || 0;
  const votesA = votes?.filter((v) => v.choice === 'a').length || 0;
  const votesB = votes?.filter((v) => v.choice === 'b').length || 0;

  return {
    dilemma_id: dilemmaId,
    total_votes: totalVotes,
    votes_a: votesA,
    votes_b: votesB,
    percentage_a: totalVotes > 0 ? (votesA / totalVotes) * 100 : 0,
    percentage_b: totalVotes > 0 ? (votesB / totalVotes) * 100 : 0,
  };
}

/**
 * Check if user has voted today
 */
export async function hasUserVotedToday(userId: number): Promise<boolean> {
  const today = new Date().toISOString().split('T')[0];
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('votes')
    .select('id')
    .eq('user_id', userId)
    .gte('voted_at', today)
    .lt('voted_at', tomorrowStr)
    .limit(1);

  if (error) {
    console.error('Error checking if user voted today:', error);
    return false;
  }

  return (data?.length || 0) > 0;
}
