// Focus neighbourhood (MVP_SPEC.md → "Graph canvas", milestone 1 step 6).
// The sharp layer is the selected work and its neighbours, plus the previous
// selection and its neighbours. Anything older fades back into the dim field
// (the trail bar, Milestone 3, keeps the history). The cap is a safety limit.

export interface Focus {
  selected: string;
  visited: string[]; // every work selected so far, oldest first
  recent: string[]; // the last FOCUS_WINDOW selections, oldest first
  shown: string[]; // sharp nodes, oldest first
}

export const FOCUS_CAP = 40;
export const FOCUS_WINDOW = 2;

type Neighbors = (id: string) => string[];

export function expand(f: Focus | null, id: string, neighbors: Neighbors, cap = FOCUS_CAP): Focus {
  const prev = f ?? { selected: "", visited: [], recent: [], shown: [] };
  const visited = prev.visited.includes(id) ? prev.visited : [...prev.visited, id];
  const recent = [...prev.recent.filter((r) => r !== id), id].slice(-FOCUS_WINDOW);

  const shown: string[] = [];
  for (const r of recent) for (const n of [r, ...neighbors(r)]) if (!shown.includes(n)) shown.push(n);

  // Past the cap, drop the oldest nodes that are not around the current selection.
  const keep = new Set([id, ...neighbors(id)]);
  while (shown.length > cap) {
    const i = shown.findIndex((n) => !keep.has(n));
    if (i < 0) break;
    shown.splice(i, 1);
  }
  return { selected: id, visited, recent, shown };
}

// Dimension chips (Milestone 3 D2): a chip off leaves that dimension's edges
// out of the neighbourhood. One chip can stand for several dimensions ("facts").
export type Chip = "theme" | "question" | "mood" | "aesthetic" | "narrative" | "concepts" | "facts";
export const CHIPS: Chip[] = ["theme", "question", "mood", "aesthetic", "narrative", "concepts", "facts"];

export function chipOf(dimension: string): Chip | null {
  if (dimension === "embodies") return "concepts";
  if (dimension === "adapted_from" || dimension === "influenced_by") return "facts";
  if (dimension === "related_concept") return "concepts";
  return CHIPS.includes(dimension as Chip) ? (dimension as Chip) : null;
}

export const isShown = (dimension: string, off: ReadonlySet<Chip>) => {
  const chip = chipOf(dimension);
  return chip === null || !off.has(chip);
};

/** Neighbours through edges whose dimension is still on. */
export function neighborsFrom(edges: { source: string; target: string; dimension: string }[], off: ReadonlySet<Chip>): Neighbors {
  const adj = new Map<string, string[]>();
  const add = (a: string, b: string) => {
    const list = adj.get(a) ?? [];
    if (!list.includes(b)) list.push(b);
    adj.set(a, list);
  };
  for (const e of edges)
    if (isShown(e.dimension, off)) {
      add(e.source, e.target);
      add(e.target, e.source);
    }
  return (id) => adj.get(id) ?? [];
}
