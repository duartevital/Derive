import type { Edge, Node } from "../../shared/types.ts";
import { CONCEPT_COLOR, DIMENSION_COLOR, MEDIUM_STYLE } from "./style.ts";
import { TRAIL_BAR_HEIGHT } from "./TrailBar.tsx";

// Edge panel (MVP_SPEC.md → "Edge panel", milestone 1 step 7).

export const PANEL_WIDTH = 380;

const DIMENSION_LABEL: Record<Edge["dimension"], string> = {
  embodies: "Embodies",
  theme: "Theme",
  question: "Question",
  mood: "Mood",
  aesthetic: "Aesthetic",
  narrative: "Narrative",
  adapted_from: "Adapted from",
  influenced_by: "Influenced by",
  related_concept: "Related concept",
};

function provenanceLabel(e: Edge): string {
  if (e.provenance === "factual") return "Documented fact";
  if (e.provenance === "ai_inferred") return e.reviewed ? "AI-inferred, reviewed" : "AI-inferred, not yet reviewed";
  return e.provenance === "curated" ? "Curated" : "Community";
}

function Endpoint({ node }: { node: Node }) {
  if (node.kind === "concept") return <Concept node={node} />;
  const color = node.medium ? MEDIUM_STYLE[node.medium].color : CONCEPT_COLOR;
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      <span style={{ width: 9, height: 9, borderRadius: 2, background: color, flex: "none" }} />
      <span>
        {node.links.wikipedia ? (
          <a href={node.links.wikipedia} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
            {node.title}
          </a>
        ) : (
          node.title
        )}
        <span style={{ opacity: 0.55 }}>
          {" "}
          · {node.medium}
          {node.year ? `, ${node.year}` : ""}
        </span>
      </span>
    </div>
  );
}

// A concept has no Wikipedia page: show its type and definition instead.
function Concept({ node }: { node: Node }) {
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      <span style={{ width: 7, height: 7, borderRadius: "50%", border: `1.5px solid ${CONCEPT_COLOR}`, flex: "none" }} />
      <span>
        {node.title}
        <div style={{ opacity: 0.55, fontSize: 12 }}>Concept · {node.concept_type}</div>
        <div style={{ opacity: 0.7, fontSize: 13, marginTop: 2 }}>{node.description}</div>
      </span>
    </div>
  );
}

export function EdgePanel({
  edge,
  source,
  target,
  others,
  onOpen,
  onClose,
}: {
  edge: Edge;
  source: Node;
  target: Node;
  others: Edge[]; // other edges between the same pair
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const isUrl = /^https?:\/\//.test(edge.source_ref);
  return (
    <aside
      style={{
        position: "absolute",
        top: 0,
        right: 0,
        bottom: TRAIL_BAR_HEIGHT,
        width: PANEL_WIDTH,
        boxSizing: "border-box",
        padding: "20px 22px",
        overflowY: "auto",
        background: "rgba(17, 20, 27, 0.94)",
        borderLeft: "1px solid #232836",
        fontSize: 14,
        lineHeight: 1.45,
      }}
    >
      <button
        onClick={onClose}
        aria-label="Close"
        style={{ float: "right", background: "none", border: "none", color: "#8a90a0", fontSize: 20, cursor: "pointer" }}
      >
        ×
      </button>
      <div style={{ display: "grid", gap: 6, marginRight: 24 }}>
        <Endpoint node={source} />
        <Endpoint node={target} />
      </div>

      <div style={{ marginTop: 18, display: "flex", alignItems: "center", gap: 8, fontSize: 12, letterSpacing: 0.4 }}>
        <span style={{ width: 18, height: 3, borderRadius: 2, background: DIMENSION_COLOR[edge.dimension] }} />
        <span style={{ textTransform: "uppercase", opacity: 0.8 }}>{DIMENSION_LABEL[edge.dimension]}</span>
      </div>

      <p style={{ fontSize: 21, lineHeight: 1.35, margin: "10px 0 18px", color: "#eef0f4" }}>{edge.explanation}</p>

      <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 14px", margin: 0, fontSize: 13 }}>
        <dt style={{ opacity: 0.55 }}>Strength</dt>
        <dd style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 90, height: 4, borderRadius: 2, background: "#232836" }}>
            <span style={{ display: "block", width: `${edge.strength * 100}%`, height: "100%", borderRadius: 2, background: "#9aa3b5" }} />
          </span>
          {edge.strength.toFixed(2)}
        </dd>
        <dt style={{ opacity: 0.55 }}>Source</dt>
        <dd style={{ margin: 0 }}>
          {provenanceLabel(edge)}
          <div style={{ opacity: 0.55, fontSize: 12, wordBreak: "break-all" }}>
            {isUrl ? (
              <a href={edge.source_ref} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
                {edge.source_ref}
              </a>
            ) : (
              edge.source_ref
            )}
          </div>
        </dd>
      </dl>

      {others.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: 12, opacity: 0.55, marginBottom: 6 }}>Also connected by</div>
          {others.map((o) => (
            <button
              key={o.id}
              onClick={() => onOpen(o.id)}
              style={{
                display: "block",
                width: "100%",
                textAlign: "left",
                background: "none",
                border: "1px solid #232836",
                borderRadius: 6,
                color: "inherit",
                padding: "6px 8px",
                marginBottom: 6,
                cursor: "pointer",
                font: "inherit",
                fontSize: 13,
              }}
            >
              <span style={{ color: DIMENSION_COLOR[o.dimension] }}>{DIMENSION_LABEL[o.dimension]}</span> — {o.explanation}
            </button>
          ))}
        </div>
      )}
    </aside>
  );
}
