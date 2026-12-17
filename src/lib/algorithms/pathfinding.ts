import { defineCode } from "../code";
import type { AlgoInfo } from "@/components/InfoPanel";

export type PathId = "bfs" | "dfs" | "dijkstra" | "astar";

export interface Grid {
  rows: number;
  cols: number;
  /** 0 = open, 1 = wall, otherwise the cost of entering the cell (weight). */
  cells: Uint8Array;
}

export const WEIGHT_COST = 5;

export interface PathStep {
  line: number;
  note: string;
  /** cell being expanded */
  current?: number;
}

/**
 * Per-cell timelines let the grid render any step in O(cells) without storing
 * a full snapshot per step: a cell is "frontier" when frontierAt <= k < visitAt,
 * "visited" when visitAt <= k, and on the path when pathAt <= k.
 */
export interface PathResult {
  steps: PathStep[];
  frontierAt: Int32Array;
  visitAt: Int32Array;
  pathAt: Int32Array;
  found: boolean;
  pathLength: number;
  cost: number;
  visitedCount: number;
}

const NEVER = 0x7fffffff;

export function makeGrid(rows: number, cols: number): Grid {
  return { rows, cols, cells: new Uint8Array(rows * cols) };
}

function neighbors(g: Grid, c: number): number[] {
  const r = Math.floor(c / g.cols),
    col = c % g.cols;
  const out: number[] = [];
  // up, right, down, left
  if (r > 0) out.push(c - g.cols);
  if (col < g.cols - 1) out.push(c + 1);
  if (r < g.rows - 1) out.push(c + g.cols);
  if (col > 0) out.push(c - 1);
  return out.filter((n) => g.cells[n] !== 1);
}

function cost(g: Grid, c: number) {
  return g.cells[c] === 0 ? 1 : g.cells[c] === 1 ? Infinity : WEIGHT_COST;
}

/** Small binary heap with FIFO tie-breaking (stable, so ties look tidy). */
class MinHeap {
  private a: [number, number, number][] = []; // [priority, seq, value]
  private seq = 0;
  get size() {
    return this.a.length;
  }
  push(p: number, v: number) {
    this.a.push([p, this.seq++, v]);
    let i = this.a.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (this.less(i, parent)) {
        [this.a[i], this.a[parent]] = [this.a[parent], this.a[i]];
        i = parent;
      } else break;
    }
  }
  pop(): [number, number] {
    const top = this.a[0];
    const last = this.a.pop()!;
    if (this.a.length) {
      this.a[0] = last;
      let i = 0;
      for (;;) {
        const l = 2 * i + 1,
          r = l + 1;
        let m = i;
        if (l < this.a.length && this.less(l, m)) m = l;
        if (r < this.a.length && this.less(r, m)) m = r;
        if (m === i) break;
        [this.a[i], this.a[m]] = [this.a[m], this.a[i]];
        i = m;
      }
    }
    return [top[0], top[2]];
  }
  private less(i: number, j: number) {
    return this.a[i][0] < this.a[j][0] || (this.a[i][0] === this.a[j][0] && this.a[i][1] < this.a[j][1]);
  }
}

// ------------------------------------------------------------------ code
const bfsSrc = defineCode<"init" | "pop" | "goal" | "nbr" | "push" | "fail">(`
def bfs(grid, start, goal):
    queue = deque([start])                  #@init
    came_from = {start: None}
    while queue:
        cell = queue.popleft()              #@pop
        if cell == goal:                    #@goal
            return build_path(came_from, goal)
        for nxt in neighbors(grid, cell):   #@nbr
            if nxt not in came_from:
                came_from[nxt] = cell       #@push
                queue.append(nxt)
    return None                             #@fail
`);

const dfsSrc = defineCode<"init" | "pop" | "goal" | "nbr" | "push" | "fail">(`
def dfs(grid, start, goal):
    stack = [start]                         #@init
    visited = set()
    came_from = {start: None}
    while stack:
        cell = stack.pop()                  #@pop
        if cell in visited:
            continue
        visited.add(cell)
        if cell == goal:                    #@goal
            return build_path(came_from, goal)
        for nxt in neighbors(grid, cell):   #@nbr
            if nxt not in visited:
                came_from[nxt] = cell       #@push
                stack.append(nxt)
    return None                             #@fail
`);

const dijkstraSrc = defineCode<"init" | "pop" | "stale" | "goal" | "nbr" | "push" | "fail">(`
def dijkstra(grid, start, goal):
    dist = {start: 0}                       #@init
    heap = [(0, start)]
    came_from = {start: None}
    while heap:
        d, cell = heappop(heap)             #@pop
        if d > dist[cell]:                  #@stale
            continue
        if cell == goal:                    #@goal
            return build_path(came_from, goal)
        for nxt in neighbors(grid, cell):   #@nbr
            nd = d + cost(grid, nxt)
            if nd < dist.get(nxt, inf):
                dist[nxt] = nd
                came_from[nxt] = cell
                heappush(heap, (nd, nxt))   #@push
    return None                             #@fail
`);

const astarSrc = defineCode<"init" | "pop" | "stale" | "goal" | "nbr" | "push" | "fail">(`
def a_star(grid, start, goal):
    g = {start: 0}                          #@init
    heap = [(h(start, goal), start)]
    came_from = {start: None}
    while heap:
        f, cell = heappop(heap)             #@pop
        if f > g[cell] + h(cell, goal):     #@stale
            continue
        if cell == goal:                    #@goal
            return build_path(came_from, goal)
        for nxt in neighbors(grid, cell):   #@nbr
            ng = g[cell] + cost(grid, nxt)
            if ng < g.get(nxt, inf):
                g[nxt] = ng
                came_from[nxt] = cell
                heappush(heap, (ng + h(nxt, goal), nxt))  #@push
    return None                             #@fail

def h(a, b):  # Manhattan distance
    return abs(a.row - b.row) + abs(a.col - b.col)
`);

// ------------------------------------------------------------------ runner
function emptyResult(n: number) {
  const fill = () => new Int32Array(n).fill(NEVER);
  return { frontierAt: fill(), visitAt: fill(), pathAt: fill() };
}

type Lines = { init: number; pop: number; goal: number; nbr: number; push: number; fail: number; stale?: number };

function finish(
  g: Grid,
  steps: PathStep[],
  arrays: ReturnType<typeof emptyResult>,
  cameFrom: Int32Array,
  start: number,
  end: number,
  found: boolean,
  L: Lines,
  visitedCount: number,
): PathResult {
  const label = (c: number) => `(${Math.floor(c / g.cols)}, ${c % g.cols})`;
  if (!found) {
    steps.push({ line: L.fail, note: "The goal can't be reached: every reachable cell was explored." });
    return { steps, ...arrays, found, pathLength: 0, cost: 0, visitedCount };
  }
  const path: number[] = [];
  for (let c = end; c !== -1; c = cameFrom[c]) path.push(c);
  path.reverse();
  let total = 0;
  for (let i = 1; i < path.length; i++) total += cost(g, path[i]);
  for (const c of path) {
    arrays.pathAt[c] = steps.length;
    steps.push({ line: L.goal, note: `Trace the path back: ${label(c)}.`, current: c });
  }
  steps.push({
    line: L.goal,
    note: `Found a path of ${path.length - 1} moves (cost ${total}) after exploring ${visitedCount} cells.`,
  });
  void start;
  return { steps, ...arrays, found, pathLength: path.length - 1, cost: total, visitedCount };
}

export function runPathfinding(id: PathId, g: Grid, start: number, end: number): PathResult {
  const n = g.rows * g.cols;
  const arrays = emptyResult(n);
  const steps: PathStep[] = [];
  const cameFrom = new Int32Array(n).fill(-1);
  const label = (c: number) => `(${Math.floor(c / g.cols)}, ${c % g.cols})`;
  let visitedCount = 0;

  if (id === "bfs" || id === "dfs") {
    const L = id === "bfs" ? bfsSrc.L : dfsSrc.L;
    const seen = new Uint8Array(n); // came_from membership (bfs) / visited (dfs)
    const list: number[] = [start];
    arrays.frontierAt[start] = 0;
    if (id === "bfs") seen[start] = 1;
    steps.push({ line: L.init, note: id === "bfs" ? "Put the start in the queue." : "Push the start on the stack.", current: start });
    let head = 0;
    while (id === "bfs" ? head < list.length : list.length > 0) {
      const cell = id === "bfs" ? list[head++] : list.pop()!;
      if (id === "dfs") {
        if (seen[cell]) continue;
        seen[cell] = 1;
      }
      arrays.visitAt[cell] = steps.length;
      visitedCount++;
      steps.push({ line: L.pop, note: `${id === "bfs" ? "Dequeue" : "Pop"} ${label(cell)} and explore it.`, current: cell });
      if (cell === end) return finish(g, steps, arrays, cameFrom, start, end, true, L, visitedCount);
      const added: number[] = [];
      for (const nx of neighbors(g, cell)) {
        if (id === "bfs" ? !seen[nx] : !seen[nx]) {
          if (id === "bfs") seen[nx] = 1;
          cameFrom[nx] = cell;
          list.push(nx);
          if (arrays.frontierAt[nx] === NEVER) arrays.frontierAt[nx] = steps.length;
          added.push(nx);
        }
      }
      steps.push({
        line: added.length ? L.push : L.nbr,
        note: added.length ? `Add ${added.length} new neighbour${added.length > 1 ? "s" : ""} to the ${id === "bfs" ? "queue" : "stack"}.` : "No new neighbours here.",
        current: cell,
      });
    }
    return finish(g, steps, arrays, cameFrom, start, end, false, L, visitedCount);
  }

  // Dijkstra / A*
  const L = id === "dijkstra" ? dijkstraSrc.L : astarSrc.L;
  const er = Math.floor(end / g.cols),
    ec = end % g.cols;
  const h = (c: number) => (id === "astar" ? Math.abs(Math.floor(c / g.cols) - er) + Math.abs((c % g.cols) - ec) : 0);
  const dist = new Float64Array(n).fill(Infinity);
  const done = new Uint8Array(n);
  dist[start] = 0;
  const heap = new MinHeap();
  heap.push(h(start), start);
  arrays.frontierAt[start] = 0;
  steps.push({ line: L.init, note: "Start with distance 0 at the start cell.", current: start });
  while (heap.size) {
    const [p, cell] = heap.pop();
    if (done[cell] || p > dist[cell] + h(cell)) continue; // stale entry
    done[cell] = 1;
    arrays.visitAt[cell] = steps.length;
    visitedCount++;
    steps.push({
      line: L.pop,
      note:
        id === "astar"
          ? `Pop ${label(cell)}: g = ${dist[cell]}, f = g + h = ${dist[cell] + h(cell)}.`
          : `Pop the closest cell ${label(cell)} at distance ${dist[cell]}.`,
      current: cell,
    });
    if (cell === end) return finish(g, steps, arrays, cameFrom, start, end, true, L, visitedCount);
    let improved = 0;
    for (const nx of neighbors(g, cell)) {
      const nd = dist[cell] + cost(g, nx);
      if (nd < dist[nx]) {
        dist[nx] = nd;
        cameFrom[nx] = cell;
        heap.push(nd + h(nx), nx);
        if (arrays.frontierAt[nx] === NEVER) arrays.frontierAt[nx] = steps.length;
        improved++;
      }
    }
    steps.push({
      line: improved ? L.push : L.nbr,
      note: improved ? `Relax ${improved} neighbour${improved > 1 ? "s" : ""} with shorter distances.` : "No neighbour got closer.",
      current: cell,
    });
  }
  return finish(g, steps, arrays, cameFrom, start, end, false, L, visitedCount);
}

export const PATHS: Record<PathId, { id: PathId; code: string; info: AlgoInfo; weighted: boolean }> = {
  bfs: {
    id: "bfs",
    code: bfsSrc.code,
    weighted: false,
    info: {
      name: "Breadth-first search",
      time: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" },
      space: "O(V)",
      explain: [
        "Explore cells in rings: everything 1 step away, then 2 steps, and so on.",
        "A queue (first in, first out) keeps that order.",
        "Finds the shortest path when every move costs the same. Ignores weights.",
      ],
    },
  },
  dfs: {
    id: "dfs",
    code: dfsSrc.code,
    weighted: false,
    info: {
      name: "Depth-first search",
      time: { best: "O(V + E)", average: "O(V + E)", worst: "O(V + E)" },
      space: "O(V)",
      explain: [
        "Go as deep as possible along one route before backing up.",
        "A stack (last in, first out) drives the search.",
        "Finds a path, but usually not the shortest one.",
      ],
    },
  },
  dijkstra: {
    id: "dijkstra",
    code: dijkstraSrc.code,
    weighted: true,
    info: {
      name: "Dijkstra's algorithm",
      time: { best: "O(E log V)", average: "O(E log V)", worst: "O(E log V)" },
      space: "O(V)",
      explain: [
        "Always expand the unexplored cell with the smallest known distance.",
        "A priority queue (min-heap) picks that cell quickly.",
        "Finds the cheapest path when costs are non-negative, so weights matter.",
      ],
    },
  },
  astar: {
    id: "astar",
    code: astarSrc.code,
    weighted: true,
    info: {
      name: "A* search",
      time: { best: "O(E)", average: "O(E log V)", worst: "O(E log V)" },
      space: "O(V)",
      explain: [
        "Like Dijkstra, but ranks cells by distance so far plus a guess to the goal.",
        "The guess here is Manhattan distance, which never overestimates on a grid.",
        "Still finds the cheapest path while exploring far fewer cells.",
      ],
    },
  },
};

export const PATH_ORDER: PathId[] = ["bfs", "dfs", "dijkstra", "astar"];
export { NEVER };

/**
 * Maze by randomized depth-first carving. Cells on even rows/cols become
 * walls except the passages carved between odd-coordinate rooms.
 */
export function generateMaze(rows: number, cols: number, rnd: () => number = Math.random): Grid {
  const g = makeGrid(rows, cols);
  g.cells.fill(1);
  const idx = (r: number, c: number) => r * cols + c;
  const startR = 1,
    startC = 1;
  const stack: [number, number][] = [[startR, startC]];
  g.cells[idx(startR, startC)] = 0;
  while (stack.length) {
    const [r, c] = stack[stack.length - 1];
    const options: [number, number][] = [];
    for (const [dr, dc] of [
      [-2, 0],
      [0, 2],
      [2, 0],
      [0, -2],
    ]) {
      const nr = r + dr,
        nc = c + dc;
      if (nr > 0 && nr < rows - 1 && nc > 0 && nc < cols - 1 && g.cells[idx(nr, nc)] === 1) options.push([nr, nc]);
    }
    if (!options.length) {
      stack.pop();
      continue;
    }
    const [nr, nc] = options[Math.floor(rnd() * options.length)];
    g.cells[idx((r + nr) / 2, (c + nc) / 2)] = 0;
    g.cells[idx(nr, nc)] = 0;
    stack.push([nr, nc]);
  }
  // Knock out a few extra walls so there is more than one route.
  const extra = Math.floor((rows * cols) / 40);
  for (let k = 0; k < extra; k++) {
    const r = 1 + Math.floor(rnd() * (rows - 2));
    const c = 1 + Math.floor(rnd() * (cols - 2));
    if ((r % 2 === 1) !== (c % 2 === 1)) g.cells[idx(r, c)] = 0;
  }
  return g;
}

/** Nearest open odd cell (mazes only have rooms on odd coordinates). */
export function nearestOpen(g: Grid, cell: number): number {
  if (g.cells[cell] !== 1) return cell;
  const r0 = Math.floor(cell / g.cols),
    c0 = cell % g.cols;
  let best = cell,
    bd = Infinity;
  for (let i = 0; i < g.cells.length; i++) {
    if (g.cells[i] === 1) continue;
    const d = Math.abs(Math.floor(i / g.cols) - r0) + Math.abs((i % g.cols) - c0);
    if (d < bd) {
      bd = d;
      best = i;
    }
  }
  return best;
}
