import type { Value } from "@/lib/tracer/types";

/**
 * Decides how to draw a variable from the shape of its value (and its name).
 * Everything here is pure so it can be unit-tested.
 */
export type VizKind = "array" | "grid" | "graph" | "tree" | "linked" | "stack" | "queue" | "table" | "scalar";

export type Scalar = number | string | boolean | null;

export const POINTER_NAMES = ["i", "j", "k", "left", "right", "lo", "hi", "mid", "low", "high", "start", "end", "slow", "fast"];
const VISITED_NAMES = /^(visited|seen|explored|closed|done|vis)$/i;
const CURRENT_NAMES = /^(node|u|v|cur|curr|current|vertex|cell|n)$/i;

export function isScalarValue(v: Value): boolean {
  return ["none", "bool", "int", "float", "str"].includes(v.t);
}

export function scalar(v: Value): Scalar {
  switch (v.t) {
    case "none":
      return null;
    case "bool":
      return v.v;
    case "int":
    case "float":
      return v.v ?? Number.NaN;
    case "str":
      return v.v;
    default:
      return null;
  }
}

export function isNumber(v: Value): boolean {
  return (v.t === "int" || v.t === "float") && v.v !== null;
}

export function items(v: Value): Value[] | null {
  return v.t === "list" || v.t === "tuple" || v.t === "deque" || v.t === "set" ? v.items : null;
}

/** Map of container/object ids to their values, so {t:"ref"} can be followed. */
export function indexRefs(v: Value, out = new Map<number, Value>()): Map<number, Value> {
  if (v.t === "list" || v.t === "tuple" || v.t === "deque" || v.t === "set") {
    out.set(v.id, v);
    v.items.forEach((x) => indexRefs(x, out));
  } else if (v.t === "dict") {
    out.set(v.id, v);
    v.entries.forEach(([k, x]) => (indexRefs(k, out), indexRefs(x, out)));
  } else if (v.t === "obj") {
    out.set(v.id, v);
    Object.values(v.attrs).forEach((x) => indexRefs(x, out));
  }
  return out;
}

export function deref(v: Value | undefined, refs: Map<number, Value>): Value | undefined {
  if (v && v.t === "ref") return refs.get(v.id);
  return v;
}

function attr(o: Value, names: string[]): Value | undefined {
  if (o.t !== "obj") return undefined;
  for (const n of names) if (n in o.attrs) return o.attrs[n];
  return undefined;
}

export const VAL_ATTRS = ["val", "value", "data", "key"];

export function isTreeNode(v: Value): boolean {
  return v.t === "obj" && attr(v, VAL_ATTRS) !== undefined && ("left" in v.attrs || "right" in v.attrs);
}

export function isListNode(v: Value): boolean {
  return v.t === "obj" && attr(v, VAL_ATTRS) !== undefined && "next" in v.attrs;
}

/** A row of a grid: list/tuple of scalars. */
function isScalarRow(v: Value): boolean {
  const it = items(v);
  return !!it && v.t !== "set" && it.every(isScalarValue);
}

export function detectKind(name: string, v: Value): VizKind {
  if (isScalarValue(v)) return "scalar";
  const lname = name.toLowerCase();

  if (v.t === "obj") {
    if (isTreeNode(v)) return "tree";
    if (isListNode(v)) return "linked";
    return "table";
  }

  if (v.t === "deque" || /(^|_)(queue|deque)$|^d?q$/.test(lname)) {
    if (v.t === "list" || v.t === "deque") return "queue";
  }
  if (/(^|_)stack$|^stk$|^st$/.test(lname) && v.t === "list") return "stack";

  if (v.t === "dict") {
    // adjacency list: keys -> collection of neighbours (or {neighbour: weight})
    if (
      v.entries.length > 0 &&
      v.entries.every(([k, x]) => isScalarValue(k) && ((items(x) && items(x)!.every(isScalarValue)) || (x.t === "dict" && x.entries.every(([a, b]) => isScalarValue(a) && isNumber(b)))))
    )
      return "graph";
    return "table";
  }

  const it = items(v);
  if (it) {
    if (it.length === 0) return v.t === "set" ? "table" : "array";
    if (v.t !== "set" && it.every(isScalarValue)) return "array";
    // 2D list
    if (v.t !== "set" && it.every(isScalarRow) && it.length > 0) {
      const looksAdj = /adj|graph|^g$|edges|neighbors|neighbours/.test(lname) && it.every((row) => items(row)!.every((x) => x.t === "int" && x.v !== null && x.v >= 0 && x.v < it.length));
      if (looksAdj) return "graph";
      return "grid";
    }
  }
  return "table";
}

/** Should a variable be shown automatically (before the user pins/unpins)? */
export function autoPin(kind: VizKind): boolean {
  return kind !== "scalar" && kind !== "table";
}

export interface Pointer {
  name: string;
  index: number;
}

/** Integer variables with pointer-like names that are valid indices into a list of `len`. */
export function findPointers(scope: Record<string, Value>, len: number): Pointer[] {
  const out: Pointer[] = [];
  for (const n of POINTER_NAMES) {
    const v = scope[n];
    if (v && v.t === "int" && v.v !== null && v.v >= 0 && v.v < len) out.push({ name: n, index: v.v });
  }
  return out;
}

/** A (row, col) cursor for grids, from pairs like r/c, row/col, i/j, x/y. */
export function findGridCursor(scope: Record<string, Value>, rows: number, cols: number): [number, number] | null {
  const pairs: [string, string][] = [
    ["r", "c"],
    ["row", "col"],
    ["i", "j"],
    ["y", "x"],
  ];
  for (const [a, b] of pairs) {
    const ra = scope[a],
      cb = scope[b];
    if (ra?.t === "int" && cb?.t === "int" && ra.v !== null && cb.v !== null && ra.v >= 0 && ra.v < rows && cb.v >= 0 && cb.v < cols) return [ra.v, cb.v];
  }
  return null;
}

export function keyOf(v: Value): string {
  const s = scalar(v);
  return s === null ? "None" : String(s);
}

/** Node keys that a visited-like variable (set/list/dict) contains. */
export function findVisited(scope: Record<string, Value>): Set<string> {
  const out = new Set<string>();
  for (const [name, v] of Object.entries(scope)) {
    if (!VISITED_NAMES.test(name)) continue;
    const it = items(v);
    if (it) it.forEach((x) => isScalarValue(x) && out.add(keyOf(x)));
    else if (v.t === "dict") v.entries.forEach(([k]) => isScalarValue(k) && out.add(keyOf(k)));
  }
  return out;
}

/** A scalar variable that looks like "the node being processed". */
export function findCurrentNode(scope: Record<string, Value>): string | null {
  for (const [name, v] of Object.entries(scope)) {
    if (CURRENT_NAMES.test(name) && isScalarValue(v) && v.t !== "none") return keyOf(v);
  }
  return null;
}

/** Labels for objects: which variables point at which Python object id. */
export function objectPointers(scope: Record<string, Value>, except: string): Map<number, string[]> {
  const out = new Map<number, string[]>();
  for (const [name, v] of Object.entries(scope)) {
    if (name === except || v.t !== "obj") continue;
    const arr = out.get(v.pid) ?? [];
    arr.push(name);
    out.set(v.pid, arr);
  }
  return out;
}

/** Short one-line preview used in the variables panel and tables. */
export function preview(v: Value, refs?: Map<number, Value>, depth = 0): string {
  switch (v.t) {
    case "none":
      return "None";
    case "bool":
      return v.v ? "True" : "False";
    case "int":
    case "float":
      return v.v === null ? (v.r ?? "?") : String(v.v);
    case "str":
      return JSON.stringify(v.v) + (v.len > v.v.length ? "…" : "");
    case "list":
    case "tuple":
    case "deque":
    case "set": {
      const [o, c] = v.t === "list" ? ["[", "]"] : v.t === "tuple" ? ["(", ")"] : v.t === "set" ? ["{", "}"] : ["deque([", "])"];
      if (depth > 2) return `${o}…${c}`;
      const parts = v.items.slice(0, 12).map((x) => preview(x, refs, depth + 1));
      if (v.len > parts.length) parts.push(`… ${v.len - parts.length} more`);
      return o + parts.join(", ") + c;
    }
    case "dict": {
      if (depth > 2) return "{…}";
      const parts = v.entries.slice(0, 8).map(([k, x]) => `${preview(k, refs, depth + 1)}: ${preview(x, refs, depth + 1)}`);
      if (v.len > parts.length) parts.push(`… ${v.len - parts.length} more`);
      return "{" + parts.join(", ") + "}";
    }
    case "obj": {
      const val = attr(v, VAL_ATTRS);
      if (val && isScalarValue(val)) return `${v.cls}(${preview(val)})`;
      if (depth > 1) return `${v.cls}(…)`;
      const parts = Object.entries(v.attrs)
        .slice(0, 4)
        .map(([k, x]) => `${k}=${preview(x, refs, depth + 1)}`);
      return `${v.cls}(${parts.join(", ")})`;
    }
    case "ref":
      return refs?.get(v.id) ? "↺ (seen above)" : "↺";
    case "fn":
      return `function ${v.name}`;
    case "cls":
      return `class ${v.name}`;
    case "module":
      return `module ${v.name}`;
    case "repr":
      return v.v;
    case "trunc":
      return "…";
  }
}

export function typeName(v: Value): string {
  switch (v.t) {
    case "none":
      return "None";
    case "obj":
      return v.cls;
    case "repr":
      return v.cls;
    case "trunc":
      return "…";
    case "ref":
      return "ref";
    default:
      return v.t;
  }
}

/** Structural equality used to spot changed grid cells / array slots. */
export function sameScalar(a: Value | undefined, b: Value | undefined): boolean {
  if (!a || !b) return a === b;
  return a.t === b.t && scalar(a) === scalar(b);
}

/** Python id() of a container or object, when the tracer recorded one. */
export function valuePid(v: Value): number | undefined {
  return v.t === "list" || v.t === "tuple" || v.t === "set" || v.t === "deque" || v.t === "dict" || v.t === "obj" ? v.pid : undefined;
}

/** Python ids of every object reachable from an object (a tree or linked list). */
export function reachablePids(v: Value, out = new Set<number>()): Set<number> {
  if (v.t !== "obj" || out.has(v.pid)) return out;
  out.add(v.pid);
  for (const x of Object.values(v.attrs)) reachablePids(x, out);
  return out;
}

export interface ScopeVar {
  key: string;
  name: string;
  scope: "local" | "global";
  value: Value;
  kind: VizKind;
  /** shown by default (before any pin/unpin by the user) */
  auto: boolean;
}

/**
 * Lists the variables of one step, locals first, and decides which are drawn
 * by default. The same list or object reached through two names (a global and
 * a parameter, or a tree root and a cursor node) is drawn once.
 */
export function scopeVars(locals: Record<string, Value> | null, globals: Record<string, Value>): ScopeVar[] {
  const out: ScopeVar[] = [];
  const add = (scope: "local" | "global", rec: Record<string, Value>) => {
    for (const [name, value] of Object.entries(rec)) {
      const kind = detectKind(name, value);
      out.push({ key: `${scope}:${name}`, name, scope, value, kind, auto: autoPin(kind) });
    }
  };
  if (locals) add("local", locals);
  add("global", globals);

  // Linked structures: hide a node that lives inside a bigger drawn structure.
  const structs = out.filter((v) => v.auto && (v.kind === "tree" || v.kind === "linked")).map((v) => ({ v, pids: reachablePids(v.value) }));
  for (const a of structs) {
    const pid = valuePid(a.v.value)!;
    if (structs.some((b) => b !== a && b.pids.size > a.pids.size && b.pids.has(pid))) a.v.auto = false;
  }
  // Aliases: the same container under two names is drawn once (the first, i.e. the local).
  const seen = new Set<number>();
  for (const v of out) {
    if (!v.auto) continue;
    const pid = valuePid(v.value);
    if (pid === undefined) continue;
    if (seen.has(pid)) v.auto = false;
    seen.add(pid);
  }
  return out;
}
