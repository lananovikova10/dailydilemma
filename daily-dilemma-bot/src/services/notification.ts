import type { Bot } from 'grammy';
import { getTodaysDilemma, scheduleNextDilemma } from './dilemma.js';
import { getUsersWithNotifications, toggleNotifications, updateLastNotified } from './user.js';
import { InlineKeyboard } from 'grammy';
import { supabase } from '../lib/supabase.js';

/**
 * Format notification message
 */
function formatNotificationMessage(): string {
  return (
    '🎯 <b>Дилемма дня ждет решения!</b>\n\n' +
    'Что ты предпочтешь сегодня?'
  );
}

/**
 * Send daily dilemma notification to all subscribed users
 */
export async function sendDailyNotifications(bot: Bot): Promise<void> {
  console.log('🔔 Starting daily notification job...');

  // Get today's dilemma
  const dilemma = await getTodaysDilemma();

  if (!dilemma) {
    console.error('❌ No dilemma available for today');
    return;
  }

  // Get users with notifications enabled
  const users = await getUsersWithNotifications();

  console.log(`📤 Sending notifications to ${users.length} users...`);

  // Create inline keyboard with "Посмотреть" button that triggers /start
  const keyboard = new InlineKeyboard()
    .text('Посмотреть', 'view_dilemma');

  // Send notifications with batching
  let successCount = 0;
  let errorCount = 0;
  let blockedCount = 0;

  // Telegram limit: 30 msg/sec, so we use 35ms delay (safe margin)
  const DELAY_MS = 35;

  for (const user of users) {
    try {
      await bot.api.sendMessage(
        user.user_id,
        formatNotificationMessage(),
        {
          parse_mode: 'HTML',
          reply_markup: keyboard,
        }
      );

      // Update last_notified_at timestamp
      await updateLastNotified(user.user_id);

      successCount++;

      // Rate limiting delay
      await new Promise((resolve) => setTimeout(resolve, DELAY_MS));
    } catch (error: any) {
      const errorMessage = error?.message || String(error);
      console.error(`❌ Failed to send notification to user ${user.user_id}:`, errorMessage);
      errorCount++;

      // If user blocked the bot, disable their notifications
      if (
        errorMessage.includes('blocked') ||
        errorMessage.includes('user is deactivated') ||
        errorMessage.includes('bot was blocked') ||
        errorMessage.includes('chat not found')
      ) {
        console.log(`🚫 User ${user.user_id} blocked the bot - disabling notifications`);
        await toggleNotifications(user.user_id, false);
        blockedCount++;
      }
    }
  }

  console.log(
    `✅ Notifications sent: ${successCount} successful, ${errorCount} failed (${blockedCount} blocked)`
  );

  // Schedule next dilemma
  await scheduleNextDilemma();
}

/**
 * Send a test notification to a specific user
 */
export async function sendTestNotification(bot: Bot, userId: number): Promise<boolean> {
  const dilemma = await getTodaysDilemma();

  if (!dilemma) {
    return false;
  }

  const keyboard = new InlineKeyboard()
    .text('A', `vote:${dilemma.id}:a`)
    .text('B', `vote:${dilemma.id}:b`);

  try {
    await bot.api.sendMessage(userId, formatDilemmaForVoting(dilemma), {
      parse_mode: 'HTML',
      reply_markup: keyboard,
    });
    return true;
  } catch (error) {
    console.error('Failed to send test notification:', error);
    return false;
  }
}
