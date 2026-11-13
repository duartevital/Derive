// Title filter (Milestone 3 D9): case- and accent-insensitive substring match
// on titles of works and concepts. Titles starting with the query come first,
// then titles with a word starting with it, then any other match.

export const MATCH_MAX = 8;

export const fold = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

export function matchTitles<T extends { title: string }>(items: T[], query: string, max = MATCH_MAX): T[] {
  const q = fold(query.trim());
  if (!q) return [];
  const ranked: { item: T; rank: number; title: string }[] = [];
  for (const item of items) {
    const title = fold(item.title);
    let rank = 3;
    for (let at = title.indexOf(q); at >= 0 && rank > 0; at = title.indexOf(q, at + 1))
      rank = Math.min(rank, at === 0 ? 0 : /[a-z0-9]/.test(title[at - 1]) ? 2 : 1);
    if (rank < 3) ranked.push({ item, rank, title });
  }
  ranked.sort((a, b) => a.rank - b.rank || a.title.localeCompare(b.title));
  return ranked.slice(0, max).map((r) => r.item);
}
