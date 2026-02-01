# Error Handling Guide

## Overview

Comprehensive error handling system with retry logic, user-friendly messages, and automatic recovery from common failures.

## Error Categories

### 1. Bot Blocked Errors
**Scenarios:**
- User blocked the bot
- User deactivated account
- Chat not found
- Bot can't initiate conversation

**Handling:**
```typescript
if (isBotBlockedError(error)) {
  // Automatically disable notifications
  await toggleNotifications(userId, false);
  // Don't retry - user explicitly blocked bot
}
```

**Automatic Actions:**
- Set `notifications_enabled = false` in database
- No retry attempts
- Logged for monitoring

### 2. Rate Limiting
**Scenarios:**
- Too many requests (429 error)
- Exceeding Telegram's limits (30 msg/sec)

**Handling:**
```typescript
if (isRateLimitError(error)) {
  // Exponential backoff retry
  await retryWithBackoff(operation, {
    maxRetries: 3,
    initialDelay: 1000,
    maxDelay: 10000,
  });
}
```

**Prevention:**
- Notification service uses 35ms delay between messages
- Batch operations respect rate limits

### 3. Database Errors
**Retryable Errors:**
- Connection timeouts
- Serialization failures
- Deadlock detected
- Too many connections
- Cannot connect now

**Handling:**
```typescript
await retryWithBackoff(
  () => databaseOperation(),
  {
    maxRetries: 3,
    shouldRetry: (error) => isRetryableDatabaseError(error),
  }
);
```

**User Message:** "Произошла ошибка. Попробуй позже."

### 4. Invalid Callback Data
**Scenarios:**
- Malformed callback data
- Suspicious patterns
- Data too long (>200 chars)

**Handling:**
```typescript
if (!isValidCallbackData(data, 'vote:')) {
  logError('handleVote', new Error('Invalid callback data'), { data });
  await ctx.answerCallbackQuery({ text: 'Неверный формат данных' });
  return;
}
```

**Actions:**
- Log suspicious patterns
- Gracefully ignore
- Inform user with generic error

### 5. Old Callback Queries
**Scenario:** User tries to vote on yesterday's dilemma

**Handling:**
```typescript
const today = new Date().toISOString().split('T')[0];
if (dilemma.date && dilemma.date !== today) {
  await ctx.answerCallbackQuery({
    text: 'Эта дилемма устарела. Вот сегодняшняя:'
  });
  // Send today's dilemma
  const todayDilemma = await getTodaysDilemma();
  // ...
}
```

**Actions:**
- Inform user dilemma expired
- Automatically send today's dilemma
- Check if already voted today

### 6. Concurrent Votes
**Scenario:** User tries to vote multiple times simultaneously

**Handling:**
- Database unique constraint on `(dilemma_id, user_id)` prevents duplicates
- `submit_vote()` function handles gracefully
- Returns existing vote status

**User Experience:**
- First vote succeeds
- Subsequent votes update the choice
- No error messages shown

## Middleware

### Error Handler Middleware
Catches all unhandled errors in handlers:

```typescript
export async function errorHandler(ctx: Context, next: NextFunction) {
  try {
    await next();
  } catch (error) {
    // Log error with context
    logError('GlobalErrorHandler', error, {
      userId: ctx.from?.id,
      updateType: 'message' | 'callback',
    });

    // Handle bot blocked
    if (isBotBlockedError(error)) {
      await toggleNotifications(userId, false);
      return; // Don't send message
    }

    // Send user-friendly message
    await ctx.reply(formatUserErrorMessage(error));
  }
}
```

### Logging Middleware
Logs all updates with timing:

```typescript
export async function loggingMiddleware(ctx: Context, next: NextFunction) {
  const start = Date.now();
  console.log(`📨 [${userId}] ${updateType}`);

  await next();

  const duration = Date.now() - start;
  console.log(`✅ [${userId}] Completed in ${duration}ms`);
}
```

## Retry Logic

### Exponential Backoff
Retries failed operations with increasing delays:

```typescript
await retryWithBackoff(operation, {
  maxRetries: 3,        // Max 3 retry attempts
  initialDelay: 1000,   // Start with 1 second
  maxDelay: 10000,      // Cap at 10 seconds
  shouldRetry: (error) => isRetryableDatabaseError(error),
});
```

**Delay Calculation:**
- Attempt 1: 1000ms (1s)
- Attempt 2: 2000ms (2s)
- Attempt 3: 4000ms (4s)
- Attempt 4: 8000ms (8s, capped at maxDelay)

### When to Retry
✅ **Should Retry:**
- Network timeouts
- Connection errors
- Database serialization failures
- Rate limit errors (with backoff)

❌ **Should NOT Retry:**
- User blocked bot
- Invalid callback data
- Permission errors
- Validation failures

## User-Friendly Messages

### Error Message Formatting
```typescript
export function formatUserErrorMessage(error: any): string {
  if (isBotBlockedError(error)) {
    return 'Не удалось отправить сообщение.';
  }

  if (isRateLimitError(error)) {
    return 'Слишком много запросов. Попробуй через несколько секунд.';
  }

  if (isNetworkError(error)) {
    return 'Проблема с подключением. Попробуй позже.';
  }

  return 'Произошла ошибка. Попробуй позже.';
}
```

### Message Principles
- Always in Russian
- Never show technical details to user
- Suggest action when appropriate
- Keep it concise

## Handler Error Wrapping

All handlers use try-catch pattern:

```typescript
export async function handleCommand(ctx: Context): Promise<void> {
  try {
    // Handler logic with retries for database ops
    await retryWithBackoff(() => databaseOperation());

    // Send response
    await ctx.reply(message);

  } catch (error) {
    logError('handleCommand', error, { userId: ctx.from?.id });
    await ctx.reply('Произошла ошибка. Попробуй позже.').catch(() => {});
  }
}
```

**Key Points:**
- Wrap entire handler
- Use retry for database operations
- Log errors with context
- Catch reply errors (user may have blocked bot)

## Logging

### Log Levels
```typescript
// Error with context
logError('handleVote', error, {
  userId: 82340772,
  dilemmaId: 'uuid-here',
});

// Output:
[handleVote] Error: Database connection timeout
[handleVote] Additional info: {
  "userId": 82340772,
  "dilemmaId": "uuid-here"
}
```

### What to Log
✅ **Log:**
- All errors with context
- Retry attempts
- Suspicious patterns
- Bot blocked events
- Database failures

❌ **Don't Log:**
- User personal data
- Sensitive tokens
- Full stack traces to user

## Testing Error Scenarios

### 1. Bot Blocked
```bash
# In Telegram: Block the bot
# Expected: notifications_enabled = false in database
```

### 2. Database Connection Loss
```typescript
// Simulate: Disconnect database
// Expected: 3 retry attempts, then error message to user
```

### 3. Old Dilemma Vote
```typescript
// Simulate: Vote on yesterday's dilemma
// Expected: "Эта дилемма устарела" + today's dilemma shown
```

### 4. Invalid Callback
```typescript
// Send: callback_data = "invalid:data:here"
// Expected: Logged, generic error to user
```

### 5. Rate Limit
```typescript
// Simulate: Send 100 messages rapidly
// Expected: Exponential backoff, all messages delivered
```

## Monitoring Checklist

- [ ] Check error logs daily
- [ ] Monitor retry rates
- [ ] Track bot blocked events
- [ ] Review suspicious callback patterns
- [ ] Verify database connection health
- [ ] Check rate limit occurrences

## Common Issues

### Issue: Users report "bot not responding"
**Diagnosis:**
1. Check bot is running (`npm run dev`)
2. Check database connectivity
3. Review error logs for patterns
4. Verify Telegram API status

**Fix:**
- Restart bot if crashed
- Check environment variables
- Verify database credentials

### Issue: Notifications not sending
**Diagnosis:**
1. Check user has `notifications_enabled = true`
2. Verify cron job is running
3. Check for rate limit errors
4. Look for bot blocked errors

**Fix:**
- User may have blocked bot (automatic disable)
- Check notification service logs
- Verify cron schedule

### Issue: Database timeout errors
**Diagnosis:**
1. Check database connection pool
2. Look for long-running queries
3. Verify network connectivity

**Fix:**
- Increase timeout settings
- Optimize slow queries
- Check database resources

## Files Reference

- `src/lib/errors.ts` - Error detection and retry utilities
- `src/middleware/error.ts` - Error handling middleware
- `src/handlers/*` - All handlers with try-catch wrappers
- `src/services/notification.ts` - Batch sending with error handling
