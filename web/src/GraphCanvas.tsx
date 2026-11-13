import { useCallback, useEffect, useRef, useState } from "react";
import Sigma from "sigma";
import type { Edge, Graph, Node } from "../../shared/types.ts";
import { About } from "./About.tsx";
import { stress, toGraphology } from "./buildGraph.ts";
import { EdgePanel, type Spoilers } from "./EdgePanel.tsx";
import { NodePanel } from "./NodePanel.tsx";
import { expand, isShown, neighborsFrom, type Chip, type Focus } from "./focus.ts";
import { parseTrail, push, replay, trailSearch } from "./trail.ts";
import { TopBar } from "./TopBar.tsx";
import { TrailBar } from "./TrailBar.tsx";
import { EdgeStyledProgram } from "./programs/edgeStyled.ts";
import { NodeGlyphProgram } from "./programs/nodeGlyph.ts";
import { BACKGROUND, FONT, mix, PANEL_WIDTH, TOP_BAR_HEIGHT, TRAIL_BAR_HEIGHT, withAlpha, UI } from "./style.ts";

// Plain Sigma in one component (Milestone 1 D2): the effect creates the renderer
// and kills it on cleanup.
//
// URL options:
//   ?trail=<id>,<id>,…  the trail so far, last one selected (Milestone 3 D1)
//   ?focus=<id>  start work or concept, a trail of one (otherwise a random work)
//   ?fixture     placeholder graph instead of graph.json
//   ?stress      4 copies of the graph, 600 edges (renderer test)

interface Opened {
  edge: Edge;
  source: Node;
  target: Node;
  others: Edge[];
}

const DIM_NODE = withAlpha("#5a6070", 0.35);
const DIM_EDGE = withAlpha("#5a6070", 0.08);
const ANIMATION_MS = 450;
const HINT_KEY = "derive.hint-seen";

export function GraphCanvas({ src, placeholder }: { src: string; placeholder: boolean }) {
  const container = useRef<HTMLDivElement>(null);
  const [data, setData] = useState<Graph | null>(null);
  const [error, setError] = useState<string | null>(null);
  // The selected node with its edges, for the node panel.
  const [selected, setSelected] = useState<{ node: Node; edges: Edge[]; nodesById: Map<string, Node> } | null>(null);
  const [trailNodes, setTrailNodes] = useState<Node[]>([]);
  const [opened, setOpened] = useState<Opened | null>(null);
  const [fps, setFps] = useState<number | null>(null);
  // D2: dimension chips switched off, and whether that leaves the selection alone.
  const [off, setOff] = useState<ReadonlySet<Chip>>(new Set());
  const [lonely, setLonely] = useState(false);
  const [about, setAbout] = useState(false);
  const closeAbout = useCallback(() => setAbout(false), []);
  // Step 7: a one-line hint on the first visit only, gone after the first click.
  const [hint, setHint] = useState(() => {
    try {
      return !localStorage.getItem(HINT_KEY);
    } catch {
      return true;
    }
  });
  useEffect(() => {
    if (!hint) return;
    const done = () => {
      setHint(false);
      try {
        localStorage.setItem(HINT_KEY, "1");
      } catch {}
    };
    window.addEventListener("pointerdown", done, { once: true });
    return () => window.removeEventListener("pointerdown", done);
  }, [hint]);
  // D4: spoiler edges revealed during this visit.
  const [revealed, setRevealed] = useState<Set<string>>(new Set());
  const spoilers: Spoilers = { revealed, reveal: (id) => setRevealed((r) => new Set(r).add(id)) };
  // Lets the panel (React) reach the renderer (effect).
  const api = useRef<{
    openEdge: (id: string) => void;
    closeEdge: () => void;
    select: (id: string) => void;
    hoverEdge: (id: string | null) => void;
    setOff: (off: ReadonlySet<Chip>) => void;
    random: () => void;
  } | null>(null);

  useEffect(() => {
    fetch(src)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${r.status} ${src}`))))
      .then(setData)
      .catch((e: Error) => setError(e.message));
  }, [src]);

  useEffect(() => {
    if (!data || !container.current) return;
    const params = new URLSearchParams(location.search);
    const source = params.has("stress") ? stress(data, 4, 600) : data;
    const g = toGraphology(source);
    const nodesById = new Map(source.nodes.map((n) => [n.id, n]));
    const edgesById = new Map(source.edges.map((e) => [e.id, e]));
    // Neighbours through the dimensions still switched on (D2). Hidden edges join
    // the dim field; positions never change.
    let hidden: ReadonlySet<Chip> = new Set();
    let neighbors = neighborsFrom(source.edges, hidden);
    const shownEdge = (edge: string) => isShown(g.getEdgeAttribute(edge, "dimension"), hidden);

    // Start from the trail in the URL (D1), or a random work, and write it back
    // so the link can be copied straight away.
    const works = g.filterNodes((_, a) => a.kind === "work");
    let trail = parseTrail(location.search, (id) => g.hasNode(id));
    if (!trail.length) trail = [works[Math.floor(Math.random() * works.length)]];
    const start = trail[trail.length - 1];
    history.replaceState(null, "", trailSearch(location.search, trail) + location.hash);

    let focus: Focus = replay(trail, neighbors)!;
    const showTrail = () => setTrailNodes(trail.map((id) => nodesById.get(id)!).filter(Boolean));
    const showSelected = (id: string) => {
      const node = nodesById.get(id);
      const edges = g.edges(id).filter(shownEdge).map((e) => edgesById.get(e)!).filter(Boolean);
      setSelected(node ? { node, edges, nodesById } : null);
      setLonely(edges.length === 0);
    };
    let sharp = new Set(focus.shown);
    let hoveredEdge: string | null = null;
    let openedEdge: string | null = null;
    // Nodes joining the focus animate out from the clicked node (D3); the rest never move.
    // Nodes and edges leaving it fade into the dim field in place (step 9).
    let anim: { from: { x: number; y: number }; nodes: Set<string>; before: Set<string>; t0: number } | null = null;
    const progress = () => (anim ? 1 - (1 - Math.min(1, (performance.now() - anim.t0) / ANIMATION_MS)) ** 3 : 1); // ease out
    let raf = 0;

    const inFocus = (edge: string) => {
      const [s, t] = g.extremities(edge);
      return sharp.has(s) && sharp.has(t) && shownEdge(edge);
    };
    // Only edges of the selected node are bright, and only they respond to
    // hover and click; faint focus edges are background.
    const isBright = (edge: string) => g.hasExtremity(edge, focus.selected) && shownEdge(edge);
    // The selected node (work or concept) and its neighbours are fully lit; older focus nodes
    // (earlier neighbours, visited works) stay clickable but quieter.
    const isNear = (node: string) => node === focus.selected || neighbors(focus.selected).includes(node);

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
          if (anim?.before.has(node)) {
            const k = progress();
            return { ...attrs, color: mix(attrs.color, DIM_NODE, k), glow: 0, size: attrs.size * (1 - 0.4 * k), label: null, forceLabel: false, zIndex: 0 };
          }
          return { ...attrs, color: DIM_NODE, glow: 0, size: attrs.size * 0.6, label: null, forceLabel: false, zIndex: 0 };
        }
        const out: Record<string, unknown> = isNear(node)
          ? { ...attrs, glow: 1, zIndex: 1 }
          : { ...attrs, color: withAlpha(attrs.color, 0.55), glow: 0, size: attrs.size * 0.85, zIndex: 1 };
        if (node === focus.selected) Object.assign(out, { size: attrs.size * 1.5, forceLabel: true, zIndex: 2 });
        else if (focus.visited.includes(node)) out.forceLabel = true;
        // Endpoints of the hovered or opened edge always show their labels.
        for (const e of [hoveredEdge, openedEdge]) if (e && g.hasExtremity(e, node)) out.forceLabel = true;
        if (anim?.nodes.has(node)) {
          const k = progress();
          out.x = anim.from.x + (attrs.x - anim.from.x) * k;
          out.y = anim.from.y + (attrs.y - anim.from.y) * k;
        }
        return out;
      },
      // Tiers so the focus is not a hairball: the hovered or opened edge is
      // brightest; edges of the selected node are bright; other edges inside
      // the focus are faint but clickable; everything else is the dim field.
      // (The trail belongs in the trail bar, Milestone 3, not on the canvas.)
      edgeReducer: (edge, attrs) => {
        if (!inFocus(edge)) {
          const [s, t] = g.extremities(edge);
          if (anim && anim.before.has(s) && anim.before.has(t) && shownEdge(edge)) {
            const k = progress();
            return { ...attrs, color: mix(withAlpha(attrs.color, 0.16), DIM_EDGE, k), size: 0.6 - 0.1 * k, dashed: k < 0.5 && attrs.dashed, zIndex: 0 };
          }
          return { ...attrs, color: DIM_EDGE, size: 0.5, dashed: false, zIndex: 0 };
        }
        if (edge === hoveredEdge || edge === openedEdge) return { ...attrs, size: attrs.size * 1.8 + 1, zIndex: 3 };
        if (isBright(edge)) return { ...attrs, zIndex: 2 };
        return { ...attrs, color: withAlpha(attrs.color, 0.16), size: 0.6, zIndex: 1 };
      },
    });

    const animate = () => {
      renderer.refresh();
      if (anim && performance.now() - anim.t0 < ANIMATION_MS) raf = requestAnimationFrame(animate);
      else anim = null;
    };

    // Move the camera to fit the sharp layer (Sigma v3 has no helper for this),
    // measured in screen pixels at the current camera, then scaled. The right
    // side is kept clear for the edge panel, so opening it never moves the graph.
    const PAD = 50; // room around the nodes
    // Labels draw to the right of nodes at a fixed pixel size, so they need room the zoom does not give.
    const measure = document.createElement("canvas").getContext("2d")!;
    measure.font = "12px system-ui, sans-serif";
    const labelWidth = new Map(g.mapNodes((n, a) => [n, measure.measureText(String(a.label ?? "")).width + 16] as const));
    const fitFocus = (duration: number) => {
      const camera = renderer.getCamera();
      const { width, height } = renderer.getDimensions();
      // The controls bar is one row, or two when the chips wrap on a narrow screen.
      const HEADER = (document.getElementById("top-bar")?.offsetHeight ?? TOP_BAR_HEIGHT) + 30;
      const pts = focus.shown.map((n) => renderer.graphToViewport(g.getNodeAttributes(n) as { x: number; y: number }));
      const xs = pts.map((p) => p.x);
      const ys = pts.map((p) => p.y);
      const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
      const BOTTOM = PAD + TRAIL_BAR_HEIGHT;
      // How far labels reach past the rightmost node once zoomed by k (two passes are close enough).
      const labelRoom = (k: number) => Math.max(0, ...pts.map((p, i) => labelWidth.get(focus.shown[i])! - (x1 - p.x) * k));
      const fit = (room: number) => Math.max((x1 - x0) / Math.max(200, width - 2 * PAD - PANEL_WIDTH - room), (y1 - y0) / (height - BOTTOM - HEADER));
      const first = fit(labelRoom(1));
      const scale = fit(labelRoom(1 / first));
      const ratio = Math.min(1, Math.max(0.15, camera.ratio * scale));
      // Put the bounding box centre half a panel left of the screen centre,
      // and shifted by half the difference between header and trail bar, so nodes sit under neither.
      const k = ratio / camera.ratio;
      const room = labelRoom(1 / k);
      const center = renderer.viewportToFramedGraph({ x: (x0 + x1) / 2 + ((PANEL_WIDTH + room) / 2) * k, y: (y0 + y1) / 2 - ((HEADER - BOTTOM) / 2) * k });
      const state = { x: center.x, y: center.y, ratio };
      if (duration) camera.animate(state, { duration });
      else camera.setState(state);
    };

    const openEdge = (edge: string) => {
      const e = edgesById.get(edge);
      if (!e) return;
      const [s, t] = g.extremities(edge);
      openedEdge = edge;
      renderer.refresh();
      setOpened({
        edge: e,
        source: nodesById.get(e.source)!,
        target: nodesById.get(e.target)!,
        others: g
          .edges(s, t)
          .concat(g.edges(t, s))
          .filter((id) => id !== edge)
          .map((id) => edgesById.get(id)!)
          .filter(Boolean),
      });
    };
    const closeEdge = () => {
      openedEdge = null;
      renderer.refresh();
      setOpened(null);
    };

    // Moves to a new focus; nodes joining it animate out from `node`.
    const show = (next: Focus) => {
      const node = next.selected;
      const before = sharp;
      focus = next;
      hoveredEdge = null; // a panel row under the mouse is gone after the move
      sharp = new Set(focus.shown);
      if (openedEdge && !isBright(openedEdge)) closeEdge();
      const joining = new Set(focus.shown.filter((n) => !before.has(n)));
      if (joining.size || [...before].some((n) => !sharp.has(n))) {
        const { x, y } = g.getNodeAttributes(node);
        anim = { from: { x, y }, nodes: joining, before, t0: performance.now() };
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(animate);
      } else {
        renderer.refresh();
      }
      fitFocus(ANIMATION_MS);
      showSelected(node);
    };
    // A click adds to the trail and to the browser history.
    const select = (node: string) => {
      trail = push(trail, node);
      history.pushState(null, "", trailSearch(location.search, trail) + location.hash);
      show(expand(focus, node, neighbors));
      showTrail();
    };
    // Back and forward replay the trail in the URL.
    const onPopState = () => {
      const next = parseTrail(location.search, (id) => g.hasNode(id));
      if (!next.length) return;
      trail = next;
      show(replay(trail, neighbors)!);
      showTrail();
    };
    // Hovering a node panel row highlights its edge (all of them are bright edges).
    const hoverEdge = (edge: string | null) => {
      hoveredEdge = edge && g.hasEdge(edge) ? edge : null;
      renderer.refresh();
    };
    // Chips: rebuild the neighbourhoods and replay the trail through them.
    const setHidden = (next: ReadonlySet<Chip>) => {
      hidden = next;
      neighbors = neighborsFrom(source.edges, hidden);
      show(replay(trail, neighbors)!);
    };
    // Random: a random work other than the current one, added to the trail.
    const random = () => {
      const others = works.filter((w) => w !== focus.selected);
      select(others[Math.floor(Math.random() * others.length)]);
    };
    api.current = { openEdge, closeEdge, select, hoverEdge, setOff: setHidden, random };
    window.addEventListener("popstate", onPopState);
    fitFocus(0);
    showSelected(start);
    showTrail();

    // The dim layer is not interactive: ignore anything outside the focus.
    renderer.on("clickNode", ({ node }) => {
      if (sharp.has(node) && node !== focus.selected) select(node);
    });
    renderer.on("clickEdge", ({ edge }) => {
      if (isBright(edge)) openEdge(edge);
    });
    renderer.on("clickStage", () => openedEdge && closeEdge());
    renderer.on("enterEdge", ({ edge }) => {
      if (!isBright(edge)) return;
      hoveredEdge = edge;
      container.current!.style.cursor = "pointer";
      renderer.refresh();
    });
    renderer.on("leaveEdge", () => {
      if (!hoveredEdge) return;
      hoveredEdge = null;
      container.current!.style.cursor = "";
      renderer.refresh();
    });
    renderer.on("enterNode", ({ node }) => {
      if (sharp.has(node)) container.current!.style.cursor = "pointer";
    });
    renderer.on("leaveNode", () => (container.current!.style.cursor = ""));

    // Probe hooks for headless checks (hit area, frame time, expansion, panel).
    (window as unknown as { __derive: unknown }).__derive = { renderer, graph: g, select, openEdge, focus: () => focus };

    // Rough frame-rate readout, with ?debug only (step 9).
    const debug = new URLSearchParams(location.search).has("debug");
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
    if (debug) fpsRaf = requestAnimationFrame(tick);

    return () => {
      window.removeEventListener("popstate", onPopState);
      cancelAnimationFrame(raf);
      cancelAnimationFrame(fpsRaf);
      api.current = null;
      renderer.kill();
    };
  }, [data]);

  if (error) return <p style={{ padding: 16 }}>Could not load graph: {error}</p>;
  return (
    <>
      <div ref={container} style={{ position: "absolute", inset: 0, background: BACKGROUND }} />
      <p style={{ position: "absolute", left: 16, bottom: TRAIL_BAR_HEIGHT + 8, margin: 0, fontSize: FONT.small, color: UI.textMuted }}>
        {[placeholder && "Placeholder data: edges are not real connections.", hint && "Click a line to see why it exists.", fps !== null && `${fps} fps`].filter(Boolean).join(" · ")}
      </p>
      {lonely && selected && (
        <p style={{ position: "absolute", left: 16, right: PANEL_WIDTH + 16, top: TOP_BAR_HEIGHT + 8, margin: 0, fontSize: FONT.body, color: UI.textMuted, textAlign: "center" }}>
          {selected.node.title} has no connections of the types switched on.
        </p>
      )}
      <TopBar
        nodes={data?.nodes ?? []}
        off={off}
        onToggle={(chip) => {
          const next = new Set(off);
          if (!next.delete(chip)) next.add(chip);
          setOff(next);
          api.current?.setOff(next);
        }}
        onPick={(id) => api.current?.select(id)}
        onRandom={() => api.current?.random()}
      />
      <TrailBar trail={trailNodes} onSelect={(id) => api.current?.select(id)} onAbout={() => setAbout(true)} />
      {opened ? (
        <EdgePanel
          {...opened}
          spoilers={spoilers}
          onOpen={(id) => api.current?.openEdge(id)}
          onClose={() => api.current?.closeEdge()}
        />
      ) : (
        selected && (
          <NodePanel
            key={selected.node.id} // travelling slides the panel in again
            {...selected}
            spoilers={spoilers}
            onTravel={(id) => api.current?.select(id)}
            onOpenEdge={(id) => api.current?.openEdge(id)}
            onHoverEdge={(id) => api.current?.hoverEdge(id)}
          />
        )
      )}
      {about && <About onClose={closeAbout} />}
    </>
  );
}
