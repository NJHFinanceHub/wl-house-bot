import { EventEmitter } from "node:events";
import { DoltHubClient } from "../dolthub/client.js";
import { StateStore } from "../state/store.js";
import { diffRowsToEvents } from "./differ.js";
import { fetchOpenPulls, type DoltHubPull } from "../dolthub/pulls.js";
import type { ChangeEvent } from "../dolthub/types.js";

export interface PollerEvents {
  changes: (events: ChangeEvent[]) => void;
  pulls: (pulls: DoltHubPull[]) => void;
  error: (error: Error) => void;
  poll: (commitHash: string, changesCount: number) => void;
}

export class Poller extends EventEmitter {
  private client: DoltHubClient;
  private store: StateStore;
  private intervalMs: number;
  private timer: ReturnType<typeof setInterval> | null = null;

  constructor(client: DoltHubClient, store: StateStore, intervalMs: number) {
    super();
    this.client = client;
    this.store = store;
    this.intervalMs = intervalMs;
  }

  async initialize(): Promise<void> {
    const commit = await this.client.getLatestCommit();
    if (!commit) {
      throw new Error("No commits found in DoltHub repository");
    }

    if (this.store.isFirstRun()) {
      console.log(`[Poller] First run — snapshotting at commit ${commit.commit_hash}`);
      this.store.setLastCommitHash(commit.commit_hash);
      this.store.logPoll(commit.commit_hash, 0);

      // Snapshot existing PRs so we don't notify for old ones
      try {
        const pulls = await fetchOpenPulls();
        for (const pull of pulls) {
          this.store.markPullSeen(pull.pull_id, pull.title, pull.creator, pull.state);
        }
        console.log(`[Poller] Snapshotted ${pulls.length} existing PRs`);
      } catch (err) {
        console.error(`[Poller] Failed to snapshot PRs: ${err instanceof Error ? err.message : String(err)}`);
      }
    }
  }

  start(): void {
    if (this.timer) return;
    console.log(`[Poller] Starting poll loop (${this.intervalMs}ms interval)`);
    this.timer = setInterval(() => void this.poll(), this.intervalMs);
    // Run first poll immediately
    void this.poll();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      console.log("[Poller] Stopped");
    }
  }

  private async poll(): Promise<void> {
    try {
      const commit = await this.client.getLatestCommit();
      if (!commit) return;

      const lastHash = this.store.getLastCommitHash();
      if (lastHash === commit.commit_hash) return;

      console.log(`[Poller] New commit: ${commit.commit_hash} (was: ${lastHash})`);

      // Advance the stored hash first to prevent infinite retry loops on diff failure
      this.store.setLastCommitHash(commit.commit_hash);

      if (lastHash) {
        const diffRows = await this.client.getDiff(lastHash, commit.commit_hash);
        const events = diffRowsToEvents(diffRows);

        if (events.length > 0) {
          this.emit("changes", events);
        }

        this.store.logPoll(commit.commit_hash, events.length);
        this.emit("poll", commit.commit_hash, events.length);
      }

      // Also check for new PRs
      await this.pollPulls();
    } catch (err) {
      this.emit("error", err instanceof Error ? err : new Error(String(err)));
    }
  }

  private async pollPulls(): Promise<void> {
    try {
      const pulls = await fetchOpenPulls();
      const newPulls: DoltHubPull[] = [];

      for (const pull of pulls) {
        if (!this.store.hasSeenPull(pull.pull_id)) {
          this.store.markPullSeen(pull.pull_id, pull.title, pull.creator, pull.state);
          newPulls.push(pull);
        }
      }

      if (newPulls.length > 0) {
        this.emit("pulls", newPulls);
      }
    } catch (err) {
      console.error(`[Poller] PR poll error: ${err instanceof Error ? err.message : String(err)}`);
    }
  }
}

// Type-safe event emitter
export declare interface Poller {
  on<K extends keyof PollerEvents>(event: K, listener: PollerEvents[K]): this;
  emit<K extends keyof PollerEvents>(
    event: K,
    ...args: Parameters<PollerEvents[K]>
  ): boolean;
}
