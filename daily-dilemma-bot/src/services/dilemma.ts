import { supabase } from '../lib/supabase.js';
import type { Dilemma } from '../types/index.js';

/**
 * Get today's active dilemma
 */
export async function getTodaysDilemma(): Promise<Dilemma | null> {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('dilemmas')
    .select('*')
    .eq('date', today)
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
 * Get a random unscheduled dilemma for daily rotation
 */
export async function getRandomUnscheduledDilemma(): Promise<Dilemma | null> {
  const { data, error } = await supabase
    .from('dilemmas')
    .select('*')
    .is('date', null)
    .limit(1);

  if (error) {
    console.error('Error fetching random dilemma:', error);
    return null;
  }

  if (!data || data.length === 0) {
    return null;
  }

  return data[0];
}

/**
 * Set dilemma as today's active dilemma
 */
export async function setDilemmaActive(dilemmaId: string, date: string): Promise<boolean> {
  const { error } = await supabase
    .from('dilemmas')
    .update({ date: date })
    .eq('id', dilemmaId);

  if (error) {
    console.error('Error setting dilemma active:', error);
    return false;
  }

  return true;
}

/**
 * Ensure today's dilemma is scheduled (run on startup)
 * This prevents the "no dilemmas" message when bot restarts
 */
export async function ensureTodaysDilemma(): Promise<void> {
  const today = new Date().toISOString().split('T')[0];

  // Check if today already has a dilemma
  const { data: existing } = await supabase
    .from('dilemmas')
    .select('id')
    .eq('date', today)
    .single();

  if (existing) {
    console.log(`✅ Today's dilemma already scheduled (${existing.id})`);
    return;
  }

  console.log('⚠️  No dilemma scheduled for today, scheduling one now...');

  // Get random unscheduled dilemma
  const dilemma = await getRandomUnscheduledDilemma();

  if (!dilemma) {
    console.error('❌ ERROR: No unscheduled dilemmas available! Please run: npm run seed');
    return;
  }

  // Schedule it for today
  await setDilemmaActive(dilemma.id, today);
  console.log(`✅ Scheduled dilemma ${dilemma.id} for today (${today})`);
}

/**
 * Get past dilemmas (already happened)
 * Returns dilemmas sorted by date descending (most recent first)
 */
export async function getPastDilemmas(limit: number = 10, offset: number = 0): Promise<Dilemma[]> {
  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await supabase
    .from('dilemmas')
    .select('*')
    .not('date', 'is', null)
    .lt('date', today)
    .order('date', { ascending: false })
    .range(offset, offset + limit - 1);

  if (error) {
    console.error('Error fetching past dilemmas:', error);
    return [];
  }

  return data || [];
}

/**
 * Get total count of past dilemmas
 */
export async function getPastDilemmasCount(): Promise<number> {
  const today = new Date().toISOString().split('T')[0];

  const { count, error } = await supabase
    .from('dilemmas')
    .select('*', { count: 'exact', head: true })
    .not('date', 'is', null)
    .lt('date', today);

  if (error) {
    console.error('Error counting past dilemmas:', error);
    return 0;
  }

  return count || 0;
}

/**
 * Schedule next dilemma for tomorrow if not already scheduled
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
