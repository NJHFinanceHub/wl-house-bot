export interface WantedItem {
  id: string;
  title: string;
  description: string;
  type: string;
  priority: number;
  status: string;
  claimed_by: string | null;
  completed_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface DoltLogEntry {
  commit_hash: string;
  committer: string;
  message: string;
  date: string;
}

export interface DoltDiffRow {
  diff_type: "added" | "removed" | "modified";
  from_id: string | null;
  from_title: string | null;
  from_description: string | null;
  from_type: string | null;
  from_priority: number | null;
  from_status: string | null;
  from_claimed_by: string | null;
  from_completed_by: string | null;
  from_created_at: string | null;
  from_updated_at: string | null;
  to_id: string | null;
  to_title: string | null;
  to_description: string | null;
  to_type: string | null;
  to_priority: number | null;
  to_status: string | null;
  to_claimed_by: string | null;
  to_completed_by: string | null;
  to_created_at: string | null;
  to_updated_at: string | null;
}

export type ChangeEventType =
  | "NEW_BOUNTY"
  | "CLAIMED"
  | "COMPLETED"
  | "STATUS_CHANGE"
  | "UPDATED"
  | "REMOVED";

export interface ChangeEvent {
  type: ChangeEventType;
  item: WantedItem;
  previousItem?: WantedItem;
}

export interface DoltHubQueryResult {
  query_execution_status: string;
  query_execution_message: string;
  repository_owner: string;
  repository_name: string;
  commit_ref: string;
  sql_query: string;
  schema_information: Array<{ column_name: string; type_info: string }>;
  rows: Array<Record<string, unknown>>;
}
