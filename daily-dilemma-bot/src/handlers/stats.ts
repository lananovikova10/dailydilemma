import type { CommandContext, Context } from 'grammy';
import { getUserByTelegramId } from '../services/user.js';
import { formatStatsMessage } from '../lib/formatters.js';
import { logError, retryWithBackoff, isRetryableDatabaseError } from '../lib/errors.js';

/**
 * Handle /stats command
 */
export async function handleStats(ctx: CommandContext<Context>): Promise<void> {
  try {
    const userId = ctx.from?.id;

    if (!userId) {
      await ctx.reply('Ошибка: не удалось получить информацию о пользователе.');
      return;
    }

    // Get user data with retry
    const user = await retryWithBackoff(
      () => getUserByTelegramId(userId),
      {
        maxRetries: 3,
        shouldRetry: (error) => isRetryableDatabaseError(error),
      }
    );

    if (!user) {
      await ctx.reply('Сначала начни использовать бота командой /start');
      return;
    }

    // Format and send stats message
    const message = formatStatsMessage(user);

    await ctx.reply(message, { parse_mode: 'HTML' });
  } catch (error) {
    logError('handleStats', error, { userId: ctx.from?.id });
    await ctx.reply('Не удалось загрузить статистику. Попробуй позже.').catch(() => {});
  }
}
