import { describe, expect, it } from "vitest";
import { generateMaze, makeGrid, runPathfinding, WEIGHT_COST, PATH_ORDER } from "./pathfinding";

describe("pathfinding", () => {
  it("BFS, Dijkstra and A* find the shortest path on an open grid", () => {
    const g = makeGrid(5, 7);
    for (const id of ["bfs", "dijkstra", "astar"] as const) {
      const r = runPathfinding(id, g, 0, 5 * 7 - 1);
      expect(r.found).toBe(true);
      expect(r.pathLength).toBe(4 + 6);
    }
  });

  it("Dijkstra and A* route around weights; BFS does not", () => {
    const g = makeGrid(3, 5);
    // a weighted cell directly between start (row 1, col 0) and end (row 1, col 4)
    for (const c of [1 * 5 + 2]) g.cells[c] = 2;
    const s = 5,
      e = 9;
    expect(runPathfinding("dijkstra", g, s, e).cost).toBe(6);
    expect(runPathfinding("astar", g, s, e).cost).toBe(6);
    expect(runPathfinding("bfs", g, s, e).cost).toBeLessThanOrEqual(4 + WEIGHT_COST);
  });

  it("reports when the goal is walled off", () => {
    const g = makeGrid(3, 3);
    g.cells[1] = g.cells[3] = g.cells[4] = 1;
    for (const id of PATH_ORDER) expect(runPathfinding(id, g, 0, 8).found).toBe(false);
  });

  it("generates a maze where every room is reachable", () => {
    const g = generateMaze(21, 31);
    const r = runPathfinding("bfs", g, 1 * 31 + 1, 19 * 31 + 29);
    expect(r.found).toBe(true);
  });
});
