// Trail in the URL (Milestone 3 D1): `?trail=<id>,<id>,…`, oldest first, the
// last one selected. Opening the link replays the clicks through `expand()`,
// so the recipient sees the same focus. `?focus=<id>` is a trail of one.
// Node ids are lowercase slugs, so commas need no escaping.

import { expand, type Focus } from "./focus.ts";

type Neighbors = (id: string) => string[];

/** Longest trail kept, in the URL and in memory; older nodes drop off the front. */
export const TRAIL_CAP = 20;

/** Reads the trail from a query string, skipping ids the graph does not have. */
export function parseTrail(search: string, has: (id: string) => boolean): string[] {
  const params = new URLSearchParams(search);
  const raw = params.get("trail") ?? params.get("focus") ?? "";
  let trail: string[] = [];
  for (const id of raw.split(",").map((s) => s.trim())) if (id && has(id)) trail = push(trail, id);
  return trail;
}

/** Adds a node to the end; a revisit moves it to the end instead of repeating it. */
export function push(trail: string[], id: string, cap = TRAIL_CAP): string[] {
  return [...trail.filter((t) => t !== id), id].slice(-cap);
}

/** The query string for a trail, keeping other parameters (`?fixture`, `?stress`) and dropping `?focus`. */
export function trailSearch(search: string, trail: string[]): string {
  const params = new URLSearchParams(search);
  params.delete("trail");
  params.delete("focus");
  const rest = params.toString();
  const parts = [rest, trail.length ? `trail=${trail.join(",")}` : ""].filter(Boolean);
  return parts.length ? `?${parts.join("&")}` : "";
}

/** The focus the trail's clicks lead to, or null for an empty trail. */
export function replay(trail: string[], neighbors: Neighbors): Focus | null {
  let f: Focus | null = null;
  for (const id of trail) f = expand(f, id, neighbors);
  return f;
}
