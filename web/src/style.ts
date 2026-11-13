import type { Dimension, Medium } from "../../shared/types.ts";

// Look from MVP_SPEC.md → "Graph canvas". Spike values, tune freely.

export const BACKGROUND = "#0b0d12";

// One glyph and one hue per medium. Shape ids match the node shader.
export const MEDIUM_STYLE: Record<Medium, { shape: number; color: string }> = {
  film: { shape: 0, color: "#ff8f66" }, // circle
  tv: { shape: 1, color: "#f4c95d" }, // rounded square
  book: { shape: 2, color: "#7ed6a0" }, // diamond
  album: { shape: 3, color: "#5ec8ff" }, // hexagon
  game: { shape: 4, color: "#c49bff" }, // triangle
};
export const CONCEPT_SHAPE = 5; // ring
export const CONCEPT_COLOR = "#c9ccd4";

export const DIMENSION_COLOR: Record<Dimension, string> = {
  embodies: "#9aa3b5",
  theme: "#ff7a7a",
  question: "#ffb35c",
  mood: "#6f9bff",
  aesthetic: "#e07ee6",
  narrative: "#5fd3c6",
  adapted_from: "#e8e1c8",
  influenced_by: "#b6d96a",
  related_concept: "#8890a0",
};

// Interface tokens: panels, bars and controls take their colours, type sizes
// and radii from here, so the look is tuned in one place.
export const UI = {
  surface: "rgba(17, 20, 27, 0.94)", // panels, bars, dropdown
  field: "#11141b", // text input
  raised: "#1c212c", // buttons, current crumb
  hover: "#1c2230", // row under the mouse, active option
  line: "#232836", // panel edges, quiet borders, empty meter
  lineQuiet: "#2c3242", // "why", dropdown, chips switched off
  lineStrong: "#3a4152", // buttons, input
  lineSpoiler: "#4a5163", // spoiler reveal
  textStrong: "#eef0f4", // the edge explanation
  text: "#dfe2e8", // descriptions
  textSoft: "#c4c8d2", // explanations in rows
  textMuted: "#9aa0ae", // small controls
  textFaint: "#878d9a", // metadata, provenance, hints: about 5.5:1 on the panel
  meter: "#9aa3b5", // strength bar
  distant: "#e8e1c8", // "More distant" heading
};

export const FONT = { tiny: 11, small: 12, body: 13, panel: 14, title: 20, lead: 21 };
export const RADIUS = { small: 4, card: 6, pill: 12 };

// Layout: the side panel on the right, the controls bar on top, the trail bar at the bottom.
export const PANEL_WIDTH = 380;
export const TOP_BAR_HEIGHT = 52;
export const TRAIL_BAR_HEIGHT = 44;

// "#rrggbb" or "rgba(...)" → [r, g, b, a].
function rgba(c: string): number[] {
  if (c.startsWith("#")) {
    const n = parseInt(c.slice(1, 7), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255, 1];
  }
  const [r, g, b, a = 1] = c.slice(c.indexOf("(") + 1, -1).split(",").map(Number);
  return [r, g, b, a];
}

// Colour between a (t = 0) and b (t = 1), for fades on the canvas.
export function mix(a: string, b: string, t: number): string {
  const [x, y] = [rgba(a), rgba(b)];
  const v = x.map((n, i) => n + (y[i] - n) * t);
  return `rgba(${Math.round(v[0])},${Math.round(v[1])},${Math.round(v[2])},${v[3].toFixed(3)})`;
}

// "#rrggbb" + alpha → "rgba(...)" (Sigma parses rgba).
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
