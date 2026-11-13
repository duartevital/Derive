import type { Edge, Node } from "../../shared/types.ts";
import { connectionsOf, type Row } from "./connections.ts";
import { DIMENSION_LABEL, Explanation, provenanceLabel, type Spoilers } from "./EdgePanel.tsx";
import { DIMENSION_COLOR, FONT, RADIUS, UI } from "./style.ts";
import { Button, ExternalLink, Mark, PANEL_STYLE, SectionHeading } from "./ui.tsx";

// Node panel (MVP_SPEC.md → "Node panel", Milestone 3 step 3): the selected
// node, then its connections grouped by dimension, plus "more distant" (D3).
// Hovering a row highlights its edge; clicking it travels to the other node;
// "why" opens the edge panel.

// Directed facts seen from the other end: the influence, the original.
const REVERSE_LABEL: Partial<Record<Edge["dimension"], string>> = { influenced_by: "Influence on", adapted_from: "Adapted as" };
const groupLabel = (node: Node, g: { dimension: Edge["dimension"]; reverse: boolean }) =>
  g.dimension === "embodies" ? (node.kind === "concept" ? "Works" : "Concepts") : g.reverse ? REVERSE_LABEL[g.dimension]! : DIMENSION_LABEL[g.dimension];

interface Actions {
  spoilers: Spoilers;
  onTravel: (id: string) => void;
  onOpenEdge: (id: string) => void;
  onHoverEdge: (id: string | null) => void;
}

export function NodePanel({ node, edges, nodesById, ...actions }: { node: Node; edges: Edge[]; nodesById: Map<string, Node> } & Actions) {
  const { distant, groups } = connectionsOf(node, edges, nodesById);
  return (
    <aside className="panel" style={PANEL_STYLE}>
      <Header node={node} />

      {distant.length > 0 && (
        <section style={{ marginTop: 20 }}>
          <Heading color={UI.distant}>More distant</Heading>
          {distant.map((r) => (
            <ConnectionRow key={r.edge.id} row={r} showDimension {...actions} />
          ))}
        </section>
      )}

      {groups.map((g) => (
        <section key={`${g.dimension}-${g.reverse}`} style={{ marginTop: 20 }}>
          <Heading color={DIMENSION_COLOR[g.dimension]}>{groupLabel(node, g)}</Heading>
          {g.rows.map((r) => (
            <ConnectionRow key={r.edge.id} row={r} {...actions} />
          ))}
        </section>
      ))}

      <p style={{ marginTop: 22, fontSize: FONT.small, color: UI.textFaint }}>Click a row to travel there, or “why” to read the line on its own.</p>
    </aside>
  );
}

function Header({ node }: { node: Node }) {
  if (node.kind === "concept")
    return (
      <header>
        <Title node={node} />
        <div style={{ color: UI.textFaint, fontSize: FONT.small, marginTop: 2 }}>Concept · {node.concept_type}</div>
        <p style={{ margin: "10px 0 0", color: UI.text }}>{node.description}</p>
      </header>
    );
  return (
    <header>
      <Title node={node} />
      <div style={{ color: UI.textMuted, fontSize: FONT.body, marginTop: 2 }}>
        {[node.medium, node.year].filter(Boolean).join(", ")}
        {node.creators.length > 0 && ` · ${node.creators.join(", ")}`}
      </div>
      {/* D6: the Wikipedia lead sentence, credited. */}
      <p style={{ margin: "10px 0 4px", color: UI.text }}>{node.description}</p>
      <div style={{ fontSize: FONT.small, color: UI.textMuted, display: "flex", gap: 12 }}>
        {node.links.wikipedia && <ExternalLink href={node.links.wikipedia}>From Wikipedia</ExternalLink>}
        {node.links.wikidata && <ExternalLink href={node.links.wikidata}>Wikidata</ExternalLink>}
      </div>
    </header>
  );
}

function Title({ node }: { node: Node }) {
  return (
    <h2 style={{ margin: 0, fontSize: FONT.title, fontWeight: 600, display: "flex", alignItems: "center", gap: 8 }}>
      <Mark node={node} />
      {node.title}
    </h2>
  );
}

const Heading = ({ color, children }: { color: string; children: string }) => (
  <SectionHeading color={color} style={{ marginBottom: 6 }}>
    {children}
  </SectionHeading>
);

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
        ev.currentTarget.style.background = UI.hover;
        onHoverEdge(edge.id);
      }}
      onMouseLeave={(ev) => {
        ev.currentTarget.style.background = "";
        onHoverEdge(null);
      }}
      style={{ padding: "7px 8px", margin: "0 -8px 2px", borderRadius: RADIUS.card, cursor: "pointer" }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Mark node={other} />
        <span style={{ fontWeight: 500 }}>{other.title}</span>
        {showDimension && <span style={{ fontSize: FONT.small, color: DIMENSION_COLOR[edge.dimension] }}>{DIMENSION_LABEL[edge.dimension]}</span>}
        <span style={{ flex: 1 }} />
        <Button
          variant="quiet"
          onClick={(ev) => {
            ev.stopPropagation();
            onOpenEdge(edge.id);
          }}
        >
          why
        </Button>
      </div>
      {/* One quote naming several works prints once, under the last of them. */}
      {!row.sameAsNext && (
        <>
          <div style={{ fontSize: FONT.body, color: UI.textSoft, marginTop: 2 }}>
            <Explanation edge={edge} spoilers={spoilers} />
          </div>
          <div style={{ fontSize: FONT.tiny, color: UI.textFaint, marginTop: 2 }}>{provenanceLabel(edge)}</div>
        </>
      )}
    </div>
  );
}
