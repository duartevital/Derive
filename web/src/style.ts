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

// "#rrggbb" + alpha → "rgba(...)" (Sigma parses rgba).
export function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
}
