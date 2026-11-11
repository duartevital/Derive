import { useEffect, useRef, useState } from "react";
import Graphology from "graphology";
import Sigma from "sigma";
import type { Graph } from "../../shared/types.ts";

// Plain Sigma in one component (Milestone 1 D2): the effect creates the renderer
// and kills it on cleanup.

function toGraphology(data: Graph): Graphology {
  const g = new Graphology({ multi: true });
  // No layout package yet: place nodes on a circle so Sigma has x/y.
  data.nodes.forEach((n, i) => {
    const angle = (2 * Math.PI * i) / data.nodes.length;
    g.addNode(n.id, {
      label: n.title,
      x: Math.cos(angle),
      y: Math.sin(angle),
      size: n.kind === "work" ? 6 : 4,
      color: n.kind === "work" ? "#8fb3ff" : "#9a9fab",
    });
  });
  for (const e of data.edges) {
    // Not `type`: Sigma reads that as the program name.
    g.addEdgeWithKey(e.id, e.source, e.target, {
      size: 0.5 + e.strength * 2,
      color: "#3a4150",
    });
  }
  return g;
}

export function GraphCanvas({ src }: { src: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Graph | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch(src)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status} ${src}`))))
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [src]);

  useEffect(() => {
    if (!data || !container.current) return;
    const renderer = new Sigma(toGraphology(data), container.current, {
      labelColor: { color: "#d8dbe2" },
    });
    return () => renderer.kill();
  }, [data]);

  if (error) return <p style={{ padding: 16 }}>Could not load graph: {error}</p>;
  return (
    <>
      <div ref={container} style={{ position: "absolute", inset: 0 }} />
      <p style={{ position: "absolute", left: 16, bottom: 8, margin: 0, fontSize: 12, opacity: 0.6 }}>
        Placeholder data: edges are not real connections.
      </p>
    </>
  );
}
