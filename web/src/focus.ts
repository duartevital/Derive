// Focus neighbourhood (MVP_SPEC.md → "Graph canvas", milestone 1 step 6).
// The sharp layer is the selected work, its neighbours and the works already
// visited. Expanding adds the new neighbours; past the cap, the oldest
// unvisited neighbours that are not next to the selection fade back.

export interface Focus {
  selected: string;
  visited: string[]; // trail, oldest first
  shown: string[]; // sharp nodes, oldest first
}

export const FOCUS_CAP = 40;

type Neighbors = (id: string) => string[];

export function expand(f: Focus | null, id: string, neighbors: Neighbors, cap = FOCUS_CAP): Focus {
  const prev = f ?? { selected: "", visited: [], shown: [] };
  const visited = prev.visited.includes(id) ? prev.visited : [...prev.visited, id];
  const around = [id, ...neighbors(id)];
  const shown = [...prev.shown, ...around.filter((n) => !prev.shown.includes(n))];

  // Visited works and the current neighbourhood always stay, so the cap is
  // soft once the trail alone is longer than it.
  const keep = new Set([...visited, ...around]);
  while (shown.length > cap) {
    const i = shown.findIndex((n) => !keep.has(n));
    if (i < 0) break;
    shown.splice(i, 1);
  }
  return { selected: id, visited, shown };
}
