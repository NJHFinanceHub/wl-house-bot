function escapeSql(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "''");
}

export function validateId(id: string): boolean {
  return /^[\w-]{1,50}$/.test(id);
}

export function validateCommitHash(hash: string): boolean {
  // Dolt commit hashes are base32-encoded (alphanumeric), not hex
  return /^[0-9a-z]{1,64}$/i.test(hash);
}

export const QUERIES = {
  latestCommit: `SELECT commit_hash, committer, message, date FROM dolt_log ORDER BY date DESC LIMIT 1`,

  allWanted: `SELECT * FROM wanted ORDER BY priority ASC, created_at DESC LIMIT 200`,

  wantedById: (id: string) =>
    `SELECT * FROM wanted WHERE id = '${escapeSql(id)}'`,

  diffBetween: (fromHash: string, toHash: string) =>
    `SELECT * FROM dolt_diff('${escapeSql(fromHash)}', '${escapeSql(toHash)}', 'wanted')`,

  wantedCount: `SELECT status, COUNT(*) as count FROM wanted GROUP BY status`,

  wantedByStatus: (status: string) =>
    `SELECT * FROM wanted WHERE status = '${escapeSql(status)}' ORDER BY priority ASC, created_at DESC LIMIT 200`,

  wantedByType: (type: string) =>
    `SELECT * FROM wanted WHERE type = '${escapeSql(type)}' ORDER BY priority ASC, created_at DESC LIMIT 200`,
} as const;
