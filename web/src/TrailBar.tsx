import { useEffect, useState } from "react";
import type { Node } from "../../shared/types.ts";
import { CONCEPT_COLOR, MEDIUM_STYLE } from "./style.ts";

// Trail bar (MVP_SPEC.md → "Controls", Milestone 3 step 2): breadcrumb of the
// trail, current node last; clicking a crumb travels there. The URL already
// holds the trail (step 1), so "Copy link" copies the page address.

export const TRAIL_BAR_HEIGHT = 44;
const SHOWN = 7; // older crumbs collapse into "…"

export function TrailBar({ trail, onSelect }: { trail: Node[]; onSelect: (id: string) => void }) {
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);
  useEffect(() => {
    if (!copied) return;
    const t = setTimeout(() => setCopied(null), 1500);
    return () => clearTimeout(t);
  }, [copied]);

  const hidden = trail.slice(0, -SHOWN);
  const shown = trail.slice(-SHOWN);
  const copy = () =>
    navigator.clipboard.writeText(location.href).then(
      () => setCopied("yes"),
      () => setCopied("failed"),
    );

  return (
    <nav
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        bottom: 0,
        height: TRAIL_BAR_HEIGHT,
        boxSizing: "border-box",
        display: "flex",
        alignItems: "center",
        gap: 12,
        padding: "0 16px",
        background: "rgba(17, 20, 27, 0.94)",
        borderTop: "1px solid #232836",
        fontSize: 13,
      }}
    >
      <span style={{ opacity: 0.5, flex: "none" }}>Trail</span>
      <ol style={{ display: "flex", alignItems: "center", gap: 6, margin: 0, padding: 0, listStyle: "none", minWidth: 0, flex: 1, overflow: "hidden", whiteSpace: "nowrap" }}>
        {hidden.length > 0 && (
          <li style={{ opacity: 0.5 }} title={hidden.map((n) => n.title).join(" › ")}>
            … ›
          </li>
        )}
        {shown.map((n, i) => {
          const current = i === shown.length - 1;
          return (
            <li key={n.id} style={{ display: "flex", alignItems: "center", gap: 6, minWidth: 0 }}>
              <button
                onClick={() => !current && onSelect(n.id)}
                disabled={current}
                title={n.title}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  minWidth: 0,
                  padding: "3px 8px",
                  border: "1px solid",
                  borderColor: current ? "#3a4152" : "transparent",
                  borderRadius: 4,
                  background: current ? "#1c212c" : "none",
                  color: "inherit",
                  font: "inherit",
                  cursor: current ? "default" : "pointer",
                  opacity: current ? 1 : 0.75,
                }}
              >
                <Mark node={n} />
                <span style={{ overflow: "hidden", textOverflow: "ellipsis", maxWidth: 180 }}>{n.title}</span>
              </button>
              {!current && <span style={{ opacity: 0.4 }}>›</span>}
            </li>
          );
        })}
      </ol>
      <button
        onClick={copy}
        style={{ flex: "none", padding: "4px 10px", border: "1px solid #3a4152", borderRadius: 4, background: "#1c212c", color: "inherit", font: "inherit", cursor: "pointer" }}
      >
        {copied === "yes" ? "Copied" : copied === "failed" ? "Copy failed" : "Copy link"}
      </button>
    </nav>
  );
}

// Same marks as the edge panel: a square in the medium's hue, a ring for a concept.
function Mark({ node }: { node: Node }) {
  if (node.kind === "concept")
    return <span style={{ width: 7, height: 7, borderRadius: "50%", border: `1.5px solid ${CONCEPT_COLOR}`, flex: "none" }} />;
  return <span style={{ width: 9, height: 9, borderRadius: 2, background: node.medium ? MEDIUM_STYLE[node.medium].color : CONCEPT_COLOR, flex: "none" }} />;
}
