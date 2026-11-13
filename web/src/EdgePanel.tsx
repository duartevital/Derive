import type { CSSProperties } from "react";
import type { Edge, Node } from "../../shared/types.ts";
import { DIMENSION_COLOR, FONT, RADIUS, UI } from "./style.ts";
import { ExternalLink, Mark, PANEL_STYLE, SectionHeading } from "./ui.tsx";

// Edge panel (MVP_SPEC.md → "Edge panel", milestone 1 step 7).

export const DIMENSION_LABEL: Record<Edge["dimension"], string> = {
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

export function provenanceLabel(e: Edge): string {
  if (e.provenance === "factual") return "Documented fact";
  if (e.provenance === "ai_inferred") return e.reviewed ? "AI-inferred, reviewed" : "AI-inferred, not yet reviewed";
  return e.provenance === "curated" ? "Curated" : "Community";
}

// D4: a spoiler edge shows a reveal button in place of its explanation until
// clicked; the reveal lasts for the visit (the set lives in GraphCanvas).
export interface Spoilers {
  revealed: Set<string>;
  reveal: (edgeId: string) => void;
}

export function Explanation({ edge, spoilers, style }: { edge: Edge; spoilers: Spoilers; style?: CSSProperties }) {
  if (!edge.spoiler || spoilers.revealed.has(edge.id)) return <span style={style}>{edge.explanation}</span>;
  return (
    <button
      onClick={(ev) => {
        ev.stopPropagation();
        spoilers.reveal(edge.id);
      }}
      title="This link rests on an ending, twist or late reveal"
      style={{
        ...style,
        display: "inline-block",
        padding: "2px 8px",
        border: `1px dashed ${UI.lineSpoiler}`,
        borderRadius: RADIUS.small,
        background: "none",
        color: UI.textSoft,
        font: "inherit",
        fontSize: FONT.body,
        cursor: "pointer",
      }}
    >
      Spoiler: reveal
    </button>
  );
}

function Endpoint({ node }: { node: Node }) {
  if (node.kind === "concept") return <Concept node={node} />;
  return (
    <div style={{ display: "flex", alignItems: "baseline", gap: 8 }}>
      <Mark node={node} />
      <span>
        {node.links.wikipedia ? <ExternalLink href={node.links.wikipedia}>{node.title}</ExternalLink> : node.title}
        <span style={{ color: UI.textFaint }}>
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
      <Mark node={node} />
      <span>
        {node.title}
        <div style={{ color: UI.textFaint, fontSize: FONT.small }}>Concept · {node.concept_type}</div>
        <div style={{ color: UI.textMuted, fontSize: FONT.body, marginTop: 2 }}>{node.description}</div>
      </span>
    </div>
  );
}

export function EdgePanel({
  edge,
  source,
  target,
  others,
  spoilers,
  onOpen,
  onClose,
}: {
  edge: Edge;
  source: Node;
  target: Node;
  others: Edge[]; // other edges between the same pair
  spoilers: Spoilers;
  onOpen: (id: string) => void;
  onClose: () => void;
}) {
  const isUrl = /^https?:\/\//.test(edge.source_ref);
  return (
    <aside className="panel" style={PANEL_STYLE}>
      <button
        onClick={onClose}
        aria-label="Close"
        style={{ float: "right", background: "none", border: "none", color: UI.textMuted, fontSize: FONT.title, cursor: "pointer" }}
      >
        ×
      </button>
      <div style={{ display: "grid", gap: 6, marginRight: 24 }}>
        <Endpoint node={source} />
        <Endpoint node={target} />
      </div>

      <SectionHeading color={DIMENSION_COLOR[edge.dimension]} style={{ marginTop: 18 }}>
        {DIMENSION_LABEL[edge.dimension]}
      </SectionHeading>

      <p style={{ fontSize: FONT.lead, lineHeight: 1.35, margin: "10px 0 18px", color: UI.textStrong }}>
        <Explanation edge={edge} spoilers={spoilers} />
      </p>

      <dl style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: "6px 14px", margin: 0, fontSize: FONT.body }}>
        <dt style={{ color: UI.textFaint }}>Strength</dt>
        <dd style={{ margin: 0, display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ width: 90, height: 4, borderRadius: 2, background: UI.line }}>
            <span style={{ display: "block", width: `${edge.strength * 100}%`, height: "100%", borderRadius: 2, background: UI.meter }} />
          </span>
          {edge.strength.toFixed(2)}
        </dd>
        <dt style={{ color: UI.textFaint }}>Source</dt>
        <dd style={{ margin: 0 }}>
          {provenanceLabel(edge)}
          <div style={{ color: UI.textFaint, fontSize: FONT.small, wordBreak: "break-all" }}>
            {isUrl ? <ExternalLink href={edge.source_ref}>{edge.source_ref}</ExternalLink> : edge.source_ref}
          </div>
        </dd>
      </dl>

      {others.length > 0 && (
        <div style={{ marginTop: 20 }}>
          <div style={{ fontSize: FONT.small, color: UI.textFaint, marginBottom: 6 }}>Also connected by</div>
          {others.map((o) => (
            // A div, not a button: it may hold the spoiler reveal button.
            <div
              key={o.id}
              role="button"
              tabIndex={0}
              onClick={() => onOpen(o.id)}
              onKeyDown={(ev) => ev.key === "Enter" && onOpen(o.id)}
              style={{
                border: `1px solid ${UI.line}`,
                borderRadius: RADIUS.card,
                padding: "6px 8px",
                marginBottom: 6,
                cursor: "pointer",
                fontSize: FONT.body,
              }}
            >
              <span style={{ color: DIMENSION_COLOR[o.dimension] }}>{DIMENSION_LABEL[o.dimension]}</span> — <Explanation edge={o} spoilers={spoilers} />
            </div>
          ))}
        </div>
      )}
    </aside>
  );
}
