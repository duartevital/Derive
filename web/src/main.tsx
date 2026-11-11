import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { GraphCanvas } from "./GraphCanvas.tsx";

// The pipeline graph by default; `?fixture` for the placeholder graph.
const fixture = new URLSearchParams(location.search).has("fixture");

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GraphCanvas src={fixture ? "/fixture-graph.json" : "/graph.json"} placeholder={fixture} />
  </StrictMode>,
);
