"use client";
import { useMemo } from "react";
import type { Value } from "@/lib/tracer/types";
import { findCurrentNode, findVisited, isScalarValue, items, keyOf, preview, scalar } from "@/lib/viz/shapes";

interface Props {
  value: Value;
  scope: Record<string, Value>;
}

interface Edge {
  a: string;
  b: string;
  w?: string;
  both: boolean;
}

function parse(value: Value): { nodes: string[]; edges: Edge[] } {
  const nodes: string[] = [];
  const seen = new Set<string>();
  const add = (k: string) => {
    if (!seen.has(k)) {
      seen.add(k);
      nodes.push(k);
    }
  };
  const raw: { a: string; b: string; w?: string }[] = [];
  if (value.t === "dict") {
    for (const [k, nbrs] of value.entries) {
      const a = keyOf(k);
      add(a);
      if (nbrs.t === "dict") {
        for (const [b, w] of nbrs.entries) raw.push({ a, b: keyOf(b), w: String(scalar(w)) });
      } else for (const b of items(nbrs) ?? []) if (isScalarValue(b)) raw.push({ a, b: keyOf(b) });
    }
  } else {
    (items(value) ?? []).forEach((row, i) => {
      add(String(i));
      for (const b of items(row) ?? []) raw.push({ a: String(i), b: keyOf(b) });
    });
  }
  raw.forEach((e) => add(e.b));
  const key = (a: string, b: string) => `${a}\u0000${b}`;
  const set = new Set(raw.map((e) => key(e.a, e.b)));
  const edges: Edge[] = [];
  const done = new Set<string>();
  for (const e of raw) {
    if (done.has(key(e.a, e.b))) continue;
    const both = set.has(key(e.b, e.a));
    if (both) done.add(key(e.b, e.a));
    done.add(key(e.a, e.b));
    edges.push({ ...e, both });
  }
  return { nodes, edges };
}

/** Small deterministic force layout (circle start, then spring relaxation). */
function layout(nodes: string[], edges: Edge[], W: number, H: number) {
  const n = nodes.length;
  const idx = new Map(nodes.map((k, i) => [k, i]));
  const pos = nodes.map((_, i) => {
    const t = (2 * Math.PI * i) / Math.max(1, n) - Math.PI / 2;
    return { x: W / 2 + (W / 2.6) * Math.cos(t), y: H / 2 + (H / 2.6) * Math.sin(t) };
  });
  if (n <= 2) return pos;
  const k = Math.sqrt((W * H) / n) * 0.75;
  for (let it = 0; it < 220; it++) {
    const temp = 12 * (1 - it / 220) + 0.5;
    const disp = pos.map(() => ({ x: 0, y: 0 }));
    for (let i = 0; i < n; i++)
      for (let j = i + 1; j < n; j++) {
        const dx = pos[i].x - pos[j].x,
          dy = pos[i].y - pos[j].y;
        const d = Math.max(0.01, Math.hypot(dx, dy));
        const f = (k * k) / d;
        disp[i].x += (dx / d) * f;
        disp[i].y += (dy / d) * f;
        disp[j].x -= (dx / d) * f;
        disp[j].y -= (dy / d) * f;
      }
    for (const e of edges) {
      const i = idx.get(e.a)!,
        j = idx.get(e.b)!;
      if (i === j) continue;
      const dx = pos[i].x - pos[j].x,
        dy = pos[i].y - pos[j].y;
      const d = Math.max(0.01, Math.hypot(dx, dy));
      const f = (d * d) / k;
      disp[i].x -= (dx / d) * f;
      disp[i].y -= (dy / d) * f;
      disp[j].x += (dx / d) * f;
      disp[j].y += (dy / d) * f;
    }
    for (let i = 0; i < n; i++) {
      const d = Math.max(0.01, Math.hypot(disp[i].x, disp[i].y));
      pos[i].x = Math.min(W - 24, Math.max(24, pos[i].x + (disp[i].x / d) * Math.min(d, temp)));
      pos[i].y = Math.min(H - 24, Math.max(24, pos[i].y + (disp[i].y / d) * Math.min(d, temp)));
    }
  }
  return pos;
}

/** dict of lists / adjacency list -> node-link graph with visited and current nodes marked. */
export default function GraphViz({ value, scope }: Props) {
  const { nodes, edges } = useMemo(() => parse(value), [value]);
  const W = 420,
    H = nodes.length > 12 ? 320 : 260;
  const shapeKey = nodes.join("|") + "#" + edges.map((e) => e.a + ">" + e.b).join("|");
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const pos = useMemo(() => layout(nodes, edges, W, H), [shapeKey, H]);
  const visited = findVisited(scope);
  const current = findCurrentNode(scope);
  // Nodes waiting in a queue/stack variable are shown as the frontier.
  const frontier = new Set<string>();
  for (const [name, v] of Object.entries(scope)) {
    if (/^(queue|q|stack|dq|frontier|todo)$/i.test(name)) (items(v) ?? []).forEach((x) => isScalarValue(x) && frontier.add(keyOf(x)));
  }
  const at = new Map(nodes.map((k, i) => [k, pos[i]]));
  const r = nodes.length > 20 ? 12 : 16;

  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full max-w-[34rem]" role="img" aria-label="Graph">
        <defs>
          <marker id="dr-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0 0L10 5L0 10z" fill="var(--muted)" />
          </marker>
        </defs>
        {edges.map((e, i) => {
          const p = at.get(e.a)!,
            q = at.get(e.b)!;
          if (!p || !q) return null;
          const dx = q.x - p.x,
            dy = q.y - p.y;
          const d = Math.max(1, Math.hypot(dx, dy));
          const x1 = p.x + (dx / d) * r,
            y1 = p.y + (dy / d) * r,
            x2 = q.x - (dx / d) * (r + 2),
            y2 = q.y - (dy / d) * (r + 2);
          const hot = visited.has(e.a) && visited.has(e.b);
          return (
            <g key={i}>
              <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={hot ? "var(--v-active)" : "var(--muted)"} strokeOpacity={hot ? 0.8 : 0.45} strokeWidth={1.5} markerEnd={e.both ? undefined : "url(#dr-arrow)"} />
              {e.w && (
                <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 4} textAnchor="middle" fontSize="11" fill="var(--muted)" className="font-mono">
                  {e.w}
                </text>
              )}
            </g>
          );
        })}
        {nodes.map((k, i) => {
          const p = pos[i];
          const isCur = current === k;
          const isVis = visited.has(k);
          const isFront = frontier.has(k);
          return (
            <g key={k} style={{ transition: "opacity .2s" }}>
              <circle
                cx={p.x}
                cy={p.y}
                r={r}
                fill={isVis ? "color-mix(in srgb, var(--v-sorted) 30%, var(--surface))" : isFront ? "color-mix(in srgb, var(--v-frontier) 45%, var(--surface))" : "var(--surface)"}
                stroke={isCur ? "var(--v-active)" : isVis ? "var(--v-sorted)" : "var(--border)"}
                strokeWidth={isCur ? 3 : 1.5}
              />
              <text x={p.x} y={p.y + 4} textAnchor="middle" fontSize={r > 12 ? 12 : 10} fill="var(--fg)" className="font-mono">
                {k.length > 4 ? k.slice(0, 4) : k}
              </text>
            </g>
          );
        })}
      </svg>
      <div className="mt-1 flex flex-wrap gap-x-3 text-[11px] text-muted">
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: "var(--v-sorted)" }} />
          visited
        </span>
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-full" style={{ background: "var(--v-frontier)" }} />
          waiting
        </span>
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-full border-2" style={{ borderColor: "var(--v-active)" }} />
          current
        </span>
        {value.t === "dict" && value.len > value.entries.length && <span>showing {value.entries.length} of {value.len} nodes</span>}
        {nodes.length === 0 && <span>{preview(value)}</span>}
      </div>
    </div>
  );
}
