import { HouseBot } from "./discord/bot.js";

const bot = new HouseBot();

process.on("SIGINT", async () => {
  console.log("\n[House] Shutting down gracefully...");
  await bot.stop();
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("[House] Received SIGTERM, shutting down...");
  await bot.stop();
  process.exit(0);
});

console.log("[House] Mr. House is booting up...");
bot.start().catch((err) => {
  console.error(`[House] Fatal error: ${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
});
