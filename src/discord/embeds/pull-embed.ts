import { EmbedBuilder } from "discord.js";
import type { DoltHubPull } from "../../dolthub/pulls.js";
import { getLine } from "../personality.js";
import { config } from "../../config.js";

export function buildPullEmbed(pull: DoltHubPull): EmbedBuilder {
  const prUrl = `https://www.dolthub.com/${config.dolthub.owner}/${config.dolthub.repo}/pulls/${pull.pull_id}`;

  // Classify the PR by its title/description
  const title = pull.title.toLowerCase();
  let emoji = "📋";
  let color = 0x3498db;
  let eventType: "CLAIMED" | "NEW_BOUNTY" | "STATUS_CHANGE" = "STATUS_CHANGE";

  if (title.includes("claim") || title.includes("[wl]")) {
    emoji = "🤝";
    color = 0x2ecc71;
    eventType = "CLAIMED";
  } else if (title.includes("register rig")) {
    emoji = "🏗️";
    color = 0x9b59b6;
  } else if (title.includes("done") || title.includes("complete")) {
    emoji = "🏆";
    color = 0xf1c40f;
  }

  const line = getLine(eventType, pull.pull_id, { claimed_by: pull.creator });

  const embed = new EmbedBuilder()
    .setTitle(`${emoji} PR #${pull.pull_id}: ${pull.title}`)
    .setURL(prUrl)
    .setColor(color)
    .setDescription(`*${line}*`)
    .addFields(
      { name: "Author", value: pull.creator, inline: true },
      { name: "State", value: pull.state, inline: true }
    )
    .setTimestamp(new Date(pull.created_at))
    .setFooter({
      text: `Wasteland Wanted Board • ${config.dolthub.owner}/${config.dolthub.repo}`,
    });

  if (pull.description && pull.description.length > 0) {
    const desc =
      pull.description.length > 300
        ? pull.description.slice(0, 297) + "..."
        : pull.description;
    embed.addFields({ name: "Details", value: desc });
  }

  return embed;
}
