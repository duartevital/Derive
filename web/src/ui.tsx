import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { Medium, Node } from "../../shared/types.ts";
import { CONCEPT_COLOR, FONT, MEDIUM_STYLE, PANEL_WIDTH, RADIUS, TRAIL_BAR_HEIGHT, UI } from "./style.ts";

// The few pieces the panels and bars share. Tokens live in style.ts.

// The right-hand slot above the trail bar, for the edge and node panels. The slot never moves:
// asides with className "panel" fade their content in (index.html), so switching panels is calm.
export const PANEL_STYLE: CSSProperties = {
  position: "absolute",
  top: 0,
  right: 0,
  bottom: TRAIL_BAR_HEIGHT,
  width: PANEL_WIDTH,
  boxSizing: "border-box",
  padding: "20px 22px",
  overflowY: "auto",
  background: UI.surface,
  borderLeft: `1px solid ${UI.line}`,
  fontSize: FONT.panel,
  lineHeight: 1.45,
};

// The canvas glyphs, drawn small: circle, rounded square, diamond, hexagon, triangle; a ring for a concept.
export function Glyph({ medium, size = 14 }: { medium?: Medium; size?: number }) {
  const c = medium ? MEDIUM_STYLE[medium].color : CONCEPT_COLOR;
  const shape = {
    film: <circle cx="7" cy="7" r="5.5" fill={c} />,
    tv: <rect x="1.5" y="1.5" width="11" height="11" rx="2.5" fill={c} />,
    book: <polygon points="7,0.5 13.5,7 7,13.5 0.5,7" fill={c} />,
    album: <polygon points="7,1 12.2,4 12.2,10 7,13 1.8,10 1.8,4" fill={c} />,
    game: <polygon points="7,1 13.2,12.5 0.8,12.5" fill={c} />,
  };
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" style={{ flex: "none" }} aria-hidden>
      {medium ? shape[medium] : <circle cx="7" cy="7" r="4.8" fill="none" stroke={c} strokeWidth="1.8" />}
    </svg>
  );
}

// A node's mark next to its title: its canvas glyph.
export const Mark = ({ node }: { node: Node }) => <Glyph medium={node.kind === "concept" ? undefined : node.medium} size={11} />;

// plain: Random, Copy link. quiet: small inline controls ("why"). chip: a toggle.
type Variant = "plain" | "quiet" | "chip";
const VARIANT: Record<Variant, CSSProperties> = {
  plain: { padding: "4px 10px", border: `1px solid ${UI.lineStrong}`, borderRadius: RADIUS.small, background: UI.raised },
  quiet: { padding: "0 6px", border: `1px solid ${UI.lineQuiet}`, borderRadius: RADIUS.small, background: "none", color: UI.textMuted, fontSize: FONT.small },
  chip: { padding: "3px 9px", border: `1px solid ${UI.lineStrong}`, borderRadius: RADIUS.pill, background: UI.raised, display: "flex", alignItems: "center", gap: 6 },
};
const CHIP_OFF: CSSProperties = { borderColor: UI.lineQuiet, background: "transparent", opacity: 0.45 };

export function Button({ variant = "plain", style, ...props }: { variant?: Variant } & ButtonHTMLAttributes<HTMLButtonElement>) {
  const off = variant === "chip" && props["aria-pressed"] === false;
  return <button {...props} style={{ color: "inherit", font: "inherit", cursor: "pointer", ...VARIANT[variant], ...(off ? CHIP_OFF : {}), ...style }} />;
}

// A coloured line and an uppercase label, above a group of rows or an explanation.
export function SectionHeading({ color, children, style }: { color: string; children: ReactNode; style?: CSSProperties }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: FONT.small, letterSpacing: 0.4, ...style }}>
      <span style={{ width: 18, height: 3, borderRadius: 2, background: color }} />
      <span style={{ textTransform: "uppercase", opacity: 0.8 }}>{children}</span>
    </div>
  );
}

export function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
      {children}
    </a>
  );
}
