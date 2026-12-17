import { DEFAULT_MAX_STEPS, DEFAULT_TIME_LIMIT_MS, type RunOptions, type TraceResult, type Tracer } from "./types";

type Pending = { resolve: (r: TraceResult) => void; reject: (e: Error) => void; timer: ReturnType<typeof setTimeout> };

/**
 * Runs Python with Pyodide inside a Web Worker. User code stays in the
 * browser: it is posted to the worker and nowhere else.
 */
export class PythonTracer implements Tracer {
  readonly language = "python" as const;
  private worker: Worker | null = null;
  private ready: Promise<void> | null = null;
  private seq = 0;
  private pending = new Map<number, Pending>();
  private onStatus?: (msg: string) => void;

  load(onStatus?: (msg: string) => void): Promise<void> {
    if (onStatus) this.onStatus = onStatus;
    if (this.ready) return this.ready;
    const worker = new Worker("/workers/python-worker.mjs", { type: "module" });
    this.worker = worker;
    this.ready = new Promise<void>((resolve, reject) => {
      worker.onmessage = (e: MessageEvent) => {
        const m = e.data;
        if (m.type === "status") this.onStatus?.(m.message);
        else if (m.type === "ready") resolve();
        else if (m.type === "load-error") reject(new Error(m.message));
        else if (m.type === "result") {
          const p = this.pending.get(m.id);
          if (!p) return;
          clearTimeout(p.timer);
          this.pending.delete(m.id);
          try {
            p.resolve(JSON.parse(m.json) as TraceResult);
          } catch {
            p.reject(new Error("Could not read the trace."));
          }
        } else if (m.type === "run-error") {
          const p = this.pending.get(m.id);
          if (!p) return;
          clearTimeout(p.timer);
          this.pending.delete(m.id);
          p.reject(new Error(m.message));
        }
      };
      worker.onerror = () => reject(new Error("The Python runtime failed to start."));
    });
    worker.postMessage({ type: "load" });
    return this.ready;
  }

  async run(code: string, opts: RunOptions = {}): Promise<TraceResult> {
    await this.load();
    const maxSteps = opts.maxSteps ?? DEFAULT_MAX_STEPS;
    const timeLimitMs = opts.timeLimitMs ?? DEFAULT_TIME_LIMIT_MS;
    const id = ++this.seq;
    return new Promise<TraceResult>((resolve, reject) => {
      // Backstop: if Python is stuck inside one long built-in call the tracer
      // can't interrupt it, so restart the worker.
      const timer = setTimeout(() => {
        this.pending.delete(id);
        this.restart();
        resolve({ steps: [], stdout: "", error: null, stopped: "time", killed: true });
      }, timeLimitMs + 5000);
      this.pending.set(id, { resolve, reject, timer });
      this.worker!.postMessage({ type: "run", id, code, maxSteps, timeLimit: timeLimitMs / 1000 });
    });
  }

  private restart() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
    for (const p of this.pending.values()) {
      clearTimeout(p.timer);
      p.reject(new Error("The Python runtime was restarted."));
    }
    this.pending.clear();
    this.load().catch(() => {});
  }

  dispose() {
    this.worker?.terminate();
    this.worker = null;
    this.ready = null;
  }
}
