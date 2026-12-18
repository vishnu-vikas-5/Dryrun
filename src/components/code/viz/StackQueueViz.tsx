import type { Value } from "@/lib/tracer/types";
import { items, preview } from "@/lib/viz/shapes";

/** Stack drawn vertically (top first) or queue drawn left-to-right (front first). */
export default function StackQueueViz({ value, kind }: { value: Value; kind: "stack" | "queue" }) {
  const it = items(value) ?? [];
  if (it.length === 0) return <p className="text-sm text-muted">empty {kind}</p>;
  if (kind === "stack") {
    const shown = [...it].reverse();
    return (
      <div className="inline-flex flex-col gap-1">
        {shown.map((x, i) => (
          <div key={it.length - 1 - i} className="flex items-center gap-2">
            <div
              className="min-w-24 rounded-[4px] border px-3 py-1.5 text-center font-mono text-sm"
              style={{
                borderColor: i === 0 ? "var(--v-active)" : "var(--border)",
                background: i === 0 ? "var(--accent-soft)" : "var(--surface)",
              }}
            >
              {preview(x)}
            </div>
            {i === 0 && <span className="text-xs font-medium text-accent">← top</span>}
          </div>
        ))}
        <div className="h-1 w-24 rounded bg-border" />
      </div>
    );
  }
  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-flex items-end gap-1">
        {it.map((x, i) => (
          <div key={i} className="flex flex-col items-center gap-1">
            <div
              className="min-w-11 rounded-[4px] border px-2.5 py-1.5 text-center font-mono text-sm"
              style={{
                borderColor: i === 0 ? "var(--v-active)" : "var(--border)",
                background: i === 0 ? "var(--accent-soft)" : i === it.length - 1 ? "color-mix(in srgb, var(--v-frontier) 30%, var(--surface))" : "var(--surface)",
              }}
            >
              {preview(x)}
            </div>
            <span className="h-4 text-[10px] text-muted">{i === 0 ? "front" : i === it.length - 1 ? "back" : ""}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
