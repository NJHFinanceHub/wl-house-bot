import type { ChangeEvent, DoltDiffRow, WantedItem } from "../dolthub/types.js";

function rowToItem(row: Record<string, unknown>, prefix: "from" | "to"): WantedItem {
  return {
    id: (row[`${prefix}_id`] as string) ?? "",
    title: (row[`${prefix}_title`] as string) ?? "",
    description: (row[`${prefix}_description`] as string) ?? "",
    project: (row[`${prefix}_project`] as string) ?? "",
    type: (row[`${prefix}_type`] as string) ?? "",
    priority: (row[`${prefix}_priority`] as number) ?? 2,
    tags: (row[`${prefix}_tags`] as string) ?? null,
    status: (row[`${prefix}_status`] as string) ?? "",
    claimed_by: (row[`${prefix}_claimed_by`] as string) ?? null,
    posted_by: (row[`${prefix}_posted_by`] as string) ?? null,
    effort_level: (row[`${prefix}_effort_level`] as string) ?? null,
    evidence_url: (row[`${prefix}_evidence_url`] as string) ?? null,
    sandbox_required: !!(row[`${prefix}_sandbox_required`]),
    sandbox_scope: (row[`${prefix}_sandbox_scope`] as string) ?? null,
    sandbox_min_tier: (row[`${prefix}_sandbox_min_tier`] as string) ?? null,
    created_at: (row[`${prefix}_created_at`] as string) ?? "",
    updated_at: (row[`${prefix}_updated_at`] as string) ?? "",
  };
}

export function diffRowsToEvents(rows: Record<string, unknown>[]): ChangeEvent[] {
  const events: ChangeEvent[] = [];

  for (const row of rows) {
    const diffType = row["diff_type"] as DoltDiffRow["diff_type"];

    if (diffType === "added") {
      const item = rowToItem(row, "to");
      events.push({ type: "NEW_BOUNTY", item });
      continue;
    }

    if (diffType === "removed") {
      const item = rowToItem(row, "from");
      events.push({ type: "REMOVED", item });
      continue;
    }

    // modified
    const fromItem = rowToItem(row, "from");
    const toItem = rowToItem(row, "to");

    if (fromItem.status !== toItem.status) {
      if (toItem.status === "completed" || toItem.status === "closed") {
        events.push({ type: "COMPLETED", item: toItem, previousItem: fromItem });
      } else if (
        toItem.claimed_by &&
        !fromItem.claimed_by &&
        (toItem.status === "claimed" || toItem.status === "in_progress")
      ) {
        events.push({ type: "CLAIMED", item: toItem, previousItem: fromItem });
      } else {
        events.push({ type: "STATUS_CHANGE", item: toItem, previousItem: fromItem });
      }
    } else {
      events.push({ type: "UPDATED", item: toItem, previousItem: fromItem });
    }
  }

  return events;
}
