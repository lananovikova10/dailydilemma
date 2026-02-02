/**
 * Daily Dilemma Bot - Main Entry Point
 */

import cron from 'node-cron';
import { bot, initBot } from './bot.js';
import { sendDailyNotifications } from './services/notification.js';
import { scheduleNextDilemma, ensureTodaysDilemma } from './services/dilemma.js';
import { NOTIFICATION_CRON, NODE_ENV } from './config.js';
import { logger } from './lib/logger.js';

// Environment variables are loaded and validated in config.ts

/**
 * Schedule daily notifications
 */
function scheduleDailyNotifications() {
  // Default: 10:00 AM daily
  const cronSchedule = NOTIFICATION_CRON;

  logger.info('Scheduling daily notifications', {
    action: 'schedule',
    metadata: { cronSchedule },
  });

  cron.schedule(cronSchedule, async () => {
    logger.info('Running daily notification job', { action: 'cron_start' });
    const startTime = Date.now();

    try {
      await sendDailyNotifications(bot);
      const duration = Date.now() - startTime;
      logger.cronJob('daily_notifications', true, { duration });
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error('Error sending daily notifications', {
        action: 'cron_error',
        error,
        metadata: { duration },
      });
    }
  });
}

/**
 * Schedule next dilemma preparation
 */
function scheduleNextDilemmaPrep() {
  // Schedule next dilemma at midnight every day
  cron.schedule('0 0 * * *', async () => {
    logger.info('Scheduling next dilemma', { action: 'cron_start' });
    const startTime = Date.now();

    try {
      await scheduleNextDilemma();
      const duration = Date.now() - startTime;
      logger.cronJob('schedule_dilemma', true, { duration });
    } catch (error) {
      const duration = Date.now() - startTime;
      logger.error('Error scheduling next dilemma', {
        action: 'cron_error',
        error,
        metadata: { duration },
      });
    }
  });
}

/**
 * Graceful shutdown handler
 */
function setupGracefulShutdown() {
  const shutdown = async (signal: string) => {
    logger.info('Shutdown signal received', {
      action: 'shutdown',
      metadata: { signal },
    });

    try {
      await bot.stop();
      logger.info('Bot stopped successfully', { action: 'shutdown_complete' });
      process.exit(0);
    } catch (error) {
      logger.error('Error during shutdown', { action: 'shutdown_error', error });
      process.exit(1);
    }
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

/**
 * Main function
 */
async function main() {
  logger.info('Starting Daily Dilemma Bot', {
    action: 'startup',
    metadata: {
      environment: NODE_ENV,
      nodeVersion: process.version,
    },
  });

  try {
    // Initialize and start the bot
    await initBot();

    // Ensure today's dilemma is scheduled (prevents "no dilemmas" error on startup)
    logger.info('Checking today\'s dilemma...', { action: 'startup_check' });
    await ensureTodaysDilemma();

    // Schedule daily notifications
    scheduleDailyNotifications();

    // Schedule next dilemma preparation
    scheduleNextDilemmaPrep();

    // Setup graceful shutdown
    setupGracefulShutdown();

    logger.info('Bot fully initialized and running', { action: 'ready' });
  } catch (error) {
    logger.error('Fatal error starting bot', { action: 'startup_error', error });
    process.exit(1);
  }
}

// Start the bot
main();
