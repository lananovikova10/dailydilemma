# Daily Notification System Guide

## Overview

The bot sends daily notifications at 10:00 UTC to all users who have notifications enabled.

## Features

- **Scheduled notifications**: Sent daily at 10:00 UTC (configurable via `NOTIFICATION_CRON`)
- **Rate limiting**: Respects Telegram's 30 msg/sec limit (35ms delay between messages)
- **Blocked user handling**: Automatically disables notifications for users who blocked the bot
- **Tracking**: Records `last_notified_at` timestamp for each user
- **Detailed logging**: Shows sent/failed/blocked counts

## Commands

### For Users

- `/mute` - Disable daily notifications
- `/unmute` - Enable daily notifications

### Notification Message Format

```
🎯 Дилемма дня ждет решения!

Что ты предпочтешь сегодня?

[Посмотреть] ← button
```

When user clicks "Посмотреть":
- If not voted yet: Shows today's dilemma with A/B buttons
- If already voted: Shows results with streak

## Configuration

Add to your `.env` file:

```bash
# Optional: Change notification time (default: 10:00 UTC)
NOTIFICATION_CRON=0 10 * * *
```

### Cron Schedule Examples

- `0 10 * * *` - 10:00 AM UTC daily (default)
- `0 12 * * *` - 12:00 PM UTC daily
- `30 9 * * *` - 9:30 AM UTC daily
- `0 8 * * 1-5` - 8:00 AM UTC, Monday-Friday only

## Database Schema

The notification system uses these fields in the `users` table:

```sql
notifications_enabled BOOLEAN DEFAULT TRUE
last_notified_at TIMESTAMPTZ
```

## Setup Steps

1. **Run the migration**:
   ```bash
   # Apply the new migration to add last_notified_at field
   # Execute migrations/002_add_notification_tracking.sql in Supabase
   ```

2. **Start the bot**:
   ```bash
   npm run dev
   ```

3. **Test notifications**:

   The bot automatically schedules daily notifications when it starts.

   To test immediately (without waiting for cron):
   - Change `NOTIFICATION_CRON` to run in the next minute
   - Or modify `index.ts` to call `sendDailyNotifications(bot)` directly

## Notification Flow

1. **Cron job triggers** at scheduled time (10:00 UTC)
2. **Get today's dilemma** from database
3. **Get all users** with `notifications_enabled = true`
4. **For each user**:
   - Send notification message with "Посмотреть" button
   - Update `last_notified_at` timestamp
   - Handle errors (blocked users, rate limits, etc.)
5. **Log results**: Success/failed/blocked counts
6. **Schedule next dilemma** for tomorrow

## Error Handling

The system handles these Telegram API errors:

- **User blocked bot**: Automatically sets `notifications_enabled = false`
- **User deactivated**: Disables notifications
- **Chat not found**: Disables notifications
- **Rate limiting**: 35ms delay between messages (safe margin below 30 msg/sec)

## Logging

Console output example:

```
🔔 Starting daily notification job...
📤 Sending notifications to 150 users...
❌ Failed to send notification to user 123456: bot was blocked by the user
🚫 User 123456 blocked the bot - disabling notifications
✅ Notifications sent: 148 successful, 2 failed (2 blocked)
```

## Testing Checklist

- [ ] Run migration 002 in Supabase
- [ ] Start bot with `npm run dev`
- [ ] Test `/mute` command - verify notification disabled
- [ ] Test `/unmute` command - verify notification enabled
- [ ] Test "Посмотреть" button in notification - verify shows dilemma
- [ ] Verify `last_notified_at` updates in database
- [ ] Check console logs for proper batch processing
- [ ] Test with blocked user (block bot, verify notifications disabled)

## Monitoring

To check notification status:

```sql
-- Users with notifications enabled
SELECT COUNT(*) FROM users WHERE notifications_enabled = true;

-- Recently notified users
SELECT user_id, username, last_notified_at
FROM users
WHERE last_notified_at IS NOT NULL
ORDER BY last_notified_at DESC
LIMIT 10;

-- Users who disabled notifications
SELECT COUNT(*) FROM users WHERE notifications_enabled = false;
```
