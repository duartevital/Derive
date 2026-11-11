import { useEffect, useRef, useState } from "react";
import Sigma from "sigma";
import type { Graph } from "../../shared/types.ts";
import { stress, toGraphology } from "./buildGraph.ts";
import { expand, type Focus } from "./focus.ts";
import { EdgeStyledProgram } from "./programs/edgeStyled.ts";
import { NodeGlyphProgram } from "./programs/nodeGlyph.ts";
import { BACKGROUND, withAlpha } from "./style.ts";

// Plain Sigma in one component (Milestone 1 D2): the effect creates the renderer
// and kills it on cleanup.
//
// URL options:
//   ?focus=<id>  start work (otherwise a random one)
//   ?fixture     placeholder graph instead of m0-graph.json
//   ?stress      4 copies of the graph, 600 edges (renderer test)

interface Picked {
  kind: "node" | "edge";
  text: string;
  note?: string;
}

const DIM_NODE = withAlpha("#5a6070", 0.35);
const DIM_EDGE = withAlpha("#5a6070", 0.08);
const ANIMATION_MS = 450;

export function GraphCanvas({ src, placeholder }: { src: string; placeholder: boolean }) {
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
    const neighbors = (id: string) => g.neighbors(id);

    const works = g.filterNodes((_, a) => a.kind === "work");
    const requested = params.get("focus");
    const start = requested && g.hasNode(requested) ? requested : works[Math.floor(Math.random() * works.length)];

    let focus: Focus = expand(null, start, neighbors);
    let sharp = new Set(focus.shown);
    // Nodes joining the focus animate out from the clicked node (D3); the rest never move.
    let anim: { from: { x: number; y: number }; nodes: Set<string>; t0: number } | null = null;
    let raf = 0;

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
      nodeReducer: (node, attrs) => {
        if (!sharp.has(node)) {
          return { ...attrs, color: DIM_NODE, glow: 0, size: attrs.size * 0.6, label: null, forceLabel: false, zIndex: 0 };
        }
        const out: Record<string, unknown> = { ...attrs, glow: 1, zIndex: 1 };
        if (node === focus.selected) Object.assign(out, { size: attrs.size * 1.5, forceLabel: true, zIndex: 2 });
        else if (focus.visited.includes(node)) out.forceLabel = true;
        if (anim?.nodes.has(node)) {
          const t = Math.min(1, (performance.now() - anim.t0) / ANIMATION_MS);
          const k = 1 - (1 - t) ** 3; // ease out
          out.x = anim.from.x + (attrs.x - anim.from.x) * k;
          out.y = anim.from.y + (attrs.y - anim.from.y) * k;
        }
        return out;
      },
      // Three tiers so the focus is not a hairball: edges of the selected work
      // are bright; other edges inside the focus are faint but clickable;
      // everything else is the dim field. (The trail belongs in the trail bar,
      // Milestone 3, not on the canvas.)
      edgeReducer: (edge, attrs) => {
        const [s, t] = g.extremities(edge);
        if (!sharp.has(s) || !sharp.has(t)) return { ...attrs, color: DIM_EDGE, size: 0.5, dashed: false, zIndex: 0 };
        if (s === focus.selected || t === focus.selected) {
          return { ...attrs, zIndex: 2 };
        }
        return { ...attrs, color: withAlpha(attrs.color, 0.16), size: 0.6, zIndex: 1 };
      },
    });

    const animate = () => {
      renderer.refresh();
      if (anim && performance.now() - anim.t0 < ANIMATION_MS) raf = requestAnimationFrame(animate);
      else anim = null;
    };

    // Move the camera to fit the sharp layer (Sigma v3 has no helper for this).
    // Measured in screen pixels at the current camera, then scaled.
    const PAD = 70; // room for labels
    const fitFocus = (duration: number) => {
      const camera = renderer.getCamera();
      const { width, height } = renderer.getDimensions();
      const pts = focus.shown.map((n) => renderer.graphToViewport(g.getNodeAttributes(n) as { x: number; y: number }));
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const scale = Math.max((x1 - x0) / (width - 2 * PAD), (y1 - y0) / (height - 2 * PAD));
      const center = renderer.viewportToFramedGraph({ x: (x0 + x1) / 2, y: (y0 + y1) / 2 });
      const ratio = Math.min(1, Math.max(0.15, camera.ratio * scale));
      const state = { x: center.x, y: center.y, ratio };
      if (duration) camera.animate(state, { duration });
      else camera.setState(state);
    };

    const select = (node: string) => {
      const before = sharp;
      focus = expand(focus, node, neighbors);
      sharp = new Set(focus.shown);
      const joining = new Set(focus.shown.filter((n) => !before.has(n)));
      if (joining.size) {
        const { x, y } = g.getNodeAttributes(node);
        anim = { from: { x, y }, nodes: joining, t0: performance.now() };
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(animate);
      } else {
        renderer.refresh();
      }
      fitFocus(ANIMATION_MS);
      setPicked({ kind: "node", text: g.getNodeAttribute(node, "label") });
    };
    fitFocus(0);
    setPicked({ kind: "node", text: g.getNodeAttribute(start, "label") });

    // The dim layer is not interactive: ignore anything outside the focus.
    renderer.on("clickNode", ({ node }) => {
      if (sharp.has(node) && node !== focus.selected) select(node);
    });
    renderer.on("clickEdge", ({ edge }) => {
      const [s, t] = g.extremities(edge);
      if (!sharp.has(s) || !sharp.has(t)) return;
      const a = g.getEdgeAttributes(edge);
      setPicked({
        kind: "edge",
        text: `${g.getNodeAttribute(s, "label")} → ${g.getNodeAttribute(t, "label")} · ${a.dimension}`,
        note:
          a.provenance === "ai_inferred"
            ? `AI-inferred${a.reviewed ? "" : ", not yet reviewed"}`
            : a.provenance === "factual"
              ? "Documented fact"
              : a.provenance,
      });
    });
    const setCursor = (c: string) => () => (container.current!.style.cursor = c);
    renderer.on("enterEdge", setCursor("pointer"));
    renderer.on("leaveEdge", setCursor(""));
    renderer.on("enterNode", ({ node }) => sharp.has(node) && setCursor("pointer")());
    renderer.on("leaveNode", setCursor(""));

    // Probe hooks for headless checks (hit area, frame time, expansion).
    (window as unknown as { __derive: unknown }).__derive = { renderer, graph: g, select, focus: () => focus };

    // Rough frame-rate readout.
    let frames = 0;
    let last = performance.now();
    let fpsRaf = 0;
    const tick = () => {
      frames++;
      const now = performance.now();
      if (now - last >= 1000) {
        setFps(Math.round((frames * 1000) / (now - last)));
        frames = 0;
        last = now;
      }
      fpsRaf = requestAnimationFrame(tick);
    };
    fpsRaf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(fpsRaf);
      renderer.kill();
    };
  }, [data]);

  if (error) return <p style={{ padding: 16 }}>Could not load graph: {error}</p>;
  return (
    <>
      <div ref={container} style={{ position: "absolute", inset: 0, background: BACKGROUND }} />
      <div style={{ position: "absolute", left: 16, top: 12, fontSize: 13, maxWidth: 560 }}>
        <div>{picked ? `${picked.kind}: ${picked.text}` : "Loading…"}</div>
        {picked?.note && <div style={{ opacity: 0.7, marginTop: 2 }}>{picked.note}</div>}
      </div>
      <p style={{ position: "absolute", left: 16, bottom: 8, margin: 0, fontSize: 12, opacity: 0.6 }}>
        {placeholder
          ? "Placeholder data: edges are not real connections."
          : "Solid line: documented fact. Dashed line: AI-inferred, not yet reviewed."}
        {fps !== null && ` · ${fps} fps`}
      </p>
    </>
  );
}
