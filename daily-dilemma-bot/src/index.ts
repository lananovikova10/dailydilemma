/**
 * Daily Dilemma Bot - Main Entry Point
 */

import cron from 'node-cron';
import { bot, initBot } from './bot.js';
import { sendDailyNotifications } from './services/notification.js';
import { scheduleNextDilemma } from './services/dilemma.js';
import { NOTIFICATION_CRON, NODE_ENV } from './config.js';

// Environment variables are loaded and validated in config.ts

/**
 * Schedule daily notifications
 */
function scheduleDailyNotifications() {
  // Default: 10:00 AM daily
  const cronSchedule = NOTIFICATION_CRON;

  console.log(`Scheduling daily notifications with cron: ${cronSchedule}`);

  cron.schedule(cronSchedule, async () => {
    console.log('Running daily notification job...');
    try {
      await sendDailyNotifications(bot);
    } catch (error) {
      console.error('Error sending daily notifications:', error);
    }
  });
}

/**
 * Schedule next dilemma preparation
 */
function scheduleNextDilemmaPrep() {
  // Schedule next dilemma at midnight every day
  cron.schedule('0 0 * * *', async () => {
    console.log('Scheduling next dilemma...');
    try {
      await scheduleNextDilemma();
    } catch (error) {
      console.error('Error scheduling next dilemma:', error);
    }
  });
}

/**
 * Graceful shutdown handler
 */
function setupGracefulShutdown() {
  const shutdown = async (signal: string) => {
    console.log(`\n${signal} received. Shutting down gracefully...`);

    try {
      await bot.stop();
      console.log('Bot stopped successfully');
      process.exit(0);
    } catch (error) {
      console.error('Error during shutdown:', error);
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
  console.log('🤖 Starting Daily Dilemma Bot...');
  console.log(`   Environment: ${NODE_ENV}`);

  try {
    // Initialize and start the bot
    await initBot();

    // Schedule daily notifications
    scheduleDailyNotifications();

    // Schedule next dilemma preparation
    scheduleNextDilemmaPrep();

    // Setup graceful shutdown
    setupGracefulShutdown();

    console.log('\n✅ Bot is fully initialized and running!');
    console.log('   Press Ctrl+C to stop\n');
  } catch (error) {
    console.error('Fatal error starting bot:', error);
    process.exit(1);
  }
}

// Start the bot
main();
