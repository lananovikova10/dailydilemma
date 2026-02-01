/**
 * Error handling middleware
 */

import type { Context, NextFunction } from 'grammy';
import { GrammyError } from 'grammy';
import { logError, formatUserErrorMessage, isBotBlockedError } from '../lib/errors.js';
import { toggleNotifications } from '../services/user.js';

/**
 * Global error handler middleware
 */
export async function errorHandler(ctx: Context, next: NextFunction) {
  try {
    await next();
  } catch (error) {
    const userId = ctx.from?.id;
    const updateType = ctx.update.message ? 'message' :
                       ctx.update.callback_query ? 'callback' : 'unknown';

    logError('GlobalErrorHandler', error, {
      userId,
      updateType,
      updateId: ctx.update.update_id,
    });

    // Handle bot blocked errors
    if (isBotBlockedError(error) && userId) {
      console.log(`User ${userId} blocked the bot - disabling notifications`);
      await toggleNotifications(userId, false).catch(err => {
        console.error('Failed to disable notifications:', err);
      });
      return; // Don't try to send error message
    }

    // Try to send user-friendly error message
    try {
      const errorMessage = formatUserErrorMessage(error);
      await ctx.reply(errorMessage);
    } catch (replyError) {
      // If we can't reply, just log it
      console.error('Failed to send error message to user:', replyError);
    }
  }
}

/**
 * Logging middleware - logs all updates
 */
export async function loggingMiddleware(ctx: Context, next: NextFunction) {
  const start = Date.now();
  const userId = ctx.from?.id;
  const updateType = ctx.update.message?.text ||
                     ctx.update.callback_query?.data ||
                     'other';

  console.log(`📨 [${userId}] ${updateType}`);

  try {
    await next();
    const duration = Date.now() - start;
    console.log(`✅ [${userId}] Completed in ${duration}ms`);
  } catch (error) {
    const duration = Date.now() - start;
    console.log(`❌ [${userId}] Failed after ${duration}ms`);
    throw error; // Re-throw to be caught by error handler
  }
}

/**
 * Validate callback data format
 */
export function isValidCallbackData(data: string, expectedPrefix?: string): boolean {
  if (!data || typeof data !== 'string') {
    return false;
  }

  if (expectedPrefix && !data.startsWith(expectedPrefix)) {
    return false;
  }

  // Check for suspicious patterns
  if (data.length > 200) {
    console.warn('Suspicious callback data - too long:', data.substring(0, 50));
    return false;
  }

  return true;
}
