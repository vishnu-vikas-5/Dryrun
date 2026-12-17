import { defineCode } from "../code";
import type { AlgoInfo } from "@/components/InfoPanel";

/**
 * Backtracking runs are recorded as a decision tree plus a list of steps.
 * Each tree node keeps the step at which it appeared / was pruned / was
 * finished, so drawing step t is a cheap comparison per node.
 */
export const NEVER = Number.MAX_SAFE_INTEGER;

export interface TreeNode {
  id: number;
  parent: number; // -1 for the root
  depth: number;
  label: string;
  appearAt: number;
  prunedAt: number;
  /** step at which we returned from this choice (un-choose) */
  closedAt: number;
  /** step at which this node produced an answer */
  solutionAt: number;
  children: number[];
}

export type Phase = "start" | "try" | "prune" | "choose" | "explore" | "unchoose" | "found" | "done";

export interface BTStep {
  line: number;
  note: string;
  phase: Phase;
  /** node being looked at */
  node: number;
  /** current choices from the root (values, or queen columns per row) */
  path: number[];
  /** answers found so far */
  found: number;
  /** N-Queens only: the cell being tried, and the queens that attack it */
  trial?: { row: number; col: number; attackers: [number, number][] };
}

export interface BTRun {
  nodes: TreeNode[];
  steps: BTStep[];
  /** answers in the order they were found, as value lists */
  answers: number[][];
}

export type BTId = "nqueens" | "subsets" | "permutations";

export interface BTAlgorithm {
  id: BTId;
  info: AlgoInfo;
  code: string;
  /** preset inputs to choose from */
  options: { label: string; value: number[] }[];
  run: (input: number[]) => BTRun;
}

class Recorder {
  nodes: TreeNode[] = [];
  steps: BTStep[] = [];
  answers: number[][] = [];
  path: number[] = [];

  node(parent: number, label: string): number {
    const id = this.nodes.length;
    this.nodes.push({
      id,
      parent,
      depth: parent < 0 ? 0 : this.nodes[parent].depth + 1,
      label,
      appearAt: this.steps.length,
      prunedAt: NEVER,
      closedAt: NEVER,
      solutionAt: NEVER,
      children: [],
    });
    if (parent >= 0) this.nodes[parent].children.push(id);
    return id;
  }

  push(phase: Phase, line: number, node: number, note: string, trial?: BTStep["trial"]) {
    this.steps.push({ phase, line, node, note, path: this.path.slice(), found: this.answers.length, trial });
  }

  result(): BTRun {
    return { nodes: this.nodes, steps: this.steps, answers: this.answers };
  }
}

const fmt = (xs: number[]) => `[${xs.join(", ")}]`;

/* ---------------- N-Queens ---------------- */

const nqCode = defineCode<"call" | "base" | "found" | "loop" | "check" | "prune" | "choose" | "explore" | "unchoose">(`
def solve_n_queens(n):
    queens = []          # queens[row] = column
    solutions = []

    def safe(row, col):
        for r, c in enumerate(queens):
            if c == col or abs(c - col) == row - r:
                return False
        return True

    def place(row):                     #@call
        if row == n:                    #@base
            solutions.append(queens[:]) #@found
            return
        for col in range(n):            #@loop
            if not safe(row, col):      #@check
                continue                #@prune
            queens.append(col)          #@choose
            place(row + 1)              #@explore
            queens.pop()                #@unchoose

    place(0)
    return solutions
`);

function runNQueens(input: number[]): BTRun {
  const n = input[0] ?? 4;
  const R = new Recorder();
  const L = nqCode.L;
  const root = R.node(-1, "∅");
  R.push("start", L.call, root, `Place ${n} queens so that no two attack each other. Start with row 0.`);

  const place = (row: number, self: number) => {
    if (row === n) {
      R.answers.push(R.path.slice());
      R.nodes[self].solutionAt = R.steps.length;
      R.push("found", L.found, self, `All ${n} rows have a queen: solution ${R.answers.length} found.`);
      return;
    }
    for (let col = 0; col < n; col++) {
      const child = R.node(self, `${col}`);
      const attackers: [number, number][] = [];
      R.path.forEach((c, r) => {
        if (c === col || Math.abs(c - col) === row - r) attackers.push([r, c]);
      });
      const trial = { row, col, attackers };
      R.push("try", L.check, child, `Try a queen at row ${row}, column ${col}.`, trial);
      if (attackers.length) {
        R.nodes[child].prunedAt = R.steps.length;
        const [ar, ac] = attackers[0];
        R.push("prune", L.prune, child, `Row ${row}, column ${col} is attacked by the queen at row ${ar}, column ${ac}. Prune this branch.`, trial);
        continue;
      }
      R.path.push(col);
      R.push("choose", L.choose, child, `Safe. Choose: put a queen at row ${row}, column ${col}.`);
      R.push("explore", L.explore, child, `Explore: move on to row ${row + 1}.`);
      place(row + 1, child);
      R.path.pop();
      R.nodes[child].closedAt = R.steps.length;
      R.push("unchoose", L.unchoose, child, `Back from row ${row + 1}. Un-choose: remove the queen at row ${row}, column ${col}.`);
    }
  };
  place(0, root);
  R.nodes[root].closedAt = R.steps.length;
  R.push("done", L.call, root, `Done. Found ${R.answers.length} solution${R.answers.length === 1 ? "" : "s"} for ${n} queens.`);
  return R.result();
}

/* ---------------- Subsets ---------------- */

const subCode = defineCode<"call" | "record" | "loop" | "check" | "prune" | "choose" | "explore" | "unchoose">(`
def subsets(nums):
    nums.sort()
    result = []
    path = []

    def backtrack(start):                     #@call
        result.append(path[:])                #@record
        for i in range(start, len(nums)):     #@loop
            if i > start and nums[i] == nums[i - 1]:  #@check
                continue                      #@prune
            path.append(nums[i])              #@choose
            backtrack(i + 1)                  #@explore
            path.pop()                        #@unchoose

    backtrack(0)
    return result
`);

function runSubsets(input: number[]): BTRun {
  const nums = input.slice().sort((a, b) => a - b);
  const R = new Recorder();
  const L = subCode.L;
  const root = R.node(-1, "∅");
  R.push("start", L.call, root, `List every subset of ${fmt(nums)}. Each node is one subset.`);

  const bt = (start: number, self: number) => {
    R.answers.push(R.path.slice());
    R.nodes[self].solutionAt = R.steps.length;
    R.push("found", L.record, self, `Record the subset ${fmt(R.path)}.`);
    for (let i = start; i < nums.length; i++) {
      const child = R.node(self, `+${nums[i]}`);
      if (i > start && nums[i] === nums[i - 1]) {
        R.push("try", L.check, child, `${nums[i]} is the same as the previous choice at this level.`);
        R.nodes[child].prunedAt = R.steps.length;
        R.push("prune", L.prune, child, `Skip it: it would only repeat subsets we already have.`);
        continue;
      }
      R.path.push(nums[i]);
      R.push("choose", L.choose, child, `Choose ${nums[i]}: the path is now ${fmt(R.path)}.`);
      R.push("explore", L.explore, child, `Explore subsets that start with ${fmt(R.path)}.`);
      bt(i + 1, child);
      R.path.pop();
      R.nodes[child].closedAt = R.steps.length;
      R.push("unchoose", L.unchoose, child, `Un-choose ${nums[i]}: back to ${fmt(R.path)}.`);
    }
  };
  bt(0, root);
  R.nodes[root].closedAt = R.steps.length;
  R.push("done", L.call, root, `Done. ${R.answers.length} subsets.`);
  return R.result();
}

/* ---------------- Permutations ---------------- */

const permCode = defineCode<"call" | "base" | "record" | "loop" | "used" | "check" | "prune" | "choose" | "explore" | "unchoose">(`
def permutations(nums):
    nums.sort()
    result, path = [], []
    used = [False] * len(nums)

    def backtrack():                          #@call
        if len(path) == len(nums):            #@base
            result.append(path[:])            #@record
            return
        for i in range(len(nums)):            #@loop
            if used[i]:                       #@used
                continue
            if i > 0 and nums[i] == nums[i - 1] and not used[i - 1]:  #@check
                continue                      #@prune
            used[i] = True
            path.append(nums[i])              #@choose
            backtrack()                       #@explore
            path.pop()                        #@unchoose
            used[i] = False

    backtrack()
    return result
`);

function runPermutations(input: number[]): BTRun {
  const nums = input.slice().sort((a, b) => a - b);
  const R = new Recorder();
  const L = permCode.L;
  const used = nums.map(() => false);
  const root = R.node(-1, "∅");
  R.push("start", L.call, root, `List every ordering of ${fmt(nums)}. Each level picks the next number.`);

  const bt = (self: number) => {
    if (R.path.length === nums.length) {
      R.answers.push(R.path.slice());
      R.nodes[self].solutionAt = R.steps.length;
      R.push("found", L.record, self, `Every number is used: record ${fmt(R.path)}.`);
      return;
    }
    for (let i = 0; i < nums.length; i++) {
      if (used[i]) continue;
      const child = R.node(self, `${nums[i]}`);
      if (i > 0 && nums[i] === nums[i - 1] && !used[i - 1]) {
        R.push("try", L.check, child, `This ${nums[i]} is a duplicate of an unused ${nums[i]} before it.`);
        R.nodes[child].prunedAt = R.steps.length;
        R.push("prune", L.prune, child, `Skip it: choosing it here would repeat the same orderings.`);
        continue;
      }
      used[i] = true;
      R.path.push(nums[i]);
      R.push("choose", L.choose, child, `Choose ${nums[i]}: the path is now ${fmt(R.path)}.`);
      R.push("explore", L.explore, child, `Explore orderings that start with ${fmt(R.path)}.`);
      bt(child);
      R.path.pop();
      used[i] = false;
      R.nodes[child].closedAt = R.steps.length;
      R.push("unchoose", L.unchoose, child, `Un-choose ${nums[i]}: back to ${fmt(R.path)}.`);
    }
  };
  bt(root);
  R.nodes[root].closedAt = R.steps.length;
  R.push("done", L.call, root, `Done. ${R.answers.length} orderings.`);
  return R.result();
}

export const BACKTRACKS: Record<BTId, BTAlgorithm> = {
  nqueens: {
    id: "nqueens",
    code: nqCode.code,
    options: [
      { label: "4 × 4", value: [4] },
      { label: "5 × 5", value: [5] },
    ],
    run: runNQueens,
    info: {
      name: "N-Queens",
      time: { best: "O(n!)", average: "O(n!)", worst: "O(n!)" },
      space: "O(n)",
      explain: [
        "Place one queen per row, trying each column from left to right.",
        "If a column is attacked by an earlier queen, prune that branch right away.",
        "When a row has no safe column, take back the last queen and try its next column.",
      ],
    },
  },
  subsets: {
    id: "subsets",
    code: subCode.code,
    options: [
      { label: "[1, 2, 3]", value: [1, 2, 3] },
      { label: "[1, 2, 2, 3]", value: [1, 2, 2, 3] },
      { label: "[1, 2, 3, 4]", value: [1, 2, 3, 4] },
    ],
    run: runSubsets,
    info: {
      name: "Subsets",
      time: { best: "O(n · 2ⁿ)", average: "O(n · 2ⁿ)", worst: "O(n · 2ⁿ)" },
      space: "O(n)",
      explain: [
        "Every node of the tree is a subset, so record it as soon as you arrive.",
        "From there, choose each later number in turn, explore, then un-choose it.",
        "With duplicates, skip a number equal to the one just tried at the same level.",
      ],
    },
  },
  permutations: {
    id: "permutations",
    code: permCode.code,
    options: [
      { label: "[1, 2, 3]", value: [1, 2, 3] },
      { label: "[1, 1, 2]", value: [1, 1, 2] },
      { label: "[1, 2, 3, 4]", value: [1, 2, 3, 4] },
    ],
    run: runPermutations,
    info: {
      name: "Permutations",
      time: { best: "O(n · n!)", average: "O(n · n!)", worst: "O(n · n!)" },
      space: "O(n)",
      explain: [
        "Build an ordering one position at a time from the numbers not used yet.",
        "A full-length path is one answer; then step back and try the next number.",
        "With duplicates, use a repeated number only after its twin is used, to skip repeats.",
      ],
    },
  },
};

export const BT_ORDER: BTId[] = ["nqueens", "subsets", "permutations"];

/**
 * x positions (in leaf units) for a tidy top-down layout of the whole tree.
 * Pruned leaves are drawn as small stubs, so they take less room.
 */
export const PRUNED_WIDTH = 0.5;

export function layoutTree(nodes: TreeNode[]): { x: number[]; width: number; depth: number } {
  const x = new Array<number>(nodes.length).fill(0);
  let next = 0;
  let depth = 0;
  const visit = (id: number) => {
    const n = nodes[id];
    depth = Math.max(depth, n.depth);
    if (n.children.length === 0) {
      const w = n.prunedAt !== NEVER ? PRUNED_WIDTH : 1;
      x[id] = next + w / 2;
      next += w;
      return;
    }
    n.children.forEach(visit);
    x[id] = (x[n.children[0]] + x[n.children[n.children.length - 1]]) / 2;
  };
  if (nodes.length) visit(0);
  return { x, width: Math.max(1, next), depth };
}
