export const QUERIES = {
  latestCommit: `SELECT commit_hash, committer, message, date FROM dolt_log ORDER BY date DESC LIMIT 1`,

  allWanted: `SELECT * FROM wanted ORDER BY priority ASC, created_at DESC`,

  wantedById: (id: string) =>
    `SELECT * FROM wanted WHERE id = '${id.replace(/'/g, "''")}'`,

  diffBetween: (fromHash: string, toHash: string) =>
    `SELECT * FROM dolt_diff('wanted', '${fromHash.replace(/'/g, "''")}', '${toHash.replace(/'/g, "''")}')`,

  wantedCount: `SELECT status, COUNT(*) as count FROM wanted GROUP BY status`,

  wantedByStatus: (status: string) =>
    `SELECT * FROM wanted WHERE status = '${status.replace(/'/g, "''")}' ORDER BY priority ASC, created_at DESC`,

  wantedByType: (type: string) =>
    `SELECT * FROM wanted WHERE type = '${type.replace(/'/g, "''")}' ORDER BY priority ASC, created_at DESC`,
} as const;
