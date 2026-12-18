"use client";
import { memo, useRef } from "react";
import type { Grid, PathResult } from "@/lib/algorithms/pathfinding";

export type Tool = "wall" | "weight" | "erase";

interface Props {
  grid: Grid;
  start: number;
  end: number;
  result: PathResult;
  step: number;
  tool: Tool;
  onPaint: (cells: number[], value: number) => void;
  onMoveEndpoint: (which: "start" | "end", cell: number) => void;
}

function cellColor(i: number, p: Props): string {
  const { grid, result, step } = p;
  const v = grid.cells[i];
  if (v === 1) return "var(--v-wall)";
  if (result.pathAt[i] <= step) return "var(--v-path)";
  if (result.steps[step]?.current === i) return "var(--v-active)";
  if (result.visitAt[i] <= step) return "var(--v-visited)";
  if (result.frontierAt[i] <= step) return "var(--v-frontier)";
  return "var(--surface)";
}

const Cell = memo(function Cell({ color, kind, weight }: { color: string; kind: "start" | "end" | null; weight: boolean }) {
  return (
    <div className="relative aspect-square transition-colors duration-150" style={{ background: color }}>
      {weight && <span className="absolute inset-[30%] rounded-full" style={{ background: "var(--v-weight)" }} />}
      {kind && (
        <span
          className="absolute inset-[10%] grid place-items-center rounded-[2px] font-mono text-[9px] font-medium text-white"
          style={{ background: kind === "start" ? "var(--v-start)" : "var(--v-end)" }}
        >
          {kind === "start" ? "S" : "E"}
        </span>
      )}
    </div>
  );
});

export default function GridView(props: Props) {
  const { grid, start, end, tool, onPaint, onMoveEndpoint } = props;
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ mode: "paint" | "start" | "end"; value: number; last: number } | null>(null);

  const cellAt = (x: number, y: number) => {
    const el = ref.current;
    if (!el) return -1;
    const r = el.getBoundingClientRect();
    const c = Math.floor(((x - r.left) / r.width) * grid.cols);
    const row = Math.floor(((y - r.top) / r.height) * grid.rows);
    if (c < 0 || row < 0 || c >= grid.cols || row >= grid.rows) return -1;
    return row * grid.cols + c;
  };

  const onDown = (e: React.PointerEvent) => {
    const c = cellAt(e.clientX, e.clientY);
    if (c < 0) return;
    (e.target as HTMLElement).setPointerCapture?.(e.pointerId);
    if (c === start || c === end) {
      drag.current = { mode: c === start ? "start" : "end", value: 0, last: c };
      return;
    }
    const target = tool === "wall" ? 1 : tool === "weight" ? 2 : 0;
    // Clicking a cell that already has this tool's value clears it instead.
    const value = grid.cells[c] === target && tool !== "erase" ? 0 : target;
    drag.current = { mode: "paint", value, last: c };
    onPaint([c], value);
  };

  const onMove = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d) return;
    const c = cellAt(e.clientX, e.clientY);
    if (c < 0 || c === d.last) return;
    if (d.mode === "paint") {
      if (c !== start && c !== end) onPaint([c], d.value);
    } else if (grid.cells[c] !== 1 && c !== (d.mode === "start" ? end : start)) {
      onMoveEndpoint(d.mode, c);
    }
    d.last = c;
  };

  const onUp = () => {
    drag.current = null;
  };

  const cells = [];
  for (let i = 0; i < grid.cells.length; i++) {
    cells.push(
      <Cell
        key={i}
        color={cellColor(i, props)}
        kind={i === start ? "start" : i === end ? "end" : null}
        weight={grid.cells[i] === 2}
      />,
    );
  }

  return (
    <div
      ref={ref}
      onPointerDown={onDown}
      onPointerMove={onMove}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      className="grid w-full touch-none select-none gap-px overflow-hidden rounded-[4px] border border-border bg-border"
      style={{ gridTemplateColumns: `repeat(${grid.cols}, minmax(0, 1fr))` }}
      role="application"
      aria-label="Pathfinding grid. Drag to draw walls; drag S or E to move them."
    >
      {cells}
    </div>
  );
}
