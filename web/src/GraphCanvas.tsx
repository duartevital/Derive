import { useEffect, useRef, useState } from "react";
import Sigma from "sigma";
import type { Graph } from "../../shared/types.ts";
import { focusSet, stress, toGraphology } from "./buildGraph.ts";
import { EdgeStyledProgram } from "./programs/edgeStyled.ts";
import { NodeGlyphProgram } from "./programs/nodeGlyph.ts";
import { BACKGROUND, withAlpha } from "./style.ts";

// Plain Sigma in one component (Milestone 1 D2): the effect creates the renderer
// and kills it on cleanup.
//
// Renderer spike (milestone 1 step 3). URL options:
//   ?stress     4 copies of the fixture, 600 edges
//   ?focus=<id> start node of the sharp subset

interface Picked {
  kind: "node" | "edge";
  text: string;
}

const DIM_NODE = withAlpha("#5a6070", 0.35);
const DIM_EDGE = withAlpha("#5a6070", 0.08);

export function GraphCanvas({ src }: { src: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Graph | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [fps, setFps] = useState<number | null>(null);

  useEffect(() => {
    fetch(src)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status} ${src}`))))
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [src]);

  useEffect(() => {
    if (!data || !container.current) return;
    const params = new URLSearchParams(location.search);
    const g = toGraphology(params.has("stress") ? stress(data, 4, 600) : data);
    // Up to 40 sharp nodes, but at most half the graph so the dim field shows on the small fixture.
    const cap = Math.min(40, Math.round(g.order / 2));
    let focus = focusSet(g, params.get("focus") ?? "blade-runner-1982", cap);

    const renderer = new Sigma(g, container.current, {
      nodeProgramClasses: { glyph: NodeGlyphProgram },
      edgeProgramClasses: { styled: EdgeStyledProgram },
      defaultNodeType: "glyph",
      defaultEdgeType: "styled",
      enableEdgeEvents: true,
      zIndex: true,
      minEdgeThickness: 0.8, // default 1.7 flattens width-by-strength

      labelColor: { color: "#d8dbe2" },
      labelFont: "system-ui, sans-serif",
      labelSize: 12,
      labelRenderedSizeThreshold: 6,
      // Default hover draws a white box; draw the label only.
      defaultDrawNodeHover: (ctx, d, settings) => {
        if (!d.label) return;
        ctx.font = `${settings.labelSize}px ${settings.labelFont}`;
        ctx.fillStyle = "#ffffff";
        ctx.fillText(d.label, d.x + d.size + 3, d.y + settings.labelSize / 3);
      },
      nodeReducer: (node, attrs) =>
        focus.has(node)
          ? { ...attrs, glow: 1, zIndex: 1 }
          : { ...attrs, color: DIM_NODE, glow: 0, size: attrs.size * 0.6, label: null, forceLabel: false, zIndex: 0 },
      edgeReducer: (edge, attrs) => {
        const [s, t] = g.extremities(edge);
        return focus.has(s) && focus.has(t)
          ? { ...attrs, zIndex: 1 }
          : { ...attrs, color: DIM_EDGE, size: 0.5, dashed: false, zIndex: 0 };
      },
    });

    // The dim field is not interactive: ignore anything outside the focus.
    renderer.on("clickNode", ({ node }) => {
      if (!focus.has(node)) return;
      focus = focusSet(g, node, cap);
      renderer.refresh();
      setPicked({ kind: "node", text: g.getNodeAttribute(node, "label") });
    });
    renderer.on("clickEdge", ({ edge }) => {
      const [s, t] = g.extremities(edge);
      if (!focus.has(s) || !focus.has(t)) return;
      const a = g.getEdgeAttributes(edge);
      setPicked({
        kind: "edge",
        text: `${g.getNodeAttribute(s, "label")} → ${g.getNodeAttribute(t, "label")} · ${a.dimension} · ${a.provenance}`,
      });
    });
    renderer.on("enterEdge", () => (container.current!.style.cursor = "pointer"));
    renderer.on("leaveEdge", () => (container.current!.style.cursor = ""));

    // Probe hooks for headless checks (hit area, frame time).
    (window as unknown as { __derive: unknown }).__derive = { renderer, graph: g };

    // Rough frame-rate readout while interacting.
    let frames = 0;
    let last = performance.now();
    let raf = 0;
    const tick = () => {
      frames++;
      const now = performance.now();
      if (now - last >= 1000) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      renderer.kill();
    };
  }, [data]);

  if (error) return <p style={{ padding: 16 }}>Could not load graph: {error}</p>;
  return (
    <>
      <div ref={container} style={{ position: "absolute", inset: 0, background: BACKGROUND }} />
      <div style={{ position: "absolute", left: 16, top: 12, fontSize: 13, maxWidth: 560 }}>
        {picked ? `${picked.kind}: ${picked.text}` : "Click a bright node to refocus, or an edge to inspect it."}
      </div>
      <p style={{ position: "absolute", left: 16, bottom: 8, margin: 0, fontSize: 12, opacity: 0.6 }}>
        Placeholder data: edges are not real connections.{fps !== null && ` · ${fps} fps`}
      </p>
    </>
  );
}
