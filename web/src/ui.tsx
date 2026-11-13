import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from "react";
import type { Node } from "../../shared/types.ts";
import { CONCEPT_COLOR, FONT, MEDIUM_STYLE, PANEL_WIDTH, RADIUS, TRAIL_BAR_HEIGHT, UI } from "./style.ts";

// The few pieces the panels and bars share. Tokens live in style.ts.

// The right-hand slot above the trail bar, for the edge and node panels.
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

// A node's mark next to its title: a square in the medium's hue, a ring for a concept.
export function Mark({ node }: { node: Node }) {
  if (node.kind === "concept")
    return <span style={{ width: 7, height: 7, borderRadius: "50%", border: `1.5px solid ${CONCEPT_COLOR}`, flex: "none" }} />;
  return <span style={{ width: 9, height: 9, borderRadius: 2, background: node.medium ? MEDIUM_STYLE[node.medium].color : CONCEPT_COLOR, flex: "none" }} />;
}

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
