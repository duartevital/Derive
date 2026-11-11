// Never redo finished model work (milestone-2.md step 7). The response cache is per worktree and
// git-ignored, so it cannot be trusted to stop a rerun; the committed output files can.

import { existsSync } from "node:fs";

export function notDone<T>(items: T[], outFile: (item: T) => string, force = false): { todo: T[]; skipped: number } {
  const todo = force ? items : items.filter((item) => !existsSync(outFile(item)));
  return { todo, skipped: items.length - todo.length };
}

// Measured averages per call from pipeline/data/calls.jsonl (Sonnet 5.5, effort medium).
export const PER_CALL = {
  profile: { input: 11_300, output: 1_800 },
  judge: { input: 6_200, output: 740 },
};

const k = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : `${Math.round(n / 1000)}k`);

export function quote(calls: number, perCall: { input: number; output: number }): string {
  return `${calls} call(s), about ${k(calls * perCall.input)} input and ${k(calls * perCall.output)} output tokens`;
}
