# Message Examples - Daily Dilemma Bot

This document shows examples of how messages will appear in Telegram.

## Welcome Message

```
Привет, Светлана! 👋

Добро пожаловать в Daily Dilemma! 🤔

Каждый день я буду присылать тебе интересную дилемму — выбор между двумя вариантами. Голосуй и смотри, что выбирают другие!

🎯 Как это работает:
• Каждый день новая дилемма
• Выбери вариант А или Б
• Посмотри результаты голосования
• Строй свою серию ежедневных голосований

Готов начать? Вот сегодняшняя дилемма! 👇
```

## Dilemma - Not Voted Yet

```
🤔 Я бы лучше...

Ты бы предпочел:

🅰️ Находить 5000 рублей в кармане каждое утро

🅱️ Находить 20000 рублей где-то в доме каждый день (хорошо спрятаны)

[ A ] [ B ]  ← inline buttons
```

## Dilemma - Already Voted

```
🤔 Я бы лучше...

🅰️ Находить 5000 рублей в кармане каждое утро
████████░░ 62% (847)

🅱️ Находить 20000 рублей где-то в доме каждый день (хорошо спрятаны)
███░░░░░░░ 38% (521)

✅ Ты выбрал: A
🔥 Серия: 5 дней

[ 📤 Поделиться ]  ← inline button
```

## After Voting (Callback Answer)

When user clicks A or B:

**First vote:**
```
✅ Твой голос принят: A 🔥 Серия: 1!
```

**Continuing streak:**
```
✅ Твой голос принят: B 🔥 Серия: 3!
```

**Changing vote:**
```
✅ Твой голос изменён: B
```

## No Dilemma Available

```
😴 На сегодня дилеммы кончились! Возвращайся завтра
```

## Stats Command

```
📊 Твоя статистика

🗳 Всего голосов: 24
🔥 Текущая серия: 5 дней
🏆 Лучшая серия: 12 дней
```

## Progress Bar Examples

The progress bars are made with Unicode block characters:

- 100%: `██████████` (10/10 filled)
- 90%: `█████████░` (9/10 filled)
- 75%: `███████░░░` (8/10 filled)
- 62%: `██████░░░░` (6/10 filled)
- 50%: `█████░░░░░` (5/10 filled)
- 38%: `████░░░░░░` (4/10 filled)
- 25%: `███░░░░░░░` (3/10 filled)
- 10%: `█░░░░░░░░░` (1/10 filled)
- 0%: `░░░░░░░░░░` (0/10 filled)

## Message Formatting

All messages use HTML parse mode with these tags:

- `<b>text</b>` - Bold text
- `<i>text</i>` - Italic text (not used currently)
- Plain text for everything else

Emojis used:
- 🤔 - Main dilemma emoji
- 🅰️ 🅱️ - Option markers
- ✅ - Vote confirmation
- 🔥 - Streak indicator
- 📊 - Statistics
- 🗳 - Total votes
- 🏆 - Best streak
- 📤 - Share button
- 😴 - No dilemma

## Russian Grammar Notes

### Days Word Forms

The bot uses correct Russian pluralization for days:

- 1 день (1 day)
- 2-4 дня (2-4 days)
- 5+ дней (5+ days)
- 11-19 дней (special case)

Examples:
- Серия: 1 день
- Серия: 3 дня
- Серия: 5 дней
- Серия: 11 дней
- Серия: 21 день
- Серия: 23 дня

### Informal "Ты" Form

The bot uses informal Russian ("ты" instead of "вы"):
- "Ты бы лучше" instead of "Вы бы лучше"
- "Твой голос" instead of "Ваш голос"
- "Твоя статистика" instead of "Ваша статистика"

This creates a friendlier, more personal tone.

## Testing Checklist

Test these scenarios:

- [ ] /start as new user
- [ ] /start as returning user who hasn't voted today
- [ ] /start as returning user who already voted today
- [ ] /start when no dilemma available
- [ ] Vote A, check message update
- [ ] Vote B, check message update
- [ ] Change vote from A to B
- [ ] Check streak on first vote
- [ ] Check streak on consecutive day
- [ ] Check streak after missing a day
- [ ] /stats command
- [ ] Share button click
- [ ] Progress bars with various percentages

## Implementation Notes

### Message Updates

When user votes, the message is edited in place using `ctx.editMessageText()`. The inline keyboard changes from voting buttons [A] [B] to share button [📤 Поделиться].

### Callback Data Format

- Vote: `vote:{dilemmaId}:{choice}` (e.g., `vote:uuid-here:a`)
- Share: `share:{dilemmaId}` (e.g., `share:uuid-here`)

### Database Functions Used

- `get_today_dilemma()` - Gets today's dilemma
- `upsert_user()` - Creates/updates user
- `get_user_vote()` - Checks if user voted
- `submit_vote()` - Records vote and updates streak
- `get_vote_counts()` - Gets vote statistics

### Error Handling

All handlers include error handling for:
- Missing user information
- Missing dilemma
- Database errors
- Message editing failures
