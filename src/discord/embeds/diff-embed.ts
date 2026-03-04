import { EmbedBuilder } from "discord.js";
import type { ChangeEvent } from "../../dolthub/types.js";
import { getLine } from "../personality.js";
import { config } from "../../config.js";

const EVENT_COLORS: Record<string, number> = {
  NEW_BOUNTY: 0x2ecc71,
  CLAIMED: 0x3498db,
  COMPLETED: 0xf1c40f,
  STATUS_CHANGE: 0x9b59b6,
  UPDATED: 0xe67e22,
  REMOVED: 0xe74c3c,
};

const EVENT_TITLES: Record<string, string> = {
  NEW_BOUNTY: "📢 New Bounty Posted",
  CLAIMED: "🤝 Bounty Claimed",
  COMPLETED: "🏆 Bounty Completed",
  STATUS_CHANGE: "🔄 Status Changed",
  UPDATED: "✏️ Bounty Updated",
  REMOVED: "❌ Bounty Removed",
};

export function buildDiffEmbed(event: ChangeEvent): EmbedBuilder {
  const vars: Record<string, string> = {};
  if (event.item.claimed_by) vars["claimed_by"] = event.item.claimed_by;
  if (event.item.completed_by) vars["completed_by"] = event.item.completed_by;

  const line = getLine(event.type, event.item.id, vars);

  const embed = new EmbedBuilder()
    .setTitle(`${EVENT_TITLES[event.type] ?? "📋 Board Update"} — ${event.item.id}`)
    .setColor(EVENT_COLORS[event.type] ?? 0x808080)
    .setDescription(`*${line}*\n\n**${event.item.title}**`)
    .setTimestamp();

  if (event.item.description) {
    const desc =
      event.item.description.length > 200
        ? event.item.description.slice(0, 197) + "..."
        : event.item.description;
    embed.addFields({ name: "Description", value: desc });
  }

  embed.addFields(
    { name: "Status", value: event.item.status, inline: true },
    { name: "Type", value: event.item.type, inline: true }
  );

  if (event.previousItem && event.previousItem.status !== event.item.status) {
    embed.addFields({
      name: "Status Change",
      value: `${event.previousItem.status} → ${event.item.status}`,
      inline: true,
    });
  }

  if (event.item.claimed_by) {
    embed.addFields({ name: "Claimed By", value: event.item.claimed_by, inline: true });
  }

  embed.setFooter({
    text: `Wasteland Wanted Board • ${config.dolthub.owner}/${config.dolthub.repo}`,
  });

  return embed;
}
