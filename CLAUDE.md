# Daily Dilemma Project - AI Assistant Guide

## Project Overview

This is a Telegram bot that delivers daily "Would You Rather" style dilemmas to users in Russian. The project consists of two main components:

1. **Reddit Scraper** (Python) - Scrapes dilemmas from r/WouldYouRather
2. **Telegram Bot** (TypeScript/Node.js) - Delivers dilemmas, tracks votes, maintains user streaks

## Architecture

### Core Components

```
/dailydilemma
├── scrape_reddit.py          # Reddit scraper (Python)
├── clean_dilemmas.py          # Data cleaning utility
├── requirements.txt           # Python dependencies
└── /daily-dilemma-bot        # Main bot application
    ├── /src
    │   ├── index.ts           # Entry point with cron jobs
    │   ├── bot.ts             # Grammy bot instance
    │   ├── config.ts          # Environment configuration
    │   ├── /handlers          # Command and callback handlers
    │   │   ├── start.ts       # /start command
    │   │   ├── vote.ts        # Vote callbacks
    │   │   ├── stats.ts       # /stats command
    │   │   └── notifications.ts # /mute & /unmute
    │   ├── /services          # Business logic
    │   │   ├── dilemma.ts     # Dilemma retrieval
    │   │   ├── vote.ts        # Vote processing
    │   │   ├── user.ts        # User management
    │   │   └── notification.ts # Push notifications
    │   ├── /middleware        # Error handling
    │   └── /types             # TypeScript definitions
    └── /migrations            # Database schema
```

## Tech Stack

- **Language**: TypeScript (Node.js 18+)
- **Bot Framework**: Grammy (modern Telegram bot framework)
- **Database**: Supabase (PostgreSQL with real-time features)
- **Scheduling**: node-cron
- **Environment**: dotenv for configuration

## Database Schema

### Tables

#### `dilemmas`
Stores all dilemmas with categorization and scheduling.

```sql
CREATE TABLE dilemmas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  option_a TEXT NOT NULL,
  option_b TEXT NOT NULL,
  category TEXT,
  source TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  active_date DATE
);
```

#### `users`
Tracks user profiles, streaks, and preferences.

```sql
CREATE TABLE users (
  user_id BIGINT PRIMARY KEY,
  username TEXT,
  first_name TEXT,
  language_code TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  current_streak INTEGER DEFAULT 0,
  longest_streak INTEGER DEFAULT 0,
  last_vote_date DATE,
  total_votes INTEGER DEFAULT 0,
  majority_count INTEGER DEFAULT 0,
  minority_count INTEGER DEFAULT 0,
  notifications_enabled BOOLEAN DEFAULT TRUE,
  last_notified_at TIMESTAMPTZ
);
```

#### `votes`
Records all user votes with uniqueness constraint.

```sql
CREATE TABLE votes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id BIGINT REFERENCES users(user_id),
  dilemma_id UUID REFERENCES dilemmas(id),
  choice TEXT CHECK (choice IN ('a', 'b')),
  voted_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(user_id, dilemma_id)
);
```

### Key Functions

#### `submit_vote()`
PostgreSQL function that handles vote submission with streak updates and majority/minority tracking.

**Returns**: Vote counts, user's new streak, and vote statistics.

## Key Features

### 1. Daily Dilemmas
- Bot schedules dilemmas at midnight (configurable)
- One dilemma per day, stored in `dilemmas.active_date`
- Users can vote on today's dilemma only
- Old votes automatically show "dilemma expired" message

### 2. Voting System
- Inline keyboard with A/B options
- Real-time vote counting with percentage bars
- Prevents duplicate votes (unique constraint)
- Allows vote changing (updates existing vote)
- Shows visual progress bars: `██████░░░░`

### 3. Streak Tracking
- Consecutive daily voting tracked automatically
- Updates `current_streak` and `longest_streak`
- Resets if user misses a day
- Special milestone celebrations at 7, 30, and 100 days

**Milestones:**
- 7 days: "🔥 7 дней — 1 неделя! 🎉"
- 30 days: "🔥 30 дней — 1 месяц! 🏆"
- 100 days: "🔥 100 дней — ЛЕГЕН (подождите) ДАРНО! 👑"

### 4. Statistics
`/stats` command shows:
- Current and longest streak
- Total votes submitted
- Majority vs minority voting patterns
- Registration date
- Voting accuracy (% with majority)

### 5. Daily Notifications
- Scheduled push notifications (default: 10:00 UTC)
- Configurable via `NOTIFICATION_CRON` env variable
- Rate-limited to 30 messages/second (35ms delay)
- Automatic opt-out for blocked users
- Tracks `last_notified_at` timestamp

**Commands:**
- `/mute` - Disable notifications
- `/unmute` - Enable notifications

## Bot Commands

| Command | Description |
|---------|-------------|
| `/start` | Register user, get today's dilemma |
| `/stats` | View personal statistics |
| `/mute` | Disable daily notifications |
| `/unmute` | Enable daily notifications |

## Error Handling

Comprehensive error handling system with retry logic:

### Bot Blocked Errors
- Automatically disables notifications
- Updates `notifications_enabled = false`
- No retry attempts

### Rate Limiting
- Exponential backoff retry (3 attempts)
- Initial delay: 1s, max: 10s
- Notification service uses 35ms delay between sends

### Database Errors
- Retries connection timeouts (3 attempts)
- Handles serialization failures
- Graceful degradation with user-friendly messages

### Invalid Callbacks
- Validates callback data format
- Logs suspicious patterns
- Returns generic error to user

### Old Dilemma Votes
- Detects outdated dilemmas by date
- Automatically sends today's dilemma
- User-friendly "expired" message

All errors logged with context for debugging.

## Localization

**Language**: Russian (full interface)

**Key Message Patterns:**
- Dilemma header: "🤔 Я бы лучше..."
- Vote confirmation: "✅ Ты выбрал: A/B"
- Streak display: "🔥 X дней/дня/день" (proper Russian pluralization)
- Error messages: Always in Russian, never technical

**Russian Pluralization Rules:**
- 1, 21, 31, ... → "день" (day)
- 2-4, 22-24, ... → "дня" (days)
- 5-20, 25-30, ... → "дней" (days)

## Environment Variables

Required in `.env`:

```bash
BOT_TOKEN=your_telegram_bot_token
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_KEY=your_service_key
NODE_ENV=development|production
NOTIFICATION_CRON=0 10 * * *
```

## Development Workflow

### Setup
```bash
cd daily-dilemma-bot
npm install
cp .env.example .env
# Edit .env with your credentials
```

### Database Setup
1. Create Supabase project
2. Run migrations in order:
   - `001_initial_schema.sql`
   - `002_add_notification_tracking.sql`
   - `003_add_detailed_statistics.sql`
   - `004_update_submit_vote_with_stats.sql`

### Seeding Data
```bash
# Scrape Reddit dilemmas first
python3 scrape_reddit.py

# Then seed database
npm run seed
```

### Running
```bash
npm run dev      # Development with hot reload
npm run build    # Production build
npm start        # Run production build
```

## Daily Workflow

1. **00:00 UTC** - Bot schedules tomorrow's dilemma
2. **10:00 UTC** - Daily notifications sent to subscribed users
3. **Throughout day** - Users vote, see real-time results
4. **Streak updates** - Automatic tracking on vote submission

## Data Flow

### Vote Submission Flow
```
1. User clicks A or B button
2. Handler validates callback data
3. Check if dilemma is today's (reject old)
4. Call submit_vote() function (handles streaks)
5. Get vote counts from database
6. Check if new milestone reached
7. Format results with progress bars
8. Show updated message with streak
9. If milestone: Add celebration message
```

### Notification Flow
```
1. Cron job triggers at scheduled time
2. Get today's dilemma from database
3. Query users with notifications_enabled=true
4. For each user:
   - Send notification with "Посмотреть" button
   - Update last_notified_at
   - Handle bot blocked errors
   - Apply rate limiting (35ms delay)
5. Log results (sent/failed/blocked counts)
```

## Important Code Locations

### Type Definitions
`src/types/index.ts` - All TypeScript interfaces

**Key Types:**
- `Dilemma` - Dilemma structure
- `User` - User profile with streaks
- `Vote` - Vote record
- `DilemmaStats` - Vote statistics

### Configuration
`src/config.ts` - Validates and exports env vars

### Bot Handlers
- `src/handlers/start.ts` - User registration and welcome
- `src/handlers/vote.ts` - Vote processing and results
- `src/handlers/stats.ts` - User statistics display
- `src/handlers/notifications.ts` - Mute/unmute commands

### Services
- `src/services/dilemma.ts` - Dilemma retrieval and scheduling
- `src/services/vote.ts` - Vote submission with retry logic
- `src/services/user.ts` - User management and streak calculation
- `src/services/notification.ts` - Batch notification sending

### Error Handling
`src/middleware/error.ts` - Global error handler with retry logic

## Common Tasks

### Add New Dilemma Categories
1. Update `DilemmaCategory` type in `src/types/index.ts`
2. Update scraper to filter by category
3. Optionally add category display in messages

### Change Notification Time
Update `NOTIFICATION_CRON` in `.env`:
```bash
NOTIFICATION_CRON=0 12 * * *  # 12:00 UTC
```

### Add New Bot Command
1. Create handler in `src/handlers/`
2. Register in `src/bot.ts`
3. Add error handling wrapper
4. Update README with command documentation

### Modify Streak Milestones
Edit `src/lib/streaks.ts`:
- Add new milestones to `MILESTONES` constant
- Add celebration messages
- Update formatting logic

## Testing Checklist

- [ ] New user registration (`/start`)
- [ ] Vote submission (A and B options)
- [ ] Vote changing (click different option)
- [ ] Old dilemma rejection (yesterday's vote)
- [ ] Duplicate vote prevention
- [ ] Streak tracking (consecutive days)
- [ ] Streak reset (miss a day)
- [ ] Milestone celebrations (7, 30, 100)
- [ ] Statistics display (`/stats`)
- [ ] Notification opt-out (`/mute`)
- [ ] Notification opt-in (`/unmute`)
- [ ] Daily notifications (wait for cron or test manually)
- [ ] Bot blocked handling (block bot, verify notifications disabled)
- [ ] Database retry logic (simulate connection issue)

## Deployment

### Recommended Platforms
- Railway (easy deployment)
- Render (free tier available)
- DigitalOcean App Platform
- Heroku

### Environment Variables
Ensure all env vars are set in deployment platform:
```
BOT_TOKEN
SUPABASE_URL
SUPABASE_SERVICE_KEY
NODE_ENV=production
NOTIFICATION_CRON=0 10 * * *
```

### Monitoring
- Check bot startup logs for initialization
- Monitor notification success/failure rates
- Track error logs for patterns
- Review streak statistics in database
- Monitor Supabase connection pool

## Troubleshooting

### Bot Not Responding
1. Check bot is running
2. Verify environment variables loaded
3. Check database connectivity
4. Review error logs

### Notifications Not Sending
1. Verify `notifications_enabled = true` in database
2. Check cron job is running
3. Look for rate limit errors
4. Check for bot blocked errors

### Streaks Not Updating
1. Verify `submit_vote()` function exists
2. Check `last_vote_date` in database
3. Review vote handler logs
4. Test with manual SQL vote insertion

### Database Timeouts
1. Check Supabase connection pool settings
2. Review slow queries
3. Increase timeout in retry logic
4. Verify network connectivity

## Documentation Files

- `README.md` - User-facing setup guide
- `ERROR_HANDLING_GUIDE.md` - Error handling details
- `NOTIFICATION_GUIDE.md` - Notification system docs
- `STREAK_STATS_GUIDE.md` - Streak and statistics docs
- `SCHEMA_UPDATE_GUIDE.md` - Database migration guide
- `MESSAGE_EXAMPLES.md` - Russian message templates

## Migration History

1. **001_initial_schema.sql** - Base tables (dilemmas, users, votes)
2. **002_add_notification_tracking.sql** - Added `last_notified_at`
3. **003_add_detailed_statistics.sql** - Added `majority_count`, `minority_count`, `total_votes`
4. **004_update_submit_vote_with_stats.sql** - Enhanced vote function with statistics

## Security Considerations

- Service key stored in environment variables
- No user personal data logged
- Callback data validation prevents injection
- Rate limiting prevents abuse
- Supabase RLS policies (Row Level Security) recommended

## Performance Optimization

- Database indexes on frequently queried fields
- Connection pooling via Supabase
- Rate-limited notification batching
- Efficient SQL functions for vote counting
- Minimal bot message updates (only on vote change)

## Future Enhancement Ideas

- Multi-language support (add English)
- Leaderboards (top streaks)
- Daily dilemma categories filter
- User-submitted dilemmas
- Social sharing features
- Analytics dashboard
- Webhook for instant responses (vs polling)

## Code Style

- TypeScript with strict mode
- ESLint for code quality
- Prettier for formatting
- Async/await for all async operations
- Error-first approach with try/catch
- Comprehensive logging with context

## Dependencies

**Production:**
- `grammy` - Telegram bot framework
- `@supabase/supabase-js` - Database client
- `node-cron` - Task scheduling
- `dotenv` - Environment configuration

**Development:**
- `typescript` - Type checking
- `tsx` - TypeScript execution
- `eslint` - Linting
- `prettier` - Code formatting

## Notes for AI Assistants

- Always preserve Russian language strings
- Respect streak calculation logic (consecutive days)
- Maintain database transaction consistency
- Follow error handling patterns with retry logic
- Test notification rate limiting before deployment
- Validate callback data format before processing
- Keep user experience simple and intuitive
- Log errors with context for debugging
- Use proper Russian pluralization (день/дня/дней)
- Milestone celebrations are important for engagement

## Contact & Repository

This is a personal project for learning Telegram bot development with TypeScript and Supabase.

Current version: 1.0.0
License: MIT
