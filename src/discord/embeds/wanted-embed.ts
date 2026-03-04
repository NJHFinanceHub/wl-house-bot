import { EmbedBuilder } from "discord.js";
import type { WantedItem } from "../../dolthub/types.js";
import { config } from "../../config.js";

const PRIORITY_LABELS: Record<number, string> = {
  0: "🔴 Critical",
  1: "🟠 High",
  2: "🟡 Medium",
  3: "🔵 Low",
  4: "⚪ Backlog",
};

const STATUS_COLORS: Record<string, number> = {
  open: 0xffa500,
  claimed: 0x3498db,
  in_progress: 0x9b59b6,
  completed: 0x2ecc71,
  closed: 0x95a5a6,
};

const TYPE_EMOJI: Record<string, string> = {
  bug: "🐛",
  feature: "✨",
  task: "📋",
  bounty: "💰",
  epic: "🏔️",
};

export function buildWantedEmbed(item: WantedItem): EmbedBuilder {
  const dolthubUrl = `https://www.dolthub.com/${config.dolthub.owner}/${config.dolthub.repo}/data/main/wanted`;
  const typeEmoji = TYPE_EMOJI[item.type] ?? "📌";
  const priority = PRIORITY_LABELS[item.priority] ?? `P${item.priority}`;
  const color = STATUS_COLORS[item.status] ?? 0x808080;

  const embed = new EmbedBuilder()
    .setTitle(`${typeEmoji} ${item.id}: ${item.title}`)
    .setColor(color)
    .setURL(dolthubUrl)
    .setTimestamp(new Date(item.updated_at || item.created_at));

  if (item.description) {
    const desc =
      item.description.length > 300
        ? item.description.slice(0, 297) + "..."
        : item.description;
    embed.setDescription(desc);
  }

  embed.addFields(
    { name: "Status", value: item.status, inline: true },
    { name: "Priority", value: priority, inline: true },
    { name: "Type", value: `${typeEmoji} ${item.type}`, inline: true }
  );

  if (item.claimed_by) {
    embed.addFields({ name: "Claimed By", value: item.claimed_by, inline: true });
  }
  if (item.completed_by) {
    embed.addFields({ name: "Completed By", value: item.completed_by, inline: true });
  }

  embed.setFooter({ text: `Wasteland Wanted Board • ${config.dolthub.owner}/${config.dolthub.repo}` });

  return embed;
}
