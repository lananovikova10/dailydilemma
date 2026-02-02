import type { CommandContext, Context, CallbackQueryContext } from 'grammy';
import { InlineKeyboard } from 'grammy';
import { getPastDilemmas, getPastDilemmasCount } from '../services/dilemma.js';
import { getDilemmaStats, getUserVoteForDilemma } from '../services/vote.js';
import { formatHistoricalDilemma } from '../lib/formatters.js';
import { logError, retryWithBackoff, isRetryableDatabaseError } from '../lib/errors.js';

const PAGE_SIZE = 1; // Show one dilemma at a time

/**
 * Handle /history command
 * Shows past dilemmas with pagination
 */
export async function handleHistory(ctx: CommandContext<Context>): Promise<void> {
  try {
    const userId = ctx.from?.id;

    if (!userId) {
      await ctx.reply('Ошибка: не удалось получить информацию о пользователе.');
      return;
    }

    console.log(`📚 User ${userId} requested history`);

    // Get first page of past dilemmas
    await showHistoryPage(ctx, userId, 0);
  } catch (error) {
    logError('handleHistory', error, { userId: ctx.from?.id });
    await ctx.reply('Не удалось загрузить историю. Попробуй позже.').catch(() => {});
  }
}

/**
 * Handle history pagination callbacks
 */
export async function handleHistoryPagination(ctx: CallbackQueryContext<Context>): Promise<void> {
  try {
    const userId = ctx.from?.id;

    if (!userId) {
      await ctx.answerCallbackQuery('Ошибка: не удалось получить информацию о пользователе.');
      return;
    }

    // Parse callback data: history:page:X
    const callbackData = ctx.callbackQuery.data;
    const parts = callbackData.split(':');

    if (parts.length !== 3 || parts[0] !== 'history') {
      await ctx.answerCallbackQuery('Неверный формат данных');
      return;
    }

    const page = parseInt(parts[2], 10);

    if (isNaN(page) || page < 0) {
      await ctx.answerCallbackQuery('Неверный номер страницы');
      return;
    }

    // Show the requested page
    await showHistoryPage(ctx, userId, page, true);
    await ctx.answerCallbackQuery();
  } catch (error) {
    logError('handleHistoryPagination', error, { userId: ctx.from?.id });
    await ctx.answerCallbackQuery('Произошла ошибка').catch(() => {});
  }
}

/**
 * Show a specific page of history
 */
async function showHistoryPage(
  ctx: CommandContext<Context> | CallbackQueryContext<Context>,
  userId: number,
  page: number,
  isEdit: boolean = false
): Promise<void> {
  // Get total count
  const totalCount = await getPastDilemmasCount();

  if (totalCount === 0) {
    const message = '📚 История пока пуста. Начни голосовать, чтобы увидеть прошлые дилеммы!';
    if (isEdit && ctx.callbackQuery?.message) {
      await ctx.editMessageText(message);
    } else {
      await ctx.reply(message);
    }
    return;
  }

  // Calculate total pages
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  // Validate page number
  if (page >= totalPages) {
    page = totalPages - 1;
  }

  // Get dilemmas for this page
  const offset = page * PAGE_SIZE;
  const dilemmas = await retryWithBackoff(
    () => getPastDilemmas(PAGE_SIZE, offset),
    {
      maxRetries: 3,
      shouldRetry: (error) => isRetryableDatabaseError(error),
    }
  );

  if (dilemmas.length === 0) {
    const message = '📚 Не удалось загрузить дилеммы. Попробуй позже.';
    if (isEdit && ctx.callbackQuery?.message) {
      await ctx.editMessageText(message);
    } else {
      await ctx.reply(message);
    }
    return;
  }

  const dilemma = dilemmas[0];

  // Get voting statistics
  const stats = await getDilemmaStats(dilemma.id);

  // Check if user voted on this dilemma
  const userVote = await getUserVoteForDilemma(userId, dilemma.id);

  // Format message
  const message = formatHistoricalDilemma(
    dilemma,
    stats,
    userVote?.choice as 'a' | 'b' | undefined,
    { current: page + 1, total: totalPages }
  );

  // Create navigation keyboard
  const keyboard = new InlineKeyboard();

  if (page > 0) {
    keyboard.text('⬅️ Предыдущая', `history:page:${page - 1}`);
  }

  if (page < totalPages - 1) {
    keyboard.text('Следующая ➡️', `history:page:${page + 1}`);
  }

  // Send or edit message
  if (isEdit && ctx.callbackQuery?.message) {
    await ctx.editMessageText(message, {
      parse_mode: 'HTML',
      reply_markup: keyboard,
    });
  } else {
    await ctx.reply(message, {
      parse_mode: 'HTML',
      reply_markup: keyboard,
    });
  }
}
