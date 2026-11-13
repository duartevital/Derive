import { useEffect, useState } from "react";
import type { Node } from "../../shared/types.ts";
import { FONT, RADIUS, TRAIL_BAR_HEIGHT, UI } from "./style.ts";
import { Button, Mark } from "./ui.tsx";

// Trail bar (MVP_SPEC.md → "Controls", Milestone 3 step 2): breadcrumb of the
// trail, current node last; clicking a crumb travels there. The URL already
// holds the trail (step 1), so "Copy link" copies the page address. "About" opens the D7 overlay.

const SHOWN = 7; // older crumbs collapse into "…"

export function TrailBar({ trail, onSelect, onAbout }: { trail: Node[]; onSelect: (id: string) => void; onAbout: () => void }) {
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
        background: UI.surface,
        borderTop: `1px solid ${UI.line}`,
        fontSize: FONT.body,
      }}
    >
      <span style={{ color: UI.textFaint, flex: "none" }}>Trail</span>
      <ol style={{ display: "flex", alignItems: "center", gap: 6, margin: 0, padding: 0, listStyle: "none", minWidth: 0, flex: 1, overflow: "hidden", whiteSpace: "nowrap" }}>
        {hidden.length > 0 && (
          <li style={{ color: UI.textFaint }} title={hidden.map((n) => n.title).join(" › ")}>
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
                  borderColor: current ? UI.lineStrong : "transparent",
                  borderRadius: RADIUS.small,
                  background: current ? UI.raised : "none",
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
      <Button onClick={copy} style={{ flex: "none" }}>
        {copied === "yes" ? "Copied" : copied === "failed" ? "Copy failed" : "Copy link"}
      </Button>
      <Button onClick={onAbout} style={{ flex: "none" }}>
        About
      </Button>
    </nav>
  );
}
