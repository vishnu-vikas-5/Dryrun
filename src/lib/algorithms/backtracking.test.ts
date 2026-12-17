import { describe, expect, it } from "vitest";
import { BACKTRACKS, NEVER, layoutTree } from "./backtracking";

describe("backtracking recorders", () => {
  it("finds the known N-Queens solutions and prunes attacked squares", () => {
    const r4 = BACKTRACKS.nqueens.run([4]);
    expect(r4.answers).toEqual([
      [1, 3, 0, 2],
      [2, 0, 3, 1],
    ]);
    expect(r4.nodes.some((n) => n.prunedAt !== NEVER)).toBe(true);
    expect(BACKTRACKS.nqueens.run([5]).answers).toHaveLength(10);
  });

  it("lists every subset, skipping duplicate branches", () => {
    expect(BACKTRACKS.subsets.run([1, 2, 3]).answers).toHaveLength(8);
    const dup = BACKTRACKS.subsets.run([1, 2, 2, 3]);
    expect(dup.answers).toHaveLength(12);
    expect(new Set(dup.answers.map((a) => a.join(","))).size).toBe(12);
  });

  it("lists every permutation once", () => {
    expect(BACKTRACKS.permutations.run([1, 2, 3]).answers).toHaveLength(6);
    const dup = BACKTRACKS.permutations.run([1, 1, 2]);
    expect(dup.answers).toEqual([
      [1, 1, 2],
      [1, 2, 1],
      [2, 1, 1],
    ]);
  });

  it("records choose, explore and un-choose in order, and closes every chosen node", () => {
    const r = BACKTRACKS.subsets.run([1, 2]);
    const phases = r.steps.map((s) => s.phase);
    expect(phases.slice(0, 4)).toEqual(["start", "found", "choose", "explore"]);
    for (const n of r.nodes) {
      if (n.prunedAt === NEVER) expect(n.closedAt).toBeLessThan(NEVER);
    }
    const lay = layoutTree(r.nodes);
    expect(lay.width).toBe(2);
    expect(lay.x[0]).toBe(1);
  });

  it("keeps trees small enough to draw", () => {
    for (const a of Object.values(BACKTRACKS)) {
      for (const o of a.options) {
        const r = a.run(o.value);
        expect(r.nodes.length).toBeLessThan(400);
        expect(r.steps.length).toBeLessThan(1500);
      }
    }
  });
});
