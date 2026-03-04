import { config } from "../config.js";
import type { DoltHubQueryResult, DoltLogEntry, WantedItem } from "./types.js";
import { QUERIES, validateCommitHash } from "./queries.js";

const BASE_URL = "https://www.dolthub.com/api/v1alpha1";
const FETCH_TIMEOUT_MS = 15000;

export class DoltHubClient {
  private owner: string;
  private repo: string;
  private branch: string;

  constructor() {
    this.owner = config.dolthub.owner;
    this.repo = config.dolthub.repo;
    this.branch = config.dolthub.branch;
  }

  private async query(sql: string): Promise<DoltHubQueryResult> {
    const url = `${BASE_URL}/${this.owner}/${this.repo}/${this.branch}`;
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ q: sql }),
      signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
    });

    if (!res.ok) {
      throw new Error(`DoltHub API error: ${res.status} ${res.statusText}`);
    }

    const data = (await res.json()) as DoltHubQueryResult;
    if (data.query_execution_status !== "Success") {
      throw new Error(
        `DoltHub query failed: ${data.query_execution_message}`
      );
    }
    return data;
  }

  async getLatestCommit(): Promise<DoltLogEntry | null> {
    const result = await this.query(QUERIES.latestCommit);
    if (result.rows.length === 0) return null;
    return result.rows[0] as unknown as DoltLogEntry;
  }

  async getAllWanted(): Promise<WantedItem[]> {
    const result = await this.query(QUERIES.allWanted);
    return result.rows as unknown as WantedItem[];
  }

  async getWantedById(id: string): Promise<WantedItem | null> {
    const result = await this.query(QUERIES.wantedById(id));
    if (result.rows.length === 0) return null;
    return result.rows[0] as unknown as WantedItem;
  }

  async getDiff(
    fromHash: string,
    toHash: string
  ): Promise<DoltHubQueryResult["rows"]> {
    if (!validateCommitHash(fromHash) || !validateCommitHash(toHash)) {
      throw new Error("Invalid commit hash format");
    }
    const result = await this.query(QUERIES.diffBetween(fromHash, toHash));
    return result.rows;
  }

  async getWantedCount(): Promise<Record<string, number>> {
    const result = await this.query(QUERIES.wantedCount);
    const counts: Record<string, number> = {};
    for (const row of result.rows) {
      counts[row["status"] as string] = row["count"] as number;
    }
    return counts;
  }

  async getWantedByStatus(status: string): Promise<WantedItem[]> {
    const result = await this.query(QUERIES.wantedByStatus(status));
    return result.rows as unknown as WantedItem[];
  }

  async getWantedByType(type: string): Promise<WantedItem[]> {
    const result = await this.query(QUERIES.wantedByType(type));
    return result.rows as unknown as WantedItem[];
  }
}
