// Milestone 3 step 6: documented influences between our works. Free: no model calls; read-only Wikidata and
// Wikipedia requests.
// 1. Wikidata "influenced by" (P737) and "inspired by" (P941) claims between our works → 00-wikidata-links.json,
//    which export.ts turns into factual `influenced_by` edges (D11).
// 2. The full wikitext of each work's article, at the revision ingest read, cached in data/cache/articles/
//    (git-ignored; reproducible from the revision id).
// 3. A local sentence filter: an influence cue word and a link to another of our works, plus the sentence
//    before it → 07-influence-candidates.json, printed per work for reading before any extraction call.
//
//   npx tsx pipeline/influences.ts

import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { WIKIDATA_API, WIKIPEDIA_API, wikimediaGet } from "./lib/wikimedia.ts";

const DATA_DIR = join(dirname(fileURLToPath(import.meta.url)), "data");
const CACHE_DIR = join(DATA_DIR, "cache", "articles");

export const INFLUENCE_PROPS = { P737: "influenced by", P941: "inspired by" } as const;
export type InfluenceProp = keyof typeof INFLUENCE_PROPS;

export interface WikidataLink {
  source: string; // the influenced work
  target: string; // the influence
  property: InfluenceProp;
}

export interface Sentence {
  section: string; // "" for the lead; the leaf heading otherwise
  text: string;
  links: string[]; // link targets as written, fragment dropped
}

export interface Candidate {
  section: string;
  context: string; // the sentence before, "" at the start of a paragraph
  sentence: string;
  targets: string[]; // ids of our other works linked from the sentence
}

// Words that say one work draws on another. Kept broad: the extraction call decides what is a real influence.
export const CUE =
  /\b(influenc\w*|inspir\w*|homage|tribute|draws? (?:on|from|upon)|drew (?:on|from|upon)|drawn from|modell?ed (?:on|after)|nods? to|referenc\w*|borrow\w*|indebted|owes?|cit(?:ed|es|ing)|pastiche|allu(?:de|des|ded|sion)\w*|echo(?:es|ed|ing)?|precursor|forerunner|paved the way|in the vein of|reminiscent)\b/i;

// Removes {{templates}} and [[File:…]] blocks, which nest, by depth counting.
function stripNested(text: string, open: string, close: string, keep: (inner: string) => boolean = () => false): string {
  let out = "";
  let i = 0;
  while (i < text.length) {
    if (text.startsWith(open, i)) {
      let depth = 0;
      let j = i;
      while (j < text.length) {
        if (text.startsWith(open, j)) {
          depth++;
          j += open.length;
        } else if (text.startsWith(close, j)) {
          depth--;
          j += close.length;
          if (depth === 0) break;
        } else j++;
      }
      const block = text.slice(i, j);
      if (keep(block)) out += block;
      i = j;
    } else out += text[i++];
  }
  return out;
}

const normTitle = (t: string) => {
  const s = t.split("#")[0].replace(/_/g, " ").replace(/\s+/g, " ").trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
};

// Renders one paragraph of wikitext (templates and refs already gone) to plain text, keeping where each link sits.
function renderParagraph(line: string): { text: string; spans: { at: number; target: string }[] } {
  let text = "";
  const spans: { at: number; target: string }[] = [];
  const re = /\[\[([^\]|]+)(?:\|([^\]]*))?\]\]|\[https?:\/\/\S+\s+([^\]]*)\]|\[https?:\/\/\S+\]/g;
  let last = 0;
  for (const m of line.matchAll(re)) {
    text += line.slice(last, m.index);
    if (m[1] !== undefined) {
      if (!/^(category|file|image|wikt|wiktionary):/i.test(m[1])) spans.push({ at: text.length, target: normTitle(m[1]) });
      if (!/^category:/i.test(m[1])) text += m[2] ?? m[1];
    } else if (m[3] !== undefined) text += m[3];
    last = m.index! + m[0].length;
  }
  text += line.slice(last);
  // Bold and italics, leftover tags, entities.
  const clean = (s: string) => s.replace(/'{2,}/g, "").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&ndash;/g, "–").replace(/&mdash;/g, "—");
  // Offsets shift when cleaning, so clean piece by piece.
  let out = "";
  const shifted: { at: number; target: string }[] = [];
  let from = 0;
  for (const s of spans) {
    out += clean(text.slice(from, s.at));
    shifted.push({ at: out.length, target: s.target });
    from = s.at;
  }
  out += clean(text.slice(from));
  return { text: out, spans: shifted };
}

// Sentence ends: a stop after two lowercase letters or digits (so "C. Clarke" and "Dr. X" hold together),
// before a capital or an opening quote.
const SENTENCE_END = /(?<=[\p{Ll}\d)\]"”’]{2}[.!?]["”’]?)\s+(?=["“(]?[\p{Lu}\d])/gu;

export function wikitextToSentences(wikitext: string): Sentence[][] {
  let t = wikitext.replace(/<!--[\s\S]*?-->/g, "");
  t = t.replace(/<ref[^>/]*\/>/gi, "").replace(/<ref[^>]*>[\s\S]*?<\/ref>/gi, "");
  t = stripNested(t, "{{", "}}");
  t = stripNested(t, "{|", "|}");
  t = stripNested(t, "[[", "]]", (b) => !/^\[\[\s*(file|image):/i.test(b));
  const paragraphs: Sentence[][] = [];
  let section = "";
  for (const raw of t.split("\n")) {
    const heading = raw.match(/^(={2,})\s*(.+?)\s*\1\s*$/);
    if (heading) {
      section = heading[2].replace(/'{2,}/g, "");
      continue;
    }
    const line = raw.replace(/^[*#:;]+\s*/, "").trim();
    if (!line || /^(__\w+__|\||!)/.test(line)) continue;
    const { text, spans } = renderParagraph(line);
    const sentences: Sentence[] = [];
    let start = 0;
    const ends = [...text.matchAll(SENTENCE_END)].map((m) => ({ end: m.index!, next: m.index! + m[0].length }));
    for (const { end, next } of [...ends, { end: text.length, next: text.length }]) {
      const s = text.slice(start, end).trim();
      if (s) sentences.push({ section, text: s.replace(/\s+([,.;:])/g, "$1").replace(/\s{2,}/g, " "), links: spans.filter((l) => l.at >= start && l.at < end).map((l) => l.target) });
      start = next;
    }
    if (sentences.length) paragraphs.push(sentences);
  }
  return paragraphs;
}

// A sentence is a candidate if it has a cue word and links to one of our other works.
// `workOf` maps a link target to a work id (or undefined when it is not one of ours).
export function candidates(paragraphs: Sentence[][], self: string, workOf: (target: string) => string | undefined): Candidate[] {
  const out: Candidate[] = [];
  for (const p of paragraphs)
    p.forEach((s, i) => {
      if (!CUE.test(s.text)) return;
      const targets = [...new Set(s.links.map(workOf).filter((w): w is string => !!w && w !== self))];
      if (targets.length) out.push({ section: s.section, context: i > 0 ? p[i - 1].text : "", sentence: s.text, targets });
    });
  return out;
}

export function wikidataLinks(raws: { id: string; qid: string }[], entities: Record<string, any>): WikidataLink[] {
  const byQid = new Map(raws.map((r) => [r.qid, r.id]));
  const out: WikidataLink[] = [];
  for (const r of raws)
    for (const property of Object.keys(INFLUENCE_PROPS) as InfluenceProp[])
      for (const c of entities[r.qid]?.claims?.[property] ?? []) {
        const target = byQid.get(c.mainsnak?.datavalue?.value?.id);
        if (c.rank !== "deprecated" && target && target !== r.id && !out.some((l) => l.source === r.id && l.target === target))
          out.push({ source: r.id, target, property });
      }
  return out;
}

async function articleWikitext(raw: any): Promise<{ title: string; revid: number; wikitext: string }> {
  const file = join(CACHE_DIR, `${raw.id}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8"));
  const res = await wikimediaGet(WIKIPEDIA_API, { action: "query", prop: "revisions", revids: String(raw.wikipedia.revision_id), rvprop: "content|ids", rvslots: "main", formatversion: "2" });
  const page = res.query.pages[0];
  const out = { title: page.title, revid: page.revisions[0].revid, wikitext: page.revisions[0].slots.main.content };
  mkdirSync(CACHE_DIR, { recursive: true });
  writeFileSync(file, JSON.stringify(out) + "\n");
  return out;
}

// Link target → QID, following redirects. Only the targets in cue sentences are asked for.
async function resolveTitles(titles: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  for (let i = 0; i < titles.length; i += 50) {
    const res = await wikimediaGet(WIKIPEDIA_API, { action: "query", titles: titles.slice(i, i + 50).join("|"), redirects: "1", prop: "pageprops", ppprop: "wikibase_item", formatversion: "2" });
    const hop = new Map<string, string>();
    for (const n of [...(res.query.normalized ?? []), ...(res.query.redirects ?? [])]) hop.set(n.from, n.to);
    const qidOf = new Map<string, string>((res.query.pages ?? []).filter((p: any) => p.pageprops?.wikibase_item).map((p: any) => [p.title, p.pageprops.wikibase_item]));
    for (const t of titles.slice(i, i + 50)) {
      let cur = t;
      for (let k = 0; k < 3 && hop.has(cur); k++) cur = hop.get(cur)!;
      const q = qidOf.get(cur);
      if (q) out.set(t, q);
    }
  }
  return out;
}

async function main() {
  const raws = readdirSync(join(DATA_DIR, "00-raw")).map((f) => JSON.parse(readFileSync(join(DATA_DIR, "00-raw", f), "utf8")));
  const byQid = new Map<string, string>(raws.map((r) => [r.qid, r.id]));

  // 1. Wikidata.
  const entities: Record<string, any> = {};
  for (let i = 0; i < raws.length; i += 50)
    Object.assign(entities, (await wikimediaGet(WIKIDATA_API, { action: "wbgetentities", ids: raws.slice(i, i + 50).map((r) => r.qid).join("|"), props: "claims" })).entities);
  const links = wikidataLinks(raws, entities);
  writeFileSync(join(DATA_DIR, "00-wikidata-links.json"), JSON.stringify(links, null, 2) + "\n");
  console.log(`Wikidata: ${links.length} influence links between our works`);
  for (const l of links) console.log(`  ${l.source} ${INFLUENCE_PROPS[l.property]} ${l.target}`);

  // 2 and 3. Articles and the sentence filter. Our own article titles resolve without a request.
  const known = new Map<string, string>(raws.map((r) => [normTitle(r.wikipedia.title), r.id]));
  const articles = [];
  for (const r of raws) articles.push({ raw: r, article: await articleWikitext(r), paragraphs: [] as Sentence[][] });
  const ask = new Set<string>();
  for (const a of articles) {
    a.paragraphs = wikitextToSentences(a.article.wikitext);
    for (const p of a.paragraphs) for (const s of p) if (CUE.test(s.text)) for (const l of s.links) if (!known.has(l)) ask.add(l);
  }
  const resolved = await resolveTitles([...ask]);
  const workOf = (t: string) => known.get(t) ?? byQid.get(resolved.get(t) ?? "");

  const out = articles
    .map((a) => ({ work: a.raw.id, title: a.article.title, revid: a.article.revid, candidates: candidates(a.paragraphs, a.raw.id, workOf) }))
    .filter((w) => w.candidates.length);
  writeFileSync(join(DATA_DIR, "07-influence-candidates.json"), JSON.stringify(out, null, 2) + "\n");

  const sentences = out.reduce((n, w) => n + w.candidates.length, 0);
  const pairs = new Set(out.flatMap((w) => w.candidates.flatMap((c) => c.targets.map((t) => [w.work, t].sort().join("__")))));
  console.log(`\nWikipedia: ${sentences} candidate sentences in ${out.length} of ${raws.length} articles, ${pairs.size} pairs of works (${ask.size} link targets resolved)`);
  for (const w of out) {
    console.log(`\n${w.work}`);
    for (const c of w.candidates) console.log(`  [${c.section || "lead"}] → ${c.targets.join(", ")}\n    ${c.sentence}`);
  }
}

if (import.meta.main) await main();
