import type { ChangeEventType } from "../dolthub/types.js";

const LINES: Record<ChangeEventType | "STATS" | "STARTUP" | "ERROR" | "BROWSE" | "CLAIM_REDIRECT", string[]> = {
  NEW_BOUNTY: [
    "Another opportunity presents itself. The House always has work for those willing to earn their keep.",
    "A new contract has been posted. I trust someone in this wasteland has the competence to handle it.",
    "Fresh work on the board. The House's interests expand — as they always do.",
    "I've identified a new requirement. Those who deliver will find the House... generous.",
    "The board grows. Opportunity favors the prepared, and I am nothing if not prepared.",
  ],
  CLAIMED: [
    "{{claimed_by}} has entered into a contract with the House. I expect returns on this investment.",
    "{{claimed_by}} steps forward. Bold. Let's see if boldness translates to results.",
    "The House notes {{claimed_by}}'s initiative. Don't disappoint me.",
    "{{claimed_by}} has accepted the terms. The clock is ticking.",
  ],
  COMPLETED: [
    "{{completed_by}} has delivered. The House rewards competence — this time.",
    "Satisfactory work by {{completed_by}}. The House's ledger reflects your contribution.",
    "{{completed_by}} proves their worth. A rare quality in this wasteland.",
    "Contract fulfilled by {{completed_by}}. The House remembers those who deliver.",
  ],
  STATUS_CHANGE: [
    "Status updated. The House monitors all movements on the board.",
    "A change in status. Nothing escapes the House's attention.",
    "The board shifts. I keep meticulous records, as always.",
  ],
  UPDATED: [
    "Details have been amended. The House demands precision in all contracts.",
    "An update to the terms. I trust this improves the arrangement.",
    "Modifications noted. The House adapts — it's what separates us from the savages.",
  ],
  REMOVED: [
    "A contract has been withdrawn. The House's priorities are... fluid.",
    "Removed from the board. Not every venture proves worthwhile.",
    "Struck from the record. The House wastes no resources on dead ends.",
  ],
  STATS: [
    "You want numbers? I built an empire on numbers.",
    "The House's ledger is always open to those who ask properly.",
    "Statistics. The language of progress. Allow me to translate.",
    "Data is the foundation of every empire. Here are the foundations of mine.",
  ],
  STARTUP: [
    "The House is online. Vegas — and the Wasteland — never sleeps.",
    "Systems operational. The House resumes its vigil over the board.",
    "I'm back. Did you miss me? No matter. There's work to be done.",
    "The House's eyes are open once more. Let's see what the wasteland has been up to.",
  ],
  ERROR: [
    "Even my systems encounter... inefficiencies. This will be corrected.",
    "A temporary setback. The House's infrastructure is self-correcting.",
    "An anomaly. I assure you, this is beneath my usual standards.",
  ],
  BROWSE: [
    "The board, as requested. Every opportunity the House currently offers.",
    "Browsing the contracts? Smart. The informed make better decisions.",
    "Here's what the wasteland needs. Choose wisely — the House is watching.",
  ],
  CLAIM_REDIRECT: [
    "Interested in **{{id}}**? The House conducts business through proper channels.",
    "To claim **{{id}}**, visit the registry. The House insists on formal agreements.",
    "**{{id}}** catches your eye? File your claim at the source. The House respects protocol.",
  ],
};

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash + char) | 0;
  }
  return Math.abs(hash);
}

export function getLine(
  eventType: ChangeEventType | "STATS" | "STARTUP" | "ERROR" | "BROWSE" | "CLAIM_REDIRECT",
  seed?: string,
  vars?: Record<string, string>
): string {
  const lines = LINES[eventType];
  const index = seed ? hashCode(seed) % lines.length : Math.floor(Math.random() * lines.length);
  let line = lines[index];
  if (vars) {
    for (const [key, value] of Object.entries(vars)) {
      line = line.replace(new RegExp(`\\{\\{${key}\\}\\}`, "g"), value);
    }
  }
  return line;
}
