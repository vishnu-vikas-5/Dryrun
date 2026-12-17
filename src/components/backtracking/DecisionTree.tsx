"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { layoutTree, type BTRun } from "@/lib/algorithms/backtracking";

const LEVEL = 62;
const R = 14;
const MIN_UNIT = 30;

type State = "pruned" | "current" | "found" | "closed" | "open";

const FILL: Record<State, string> = {
  current: "var(--v-active)",
  found: "var(--v-sorted)",
  open: "var(--v-path)",
  closed: "var(--surface-2)",
  pruned: "transparent",
};

/** The whole decision tree; nodes appear as the search reaches them. */
export default function DecisionTree({ run, index }: { run: BTRun; index: number }) {
  const { nodes, steps } = run;
  const lay = useMemo(() => layoutTree(nodes), [nodes]);
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxW, setBoxW] = useState(600);

  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setBoxW(el.clientWidth));
    ro.observe(el);
    setBoxW(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  const step = steps[Math.min(index, steps.length - 1)];
  const unit = Math.max(MIN_UNIT, (boxW - 8) / lay.width);
  const width = Math.max(boxW - 8, lay.width * unit);
  const height = (lay.depth + 1) * LEVEL + 8;
  const px = (id: number) => lay.x[id] * unit;
  const py = (id: number) => nodes[id].depth * LEVEL + R + 10;

  // Ancestors of the current node: the choices made so far.
  const onPath = useMemo(() => {
    const s = new Set<number>();
    for (let id = step?.node ?? -1; id >= 0; id = nodes[id].parent) s.add(id);
    return s;
  }, [step, nodes]);

  const stateOf = (id: number): State => {
    const n = nodes[id];
    if (n.prunedAt <= index) return "pruned";
    if (id === step.node) return "current";
    if (n.solutionAt <= index) return "found";
    if (n.closedAt <= index) return "closed";
    return "open";
  };

  // Keep the current node in view when the tree is wider than the box.
  useEffect(() => {
    const el = boxRef.current;
    if (!el || !step || width <= el.clientWidth) return;
    const x = px(step.node);
    if (x < el.scrollLeft + 40 || x > el.scrollLeft + el.clientWidth - 40) {
      el.scrollTo({ left: x - el.clientWidth / 2 });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step?.node, width]);

  if (!step) return null;

  return (
    <div ref={boxRef} className="max-w-full overflow-x-auto overflow-y-hidden" role="img" aria-label="Decision tree of the search">
      <svg width={width} height={height} className="block">
        {nodes.map((n) => {
          if (n.parent < 0 || n.appearAt > index) return null;
          const st = stateOf(n.id);
          const active = onPath.has(n.id);
          return (
            <line
              key={`e${n.id}`}
              x1={px(n.parent)}
              y1={py(n.parent)}
              x2={px(n.id)}
              y2={py(n.id) - (st === "pruned" ? 7 : R)}
              stroke={active ? "var(--v-active)" : st === "pruned" ? "var(--v-swap)" : "var(--border)"}
              strokeWidth={active ? 2.5 : 1.5}
              strokeDasharray={st === "pruned" ? "4 3" : undefined}
              opacity={st === "closed" ? 0.6 : 1}
            />
          );
        })}
        {nodes.map((n) => {
          if (n.appearAt > index) return null;
          const st = stateOf(n.id);
          const x = px(n.id);
          const y = py(n.id);
          if (st === "pruned") {
            return (
              <g key={n.id} stroke="var(--v-swap)" strokeWidth={2} strokeLinecap="round">
                <title>{`${n.label}: pruned`}</title>
                <path d={`M${x - 5} ${y - 5}L${x + 5} ${y + 5}M${x + 5} ${y - 5}L${x - 5} ${y + 5}`} />
              </g>
            );
          }
          return (
            <g key={n.id}>
              <title>{n.label}</title>
              <circle
                cx={x}
                cy={y}
                r={R}
                fill={FILL[st]}
                stroke={st === "current" ? "var(--v-active)" : st === "found" ? "var(--v-sorted)" : "var(--border)"}
                strokeWidth={st === "current" ? 3 : 1.5}
              />
              <text
                x={x}
                y={y}
                textAnchor="middle"
                dominantBaseline="central"
                fontSize={n.label.length > 2 ? 10 : 12}
                fontFamily="var(--font-geist-mono), monospace"
                fill={st === "open" ? "#1f2430" : st === "closed" ? "var(--fg)" : "#fff"}
                opacity={st === "closed" ? 0.6 : 1}
              >
                {n.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

export function treeStats(run: BTRun, index: number) {
  let seen = 0,
    pruned = 0;
  for (const n of run.nodes) {
    if (n.appearAt <= index) seen++;
    if (n.prunedAt <= index) pruned++;
  }
  return { seen, pruned };
}
