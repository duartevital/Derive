import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { GraphCanvas } from "./GraphCanvas.tsx";

// The Milestone 0 graph by default; `?fixture` for the placeholder graph.
const fixture = new URLSearchParams(location.search).has("fixture");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GraphCanvas src={fixture ? "/fixture-graph.json" : "/m0-graph.json"} placeholder={fixture} />
  </StrictMode>,
);
