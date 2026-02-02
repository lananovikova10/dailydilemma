# Daily Dilemma Bot

A Telegram bot that delivers daily "Would You Rather" style dilemmas to users, tracks votes, and maintains user engagement through streaks.

## Features

- 🎯 **Daily Dilemmas** - New thought-provoking choices every day
- 🗳️ **Voting System** - Users vote and see real-time results
- 🔥 **Streak Tracking** - Build consecutive voting streaks
- 📊 **Statistics** - Personal voting history and achievements
- 🔔 **Daily Notifications** - Scheduled reminders (optional)
- 🌐 **Russian Language** - Fully localized interface

## Tech Stack

- **Node.js** + **TypeScript** - Backend runtime and type safety
- **Grammy** - Modern Telegram bot framework
- **Supabase** - PostgreSQL database and real-time features
- **node-cron** - Scheduled task management

## Project Structure

```
/daily-dilemma-bot
  /src
    index.ts              # Entry point with cron jobs
    bot.ts                # Bot instance and configuration
    /handlers
      start.ts            # /start command handler
      vote.ts             # Vote callback handlers
      stats.ts            # /stats command handler
    /services
      dilemma.ts          # Dilemma retrieval and scheduling
      vote.ts             # Vote submission and counting
      user.ts             # User management and streaks
      notification.ts     # Daily push notifications
    /lib
      supabase.ts         # Supabase client setup
      formatters.ts       # Message formatting utilities
    /types
      index.ts            # Application types
      database.ts         # Supabase database types
  /scripts
    seed.ts               # Database seeding script
```

## Prerequisites

- Node.js 18+
- Telegram Bot Token (from [@BotFather](https://t.me/botfather))
- Supabase account and project

## Setup

### 1. Install Dependencies

```bash
cd daily-dilemma-bot
npm install
```

### 2. Configure Environment

Copy `.env.example` to `.env` and fill in your credentials:

```bash
cp .env.example .env
```

Edit `.env`:

```env
BOT_TOKEN=your_telegram_bot_token
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your_service_key
NOTIFICATION_CRON=0 10 * * *
```

### 3. Set Up Supabase Database

Create the following tables in your Supabase project:

#### `dilemmas` table

```sql
CREATE TABLE dilemmas (
  id SERIAL PRIMARY KEY,
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  category TEXT NOT NULL,
  difficulty TEXT NOT NULL,
  source TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  active_date DATE
);

CREATE INDEX idx_dilemmas_active_date ON dilemmas(active_date);
```

#### `users` table

```sql
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  telegram_id BIGINT UNIQUE NOT NULL,
  username TEXT,
  first_name TEXT,
  last_name TEXT,
  language_code TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  last_active TIMESTAMPTZ DEFAULT NOW(),
  streak INTEGER DEFAULT 0,
  total_votes INTEGER DEFAULT 0,
  notifications_enabled BOOLEAN DEFAULT TRUE
);

CREATE INDEX idx_users_telegram_id ON users(telegram_id);
CREATE INDEX idx_users_notifications ON users(notifications_enabled);
```

#### `votes` table

```sql
CREATE TABLE votes (
  id SERIAL PRIMARY KEY,
  user_id BIGINT REFERENCES users(telegram_id) ON DELETE CASCADE,
  dilemma_id INTEGER REFERENCES dilemmas(id) ON DELETE CASCADE,
  choice TEXT NOT NULL CHECK (choice IN ('a', 'b')),
  voted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, dilemma_id)
);

CREATE INDEX idx_votes_user_dilemma ON votes(user_id, dilemma_id);
CREATE INDEX idx_votes_dilemma ON votes(dilemma_id);
```

### 4. Seed Dilemmas

Make sure you have `dilemmas.json` in the parent directory, then run:

```bash
npm run seed
```

This will load all dilemmas from `dilemmas.json` into your Supabase database.

## Development

Run the bot in development mode with hot reload:

```bash
npm run dev
```

## Production

Build and run in production:

```bash
npm run build
npm start
```

## Bot Commands

Users can interact with the bot using these commands:

- `/start` - Start using the bot and get today's dilemma
- `/stats` - View your voting statistics and streaks
- `/mute` - Disable daily notifications
- `/unmute` - Enable daily notifications
- `/health` - Check bot and database status (admin)
- `/ping` - Quick response test

## How It Works

### Daily Workflow

1. **Midnight** - Bot schedules the next day's dilemma
2. **10:00 AM** (configurable) - Bot sends daily notifications to all subscribed users
3. **Throughout the day** - Users vote and see real-time results
4. **Streak tracking** - Users build consecutive voting streaks

### Voting

- Users receive dilemmas with two options (A or B)
- Click inline buttons to vote
- Results update immediately showing percentage breakdown
- Users can change their vote at any time
- Streak increases with daily consecutive votes

### Notifications

Controlled by `NOTIFICATION_CRON` environment variable:
- Default: `0 10 * * *` (10:00 AM daily)
- Format: Standard cron syntax
- Users can enable/disable via bot settings

## Deployment

This bot is designed for easy deployment on Railway.app with auto-deployment on git push.

### Quick Start (Railway)

Deploy to Railway in under 10 minutes:

📖 **[Railway Quick Start Guide](RAILWAY_QUICK_START.md)** - Fast track deployment

### Full Deployment Guide

For detailed deployment instructions, monitoring setup, and troubleshooting:

📖 **[Complete Deployment Guide](DEPLOYMENT.md)** - Comprehensive deployment documentation

### Recommended Platforms

- **Railway** ⭐ - Easiest deployment (recommended)
- **Render** - Free tier available
- **DigitalOcean App Platform** - Simple container deployment
- **Heroku** - Classic PaaS option

### Essential Environment Variables

```
BOT_TOKEN=<your_telegram_bot_token>
SUPABASE_URL=<your_supabase_url>
SUPABASE_SERVICE_KEY=<your_service_key>
NODE_ENV=production
NOTIFICATION_CRON=0 10 * * *
```

See [DEPLOYMENT.md](DEPLOYMENT.md) for complete configuration options.

## Monitoring

### Structured Logging

The bot uses structured JSON logging in production:

- **Development**: Human-readable logs with emojis
- **Production**: JSON logs for easy parsing and aggregation

All logs include:
- Timestamp (ISO 8601)
- Log level (debug/info/warn/error)
- User ID and action context
- Error details with stack traces

### Health Checks

Built-in health monitoring:

- `/health` - Full system check (bot + database)
- `/ping` - Quick liveness check

### Log Aggregation Services

Consider integrating with:
- **Logflare** - Free tier with Supabase integration
- **UptimeRobot** - Free uptime monitoring
- **Railway built-in logs** - Real-time log viewing

See [DEPLOYMENT.md](DEPLOYMENT.md) for monitoring setup guide.

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Submit a pull request

## License

MIT

## Support

For issues and questions, please open a GitHub issue or contact the maintainers.
