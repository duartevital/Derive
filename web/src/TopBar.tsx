import { useState } from "react";
import type { Node } from "../../shared/types.ts";
import { CHIPS, type Chip } from "./focus.ts";
import { DIMENSION_COLOR, FONT, PANEL_WIDTH, RADIUS, TOP_BAR_HEIGHT, UI } from "./style.ts";
import { matchTitles } from "./titleMatch.ts";
import { Button, Mark } from "./ui.tsx";

// Controls (MVP_SPEC.md → "Controls", Milestone 3 step 5): title filter (D9),
// dimension chips (D2) and Random, across the top, left of the side panel.

export const CHIP_LABEL: Record<Chip, string> = {
  theme: "Theme",
  question: "Question",
  mood: "Mood",
  aesthetic: "Aesthetic",
  narrative: "Narrative",
  concepts: "Concepts",
  facts: "Facts",
};
// Chip colours match the edge hues.
export const CHIP_COLOR: Record<Chip, string> = {
  theme: DIMENSION_COLOR.theme,
  question: DIMENSION_COLOR.question,
  mood: DIMENSION_COLOR.mood,
  aesthetic: DIMENSION_COLOR.aesthetic,
  narrative: DIMENSION_COLOR.narrative,
  concepts: DIMENSION_COLOR.embodies,
  facts: DIMENSION_COLOR.adapted_from,
};

export function TopBar({
  nodes,
  off,
  onToggle,
  onPick,
  onRandom,
}: {
  nodes: Node[];
  off: ReadonlySet<Chip>;
  onToggle: (chip: Chip) => void;
  onPick: (id: string) => void;
  onRandom: () => void;
}) {
  return (
    // On narrow screens the chips wrap to a second row; the camera fit measures the bar by its id.
    <div
      id="top-bar"
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        right: PANEL_WIDTH,
        minHeight: TOP_BAR_HEIGHT,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 14,
        padding: "9px 16px",
        fontSize: FONT.body,
        pointerEvents: "none", // the canvas stays clickable between controls
      }}
    >
      <TitleFilter nodes={nodes} onPick={onPick} />
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", pointerEvents: "auto" }} role="group" aria-label="Connection types">
        {CHIPS.map((chip) => {
          const on = !off.has(chip);
          return (
            <Button key={chip} variant="chip" aria-pressed={on} onClick={() => onToggle(chip)}>
              <span style={{ width: 8, height: 8, borderRadius: "50%", background: on ? CHIP_COLOR[chip] : "transparent", border: `1.5px solid ${CHIP_COLOR[chip]}` }} />
              {CHIP_LABEL[chip]}
            </Button>
          );
        })}
      </div>
      <Button onClick={onRandom} style={{ pointerEvents: "auto", flex: "none" }}>
        Random
      </Button>
    </div>
  );
}

function TitleFilter({ nodes, onPick }: { nodes: Node[]; onPick: (id: string) => void }) {
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const results = matchTitles(nodes, query);
  const pick = (n: Node | undefined) => {
    if (!n) return;
    onPick(n.id);
    setQuery("");
    setActive(0);
  };
  return (
    <div style={{ position: "relative", pointerEvents: "auto", flex: "none" }}>
      <input
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === "ArrowDown") setActive((a) => Math.min(a + 1, results.length - 1));
          else if (e.key === "ArrowUp") setActive((a) => Math.max(a - 1, 0));
          else if (e.key === "Enter") pick(results[active]);
          else if (e.key === "Escape") setQuery("");
          else return;
          e.preventDefault();
        }}
        placeholder="Find a title…"
        aria-label="Find a title"
        style={{ width: 200, padding: "5px 10px", border: `1px solid ${UI.lineStrong}`, borderRadius: RADIUS.small, background: UI.field, color: "inherit", font: "inherit" }}
      />
      {query.trim() && (
        <ul
          role="listbox"
          style={{
            position: "absolute",
            top: "100%",
            left: 0,
            marginTop: 4,
            padding: 4,
            width: 300,
            listStyle: "none",
            background: UI.surface,
            border: `1px solid ${UI.lineQuiet}`,
            borderRadius: RADIUS.card,
            zIndex: 10,
          }}
        >
          {results.length === 0 && <li style={{ padding: "5px 8px", color: UI.textFaint }}>No title matches</li>}
          {results.map((n, i) => (
            <li
              key={n.id}
              role="option"
              aria-selected={i === active}
              onMouseEnter={() => setActive(i)}
              onMouseDown={(e) => {
                e.preventDefault(); // keep focus in the input
                pick(n);
              }}
              style={{ display: "flex", alignItems: "center", gap: 8, padding: "5px 8px", borderRadius: RADIUS.small, cursor: "pointer", background: i === active ? UI.hover : "none" }}
            >
              <Mark node={n} />
              <span style={{ flex: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{n.title}</span>
              <span style={{ color: UI.textFaint, fontSize: FONT.small }}>{n.kind === "concept" ? "concept" : [n.medium, n.year].filter(Boolean).join(", ")}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
