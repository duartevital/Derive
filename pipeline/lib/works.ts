// Loads and validates pipeline/works.yaml, the hand-picked list of works.

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { z } from "zod";

export const WORKS_FILE = join(dirname(fileURLToPath(import.meta.url)), "..", "works.yaml");

const Work = z.object({
  id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  title: z.string().min(1),
  medium: z.enum(["film", "tv", "book", "album", "game"]),
  year: z.number().int(),
  hoods: z.array(z.enum(["sf", "uncanny", "memory", "dream", "systems", "noir", "myth", "youth"])).min(1),
  qid: z.union([z.literal(""), z.string().regex(/^Q\d+$/)]),
  why: z.string(),
});
export type Work = z.infer<typeof Work>;

export function loadWorks(): Work[] {
  const works = z.object({ works: z.array(Work) }).parse(parse(readFileSync(WORKS_FILE, "utf8"))).works;
  const ids = new Set<string>();
  for (const w of works) {
    if (ids.has(w.id)) throw new Error(`Duplicate work id: ${w.id}`);
    ids.add(w.id);
  }
  return works;
}
