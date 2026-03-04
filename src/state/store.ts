import Database from "better-sqlite3";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { runMigrations } from "./migrations.js";

export class StateStore {
  private db: Database.Database;

  constructor(dbPath: string) {
    mkdirSync(dirname(dbPath), { recursive: true });
    this.db = new Database(dbPath);
    this.db.pragma("journal_mode = WAL");
    runMigrations(this.db);
  }

  getLastCommitHash(): string | null {
    const row = this.db
      .prepare("SELECT value FROM state WHERE key = 'last_commit_hash'")
      .get() as { value: string } | undefined;
    return row?.value ?? null;
  }

  setLastCommitHash(hash: string): void {
    this.db
      .prepare(
        "INSERT OR REPLACE INTO state (key, value) VALUES ('last_commit_hash', ?)"
      )
      .run(hash);
  }

  isFirstRun(): boolean {
    return this.getLastCommitHash() === null;
  }

  getPostedMessage(
    itemId: string
  ): { messageId: string; channelId: string; lastStatus: string } | null {
    const row = this.db
      .prepare(
        "SELECT message_id, channel_id, last_status FROM posted_messages WHERE item_id = ?"
      )
      .get(itemId) as
      | { message_id: string; channel_id: string; last_status: string }
      | undefined;
    if (!row) return null;
    return {
      messageId: row.message_id,
      channelId: row.channel_id,
      lastStatus: row.last_status,
    };
  }

  upsertPostedMessage(
    itemId: string,
    messageId: string,
    channelId: string,
    status: string
  ): void {
    this.db
      .prepare(
        `INSERT INTO posted_messages (item_id, message_id, channel_id, last_status, updated_at)
         VALUES (?, ?, ?, ?, datetime('now'))
         ON CONFLICT(item_id) DO UPDATE SET
           message_id = excluded.message_id,
           channel_id = excluded.channel_id,
           last_status = excluded.last_status,
           updated_at = datetime('now')`
      )
      .run(itemId, messageId, channelId, status);
  }

  hasSeenPull(pullId: string): boolean {
    const row = this.db
      .prepare("SELECT 1 FROM seen_pulls WHERE pull_id = ?")
      .get(pullId);
    return !!row;
  }

  markPullSeen(pullId: string, title: string, creator: string, state: string): void {
    this.db
      .prepare(
        "INSERT OR IGNORE INTO seen_pulls (pull_id, title, creator, state) VALUES (?, ?, ?, ?)"
      )
      .run(pullId, title, creator, state);
  }

  logPoll(commitHash: string, changesFound: number): void {
    this.db
      .prepare("INSERT INTO poll_log (commit_hash, changes_found) VALUES (?, ?)")
      .run(commitHash, changesFound);
  }

  close(): void {
    this.db.close();
  }
}
