// Graph types shared by the pipeline and (later) the frontend.
// Source of truth: Plan/MVP_SPEC.md → "Data model". Keep them in sync.

export type Medium = "film" | "tv" | "book" | "album" | "game";

export type ConceptType = "theme" | "mood" | "aesthetic" | "question" | "movement";

export type Dimension =
  | "embodies" // work → concept
  | "theme"
  | "question"
  | "mood"
  | "aesthetic"
  | "narrative"
  | "adapted_from" // work → work, factual
  | "influenced_by" // work → work, factual, cited
  | "related_concept"; // concept ↔ concept

export type Provenance = "factual" | "ai_inferred" | "curated" | "community";

export interface Node {
  id: string;
  kind: "work" | "concept";
  medium?: Medium; // works only
  concept_type?: ConceptType; // concepts only
  title: string;
  year?: number;
  creators: string[];
  description: string;
  facets?: Record<string, unknown>; // works only
  wikidata_qid?: string;
  links: { wikipedia?: string; [key: string]: string | undefined };
}

export interface Edge {
  id: string;
  source: string; // node id
  target: string; // node id
  dimension: Dimension;
  explanation: string; // max ~40 words
  strength: number; // 0..1
  surprise: number; // 1..5
  provenance: Provenance;
  source_ref: string; // Wikidata statement, URL, or model + prompt version
  reviewed: boolean;
  spoiler?: boolean; // judged edges: the link rests on an ending, twist or late reveal (D13)
}

export interface Graph {
  nodes: Node[];
  edges: Edge[];
}
