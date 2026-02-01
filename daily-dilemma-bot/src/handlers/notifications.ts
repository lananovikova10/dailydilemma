/**
 * Notification preference handlers
 */

import { CommandContext, Context } from 'grammy';
import { supabase } from '../lib/supabase.js';

/**
 * Handle /mute command - disable notifications
 */
export async function handleMute(ctx: CommandContext<Context>): Promise<void> {
  const userId = ctx.from?.id;

  if (!userId) {
    await ctx.reply('❌ Не удалось определить пользователя');
    return;
  }

  try {
    // Update user's notification preference
    const { error } = await supabase
      .from('users')
      .update({ notifications_enabled: false })
      .eq('user_id', userId);

    if (error) {
      console.error('Error disabling notifications:', error);
      await ctx.reply('❌ Произошла ошибка. Попробуй позже');
      return;
    }

    await ctx.reply(
      '🔕 <b>Уведомления отключены</b>\n\n' +
      'Ты больше не будешь получать ежедневные уведомления о новых дилеммах.\n\n' +
      'Чтобы снова включить уведомления, используй /unmute',
      { parse_mode: 'HTML' }
    );
  } catch (error) {
    console.error('Fatal error in /mute:', error);
    await ctx.reply('❌ Произошла ошибка. Попробуй позже');
  }
}

/**
 * Handle /unmute command - enable notifications
 */
export async function handleUnmute(ctx: CommandContext<Context>): Promise<void> {
  const userId = ctx.from?.id;

  if (!userId) {
    await ctx.reply('❌ Не удалось определить пользователя');
    return;
  }

  try {
    // Update user's notification preference
    const { error } = await supabase
      .from('users')
      .update({ notifications_enabled: true })
      .eq('user_id', userId);

    if (error) {
      console.error('Error enabling notifications:', error);
      await ctx.reply('❌ Произошла ошибка. Попробуй позже');
      return;
    }

    await ctx.reply(
      '🔔 <b>Уведомления включены</b>\n\n' +
      'Ты будешь получать ежедневные уведомления о новых дилеммах в 10:00 UTC.\n\n' +
      'Чтобы отключить уведомления, используй /mute',
      { parse_mode: 'HTML' }
    );
  } catch (error) {
    console.error('Fatal error in /unmute:', error);
    await ctx.reply('❌ Произошла ошибка. Попробуй позже');
  }
}
