"use client";
import type { Value } from "@/lib/tracer/types";
import type { VizKind } from "@/lib/viz/shapes";
import { preview } from "@/lib/viz/shapes";
import ArrayViz from "./viz/ArrayViz";
import GridViz from "./viz/GridViz";
import GraphViz from "./viz/GraphViz";
import TreeViz from "./viz/TreeViz";
import LinkedListViz from "./viz/LinkedListViz";
import StackQueueViz from "./viz/StackQueueViz";
import ValueTable from "./viz/ValueTable";

export const KIND_LABEL: Record<VizKind, string> = {
  array: "array",
  grid: "grid",
  graph: "graph",
  tree: "binary tree",
  linked: "linked list",
  stack: "stack",
  queue: "queue",
  table: "value",
  scalar: "value",
};

interface Props {
  name: string;
  kind: VizKind;
  value: Value;
  prev?: Value;
  scope: Record<string, Value>;
}

/** Picks the drawing for a variable from its detected shape. */
export default function VarViz({ name, kind, value, prev, scope }: Props) {
  switch (kind) {
    case "array":
      return <ArrayViz value={value} prev={prev} scope={scope} />;
    case "grid":
      return <GridViz value={value} prev={prev} scope={scope} />;
    case "graph":
      return <GraphViz value={value} scope={scope} />;
    case "tree":
      return <TreeViz name={name} value={value} scope={scope} />;
    case "linked":
      return <LinkedListViz name={name} value={value} scope={scope} />;
    case "stack":
    case "queue":
      return <StackQueueViz value={value} kind={kind} />;
    case "scalar":
      return <p className="font-mono text-2xl">{preview(value)}</p>;
    default:
      return <ValueTable value={value} />;
  }
}
