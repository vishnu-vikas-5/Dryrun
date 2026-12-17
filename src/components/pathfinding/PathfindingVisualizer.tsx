"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  PATHS,
  PATH_ORDER,
  generateMaze,
  makeGrid,
  nearestOpen,
  runPathfinding,
  type Grid,
  type PathId,
} from "@/lib/algorithms/pathfinding";
import { useStepPlayer } from "@/components/player/useStepPlayer";
import PlayerControls from "@/components/player/PlayerControls";
import CodePanel from "@/components/CodePanel";
import InfoPanel from "@/components/InfoPanel";
import Legend from "@/components/Legend";
import GridView, { type Tool } from "./GridView";

function sizeFor(width: number) {
  if (width >= 820) return { rows: 21, cols: 41 };
  if (width >= 560) return { rows: 21, cols: 31 };
  return { rows: 21, cols: 17 };
}

function defaults(rows: number, cols: number) {
  const r = Math.floor(rows / 2) | 1;
  return { start: r * cols + 3, end: r * cols + (cols - 4) };
}

export default function PathfindingVisualizer() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = (params.get("algo") as PathId) ?? "bfs";
  const [algo, setAlgo] = useState<PathId>(PATHS[initial] ? initial : "bfs");
  const [tool, setTool] = useState<Tool>("wall");
  const [grid, setGrid] = useState<Grid>(() => makeGrid(21, 41));
  const [ends, setEnds] = useState(() => defaults(21, 41));
  const boxRef = useRef<HTMLDivElement>(null);

  // Pick a grid size that fits the screen (no horizontal scrolling on phones).
  useEffect(() => {
    const w = boxRef.current?.clientWidth ?? window.innerWidth;
    const { rows, cols } = sizeFor(w);
    if (cols !== 41) {
      setGrid(makeGrid(rows, cols));
      setEnds(defaults(rows, cols));
    }
  }, []);

  const result = useMemo(() => runPathfinding(algo, grid, ends.start, ends.end), [algo, grid, ends]);
  const player = useStepPlayer(result.steps.length, { initialSpeed: 32 });
  const step = Math.min(player.index, result.steps.length - 1);

  // When the search changes: if it had already finished, show the new result
  // instantly (live editing); otherwise start over.
  const wasAtEnd = useRef(false);
  wasAtEnd.current = player.atEnd && player.total > 1;
  const { setIndex, reset } = player;
  useEffect(() => {
    if (wasAtEnd.current) setIndex(result.steps.length - 1);
    else reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result]);

  const onPaint = useCallback((cells: number[], value: number) => {
    setGrid((g) => {
      let changed = false;
      const next = new Uint8Array(g.cells);
      for (const c of cells) {
        if (next[c] !== value) {
          next[c] = value;
          changed = true;
        }
      }
      return changed ? { ...g, cells: next } : g;
    });
  }, []);

  const onMoveEndpoint = useCallback((which: "start" | "end", cell: number) => {
    setEnds((e) => ({ ...e, [which]: cell }));
  }, []);

  function newMaze() {
    const g = generateMaze(grid.rows, grid.cols);
    const s = nearestOpen(g, ends.start);
    const e = nearestOpen(g, ends.end);
    wasAtEnd.current = false;
    setGrid(g);
    setEnds({ start: s, end: e });
    player.reset();
  }

  function clear(what: "walls" | "all") {
    if (what === "all") {
      setGrid(makeGrid(grid.rows, grid.cols));
      setEnds(defaults(grid.rows, grid.cols));
    } else {
      setGrid({ ...grid, cells: new Uint8Array(grid.cells.length) });
    }
  }

  function chooseAlgo(id: PathId) {
    setAlgo(id);
    router.replace(`/algorithms/pathfinding?algo=${id}`, { scroll: false });
  }

  const meta = PATHS[algo];
  const done = player.atEnd;

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_28rem]">
      <section className="flex min-w-0 flex-col gap-3">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1 text-sm [scrollbar-width:none]">
          {PATH_ORDER.map((id) => (
            <button
              key={id}
              onClick={() => chooseAlgo(id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 ${algo === id ? "bg-surface font-medium text-fg shadow-sm" : "text-muted hover:text-fg"}`}
            >
              {id === "astar" ? "A*" : id === "dijkstra" ? "Dijkstra" : id.toUpperCase()}
            </button>
          ))}
        </div>

        <div ref={boxRef} className="card flex flex-col gap-3 p-3 sm:p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <div className="flex rounded-lg border border-border p-0.5" role="radiogroup" aria-label="Drawing tool">
              {(["wall", "weight", "erase"] as Tool[]).map((t) => (
                <button
                  key={t}
                  role="radio"
                  aria-checked={tool === t}
                  onClick={() => setTool(t)}
                  className={`rounded-md px-2.5 py-1 capitalize ${tool === t ? "bg-accent-soft text-accent" : "text-muted hover:text-fg"}`}
                >
                  {t}
                </button>
              ))}
            </div>
            <button onClick={newMaze} className="rounded-lg border border-border px-3 py-1.5 hover:bg-surface-2">
              Generate maze
            </button>
            <button onClick={() => clear("walls")} className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-surface-2 hover:text-fg">
              Clear walls
            </button>
            <button onClick={() => clear("all")} className="rounded-lg px-2.5 py-1.5 text-muted hover:bg-surface-2 hover:text-fg">
              Reset
            </button>
          </div>

          <GridView
            grid={grid}
            start={ends.start}
            end={ends.end}
            result={result}
            step={step}
            tool={tool}
            onPaint={onPaint}
            onMoveEndpoint={onMoveEndpoint}
          />

          <PlayerControls player={player} caption={result.steps[step]?.note} />

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-border pt-3">
            <Legend
              items={[
                ["Frontier", "var(--v-frontier)"],
                ["Explored", "var(--v-visited)"],
                ["Current", "var(--v-active)"],
                ["Path", "var(--v-path)"],
                ["Wall", "var(--v-wall)"],
                [`Weight (cost 5)`, "var(--v-weight)"],
              ]}
            />
            <p className="text-xs text-muted sm:ml-auto">
              {done
                ? result.found
                  ? `Path: ${result.pathLength} moves, cost ${result.cost}, ${result.visitedCount} cells explored`
                  : `No path, ${result.visitedCount} cells explored`
                : "Draw walls, drag S and E, then press play."}
              {!meta.weighted && grid.cells.some((c) => c === 2) ? " · This algorithm ignores weights." : ""}
            </p>
          </div>
        </div>
      </section>
      <aside className="flex min-w-0 flex-col gap-4">
        <CodePanel code={meta.code} line={result.steps[step]?.line ?? 0} />
        <InfoPanel info={meta.info} />
      </aside>
    </div>
  );
}
