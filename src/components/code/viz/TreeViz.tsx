import type { Value } from "@/lib/tracer/types";
import { VAL_ATTRS, deref, indexRefs, objectPointers, preview } from "@/lib/viz/shapes";

interface Props {
  name: string;
  value: Value;
  scope: Record<string, Value>;
}

interface N {
  pid: number;
  label: string;
  x: number;
  depth: number;
  children: { side: "L" | "R"; node: N }[];
}

/** Binary tree from objects with val + left/right. Nodes other variables point to are labelled. */
export default function TreeViz({ name, value, scope }: Props) {
  const refs = indexRefs(value);
  let counter = 0;
  let maxDepth = 0;
  const seen = new Set<number>();
  // In-order x positions: left subtree, then the node, then the right subtree.
  const assign = (v: Value | undefined, depth: number): N | null => {
    const o = deref(v, refs);
    if (!o || o.t !== "obj" || seen.has(o.id) || depth > 12) return null;
    seen.add(o.id);
    maxDepth = Math.max(maxDepth, depth);
    const valAttr = VAL_ATTRS.find((a) => a in o.attrs);
    const left = assign(o.attrs.left, depth + 1);
    const node: N = { pid: o.pid, label: valAttr ? preview(o.attrs[valAttr]).replace(/^"(.*)"$/, "$1") : "?", x: counter++, depth, children: [] };
    const right = assign(o.attrs.right, depth + 1);
    if (left) node.children.push({ side: "L", node: left });
    if (right) node.children.push({ side: "R", node: right });
    return node;
  };
  const root = assign(value, 0);
  if (!root) return <p className="font-mono text-sm text-muted">{preview(value)}</p>;

  const pointers = objectPointers(scope, name);
  const SX = 44,
    SY = 56,
    PAD = 26;
  const W = Math.max(1, counter) * SX + PAD * 2 - SX + 20;
  const H = (maxDepth + 1) * SY + PAD;
  const px = (n: N) => PAD + 10 + n.x * SX;
  const py = (n: N) => PAD + n.depth * SY;

  const edges: React.ReactNode[] = [];
  const nodes: React.ReactNode[] = [];
  const walk = (n: N) => {
    for (const c of n.children) {
      edges.push(<line key={`e${n.pid}-${c.node.pid}`} x1={px(n)} y1={py(n)} x2={px(c.node)} y2={py(c.node)} stroke="var(--muted)" strokeOpacity={0.5} strokeWidth={1.5} />);
      walk(c.node);
    }
    const labels = pointers.get(n.pid);
    nodes.push(
      <g key={`n${n.pid}`}>
        <circle cx={px(n)} cy={py(n)} r={16} fill={labels ? "var(--accent-soft)" : "var(--surface)"} stroke={labels ? "var(--v-active)" : "var(--border)"} strokeWidth={labels ? 2.5 : 1.5} />
        <text x={px(n)} y={py(n) + 4} textAnchor="middle" fontSize="12" fill="var(--fg)" className="font-mono">
          {n.label.slice(0, 4)}
        </text>
        {labels && (
          <text x={px(n)} y={py(n) - 21} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--accent)" className="font-mono">
            {labels.join(",")}
          </text>
        )}
      </g>,
    );
  };
  walk(root);

  return (
    <div className="overflow-x-auto">
      <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} className="max-w-none" role="img" aria-label="Binary tree">
        {edges}
        {nodes}
      </svg>
    </div>
  );
}
