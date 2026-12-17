import { describe, expect, it } from "vitest";
import type { Value } from "@/lib/tracer/types";
import { detectKind, findPointers, scopeVars } from "./shapes";

const int = (v: number): Value => ({ t: "int", v });
const list = (items: Value[], id = 0): Value => ({ t: "list", id, items, len: items.length });
const str = (v: string): Value => ({ t: "str", v, len: v.length });

describe("shape detection", () => {
  it("draws numeric lists as arrays and 2D lists as grids", () => {
    expect(detectKind("nums", list([int(1), int(2)]))).toBe("array");
    expect(detectKind("board", list([list([str(".")], 1), list([str("Q")], 2)]))).toBe("grid");
  });

  it("uses names for stacks and queues", () => {
    expect(detectKind("stack", list([int(1)]))).toBe("stack");
    expect(detectKind("queue", list([int(1)]))).toBe("queue");
    expect(detectKind("q", { t: "deque", id: 0, items: [int(1)], len: 1 })).toBe("queue");
  });

  it("recognises adjacency lists, trees and linked lists", () => {
    const graph: Value = { t: "dict", id: 0, len: 2, entries: [[str("A"), list([str("B")], 1)], [str("B"), list([], 2)]] };
    expect(detectKind("graph", graph)).toBe("graph");
    expect(detectKind("adj", list([list([int(1)], 1), list([int(0)], 2)]))).toBe("graph");
    const tree: Value = { t: "obj", id: 0, pid: 1, cls: "Node", attrs: { val: int(1), left: { t: "none" }, right: { t: "none" } } };
    expect(detectKind("root", tree)).toBe("tree");
    const ll: Value = { t: "obj", id: 0, pid: 1, cls: "ListNode", attrs: { val: int(1), next: { t: "none" } } };
    expect(detectKind("head", ll)).toBe("linked");
  });

  it("only treats in-range integers with pointer names as pointers", () => {
    const scope = { lo: int(0), hi: int(4), mid: int(9), count: int(1) };
    expect(findPointers(scope, 5)).toEqual([
      { name: "lo", index: 0 },
      { name: "hi", index: 4 },
    ]);
  });
});

describe("scopeVars", () => {
  it("draws a list once when a global and a parameter alias it", () => {
    const nums: Value = { t: "list", id: 0, pid: 77, items: [int(1), int(2)], len: 2 };
    const vars = scopeVars({ nums, lo: int(0) }, { nums: { ...nums }, target: int(2) });
    expect(vars.filter((v) => v.auto).map((v) => v.key)).toEqual(["local:nums"]);
  });

  it("hides a subtree cursor when the whole tree is drawn", () => {
    const leaf: Value = { t: "obj", id: 1, pid: 2, cls: "Node", attrs: { val: int(1), left: { t: "none" }, right: { t: "none" } } };
    const root: Value = { t: "obj", id: 0, pid: 1, cls: "Node", attrs: { val: int(2), left: leaf, right: { t: "none" } } };
    const vars = scopeVars({ node: { ...leaf, id: 0 } }, { root });
    expect(vars.filter((v) => v.auto).map((v) => v.key)).toEqual(["global:root"]);
  });
});
