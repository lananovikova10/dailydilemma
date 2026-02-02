import { Bot } from 'grammy';
import { handleStart } from './handlers/start.js';
import { handleVote, handleShare, handleViewDilemma } from './handlers/vote.js';
import { handleStats } from './handlers/stats.js';
import { handleResults } from './handlers/results.js';
import { handleHistory, handleHistoryPagination } from './handlers/history.js';
import { handleMute, handleUnmute } from './handlers/notifications.js';
import { handleHealth, handlePing } from './handlers/health.js';
import { errorHandler, loggingMiddleware } from './middleware/error.js';
import { BOT_TOKEN } from './config.js';
import { logger } from './lib/logger.js';

const botToken = BOT_TOKEN;

/**
 * Create and configure the bot instance
 */
export const bot = new Bot(botToken);

/**
 * Register middleware
 */
bot.use(loggingMiddleware);
bot.use(errorHandler);

/**
 * Command handlers
 */
bot.command('start', handleStart);
bot.command('results', handleResults);
bot.command('history', handleHistory);
bot.command('stats', handleStats);
bot.command('mute', handleMute);
bot.command('unmute', handleUnmute);
bot.command('health', handleHealth);
bot.command('ping', handlePing);

/**
 * Callback query handlers
 */
bot.callbackQuery('view_dilemma', handleViewDilemma);
bot.callbackQuery(/^vote:/, handleVote);
bot.callbackQuery(/^share:/, handleShare);
bot.callbackQuery(/^history:page:/, handleHistoryPagination);

/**
 * Global error handler (fallback)
 */
bot.catch((err) => {
  const ctx = err.ctx;
  console.error(`❌ Unhandled error in update ${ctx.update.update_id}:`);
  console.error(err.error);
});

/**
 * Set bot command menu
 */
async function setBotCommands(): Promise<void> {
  await bot.api.setMyCommands([
    { command: 'start', description: 'Начать и получить дилемму дня' },
    { command: 'results', description: 'Посмотреть результаты голосования' },
    { command: 'history', description: 'Посмотреть прошлые дилеммы' },
    { command: 'stats', description: 'Посмотреть свою статистику' },
    { command: 'mute', description: 'Отключить ежедневные уведомления' },
    { command: 'unmute', description: 'Включить ежедневные уведомления' },
  ]);
  logger.info('Bot commands menu configured', { action: 'commands_set' });
}

/**
 * Initialize bot
 */
export async function initBot(): Promise<void> {
  // Get bot info
  const botInfo = await bot.api.getMe();
  logger.startup(botInfo.username);

  // Set command menu
  await setBotCommands();

  // Start polling
  await bot.start({
    onStart: () => {
      logger.info('Bot polling started', { action: 'polling_start' });
    },
  });
}
