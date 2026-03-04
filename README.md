# wl-house-bot

Mr. House monitors the Wasteland wanted board (`hop/wl-commons` on DoltHub) and posts notifications to Discord. Every message is delivered in character as Mr. House from Fallout: New Vegas.

## Features

- **Real-time monitoring** — polls DoltHub every 60s for changes via `dolt_diff()`
- **Change notifications** — new bounties, claims, completions, status changes
- **Slash commands** — `/browse`, `/bounty`, `/stats`, `/claim`
- **Message editing** — updates previous embeds when item status changes
- **Mr. House personality** — deterministic line selection (consistent per item ID)

## Setup

### 1. Create Discord Bot

1. Go to [Discord Developer Portal](https://discord.com/developers/applications)
2. Create new application → Bot → copy token
3. Enable **Server Members Intent** (not required, but recommended)
4. Invite to server with URL:
   ```
   https://discord.com/api/oauth2/authorize?client_id=YOUR_APP_ID&permissions=2048&scope=bot%20applications.commands
   ```
   (Permission 2048 = Send Messages)

### 2. Configure

```bash
cp .env.example .env
# Edit .env with your values:
# - DISCORD_TOKEN: Bot token from step 1
# - DISCORD_CHANNEL_ID: Right-click channel → Copy ID (enable Developer Mode)
# - DISCORD_GUILD_ID: Right-click server → Copy ID
```

### 3. Run

**Local:**
```bash
npm install
npm run build
npm start
```

**Docker:**
```bash
docker compose up -d
```

## Slash Commands

| Command | Description |
|---------|-------------|
| `/browse [status] [type]` | Paginated board listing with filters |
| `/bounty <id>` | Detailed view of a specific wanted item |
| `/claim <id>` | Links to DoltHub for claiming (read-only) |
| `/stats` | Board summary statistics |

## Architecture

```
DoltHub SQL API ──[poll 60s]──> Poller ──[events]──> Discord Embeds
                                  │
                             SQLite state
                        (commit hash + message tracking)
```

- **DoltHub SQL API** — public, no auth needed
- **Change detection** — `dolt_diff('wanted', from_hash, to_hash)`
- **First run** — snapshots current state silently, only posts NEW changes
- **State** — SQLite (better-sqlite3) tracks last commit + posted messages

## Development

```bash
npm run dev     # Watch mode (TypeScript)
npm run build   # One-time build
npm start       # Run built output
```
