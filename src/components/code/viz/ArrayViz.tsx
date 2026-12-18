import type { Value } from "@/lib/tracer/types";
import { findPointers, isNumber, items, preview, sameScalar, scalar } from "@/lib/viz/shapes";

interface Props {
  value: Value;
  prev?: Value;
  scope: Record<string, Value>;
}

/** List of scalars: array cells (short lists) or bars (long numeric lists), with index pointers. */
export default function ArrayViz({ value, prev, scope }: Props) {
  const it = items(value) ?? [];
  const prevItems = prev ? items(prev) : null;
  const total = value.t === "list" || value.t === "tuple" || value.t === "deque" || value.t === "set" ? value.len : it.length;
  const pointers = findPointers(scope, it.length);
  const byIndex = new Map<number, string[]>();
  for (const p of pointers) byIndex.set(p.index, [...(byIndex.get(p.index) ?? []), p.name]);
  const numeric = it.length > 0 && it.every(isNumber);
  const asBars = numeric && it.length > 16;

  if (it.length === 0) return <p className="font-mono text-sm text-muted">{value.t === "tuple" ? "()" : "[]"} (empty)</p>;

  if (asBars) {
    const nums = it.map((x) => Number(scalar(x)));
    const max = Math.max(...nums.map(Math.abs), 1);
    const hasNeg = nums.some((n) => n < 0);
    return (
      <div>
        <div className="flex h-40 items-end gap-[2px]">
          {nums.map((n, i) => {
            const changed = prevItems && !sameScalar(prevItems[i], it[i]);
            const ptr = byIndex.has(i);
            return (
              <div key={i} className="flex h-full min-w-0 flex-1 flex-col justify-end" title={`[${i}] = ${n}`}>
                <div
                  className="w-full rounded-t-[2px] transition-[height] duration-150"
                  style={{
                    height: `${Math.max(2, (Math.abs(n) / max) * (hasNeg ? 50 : 100))}%`,
                    background: changed ? "var(--v-swap)" : ptr ? "var(--v-active)" : "var(--v-idle)",
                    opacity: n < 0 ? 0.6 : 1,
                  }}
                />
              </div>
            );
          })}
        </div>
        <PointerRow count={it.length} byIndex={byIndex} compact />
        {total > it.length && <p className="mt-1 text-xs text-muted">Showing the first {it.length} of {total} items.</p>}
      </div>
    );
  }

  return (
    <div className="overflow-x-auto pb-1">
      <div className="inline-flex flex-col">
        <div className="flex">
          {it.map((x, i) => {
            const changed = prevItems && !sameScalar(prevItems[i], x);
            const ptr = byIndex.has(i);
            return (
              <div
                key={i}
                className="-ml-px grid h-11 min-w-11 place-items-center border px-1.5 font-mono text-[15px] transition-colors duration-150 first:ml-0 first:rounded-l-[4px] last:rounded-r-[4px]"
                style={{
                  borderColor: ptr ? "var(--v-active)" : "var(--border)",
                  background: changed ? "color-mix(in srgb, var(--v-swap) 22%, var(--surface))" : ptr ? "var(--accent-soft)" : "var(--surface)",
                  position: "relative",
                  zIndex: ptr ? 1 : 0,
                }}
              >
                {preview(x)}
              </div>
            );
          })}
        </div>
        <div className="flex">
          {it.map((_, i) => (
            <div key={i} className="min-w-11 flex-1 text-center font-mono text-[10px] text-muted" style={{ marginLeft: i ? -1 : 0 }}>
              {i}
            </div>
          ))}
        </div>
        <PointerRow count={it.length} byIndex={byIndex} />
        {total > it.length && <p className="mt-1 text-xs text-muted">Showing the first {it.length} of {total} items.</p>}
      </div>
    </div>
  );
}

function PointerRow({ count, byIndex, compact }: { count: number; byIndex: Map<number, string[]>; compact?: boolean }) {
  if (byIndex.size === 0) return null;
  return (
    <div className={`flex ${compact ? "gap-[2px]" : ""}`}>
      {Array.from({ length: count }, (_, i) => {
        const names = byIndex.get(i);
        return (
          <div key={i} className={`${compact ? "min-w-0 flex-1" : "min-w-11 flex-1"} flex flex-col items-center`} style={{ marginLeft: !compact && i ? -1 : 0 }}>
            {names && (
              <>
                <span className="text-[11px] leading-none text-accent">▲</span>
                <span className="whitespace-nowrap font-mono text-[11px] font-semibold leading-tight text-accent">{names.join(",")}</span>
              </>
            )}
          </div>
        );
      })}
    </div>
  );
}
