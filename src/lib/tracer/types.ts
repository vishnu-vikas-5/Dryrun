/**
 * Language-neutral trace format. Every tracer (Python today, JavaScript later)
 * produces a TraceResult, and the whole "visualize my code" UI only reads this.
 */
export type Language = "python" | "javascript";

export type Value =
  | { t: "none" }
  | { t: "bool"; v: boolean }
  | { t: "int"; v: number | null; r?: string }
  | { t: "float"; v: number | null; r?: string }
  | { t: "str"; v: string; len: number }
  | { t: "list" | "tuple" | "set" | "deque"; id: number; /** Python id() */ pid?: number; items: Value[]; len: number }
  | { t: "dict"; id: number; pid?: number; entries: [Value, Value][]; len: number }
  | { t: "obj"; id: number; /** Python id(), stable across variables */ pid: number; cls: string; attrs: Record<string, Value> }
  | { t: "ref"; id: number }
  | { t: "fn"; name: string }
  | { t: "cls"; name: string }
  | { t: "module"; name: string }
  | { t: "repr"; cls: string; v: string }
  | { t: "trunc" };

export interface Frame {
  name: string;
  line: number;
}

export interface TraceStep {
  line: number;
  event: "line" | "return";
  /** outermost first; the last entry is the frame being executed */
  stack: Frame[];
  /** locals of the current function (null at module level) */
  locals: Record<string, Value> | null;
  globals: Record<string, Value>;
  /** length of stdout at this step */
  out: number;
  /** return value, for "return" steps */
  ret?: Value;
}

export interface TraceError {
  type: string;
  message: string;
  line: number;
  col?: number;
}

export interface TraceResult {
  steps: TraceStep[];
  stdout: string;
  error: TraceError | null;
  /** why recording stopped early, if it did */
  stopped: "steps" | "time" | null;
  /** the runner had to be restarted (e.g. stuck inside a long built-in call) */
  killed?: boolean;
}

export interface RunOptions {
  maxSteps?: number;
  timeLimitMs?: number;
}

export interface Tracer {
  readonly language: Language;
  /** Download/start the runtime. Safe to call more than once. */
  load(onStatus?: (msg: string) => void): Promise<void>;
  run(code: string, opts?: RunOptions): Promise<TraceResult>;
  dispose(): void;
}

export const DEFAULT_MAX_STEPS = 5000;
export const DEFAULT_TIME_LIMIT_MS = 3000;
