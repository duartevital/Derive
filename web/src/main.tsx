import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { GraphCanvas } from "./GraphCanvas.tsx";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <GraphCanvas src="/fixture-graph.json" />
  </StrictMode>,
);
