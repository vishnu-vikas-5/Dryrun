import type { Value } from "@/lib/tracer/types";
import { VAL_ATTRS, deref, indexRefs, objectPointers, preview } from "@/lib/viz/shapes";

/** Linked list from objects with val + next. Variables pointing at nodes are drawn as labels. */
export default function LinkedListViz({ name, value, scope }: { name: string; value: Value; scope: Record<string, Value> }) {
  const refs = indexRefs(value);
  const pointers = objectPointers(scope, name);
  const chain: { pid: number; label: string }[] = [];
  const seen = new Map<number, number>();
  let cycleTo: number | null = null;
  let v: Value | undefined = value;
  let truncated = false;
  while (v && chain.length < 40) {
    const o = deref(v, refs);
    if (!o || o.t !== "obj") break;
    if (seen.has(o.id)) {
      cycleTo = seen.get(o.id)!;
      break;
    }
    seen.set(o.id, chain.length);
    const valAttr = VAL_ATTRS.find((a) => a in o.attrs);
    chain.push({ pid: o.pid, label: valAttr ? preview(o.attrs[valAttr]) : "?" });
    v = o.attrs.next;
    if (v?.t === "trunc") truncated = true;
  }

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-flex items-end gap-0 pt-1">
        {chain.map((n, i) => {
          const labels = pointers.get(n.pid);
          return (
            <div key={i} className="flex items-end">
              <div className="flex flex-col items-center">
                <span className="mb-1 h-4 whitespace-nowrap font-mono text-[11px] font-semibold text-accent">{labels?.join(",") ?? ""}</span>
                <div
                  className="flex h-10 items-stretch overflow-hidden rounded-[4px] border font-mono text-sm"
                  style={{ borderColor: labels ? "var(--v-active)" : "var(--border)", background: labels ? "var(--accent-soft)" : "var(--surface)" }}
                >
                  <span className="grid min-w-9 place-items-center px-2">{n.label}</span>
                  <span className="grid w-5 place-items-center border-l border-border text-[10px] text-muted">•</span>
                </div>
              </div>
              {i < chain.length - 1 && <span className="mx-1 mb-2.5 text-muted">→</span>}
            </div>
          );
        })}
        <span className="mx-1 mb-2.5 font-mono text-xs text-muted">
          {cycleTo !== null ? `→ back to node ${cycleTo} (cycle)` : truncated || chain.length >= 40 ? "→ …" : "→ None"}
        </span>
      </div>
    </div>
  );
}
