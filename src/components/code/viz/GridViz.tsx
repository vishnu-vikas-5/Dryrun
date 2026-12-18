import type { Value } from "@/lib/tracer/types";
import { findGridCursor, isNumber, items, preview, sameScalar, scalar } from "@/lib/viz/shapes";

interface Props {
  value: Value;
  prev?: Value;
  scope: Record<string, Value>;
}

const WALLS = new Set(["#", "X", "W", "█"]);

/** 2D list: heatmap for numbers, cells for anything else; changed cells are ringed. */
export default function GridViz({ value, prev, scope }: Props) {
  const rows = (items(value) ?? []).map((r) => items(r) ?? []);
  const prevRows = prev ? (items(prev) ?? []).map((r) => items(r) ?? []) : null;
  const cols = Math.max(0, ...rows.map((r) => r.length));
  const flat = rows.flat();
  const numeric = flat.length > 0 && flat.every((x) => isNumber(x) || x.t === "bool");
  const nums = numeric ? flat.map((x) => Number(scalar(x))) : [];
  const min = Math.min(...nums, 0);
  const max = Math.max(...nums, 1);
  const cursor = findGridCursor(scope, rows.length, cols);
  const showText = cols <= 16;
  const cell = cols <= 8 ? "2.5rem" : cols <= 16 ? "2rem" : "minmax(0, 1fr)";

  return (
    <div className="overflow-x-auto">
      <div className="inline-grid gap-px rounded-[4px] border border-border bg-border p-px" style={{ gridTemplateColumns: `repeat(${cols}, ${cell})`, width: cols > 16 ? "100%" : undefined }}>
        {rows.map((row, r) =>
          Array.from({ length: cols }, (_, c) => {
            const x = row[c];
            if (!x) return <div key={`${r}-${c}`} className="aspect-square bg-surface-2" />;
            const changed = prevRows && !sameScalar(prevRows[r]?.[c], x);
            const isCursor = cursor && cursor[0] === r && cursor[1] === c;
            let bg = "var(--surface)";
            let fg = "var(--fg)";
            if (numeric) {
              const t = (Number(scalar(x)) - min) / (max - min || 1);
              bg = `color-mix(in srgb, var(--accent) ${Math.round(8 + t * 72)}%, var(--surface))`;
              if (t > 0.6) fg = "var(--accent-fg)";
            } else if (x.t === "str" && WALLS.has(x.v)) {
              bg = "var(--v-wall)";
              fg = "var(--bg)";
            } else if (x.t === "str" && x.v !== "." && x.v !== " " && x.v !== "") {
              bg = "color-mix(in srgb, var(--v-path) 35%, var(--surface))";
            }
            return (
              <div
                key={`${r}-${c}`}
                className="grid aspect-square place-items-center overflow-hidden font-mono text-[12px] transition-colors duration-150"
                style={{
                  background: bg,
                  color: fg,
                  boxShadow: isCursor ? "inset 0 0 0 2px var(--v-active)" : changed ? "inset 0 0 0 2px var(--v-swap)" : undefined,
                }}
                title={`[${r}][${c}] = ${preview(x)}`}
              >
                {showText ? preview(x).replace(/^"(.*)"$/, "$1").slice(0, 4) : ""}
              </div>
            );
          }),
        )}
      </div>
      {cursor && <p className="mt-1 font-mono text-xs text-muted">cursor at [{cursor[0]}][{cursor[1]}]</p>}
    </div>
  );
}
