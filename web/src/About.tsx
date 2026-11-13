import { useEffect, type ReactNode } from "react";
import type { Medium } from "../../shared/types.ts";
import { CHIPS } from "./focus.ts";
import { CONCEPT_COLOR, FONT, MEDIUM_STYLE, RADIUS, UI } from "./style.ts";
import { CHIP_COLOR, CHIP_LABEL } from "./TopBar.tsx";

// About overlay (D7, Milestone 3 step 8): what Derive is, the legend, sources and licences.
// Opened from the top bar; Esc or a click outside closes it.

const MEDIA: [Medium, string][] = [["film", "Film"], ["tv", "Series"], ["book", "Book"], ["album", "Album"], ["game", "Game"]];

// The canvas glyphs, drawn small: circle, rounded square, diamond, hexagon, triangle; a ring for a concept.
function Glyph({ medium }: { medium?: Medium }) {
  const c = medium ? MEDIUM_STYLE[medium].color : CONCEPT_COLOR;
  const shape = {
    film: <circle cx="7" cy="7" r="5.5" fill={c} />,
    tv: <rect x="1.5" y="1.5" width="11" height="11" rx="2.5" fill={c} />,
    book: <polygon points="7,0.5 13.5,7 7,13.5 0.5,7" fill={c} />,
    album: <polygon points="7,1 12.2,4 12.2,10 7,13 1.8,10 1.8,4" fill={c} />,
    game: <polygon points="7,1 13.2,12.5 0.8,12.5" fill={c} />,
  };
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" style={{ flex: "none" }} aria-hidden>
      {medium ? shape[medium] : <circle cx="7" cy="7" r="4.8" fill="none" stroke={c} strokeWidth="1.8" />}
    </svg>
  );
}

const Line = ({ dashed }: { dashed?: boolean }) => (
  <svg width="28" height="6" style={{ flex: "none" }} aria-hidden>
    <line x1="1" y1="3" x2="27" y2="3" stroke={UI.text} strokeWidth="2" strokeDasharray={dashed ? "4 3" : undefined} />
  </svg>
);

const Item = ({ mark, children }: { mark: ReactNode; children: ReactNode }) => (
  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, marginRight: 14 }}>
    {mark}
    {children}
  </span>
);

const H = ({ children }: { children: string }) => <h3 style={{ margin: "18px 0 6px", fontSize: FONT.panel, fontWeight: 600, color: UI.textStrong }}>{children}</h3>;

export function About({ onClose }: { onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div onClick={onClose} style={{ position: "absolute", inset: 0, zIndex: 20, display: "grid", placeItems: "center", background: "rgba(5, 6, 10, 0.6)" }}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="About Derive"
        onClick={(e) => e.stopPropagation()}
        style={{
          position: "relative",
          width: "min(560px, calc(100% - 32px))",
          maxHeight: "calc(100% - 64px)",
          overflowY: "auto",
          boxSizing: "border-box",
          padding: "22px 26px",
          background: UI.surface,
          border: `1px solid ${UI.lineStrong}`,
          borderRadius: RADIUS.card,
          fontSize: FONT.panel,
          lineHeight: 1.5,
          color: UI.text,
        }}
      >
        <button onClick={onClose} aria-label="Close" style={{ position: "absolute", top: 10, right: 12, background: "none", border: "none", color: UI.textMuted, fontSize: FONT.title, cursor: "pointer" }}>
          ×
        </button>
        <p style={{ margin: 0 }}>
          <strong style={{ color: UI.textStrong }}>Derive</strong> is a map of films, series, books, albums and games, and the ideas they share. Every line says why it is there. Click a line to read it, click a work to travel.
        </p>

        <H>How to read it</H>
        <div style={{ display: "flex", flexWrap: "wrap", rowGap: 4 }}>
          {MEDIA.map(([m, label]) => (
            <Item key={m} mark={<Glyph medium={m} />}>{label}</Item>
          ))}
          <Item mark={<Glyph />}>Concept</Item>
        </div>
        <div style={{ display: "grid", gap: 4, marginTop: 8 }}>
          <Item mark={<Line />}>Documented fact: an influence or adaptation stated in Wikipedia or Wikidata</Item>
          <Item mark={<Line dashed />}>Inferred by an AI model (Claude) from Wikipedia and Wikidata, not reviewed by a person</Item>
        </div>
        <p style={{ margin: "10px 0 6px" }}>Line colours are the kinds of connection, matching the chips at the top:</p>
        <div style={{ display: "flex", flexWrap: "wrap", rowGap: 4 }}>
          {CHIPS.map((chip) => (
            <Item key={chip} mark={<span style={{ width: 14, height: 3, borderRadius: 2, background: CHIP_COLOR[chip] }} />}>{CHIP_LABEL[chip]}</Item>
          ))}
        </div>

        <H>Sources</H>
        <p style={{ margin: 0 }}>
          Work descriptions and influence quotes are from{" "}
          <a href="https://en.wikipedia.org/" target="_blank" rel="noreferrer" style={{ color: "inherit" }}>Wikipedia</a>, under{" "}
          <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer" style={{ color: "inherit" }}>CC BY-SA 4.0</a>; each work links to its article. Facts are from{" "}
          <a href="https://www.wikidata.org/" target="_blank" rel="noreferrer" style={{ color: "inherit" }}>Wikidata</a> (CC0). No images.
        </p>

        <p style={{ margin: "18px 0 0", fontSize: FONT.small, color: UI.textMuted }}>A personal project, unfinished.</p>
      </div>
    </div>
  );
}
