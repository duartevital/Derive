// Milestone 2 step 12 (plan: AI_ARCHITECTURE.md "Step 3: Embeddings", milestone-2.md D9): four vectors per
// work, one per facet, from a small local model on CPU. Free: no model calls on your Claude plan.
// Reads pipeline/data/01-profiles/, writes pipeline/data/06-embeddings.json (committed; free to rebuild in about 30 s).
// The model downloads once into pipeline/data/models/ (git-ignored).
//
//   npx tsx pipeline/embed.ts

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { env, pipeline } from "@huggingface/transformers";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");
export const EMBED_MODEL = "Xenova/bge-small-en-v1.5";
export const FACETS = ["themes", "mood", "aesthetic", "narrative"] as const;
export type Facet = (typeof FACETS)[number];
export type Vectors = Record<string, Record<Facet, number[]>>;

// The text embedded for each facet. Themes carry the questions too (AI_ARCHITECTURE.md Step 3);
// the aesthetic carries the recurring symbols.
export function facetTexts(p: any): Record<Facet, string> {
  return {
    themes: [...p.themes.map((t: any) => `${t.label}: ${t.note}`), ...p.questions].join("\n"),
    mood: p.mood.map((m: any) => `${m.label}: ${m.note}`).join("\n"),
    aesthetic: [p.aesthetic, ...p.symbols].join("\n"),
    narrative: p.narrative,
  };
}

async function main() {
  env.cacheDir = join(DATA_DIR, "models");
  const embed = await pipeline("feature-extraction", EMBED_MODEL, { dtype: "fp32" });
  const dir = join(DATA_DIR, "01-profiles");
  const files = readdirSync(dir).filter((f) => f.endsWith(".json")).sort();
  const vectors: Vectors = {};
  for (const f of files) {
    const { id, profile } = JSON.parse(readFileSync(join(dir, f), "utf8"));
    const texts = facetTexts(profile);
    const out = (await embed(FACETS.map((k) => texts[k]), { pooling: "cls", normalize: true })).tolist() as number[][];
    vectors[id] = Object.fromEntries(FACETS.map((k, i) => [k, out[i].map((x) => Math.round(x * 1e5) / 1e5)])) as Record<Facet, number[]>;
  }
  writeFileSync(join(DATA_DIR, "06-embeddings.json"), JSON.stringify({ model: EMBED_MODEL, facets: FACETS, vectors }) + "\n");
  console.log(`Wrote ${files.length} works × ${FACETS.length} facets to 06-embeddings.json (${EMBED_MODEL}).`);
}

if (import.meta.main) await main();
