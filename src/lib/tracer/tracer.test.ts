/**
 * Runs the real tracer (dryrun_tracer.py) inside Pyodide, the same runtime the
 * browser worker uses. Pyodide loads from node_modules, so no network is used.
 */
import { beforeAll, describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { loadPyodide, type PyodideInterface } from "pyodide";
import type { TraceResult } from "./types";
import { EXAMPLES } from "@/lib/examples";
import { detectKind } from "@/lib/viz/shapes";

const tracerSrc = readFileSync(fileURLToPath(new URL("./python/dryrun_tracer.py", import.meta.url)), "utf8");

let py: PyodideInterface;
let runJson: (code: string, maxSteps: number, timeLimit: number) => string;

function trace(code: string, maxSteps = 5000, timeLimit = 3): TraceResult {
  return JSON.parse(runJson(code, maxSteps, timeLimit));
}

beforeAll(async () => {
  const indexURL = fileURLToPath(new URL("../../../node_modules/pyodide/", import.meta.url));
  py = await loadPyodide({ indexURL, stdout: () => {}, stderr: () => {} });
  py.FS.mkdirTree("/home/pyodide");
  py.FS.writeFile("/home/pyodide/dryrun_tracer.py", tracerSrc);
  py.runPython("import sys\nsys.path.insert(0, '/home/pyodide')");
  runJson = py.pyimport("dryrun_tracer").run_json;
}, 120_000);

describe("python tracer", () => {
  it("records one step per executed line of a simple loop", () => {
    const r = trace("total = 0\nfor i in range(5):\n    total += i\n");
    expect(r.error).toBeNull();
    expect(r.stopped).toBeNull();
    // line 1 once; the for header 6 times (5 iterations + exit); the body 5 times
    expect(r.steps.map((s) => s.line)).toEqual([1, 2, 3, 2, 3, 2, 3, 2, 3, 2, 3, 2]);
    expect(r.steps).toHaveLength(12);
    const last = r.steps[r.steps.length - 1];
    expect(last.globals.total).toEqual({ t: "int", v: 10 });
  });

  it("stops at the step cap and keeps what it recorded", () => {
    const r = trace("x = 0\nwhile True:\n    x += 1\n");
    expect(r.stopped).toBe("steps");
    expect(r.steps).toHaveLength(5000);
    expect(r.error).toBeNull();
  });

  it("honours a custom step cap even if user code catches everything", () => {
    const r = trace("while True:\n    try:\n        pass\n    except:\n        pass\n", 50);
    expect(r.stopped).toBe("steps");
    expect(r.steps).toHaveLength(50);
  });

  it("stops at the time limit", () => {
    const r = trace("while True:\n    pass\n", 10_000_000, 0.2);
    expect(r.stopped).toBe("time");
    expect(r.steps.length).toBeGreaterThan(0);
  });

  it("reports an exception with its line and keeps the steps before it", () => {
    const r = trace("a = [1, 2, 3]\nb = a[1]\nc = a[10]\nd = 4\n");
    expect(r.error).toMatchObject({ type: "IndexError", line: 3 });
    expect(r.steps.map((s) => s.line)).toEqual([1, 2, 3]);
  });

  it("reports syntax errors without running anything", () => {
    const r = trace("def f(:\n    pass\n");
    expect(r.error?.type).toBe("SyntaxError");
    expect(r.error?.line).toBe(1);
    expect(r.steps).toHaveLength(0);
  });

  it("records the call stack, locals and return values", () => {
    const r = trace("def sq(n):\n    return n * n\ny = sq(4)\n");
    const inside = r.steps.find((s) => s.line === 2)!;
    expect(inside.stack.map((f) => f.name)).toEqual(["<module>", "sq"]);
    expect(inside.locals).toEqual({ n: { t: "int", v: 4 } });
    const ret = r.steps.find((s) => s.event === "return")!;
    expect(ret.ret).toEqual({ t: "int", v: 16 });
  });

  it("snapshots values (later mutation does not change earlier steps)", () => {
    const r = trace("a = [1]\na.append(2)\na.append(3)\n");
    const sizes = r.steps.map((s) => (s.globals.a as { len: number } | undefined)?.len);
    expect(sizes).toEqual([undefined, 1, 2]);
  });

  it("caps how much of a variable is recorded", () => {
    const r = trace("big = list(range(10000))\ns = 'x' * 5000\nz = 0\n");
    const g = r.steps[r.steps.length - 1].globals;
    const big = g.big as { items: unknown[]; len: number };
    expect(big.len).toBe(10000);
    expect(big.items.length).toBe(100);
    const s = g.s as { v: string; len: number };
    expect(s.len).toBe(5000);
    expect(s.v.length).toBe(200);
  });

  it("captures print output without sending it to the console", () => {
    const r = trace("print('hi')\nprint(1 + 1)\n");
    expect(r.stdout).toBe("hi\n2\n");
    expect(r.steps[1].out).toBe(3);
  });

  it("handles self-referencing structures", () => {
    const r = trace("class N:\n    def __init__(self):\n        self.next = self\nn = N()\nz = 1\n");
    const n = r.steps[r.steps.length - 1].globals.n as { t: string; attrs: { next: { t: string } } };
    expect(n.t).toBe("obj");
    expect(n.attrs.next.t).toBe("ref");
  });
});

describe("built-in examples", () => {
  it.each(EXAMPLES.map((e) => [e.title, e] as const))("%s runs cleanly and has something to draw", (_title, ex) => {
    const r = trace(ex.code);
    expect(r.error).toBeNull();
    expect(r.stopped).toBeNull();
    expect(r.stdout.length).toBeGreaterThan(0);
    const kinds = new Set<string>();
    for (const s of r.steps) for (const [k, v] of Object.entries({ ...s.globals, ...(s.locals ?? {}) })) kinds.add(detectKind(k, v));
    expect([...kinds].some((k) => k !== "scalar" && k !== "table")).toBe(true);
  });
});
