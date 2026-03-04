import {
  SlashCommandBuilder,
  type ChatInputCommandInteraction,
} from "discord.js";
import { DoltHubClient } from "../../dolthub/client.js";
import { buildStatsEmbed } from "../embeds/stats-embed.js";

export const statsCommand = new SlashCommandBuilder()
  .setName("stats")
  .setDescription("View Wasteland wanted board statistics");

export async function handleStats(
  interaction: ChatInputCommandInteraction,
  client: DoltHubClient
): Promise<void> {
  await interaction.deferReply();

  const counts = await client.getWantedCount();
  await interaction.editReply({ embeds: [buildStatsEmbed(counts)] });
}
