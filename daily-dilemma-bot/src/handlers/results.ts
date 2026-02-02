import type { CommandContext, Context } from 'grammy';
import { getTodaysDilemma } from '../services/dilemma.js';
import { getDilemmaStats, getUserVoteForDilemma } from '../services/vote.js';
import { formatDilemmaResults } from '../lib/formatters.js';
import { logError, retryWithBackoff, isRetryableDatabaseError } from '../lib/errors.js';

/**
 * Handle /results command
 * Shows current voting statistics for today's dilemma
 */
export async function handleResults(ctx: CommandContext<Context>): Promise<void> {
  try {
    const userId = ctx.from?.id;

    if (!userId) {
      await ctx.reply('Ошибка: не удалось получить информацию о пользователе.');
      return;
    }

    console.log(`📊 User ${userId} requested results`);

    // Get today's dilemma
    const dilemma = await retryWithBackoff(
      () => getTodaysDilemma(),
      {
        maxRetries: 3,
        shouldRetry: (error) => isRetryableDatabaseError(error),
      }
    );

    if (!dilemma) {
      await ctx.reply('😴 На сегодня дилеммы кончились! Возвращайся завтра');
      return;
    }

    // Get current voting statistics
    const stats = await getDilemmaStats(dilemma.id);

    if (stats.total_votes === 0) {
      await ctx.reply(
        '🤔 <b>Сегодняшняя дилемма</b>\n\n' +
        `🅰️ ${dilemma.option_a}\n\n` +
        `🅱️ ${dilemma.option_b}\n\n` +
        '📊 Пока никто не проголосовал. Будь первым! /start',
        { parse_mode: 'HTML' }
      );
      return;
    }

    // Check if user has voted
    const userVote = await getUserVoteForDilemma(userId, dilemma.id);

    // Format and send results message
    const message = formatDilemmaResults(dilemma, stats, userVote?.choice as 'a' | 'b' | undefined);

    await ctx.reply(message, { parse_mode: 'HTML' });
  } catch (error) {
    logError('handleResults', error, { userId: ctx.from?.id });
    await ctx.reply('Не удалось загрузить результаты. Попробуй позже.').catch(() => {});
  }
}
