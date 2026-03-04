import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { DoltHubClient } from "../../dolthub/client.js";
import { buildWantedEmbed } from "../embeds/wanted-embed.js";
import { validateId } from "../../dolthub/queries.js";

export const bountyCommand = new SlashCommandBuilder()
  .setName("bounty")
  .setDescription("View details of a specific wanted item")
  .addStringOption((opt) =>
    opt
      .setName("id")
      .setDescription("The wanted item ID (e.g. w-com-001)")
      .setRequired(true)
  );

export async function handleBounty(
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

  await interaction.editReply({ embeds: [buildWantedEmbed(item)] });
}
