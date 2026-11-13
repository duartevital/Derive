import type { ReactNode } from "react";
import type { Edge, Node } from "../../shared/types.ts";
import { connectionsOf, type Row } from "./connections.ts";
import { DIMENSION_LABEL, Explanation, Mark, PANEL_STYLE, provenanceLabel, type Spoilers } from "./EdgePanel.tsx";
import { DIMENSION_COLOR } from "./style.ts";

// Node panel (MVP_SPEC.md → "Node panel", Milestone 3 step 3): the selected
// node, then its connections grouped by dimension, plus "more distant" (D3).
// Hovering a row highlights its edge; clicking it travels to the other node;
// "why" opens the edge panel.

interface Actions {
  spoilers: Spoilers;
  onTravel: (id: string) => void;
  onOpenEdge: (id: string) => void;
  onHoverEdge: (id: string | null) => void;
}

export function NodePanel({ node, edges, nodesById, ...actions }: { node: Node; edges: Edge[]; nodesById: Map<string, Node> } & Actions) {
  const { distant, groups } = connectionsOf(node, edges, nodesById);
  return (
    <aside style={PANEL_STYLE}>
      <Header node={node} />

      {distant.length > 0 && (
        <section style={{ marginTop: 20 }}>
          <Heading color="#e8e1c8">More distant</Heading>
          {distant.map((r) => (
            <ConnectionRow key={r.edge.id} row={r} showDimension {...actions} />
          ))}
        </section>
      )}

      {groups.map((g) => (
        <section key={g.dimension} style={{ marginTop: 20 }}>
          <Heading color={DIMENSION_COLOR[g.dimension]}>
            {g.dimension === "embodies" ? (node.kind === "concept" ? "Works" : "Concepts") : DIMENSION_LABEL[g.dimension]}
          </Heading>
          {g.rows.map((r) => (
            <ConnectionRow key={r.edge.id} row={r} {...actions} />
          ))}
        </section>
      ))}

      <p style={{ marginTop: 22, fontSize: 12, opacity: 0.5 }}>Click a row to travel there, or “why” to read the line on its own.</p>
    </aside>
  );
}

function Header({ node }: { node: Node }) {
  if (node.kind === "concept")
    return (
      <header>
        <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
          <Mark node={node} />
          {node.title}
        </h2>
        <div style={{ opacity: 0.55, fontSize: 12, marginTop: 2 }}>Concept · {node.concept_type}</div>
        <p style={{ margin: "10px 0 0", color: "#dfe2e8" }}>{node.description}</p>
      </header>
    );
  return (
    <header>
      <h2 style={{ margin: 0, fontSize: 20, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
        <Mark node={node} />
        {node.title}
      </h2>
      <div style={{ opacity: 0.6, fontSize: 13, marginTop: 2 }}>
        {[node.medium, node.year].filter(Boolean).join(", ")}
        {node.creators.length > 0 && ` · ${node.creators.join(", ")}`}
      </div>
      {/* D6: the Wikipedia lead sentence, credited. */}
      <p style={{ margin: "10px 0 4px", color: "#dfe2e8" }}>{node.description}</p>
      <div style={{ fontSize: 12, opacity: 0.6, display: "flex", gap: 12 }}>
        {node.links.wikipedia && (
          <a href={node.links.wikipedia} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
            From Wikipedia
          </a>
        )}
        {node.links.wikidata && (
          <a href={node.links.wikidata} target="_blank" rel="noreferrer" style={{ color: "inherit" }}>
            Wikidata
          </a>
        )}
      </div>
    </header>
  );
}

function Heading({ color, children }: { color: string; children: ReactNode }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, letterSpacing: 0.4, marginBottom: 6 }}>
      <span style={{ width: 18, height: 3, borderRadius: 2, background: color }} />
      <span style={{ textTransform: "uppercase", opacity: 0.8 }}>{children}</span>
    </div>
  );
}

// A div, not a button: it holds the "why" and spoiler buttons.
function ConnectionRow({ row, showDimension, spoilers, onTravel, onOpenEdge, onHoverEdge }: { row: Row; showDimension?: boolean } & Actions) {
  const { edge, other } = row;
  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onTravel(other.id)}
      onKeyDown={(ev) => ev.key === "Enter" && onTravel(other.id)}
      onMouseEnter={(ev) => {
        ev.currentTarget.style.background = "#1a1f2a";
        onHoverEdge(edge.id);
      }}
      onMouseLeave={(ev) => {
        ev.currentTarget.style.background = "";
        onHoverEdge(null);
      }}
      style={{ padding: "7px 8px", margin: "0 -8px 2px", borderRadius: 6, cursor: "pointer" }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Mark node={other} />
        <span style={{ fontWeight: 500 }}>{other.title}</span>
        {showDimension && <span style={{ fontSize: 12, color: DIMENSION_COLOR[edge.dimension] }}>{DIMENSION_LABEL[edge.dimension]}</span>}
        <span style={{ flex: 1 }} />
        <button
          onClick={(ev) => {
            ev.stopPropagation();
            onOpenEdge(edge.id);
          }}
          style={{ padding: "0 6px", border: "1px solid #2c3242", borderRadius: 4, background: "none", color: "#9aa0ae", font: "inherit", fontSize: 12, cursor: "pointer" }}
        >
          why
        </button>
      </div>
      <div style={{ fontSize: 13, color: "#c4c8d2", marginTop: 2 }}>
        <Explanation edge={edge} spoilers={spoilers} />
      </div>
      <div style={{ fontSize: 11, opacity: 0.45, marginTop: 2 }}>{provenanceLabel(edge)}</div>
    </div>
  );
}
