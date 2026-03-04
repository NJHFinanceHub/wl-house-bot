import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
} from "discord.js";
import { config } from "../../config.js";
import { DoltHubClient } from "../../dolthub/client.js";
import { getLine } from "../personality.js";
import { validateId } from "../../dolthub/queries.js";

export const claimCommand = new SlashCommandBuilder()
  .setName("claim")
  .setDescription("Get a link to claim a wanted item on DoltHub")
  .addStringOption((opt) =>
    opt
      .setName("id")
      .setDescription("The wanted item ID (e.g. w-com-001)")
      .setRequired(true)
  );

export async function handleClaim(
  interaction: ChatInputCommandInteraction,
  client: DoltHubClient
): Promise<void> {
  await interaction.deferReply();

  const id = interaction.options.getString("id", true).trim();
  if (!validateId(id)) {
    await interaction.editReply(
      "Invalid ID format. The House requires alphanumeric characters and hyphens only."
    );
    return;
  }

  const item = await client.getWantedById(id);

  if (!item) {
    await interaction.editReply(
      `No record of **${id}** in the House's files. Check the ID and try again.`
    );
    return;
  }

  const dolthubUrl = `https://www.dolthub.com/${config.dolthub.owner}/${config.dolthub.repo}/data/main/wanted`;
  const line = getLine("CLAIM_REDIRECT", id, { id });

  const row = new ActionRowBuilder<ButtonBuilder>().addComponents(
    new ButtonBuilder()
      .setLabel("Open DoltHub Registry")
      .setStyle(ButtonStyle.Link)
      .setURL(dolthubUrl)
  );

  await interaction.editReply({
    content: `*${line}*\n\n**${item.title}** (${item.status})`,
    components: [row],
  });
}
