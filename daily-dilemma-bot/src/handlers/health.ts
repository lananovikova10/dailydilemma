import type { Context } from 'grammy';
import { supabase } from '../lib/supabase.js';

/**
 * Health check command
 * Tests bot responsiveness and database connectivity
 */
export async function handleHealth(ctx: Context): Promise<void> {
  const startTime = Date.now();

  try {
    // Test database connection with a simple query
    const { error: dbError } = await supabase
      .from('dilemmas')
      .select('id')
      .limit(1)
      .single();

    const responseTime = Date.now() - startTime;

    if (dbError && dbError.code !== 'PGRST116') {
      // PGRST116 is "no rows returned" which is acceptable
      await ctx.reply(
        `⚠️ Статус: Частично работает\n` +
        `✅ Бот: OK\n` +
        `❌ База данных: Ошибка\n` +
        `⏱ Время ответа: ${responseTime}ms`,
        { parse_mode: 'HTML' }
      );
      return;
    }

    await ctx.reply(
      `✅ Статус: Работает\n` +
      `✅ Бот: OK\n` +
      `✅ База данных: OK\n` +
      `⏱ Время ответа: ${responseTime}ms\n` +
      `🕐 Время сервера: ${new Date().toISOString()}`,
      { parse_mode: 'HTML' }
    );
  } catch (error) {
    const responseTime = Date.now() - startTime;
    await ctx.reply(
      `❌ Статус: Ошибка\n` +
      `✅ Бот: OK\n` +
      `❌ База данных: Недоступна\n` +
      `⏱ Время ответа: ${responseTime}ms`,
      { parse_mode: 'HTML' }
    );
  }
}

/**
 * Ping command - simple liveness check
 */
export async function handlePing(ctx: Context): Promise<void> {
  const startTime = Date.now();
  await ctx.reply('🏓 Понг!');
  const responseTime = Date.now() - startTime;

  // Edit message to include response time
  await ctx.reply(`⏱ ${responseTime}ms`);
}
