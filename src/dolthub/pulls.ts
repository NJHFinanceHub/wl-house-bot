import { config } from "../config.js";

const BASE_URL = "https://www.dolthub.com/api/v1alpha1";
const FETCH_TIMEOUT_MS = 15000;

export interface DoltHubPull {
  pull_id: string;
  title: string;
  description: string;
  state: string;
  created_at: string;
  creator: string;
}

interface PullsResponse {
  status: string;
  pulls: DoltHubPull[];
  next_page_token?: string;
}

export async function fetchOpenPulls(): Promise<DoltHubPull[]> {
  const url = `${BASE_URL}/${config.dolthub.owner}/${config.dolthub.repo}/pulls`;
  const res = await fetch(url, {
    signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
  });

  if (!res.ok) {
    throw new Error(`DoltHub Pulls API error: ${res.status} ${res.statusText}`);
  }

  const data = (await res.json()) as PullsResponse;
  // Only return open PRs
  return (data.pulls ?? []).filter((p) => p.state === "Open");
}
