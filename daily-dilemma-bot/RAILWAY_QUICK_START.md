# Railway Quick Start Guide

Fast track to deploying Daily Dilemma Bot on Railway.app in under 10 minutes.

## Prerequisites

- ✅ GitHub account
- ✅ Railway account (sign up at [railway.app](https://railway.app))
- ✅ Telegram bot token from @BotFather
- ✅ Supabase project with migrations applied

## Step-by-Step Deployment

### 1. Push to GitHub (2 min)

```bash
cd daily-dilemma-bot
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-github-repo-url>
git push -u origin main
```

### 2. Create Railway Project (1 min)

1. Go to [railway.app](https://railway.app)
2. Click "New Project"
3. Select "Deploy from GitHub repo"
4. Choose your `dailydilemma` repository
5. Railway will auto-detect Node.js project

### 3. Set Environment Variables (3 min)

In Railway dashboard, go to your project → **Variables** tab:

Click "Add Variable" for each:

```bash
BOT_TOKEN=<paste_your_bot_token_here>
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=<paste_service_key_here>
NODE_ENV=production
NOTIFICATION_CRON=0 10 * * *
```

**Where to find these:**

- **BOT_TOKEN**: Telegram → @BotFather → `/newbot` or `/mybots`
- **SUPABASE_URL**: Supabase Dashboard → Settings → API → Project URL
- **SUPABASE_SERVICE_KEY**: Supabase Dashboard → Settings → API → `service_role` key (NOT `anon` key!)

### 4. Deploy (2 min)

Railway will automatically:
1. Install dependencies (`npm install`)
2. Build TypeScript (`npm run build`)
3. Start bot (`npm start`)

Watch the deployment logs in Railway dashboard.

### 5. Verify Deployment (2 min)

1. Open Telegram
2. Search for your bot
3. Send `/start` - should receive welcome message
4. Send `/health` - should show:
   ```
   ✅ Статус: Работает
   ✅ Бот: OK
   ✅ База данных: OK
   ```

### 6. Test Voting (1 min)

1. Vote on today's dilemma (A or B)
2. Check results update
3. Send `/stats` to see your streak

## That's It! 🎉

Your bot is now live and will:
- Send daily notifications at 10:00 UTC
- Schedule new dilemmas at midnight UTC
- Track user streaks automatically
- Auto-restart on failures

## Next Steps

- **Set up monitoring**: Use UptimeRobot (free) to monitor uptime
- **Review logs**: Railway Dashboard → Logs tab
- **Configure alerts**: Railway Dashboard → Settings → Webhooks
- **Backup database**: Enable Supabase automatic backups

## Common Issues

### Build Failed

**Error:** `TypeScript compilation errors`

**Fix:**
```bash
# Test locally first
npm run typecheck
npm run build
```

### Bot Not Responding

**Error:** Bot shows offline in Telegram

**Fix:**
1. Check Railway logs for errors
2. Verify `BOT_TOKEN` is correct
3. Test token: `curl https://api.telegram.org/bot<TOKEN>/getMe`

### Database Connection Failed

**Error:** `/health` shows database error

**Fix:**
1. Verify `SUPABASE_SERVICE_KEY` (not anon key!)
2. Check Supabase project is active
3. Test connection:
   ```bash
   curl '<SUPABASE_URL>/rest/v1/dilemmas?select=id&limit=1' \
     -H "apikey: <SERVICE_KEY>"
   ```

### Notifications Not Sending

**Error:** Users not receiving daily messages

**Fix:**
1. Check `NOTIFICATION_CRON` is set
2. Verify Railway uses UTC timezone
3. Wait for scheduled time (default: 10:00 UTC)
4. Check logs: Railway → Logs → Filter "notification"

## Environment Variables Reference

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `BOT_TOKEN` | ✅ Yes | - | Telegram bot token |
| `SUPABASE_URL` | ✅ Yes | - | Supabase project URL |
| `SUPABASE_SERVICE_KEY` | ✅ Yes | - | Supabase service role key |
| `NODE_ENV` | ✅ Yes | `development` | Set to `production` |
| `NOTIFICATION_CRON` | ❌ No | `0 10 * * *` | Daily notification time |
| `DILEMMA_SCHEDULE_CRON` | ❌ No | `0 0 * * *` | Dilemma scheduling time |

## Cron Schedule Examples

Notifications are sent based on `NOTIFICATION_CRON`:

- `0 10 * * *` - 10:00 AM UTC (default)
- `0 8 * * *` - 8:00 AM UTC
- `30 12 * * *` - 12:30 PM UTC
- `0 18 * * 1-5` - 6:00 PM UTC, weekdays only

Use [Crontab Guru](https://crontab.guru) to create custom schedules.

## Resource Usage

**Railway Free Tier:**
- ✅ 500 hours/month execution time
- ✅ $5 free credit
- ✅ Sufficient for 24/7 bot with moderate traffic

**Expected Usage:**
- ~720 hours/month (24/7 operation)
- ~$5-10/month depending on traffic
- Scales automatically with users

## Auto-Deployment

Railway automatically deploys when you push to GitHub:

```bash
# Make changes locally
git add .
git commit -m "Update bot"
git push

# Railway deploys automatically
# Watch logs in Railway dashboard
```

## Rollback

If something breaks:

1. Railway Dashboard → **Deployments** tab
2. Find previous working deployment
3. Click **"Redeploy"**
4. Bot reverts to previous version

## Support

Need help?

- **Full Deployment Guide**: See `DEPLOYMENT.md`
- **Railway Support**: [Railway Discord](https://discord.gg/railway)
- **Supabase Support**: [Supabase Discord](https://discord.supabase.com)

## Security Checklist

Before going live:

- [ ] Using production bot token (separate from dev)
- [ ] Using production Supabase project
- [ ] Service key (not anon key) configured
- [ ] `.env` file NOT committed to git
- [ ] Environment variables set in Railway
- [ ] Database migrations applied
- [ ] Row Level Security enabled in Supabase
- [ ] Bot tested with real users

## Monitoring Setup (Optional)

**UptimeRobot - Free Tier:**

1. Create account: [uptimerobot.com](https://uptimerobot.com)
2. Add monitor:
   - Type: Keyword
   - URL: `https://api.telegram.org/bot<TOKEN>/getMe`
   - Keyword: `username`
   - Interval: 5 minutes
3. Add alert contacts (email/Telegram)
4. Get notifications if bot goes down

---

**Time to deploy: ~10 minutes** ⚡

For detailed deployment options and troubleshooting, see [DEPLOYMENT.md](DEPLOYMENT.md).
