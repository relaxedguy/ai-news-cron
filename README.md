# AI News Cron Trigger

Standalone service to send AI news digest via Railway native cron.

## Setup

1. **Create new Railway service** from this directory
2. **Set environment variables:**
   - `TELEGRAM_BOT_TOKEN` - Your Telegram bot token
   - `TELEGRAM_CHAT_ID` - Your chat ID (default: 8462563684)
   - `BRAVE_API_KEY` - Brave Search API key

3. **Configure Railway Cron:**
   - Go to Service Settings → Cron Schedule
   - Set: `30 16 * * *` (4:30 PM UTC = 11:30 AM EST)

4. **Deploy**

The service will run daily, compile AI news, send to Telegram, then exit.

## How It Works

- Railway triggers this service on schedule
- Script searches Brave API for AI news
- Compiles digest with Markdown formatting
- Sends via Telegram Bot API
- Exits cleanly (required for Railway cron)

## Notes

- Service must exit cleanly (no hanging connections)
- Railway manages the schedule (persists across redeploys)
- Uses Node.js built-in https (no external deps)