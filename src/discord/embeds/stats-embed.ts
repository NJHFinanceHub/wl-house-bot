import { EmbedBuilder } from "discord.js";
import { config } from "../../config.js";
import { getLine } from "../personality.js";

export function buildStatsEmbed(counts: Record<string, number>): EmbedBuilder {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);

  const embed = new EmbedBuilder()
    .setTitle("📊 Wasteland Wanted Board — Statistics")
    .setColor(0xd4af37)
    .setDescription(getLine("STATS"))
    .setTimestamp();

  const statusLines = Object.entries(counts)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([status, count]) => `**${status}**: ${count}`)
    .join("\n");

  embed.addFields(
    { name: "Total Items", value: String(total), inline: true },
    { name: "By Status", value: statusLines || "No items", inline: false }
  );

  embed.setFooter({
    text: `Wasteland Wanted Board • ${config.dolthub.owner}/${config.dolthub.repo}`,
  });

  return embed;
}
