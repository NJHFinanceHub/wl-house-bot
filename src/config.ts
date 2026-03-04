import dotenv from "dotenv";
dotenv.config();

function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required env var: ${key}`);
  return val;
}

export const config = {
  discord: {
    token: required("DISCORD_TOKEN"),
    channelId: required("DISCORD_CHANNEL_ID"),
    guildId: required("DISCORD_GUILD_ID"),
  },
  dolthub: {
    owner: process.env["DOLTHUB_OWNER"] ?? "hop",
    repo: process.env["DOLTHUB_REPO"] ?? "wl-commons",
    branch: process.env["DOLTHUB_BRANCH"] ?? "main",
  },
  pollIntervalMs: (() => {
    const parsed = parseInt(process.env["POLL_INTERVAL_MS"] ?? "60000", 10);
    return Number.isFinite(parsed) ? Math.max(10000, parsed) : 60000;
  })(),
  dbPath: process.env["DB_PATH"] ?? "./data/state.db",
};
