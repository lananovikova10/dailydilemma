import type { CommandContext, Context } from 'grammy';
import { InlineKeyboard } from 'grammy';
import { getOrCreateUser, getUserByTelegramId } from '../services/user.js';
import { getTodaysDilemma } from '../services/dilemma.js';
import { getUserVoteForDilemma, getDilemmaStats } from '../services/vote.js';
import {
  formatWelcomeMessage,
  formatDilemmaForVoting,
  formatDilemmaWithResults,
  formatNoDilemmaMessage,
} from '../lib/formatters.js';
import { logError, retryWithBackoff, isRetryableDatabaseError } from '../lib/errors.js';

/**
 * Handle /start command
 *
 * Flow:
 * 1. Upsert user in database
 * 2. Get today's dilemma
 * 3. Check if user already voted
 * 4. Send appropriate message
 */
export async function handleStart(ctx: CommandContext<Context>): Promise<void> {
  try {
  console.log('📥 Received /start command');
  const telegramUser = ctx.from;

  if (!telegramUser) {
    await ctx.reply('Ошибка: не удалось получить информацию о пользователе.');
    return;
  }

    console.log(`👤 User: ${telegramUser.id} (@${telegramUser.username})`);

    // Step 1: Upsert user in database with retry
    console.log('💾 Creating/updating user...');
    await retryWithBackoff(
      () => getOrCreateUser(
        telegramUser.id,
        telegramUser.username,
        telegramUser.first_name,
        telegramUser.language_code
      ),
      {
        maxRetries: 3,
        shouldRetry: (error) => isRetryableDatabaseError(error),
      }
    );

    // Send welcome message
    console.log('👋 Sending welcome message...');
    await ctx.reply(formatWelcomeMessage(telegramUser.first_name), {
      parse_mode: 'HTML',
    });

    // Step 2: Get today's dilemma
    console.log('🎯 Fetching today\'s dilemma...');
    const dilemma = await getTodaysDilemma();
    console.log('Dilemma result:', dilemma ? `Found: ${dilemma.id}` : 'Not found');

    if (!dilemma) {
      // No dilemma available today
      await ctx.reply(formatNoDilemmaMessage());
      return;
    }

    // Step 3: Check if user already voted
    const userVote = await getUserVoteForDilemma(telegramUser.id, dilemma.id);

    if (userVote) {
      // User already voted - show results
      const stats = await getDilemmaStats(dilemma.id);
      const user = await getUserByTelegramId(telegramUser.id);

      const message = formatDilemmaWithResults(
        dilemma,
        stats,
        userVote.choice as 'a' | 'b',
        user?.current_streak || 0
      );

      // Optional: Add share button
      const keyboard = new InlineKeyboard().text('📤 Поделиться', `share:${dilemma.id}`);

      await ctx.reply(message, {
        parse_mode: 'HTML',
        reply_markup: keyboard,
      });
    } else {
      // User hasn't voted - show voting buttons
      const message = formatDilemmaForVoting(dilemma);

      const keyboard = new InlineKeyboard()
        .text('A', `vote:${dilemma.id}:a`)
        .text('B', `vote:${dilemma.id}:b`);

      await ctx.reply(message, {
        parse_mode: 'HTML',
        reply_markup: keyboard,
      });
    }
  } catch (error) {
    logError('handleStart', error, { userId: ctx.from?.id });
    await ctx.reply('Произошла ошибка. Попробуй команду /start ещё раз.').catch(() => {});
  }
}
