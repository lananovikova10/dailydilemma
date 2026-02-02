# Deployment Guide

This guide covers deploying the Daily Dilemma Bot to production using Railway.app.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [Environment Setup](#environment-setup)
3. [Railway Deployment](#railway-deployment)
4. [Environment Variables](#environment-variables)
5. [Health Monitoring](#health-monitoring)
6. [Logging](#logging)
7. [Troubleshooting](#troubleshooting)

## Prerequisites

Before deploying, ensure you have:

- ✅ Two Telegram bots created via @BotFather:
  - Development: `@DailyDilemmaDevBot`
  - Production: `@DailyDilemmaProdBot`
- ✅ Two Supabase projects (dev and prod)
- ✅ Railway account (free tier works)
- ✅ Git repository pushed to GitHub/GitLab

## Environment Setup

### Development Environment

1. Copy the development environment template:
```bash
cp .env.development.example .env
```

2. Fill in your development credentials:
```bash
BOT_TOKEN=<dev_bot_token>
SUPABASE_URL=<dev_supabase_url>
SUPABASE_SERVICE_KEY=<dev_service_key>
NODE_ENV=development
```

3. Run locally:
```bash
npm run dev
```

### Production Environment

Production uses environment variables set in Railway (no `.env` file needed).

## Railway Deployment

### Step 1: Create Railway Project

1. Go to [Railway.app](https://railway.app)
2. Sign up / Log in with GitHub
3. Click "New Project" → "Deploy from GitHub repo"
4. Select your `dailydilemma` repository
5. Railway will auto-detect the Node.js project

### Step 2: Configure Build Settings

Railway will automatically use `railway.json` configuration:

```json
{
  "build": {
    "builder": "NIXPACKS",
    "buildCommand": "npm install && npm run build"
  },
  "deploy": {
    "startCommand": "npm start",
    "restartPolicyType": "ON_FAILURE",
    "restartPolicyMaxRetries": 10
  }
}
```

### Step 3: Set Environment Variables

In Railway dashboard, go to your project → Variables tab:

```bash
# Required Variables
BOT_TOKEN=<your_production_bot_token>
SUPABASE_URL=https://your-prod-project.supabase.co
SUPABASE_SERVICE_KEY=<your_prod_service_key>
NODE_ENV=production

# Optional: Notification Schedule (default: 10:00 UTC)
NOTIFICATION_CRON=0 10 * * *

# Optional: Dilemma Schedule (default: 00:00 UTC)
DILEMMA_SCHEDULE_CRON=0 0 * * *
```

**Important**: Use your **production** bot token and **production** Supabase project!

### Step 4: Deploy

1. Railway will automatically deploy on git push
2. Watch the build logs in Railway dashboard
3. Wait for deployment to complete
4. Check logs for startup message

### Step 5: Verify Deployment

Test your production bot:

1. Open Telegram and search for your prod bot
2. Send `/start` command
3. Send `/health` to check bot and database status
4. Send `/ping` for quick response test

Expected health check response:
```
✅ Статус: Работает
✅ Бот: OK
✅ База данных: OK
⏱ Время ответа: 45ms
🕐 Время сервера: 2025-02-02T10:30:00.000Z
```

## Environment Variables

### Required Variables

| Variable | Description | Example |
|----------|-------------|---------|
| `BOT_TOKEN` | Telegram bot token from @BotFather | `1234567890:ABCdef...` |
| `SUPABASE_URL` | Supabase project URL | `https://xxx.supabase.co` |
| `SUPABASE_SERVICE_KEY` | Supabase service role key | `eyJhbGc...` |
| `NODE_ENV` | Environment mode | `production` |

### Optional Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `NOTIFICATION_CRON` | Daily notification schedule | `0 10 * * *` (10:00 UTC) |
| `DILEMMA_SCHEDULE_CRON` | Dilemma scheduling | `0 0 * * *` (Midnight UTC) |

### Cron Format

```
* * * * *
│ │ │ │ │
│ │ │ │ └─ Day of week (0-7, 0=Sunday)
│ │ │ └─── Month (1-12)
│ │ └───── Day of month (1-31)
│ └─────── Hour (0-23)
└───────── Minute (0-59)
```

**Examples:**
- `0 10 * * *` - 10:00 AM UTC daily
- `30 9 * * *` - 9:30 AM UTC daily
- `0 */6 * * *` - Every 6 hours
- `0 8 * * 1` - 8:00 AM every Monday

## Health Monitoring

### Bot Commands

**`/health`** - Full health check
- Tests bot responsiveness
- Checks database connectivity
- Shows response time
- Reports server time

**`/ping`** - Quick liveness check
- Simple response test
- Shows latency

### External Monitoring (Recommended)

Use [UptimeRobot](https://uptimerobot.com) (free tier):

1. Create account at UptimeRobot.com
2. Add "Keyword Monitor"
3. Use Telegram API to check bot status:
   ```
   URL: https://api.telegram.org/bot<token>/getMe
   Keyword: "username"
   ```
4. Set check interval: 5 minutes
5. Configure alerts (email/Telegram)

### Railway Monitoring

Railway provides built-in monitoring:
- View logs in real-time
- Check CPU/Memory usage
- Monitor deployments
- Set up webhooks for failures

## Logging

### Development Logs

Development mode uses human-readable logs with emojis:

```
ℹ️ Starting Daily Dilemma Bot
   Context: {
     "environment": "development",
     "nodeVersion": "v18.19.0"
   }
✅ Bot started: @DailyDilemmaDevBot
```

### Production Logs

Production mode uses structured JSON logs for easy parsing:

```json
{
  "timestamp": "2025-02-02T10:30:00.000Z",
  "level": "info",
  "message": "Bot started successfully",
  "environment": "production",
  "context": {
    "action": "startup",
    "metadata": {
      "botUsername": "DailyDilemmaProdBot",
      "nodeVersion": "v18.19.0"
    }
  }
}
```

### Log Levels

- `debug` - Development only, detailed debugging
- `info` - General information, user actions
- `warn` - Warning messages, recoverable errors
- `error` - Error messages with stack traces

### Log Aggregation (Optional)

For production log analysis, consider:

**Free Options:**
- [Logflare](https://logflare.app) - Free tier with Supabase integration
- Railway built-in logs (limited retention)

**Paid Options:**
- [Datadog](https://www.datadoghq.com)
- [Papertrail](https://www.papertrail.com)
- [Logtail](https://logtail.com)

### Important Log Fields

All logs include:
- `timestamp` - ISO 8601 format
- `level` - Log level
- `message` - Human-readable message
- `environment` - `development` or `production`
- `context.userId` - Telegram user ID (when applicable)
- `context.action` - Action type (vote, notification, etc.)
- `context.error` - Error details with stack trace

## Troubleshooting

### Bot Not Starting

**Symptoms:**
- Railway shows "Crashed" status
- Logs show startup errors

**Solutions:**
1. Check environment variables are set correctly
2. Verify `BOT_TOKEN` is valid (test with `/getMe` API call)
3. Check Supabase credentials
4. Review Railway build logs for errors

**Test bot token:**
```bash
curl https://api.telegram.org/bot<YOUR_TOKEN>/getMe
```

### Database Connection Errors

**Symptoms:**
- `/health` shows database error
- Votes not saving
- Logs show "connection timeout"

**Solutions:**
1. Verify Supabase project is running
2. Check `SUPABASE_SERVICE_KEY` (not anon key!)
3. Review Supabase connection pool settings
4. Check for Supabase outages

**Test Supabase connection:**
```bash
curl '<SUPABASE_URL>/rest/v1/dilemmas?select=id&limit=1' \
  -H "apikey: <SERVICE_KEY>" \
  -H "Authorization: Bearer <SERVICE_KEY>"
```

### Notifications Not Sending

**Symptoms:**
- Users not receiving daily notifications
- Logs show "notification job not running"

**Solutions:**
1. Check `NOTIFICATION_CRON` is set correctly
2. Verify Railway container timezone (UTC)
3. Check logs for cron job execution
4. Test notification manually:
   ```bash
   # SSH into Railway container
   railway run npm run dev
   ```

**Verify cron schedule:**
- Use [Crontab Guru](https://crontab.guru) to validate cron expressions
- Railway uses UTC timezone

### Bot Blocked Errors

**Symptoms:**
- Logs show "bot was blocked by the user"
- Notification failures

**Solutions:**
- This is expected behavior (users can block bots)
- Bot automatically disables notifications for blocked users
- No action needed

### Memory/CPU Issues

**Symptoms:**
- Bot slow to respond
- Railway shows high resource usage
- Crashes under load

**Solutions:**
1. Check for memory leaks in logs
2. Review cron job frequency
3. Optimize database queries
4. Upgrade Railway plan if needed

**Monitor resources:**
- Railway dashboard → Metrics tab
- Check CPU/Memory usage over time
- Set up alerts for high usage

### Build Failures

**Symptoms:**
- Railway build fails
- TypeScript errors in build logs

**Solutions:**
1. Run `npm run build` locally to reproduce
2. Check for TypeScript errors
3. Verify all dependencies in `package.json`
4. Check Node.js version compatibility

**Local testing:**
```bash
npm install
npm run typecheck  # Check for TypeScript errors
npm run build      # Build production bundle
npm start          # Test production build
```

## Deployment Checklist

Before deploying to production:

- [ ] Database migrations applied to production Supabase
- [ ] Production bot token created and set in Railway
- [ ] Production Supabase credentials configured
- [ ] `NODE_ENV=production` set in Railway
- [ ] Cron schedules configured (or using defaults)
- [ ] Bot commands tested in production bot
- [ ] `/health` check passes
- [ ] `/start` command works
- [ ] Vote submission works
- [ ] Notifications scheduled correctly
- [ ] Graceful shutdown tested
- [ ] Error handling verified
- [ ] Logs reviewed in Railway dashboard
- [ ] Uptime monitoring configured (optional)
- [ ] Backup Supabase database (recommended)

## Post-Deployment

After successful deployment:

1. **Test all features:**
   - User registration (`/start`)
   - Voting (A/B options)
   - Statistics (`/stats`)
   - Notifications (`/mute`, `/unmute`)
   - Health checks (`/health`, `/ping`)

2. **Monitor logs:**
   - Check Railway logs for errors
   - Watch for user activity
   - Monitor cron job execution

3. **Set up monitoring:**
   - Configure UptimeRobot
   - Set up alerts
   - Review logs regularly

4. **Backup data:**
   - Enable Supabase automatic backups
   - Export database regularly
   - Keep environment variables secure

## Rollback Procedure

If something goes wrong:

1. **Quick rollback in Railway:**
   - Go to Deployments tab
   - Click previous successful deployment
   - Click "Redeploy"

2. **Fix and redeploy:**
   - Fix issue locally
   - Test thoroughly
   - Push to git
   - Railway auto-deploys

3. **Emergency shutdown:**
   - Railway dashboard → Stop button
   - Fix issues offline
   - Restart when ready

## Security Best Practices

- ✅ Never commit `.env` files to git
- ✅ Use separate bots for dev/prod
- ✅ Use separate Supabase projects
- ✅ Rotate bot tokens regularly
- ✅ Enable Supabase Row Level Security (RLS)
- ✅ Monitor logs for suspicious activity
- ✅ Keep dependencies updated
- ✅ Use service key (not anon key) for bot

## Support

- **Railway Issues:** [Railway Discord](https://discord.gg/railway)
- **Supabase Issues:** [Supabase Discord](https://discord.supabase.com)
- **Telegram Bot API:** [API Documentation](https://core.telegram.org/bots/api)

## Additional Resources

- [Railway Documentation](https://docs.railway.app)
- [Supabase Documentation](https://supabase.com/docs)
- [Grammy Framework](https://grammy.dev)
- [Node-cron Documentation](https://www.npmjs.com/package/node-cron)
