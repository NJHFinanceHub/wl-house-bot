import {
  Client,
  GatewayIntentBits,
  REST,
  Routes,
  type TextChannel,
  type Interaction,
} from "discord.js";
import { config } from "../config.js";
import { DoltHubClient } from "../dolthub/client.js";
import { StateStore } from "../state/store.js";
import { Poller } from "../poller/poller.js";
import { getLine } from "./personality.js";
import { buildDiffEmbed } from "./embeds/diff-embed.js";
import { browseCommand, handleBrowse } from "./commands/browse.js";
import { bountyCommand, handleBounty } from "./commands/bounty.js";
import { claimCommand, handleClaim } from "./commands/claim.js";
import { statsCommand, handleStats } from "./commands/stats.js";
import type { ChangeEvent } from "../dolthub/types.js";
import type { DoltHubPull } from "../dolthub/pulls.js";
import { buildPullEmbed } from "./embeds/pull-embed.js";

const COOLDOWN_MS = 5000;

export class HouseBot {
  private client: Client;
  private dolthub: DoltHubClient;
  private store: StateStore;
  private poller: Poller;
  private channel: TextChannel | null = null;
  private cooldowns = new Map<string, number>();

  constructor() {
    this.client = new Client({
      intents: [GatewayIntentBits.Guilds],
    });
    this.dolthub = new DoltHubClient();
    this.store = new StateStore(config.dbPath);
    this.poller = new Poller(this.dolthub, this.store, config.pollIntervalMs);
  }

  async start(): Promise<void> {
    this.client.on("interactionCreate", (interaction) =>
      void this.handleInteraction(interaction)
    );

    this.client.once("ready", async () => {
      console.log(`[Bot] Logged in as ${this.client.user?.tag}`);

      await this.registerCommands();

      this.channel = (await this.client.channels.fetch(
        config.discord.channelId
      )) as TextChannel;

      if (!this.channel) {
        throw new Error(`Channel ${config.discord.channelId} not found`);
      }

      // Only post startup message on first run (fresh DB)
      if (this.store.isFirstRun()) {
        await this.channel.send(`*${getLine("STARTUP")}*`);
      }

      // Initialize poller
      await this.poller.initialize();
      this.wirePollerEvents();
      this.poller.start();
    });

    await this.client.login(config.discord.token);
  }

  async stop(): Promise<void> {
    this.poller.stop();
    this.store.close();
    await this.client.destroy();
    console.log("[Bot] Shut down");
  }

  private async registerCommands(): Promise<void> {
    const appId = this.client.application?.id;
    if (!appId) throw new Error("Application ID not available — is the bot logged in?");

    const rest = new REST().setToken(config.discord.token);
    const commands = [
      browseCommand.toJSON(),
      bountyCommand.toJSON(),
      claimCommand.toJSON(),
      statsCommand.toJSON(),
    ];

    await rest.put(
      Routes.applicationGuildCommands(appId, config.discord.guildId),
      { body: commands }
    );
    console.log("[Bot] Slash commands registered");
  }

  private async handleInteraction(interaction: Interaction): Promise<void> {
    if (!interaction.isChatInputCommand()) return;

    const now = Date.now();
    const lastUse = this.cooldowns.get(interaction.user.id) ?? 0;
    if (now - lastUse < COOLDOWN_MS) {
      await interaction.reply({
        content: "*The House does not appreciate impatience. Wait a moment.*",
        ephemeral: true,
      });
      return;
    }
    this.cooldowns.set(interaction.user.id, now);
    for (const [uid, ts] of this.cooldowns) {
      if (now - ts > COOLDOWN_MS * 10) this.cooldowns.delete(uid);
    }

    try {
      switch (interaction.commandName) {
        case "browse":
          await handleBrowse(interaction, this.dolthub);
          break;
        case "bounty":
          await handleBounty(interaction, this.dolthub);
          break;
        case "claim":
          await handleClaim(interaction, this.dolthub);
          break;
        case "stats":
          await handleStats(interaction, this.dolthub);
          break;
        default:
          await interaction.reply({
            content: "The House does not recognize that command.",
            ephemeral: true,
          });
      }
    } catch (err) {
      console.error(`[Bot] Command error: ${err instanceof Error ? err.message : String(err)}`);
      const msg = `*${getLine("ERROR")}*`;
      if (interaction.deferred || interaction.replied) {
        await interaction.editReply(msg).catch(() => {});
      } else {
        await interaction.reply({ content: msg, ephemeral: true }).catch(() => {});
      }
    }
  }

  private wirePollerEvents(): void {
    this.poller.on("changes", (events) => void this.handleChanges(events));
    this.poller.on("pulls", (pulls) => void this.handleNewPulls(pulls));
    this.poller.on("error", (err) =>
      console.error(`[Poller] Error:`, err.message)
    );
    this.poller.on("poll", (hash, count) => {
      if (count > 0) {
        console.log(`[Poller] Commit ${hash}: ${count} change(s)`);
      }
    });
  }

  private async handleChanges(events: ChangeEvent[]): Promise<void> {
    if (!this.channel) return;

    for (const event of events) {
      try {
        const existing = this.store.getPostedMessage(event.item.id);
        const embed = buildDiffEmbed(event);

        // Post the change notification
        const msg = await this.channel.send({ embeds: [embed] });

        // Track the message for potential future edits
        this.store.upsertPostedMessage(
          event.item.id,
          msg.id,
          this.channel.id,
          event.item.status
        );

        // If there was a previous message for this item, edit it to show updated status
        if (existing && existing.messageId !== msg.id) {
          try {
            const oldMsg = await this.channel.messages.fetch(existing.messageId);
            if (oldMsg.embeds.length > 0) {
              const { buildWantedEmbed } = await import("./embeds/wanted-embed.js");
              const updatedEmbed = buildWantedEmbed(event.item);
              await oldMsg.edit({ embeds: [updatedEmbed] });
            }
          } catch {
            // Old message may have been deleted — that's fine
          }
        }
      } catch (err) {
        console.error(`[Bot] Failed to post change for ${event.item.id}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  private async handleNewPulls(pulls: DoltHubPull[]): Promise<void> {
    if (!this.channel) return;

    for (const pull of pulls) {
      try {
        const embed = buildPullEmbed(pull);
        await this.channel.send({ embeds: [embed] });
        console.log(`[Bot] Posted PR #${pull.pull_id}: ${pull.title}`);
      } catch (err) {
        console.error(`[Bot] Failed to post PR #${pull.pull_id}: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }
}
