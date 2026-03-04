import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  ComponentType,
} from "discord.js";
import { DoltHubClient } from "../../dolthub/client.js";
import { buildWantedEmbed } from "../embeds/wanted-embed.js";
import { getLine } from "../personality.js";
import type { WantedItem } from "../../dolthub/types.js";

const PAGE_SIZE = 5;

export const browseCommand = new SlashCommandBuilder()
  .setName("browse")
  .setDescription("Browse the Wasteland wanted board")
  .addStringOption((opt) =>
    opt
      .setName("status")
      .setDescription("Filter by status")
      .setRequired(false)
      .addChoices(
        { name: "Open", value: "open" },
        { name: "Claimed", value: "claimed" },
        { name: "In Progress", value: "in_progress" },
        { name: "Completed", value: "completed" },
        { name: "Closed", value: "closed" }
      )
  )
  .addStringOption((opt) =>
    opt
      .setName("type")
      .setDescription("Filter by type")
      .setRequired(false)
      .addChoices(
        { name: "Bug", value: "bug" },
        { name: "Feature", value: "feature" },
        { name: "Task", value: "task" },
        { name: "Bounty", value: "bounty" },
        { name: "Epic", value: "epic" }
      )
  );

export async function handleBrowse(
  interaction: ChatInputCommandInteraction,
  client: DoltHubClient
): Promise<void> {
  await interaction.deferReply();

  const ALLOWED_STATUSES = new Set(["open", "claimed", "in_progress", "completed", "closed"]);
  const ALLOWED_TYPES = new Set(["bug", "feature", "task", "bounty", "epic"]);

  const status = interaction.options.getString("status");
  const type = interaction.options.getString("type");

  if (status && !ALLOWED_STATUSES.has(status)) {
    await interaction.editReply("Invalid status filter.");
    return;
  }
  if (type && !ALLOWED_TYPES.has(type)) {
    await interaction.editReply("Invalid type filter.");
    return;
  }

  let items: WantedItem[];
  if (status) {
    items = await client.getWantedByStatus(status);
  } else if (type) {
    items = await client.getWantedByType(type);
  } else {
    items = await client.getAllWanted();
  }

  if (items.length === 0) {
    await interaction.editReply(
      `*${getLine("BROWSE")}*\n\nThe board is empty. Even the House finds that... unusual.`
    );
    return;
  }

  let page = 0;
  const totalPages = Math.ceil(items.length / PAGE_SIZE);

  const getPageEmbeds = (p: number) =>
    items.slice(p * PAGE_SIZE, (p + 1) * PAGE_SIZE).map((item) => buildWantedEmbed(item));

  const getButtons = (p: number) =>
    new ActionRowBuilder<ButtonBuilder>().addComponents(
      new ButtonBuilder()
        .setCustomId("prev")
        .setLabel("◀ Previous")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(p === 0),
      new ButtonBuilder()
        .setCustomId("page_info")
        .setLabel(`Page ${p + 1}/${totalPages}`)
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(true),
      new ButtonBuilder()
        .setCustomId("next")
        .setLabel("Next ▶")
        .setStyle(ButtonStyle.Secondary)
        .setDisabled(p >= totalPages - 1)
    );

  const reply = await interaction.editReply({
    content: `*${getLine("BROWSE")}*\n\n**${items.length} item(s)** on the board:`,
    embeds: getPageEmbeds(page),
    components: totalPages > 1 ? [getButtons(page)] : [],
  });

  if (totalPages <= 1) return;

  const collector = reply.createMessageComponentCollector({
    componentType: ComponentType.Button,
    filter: (btn) => btn.user.id === interaction.user.id,
    time: 120_000,
  });

  collector.on("collect", async (btn) => {
    if (btn.customId === "prev") page = Math.max(0, page - 1);
    if (btn.customId === "next") page = Math.min(totalPages - 1, page + 1);

    await btn.update({
      embeds: getPageEmbeds(page),
      components: [getButtons(page)],
    });
  });

  collector.on("end", async () => {
    await interaction.editReply({ components: [] }).catch(() => {});
  });
}
