import type { CallbackQueryContext, Context } from 'grammy';
import { InlineKeyboard } from 'grammy';
import { submitVote, getDilemmaStats, getUserVoteForDilemma } from '../services/vote.js';
import { getDilemmaById, getTodaysDilemma } from '../services/dilemma.js';
import { getUserByTelegramId } from '../services/user.js';
import { formatDilemmaWithResults, formatDilemmaForVoting } from '../lib/formatters.js';
import { isValidCallbackData } from '../middleware/error.js';
import { logError, retryWithBackoff, isRetryableDatabaseError } from '../lib/errors.js';

/**
 * Handle vote callback queries
 * Format: vote:dilemmaId:choice
 */
export async function handleVote(ctx: CallbackQueryContext<Context>): Promise<void> {
  try {
    const data = ctx.callbackQuery.data;

    if (!data || !ctx.from) {
      await ctx.answerCallbackQuery({ text: 'Ошибка обработки голоса' });
      return;
    }

    // Validate callback data format
    if (!isValidCallbackData(data, 'vote:')) {
      logError('handleVote', new Error('Invalid callback data'), { data });
      await ctx.answerCallbackQuery({ text: 'Неверный формат данных' });
      return;
    }

    // Parse callback data
    const parts = data.split(':');

    if (parts.length !== 3 || parts[0] !== 'vote') {
      await ctx.answerCallbackQuery({ text: 'Неверный формат данных' });
      return;
    }

    const dilemmaId = parts[1]; // UUID string
    const choice = parts[2] as 'a' | 'b';

    if (!dilemmaId || !['a', 'b'].includes(choice)) {
      await ctx.answerCallbackQuery({ text: 'Неверные параметры голоса' });
      return;
    }

    // Check if dilemma exists and is still valid
    const dilemma = await getDilemmaById(dilemmaId);

    if (!dilemma) {
      await ctx.answerCallbackQuery({ text: 'Дилемма не найдена' });
      return;
    }

    // Check if this is an old dilemma (not today's)
    const today = new Date().toISOString().split('T')[0];
    if (dilemma.date && dilemma.date !== today) {
      // Old dilemma - send today's instead
      await ctx.answerCallbackQuery({ text: 'Эта дилемма устарела. Вот сегодняшняя:' });

      const todayDilemma = await getTodaysDilemma();
      if (todayDilemma) {
        const userVote = await getUserVoteForDilemma(ctx.from.id, todayDilemma.id);

        if (userVote) {
          // Already voted on today's dilemma - show results
          const stats = await getDilemmaStats(todayDilemma.id);
          const user = await getUserByTelegramId(ctx.from.id);
          const message = formatDilemmaWithResults(
            todayDilemma,
            stats,
            userVote.choice as 'a' | 'b',
            user?.current_streak || 0
          );
          const keyboard = new InlineKeyboard().text('📤 Поделиться', `share:${todayDilemma.id}`);
          await ctx.reply(message, { parse_mode: 'HTML', reply_markup: keyboard });
        } else {
          // Haven't voted yet - show voting buttons
          const message = formatDilemmaForVoting(todayDilemma);
          const keyboard = new InlineKeyboard()
            .text('A', `vote:${todayDilemma.id}:a`)
            .text('B', `vote:${todayDilemma.id}:b`);
          await ctx.reply(message, { parse_mode: 'HTML', reply_markup: keyboard });
        }
      }
      return;
    }

    // Check if user already voted
    const existingVote = await getUserVoteForDilemma(ctx.from.id, dilemmaId);
    const isUpdate = !!existingVote;

    // Submit vote with retry logic
    const result = await retryWithBackoff(
      () => submitVote(ctx.from.id, dilemmaId, choice),
      {
        maxRetries: 3,
        shouldRetry: (error) => isRetryableDatabaseError(error),
      }
    );

    if (!result.success) {
      await ctx.answerCallbackQuery({
        text: 'Ошибка при сохранении голоса. Попробуй позже.',
      });
      return;
    }

    // Get updated stats
    const stats = await getDilemmaStats(dilemmaId);

    // Get user's current streak (from result)
    const userStreak = result.newStreak;

    // Create message with results
    const message = formatDilemmaWithResults(dilemma, stats, choice, userStreak);

    // Create share keyboard
    const keyboard = new InlineKeyboard().text('📤 Поделиться', `share:${dilemma.id}`);

    // Update message with results
    try {
      await ctx.editMessageText(message, {
        parse_mode: 'HTML',
        reply_markup: keyboard,
      });
    } catch (error) {
      // If message editing fails (message too old or deleted), send a new message
      logError('handleVote', error, { context: 'editMessageText' });
      try {
        await ctx.reply(message, {
          parse_mode: 'HTML',
          reply_markup: keyboard,
        });
      } catch (replyError) {
        logError('handleVote', replyError, { context: 'reply fallback' });
      }
    }

    // Send callback answer
    const choiceText = choice === 'a' ? 'A' : 'B';
    const actionText = isUpdate ? 'изменён' : 'принят';
    const streakText = !isUpdate && result.newStreak > 1 ? ` 🔥 Серия: ${result.newStreak}!` : '';

    await ctx.answerCallbackQuery({
      text: `✅ Твой голос ${actionText}: ${choiceText}${streakText}`,
    });
  } catch (error) {
    logError('handleVote', error, { userId: ctx.from?.id });
    await ctx.answerCallbackQuery({
      text: 'Произошла ошибка. Попробуй позже.',
    }).catch(() => {}); // Ignore if callback answer fails
  }
}

/**
 * Handle view dilemma callback (from notification)
 * This shows the user today's dilemma when they click "Посмотреть"
 */
export async function handleViewDilemma(ctx: CallbackQueryContext<Context>): Promise<void> {
  if (!ctx.from) {
    await ctx.answerCallbackQuery({ text: 'Ошибка' });
    return;
  }

  // Get today's dilemma
  const dilemma = await getTodaysDilemma();

  if (!dilemma) {
    await ctx.answerCallbackQuery({ text: 'Дилемма не найдена' });
    await ctx.editMessageText('❌ К сожалению, дилемма на сегодня не найдена.');
    return;
  }

  // Check if user already voted
  const existingVote = await getUserVoteForDilemma(ctx.from.id, dilemma.id);

  if (existingVote) {
    // User already voted - show results
    const stats = await getDilemmaStats(dilemma.id);
    const user = await getUserByTelegramId(ctx.from.id);
    const userStreak = user?.current_streak || 0;
    const message = formatDilemmaWithResults(dilemma, stats, existingVote.choice as 'a' | 'b', userStreak);

    const keyboard = new InlineKeyboard().text('📤 Поделиться', `share:${dilemma.id}`);

    await ctx.editMessageText(message, {
      parse_mode: 'HTML',
      reply_markup: keyboard,
    });
  } else {
    // User hasn't voted - show voting options
    const message = formatDilemmaForVoting(dilemma);
    const keyboard = new InlineKeyboard()
      .text('A', `vote:${dilemma.id}:a`)
      .text('B', `vote:${dilemma.id}:b`);

    await ctx.editMessageText(message, {
      parse_mode: 'HTML',
      reply_markup: keyboard,
    });
  }

  await ctx.answerCallbackQuery();
}

/**
 * Handle share callback (share dilemma to chat)
 */
export async function handleShare(ctx: CallbackQueryContext<Context>): Promise<void> {
  const data = ctx.callbackQuery.data;

  if (!data) {
    await ctx.answerCallbackQuery({ text: 'Ошибка обработки' });
    return;
  }

  // Parse callback data: share:dilemmaId
  const parts = data.split(':');

  if (parts.length !== 2 || parts[0] !== 'share') {
    await ctx.answerCallbackQuery({ text: 'Неверный формат данных' });
    return;
  }

  const dilemmaId = parts[1];

  // Get dilemma
  const dilemma = await getDilemmaById(dilemmaId);

  if (!dilemma) {
    await ctx.answerCallbackQuery({ text: 'Дилемма не найдена' });
    return;
  }

  // Create share text
  const shareText = `🤔 Я бы лучше...\n\n🅰️ ${dilemma.option_a}\n\n🅱️ ${dilemma.option_b}\n\nА ты? Присоединяйся к Daily Dilemma Bot!`;

  // Use switch inline query for sharing
  await ctx.answerCallbackQuery({
    text: '📤 Нажми на кнопку ниже, чтобы поделиться',
  });

  // Alternative: could use switchInlineQuery in keyboard
  // For now, just acknowledge
}
