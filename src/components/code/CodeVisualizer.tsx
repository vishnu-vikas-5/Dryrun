"use client";
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import PlayerControls from "@/components/player/PlayerControls";
import { useStepPlayer } from "@/components/player/useStepPlayer";
import { DEFAULT_EXAMPLE, EXAMPLES, type Example } from "@/lib/examples";
import { decodeShare, encodeShare } from "@/lib/share";
import { DEFAULT_MAX_STEPS, DEFAULT_TIME_LIMIT_MS, LANGUAGES, getTracer, type Language, type TraceResult, type Value } from "@/lib/tracer";
import { preview, scopeVars, typeName, type ScopeVar } from "@/lib/viz/shapes";
import VarViz, { KIND_LABEL } from "./VarViz";

const CodeEditor = dynamic(() => import("./CodeEditor"), {
  ssr: false,
  loading: () => <div className="grid h-full place-items-center text-sm text-muted">Loading editor…</div>,
});

const STORAGE_KEY = "dryrun-code";
type Runtime = "idle" | "loading" | "ready" | "failed";

function Card({ title, right, children, className }: { title?: React.ReactNode; right?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`card min-w-0 p-3 sm:p-4 ${className ?? ""}`}>
      {(title || right) && (
        <div className="-mx-3 -mt-3 mb-3 flex min-h-10 items-center gap-2 border-b border-border px-3 py-1.5 sm:-mx-4 sm:-mt-4 sm:px-4">
          {title && <h2 className={typeof title === "string" ? "label" : "text-sm"}>{title}</h2>}
          <div className="ml-auto flex items-center gap-1">{right}</div>
        </div>
      )}
      {children}
    </section>
  );
}

function PinIcon({ on }: { on: boolean }) {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill={on ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
      <path d="M9 3h6l-1 6 4 4H6l4-4zM12 13v8" />
    </svg>
  );
}

export default function CodeVisualizer() {
  const [lang, setLang] = useState<Language>("python");
  const [code, setCode] = useState(DEFAULT_EXAMPLE.code);
  const [runtime, setRuntime] = useState<Runtime>("idle");
  const [loadMsg, setLoadMsg] = useState("");
  const [running, setRunning] = useState(false);
  const [trace, setTrace] = useState<TraceResult | null>(null);
  const [tracedCode, setTracedCode] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [pins, setPins] = useState<Record<string, boolean>>({});
  const [share, setShare] = useState<"idle" | "copied" | "failed">("idle");
  const [examplesOpen, setExamplesOpen] = useState(false);
  const loaded = useRef(false);

  const steps = useMemo(() => trace?.steps ?? [], [trace]);
  const player = useStepPlayer(steps.length, { initialSpeed: 4 });
  const { reset, play, setIndex } = player;

  // Restore code: a share link wins, then what was last typed on this device.
  useEffect(() => {
    (async () => {
      const shared = location.hash ? await decodeShare(location.hash) : null;
      if (shared) {
        setLang(shared.lang);
        setCode(shared.code);
      } else {
        try {
          const saved = localStorage.getItem(STORAGE_KEY);
          if (saved) setCode(saved);
        } catch {}
      }
      loaded.current = true;
    })();
  }, []);

  const onCodeChange = useCallback((v: string) => {
    setCode(v);
    if (!loaded.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, v);
    } catch {}
    // The hash describes the program as it was shared; drop it once edited.
    if (location.hash) history.replaceState(null, "", location.pathname + location.search);
  }, []);

  // Start the Python runtime as soon as the page opens.
  useEffect(() => {
    if (!LANGUAGES[lang].available) return;
    let alive = true;
    setRuntime((r) => (r === "ready" ? r : "loading"));
    getTracer(lang)
      .load((m) => alive && setLoadMsg(m))
      .then(() => alive && setRuntime("ready"))
      .catch((e: Error) => {
        if (!alive) return;
        setRuntime("failed");
        setLoadMsg(e.message);
      });
    return () => {
      alive = false;
    };
  }, [lang]);

  // Replay from the start after every run.
  useEffect(() => {
    if (!trace || trace.steps.length === 0) return;
    reset();
    if (trace.steps.length > 1) play();
  }, [trace, reset, play]);

  const run = useCallback(async () => {
    if (!LANGUAGES[lang].available || running) return;
    setRunning(true);
    setProblem(null);
    const snapshot = code;
    try {
      const tracer = getTracer(lang);
      await tracer.load(setLoadMsg);
      setRuntime("ready");
      const r = await tracer.run(snapshot, { maxSteps: DEFAULT_MAX_STEPS, timeLimitMs: DEFAULT_TIME_LIMIT_MS });
      setTracedCode(snapshot);
      setTrace(r);
    } catch (e) {
      setProblem((e as Error).message || "Something went wrong while running your code.");
    } finally {
      setRunning(false);
    }
  }, [code, lang, running]);

  function loadExample(ex: Example) {
    setExamplesOpen(false);
    const isExample = EXAMPLES.some((e) => e.code === code);
    if (!isExample && code.trim() && !window.confirm(`Replace your code with the "${ex.title}" example?`)) return;
    onCodeChange(ex.code);
    setTrace(null);
  }

  async function shareLink() {
    try {
      const hash = await encodeShare(lang, code);
      const url = `${location.origin}${location.pathname}#${hash}`;
      history.replaceState(null, "", `#${hash}`);
      try {
        await navigator.clipboard.writeText(url);
        setShare("copied");
      } catch {
        window.prompt("Copy this link:", url);
        setShare("idle");
        return;
      }
    } catch {
      setShare("failed");
    }
    setTimeout(() => setShare("idle"), 2500);
  }

  const stale = trace !== null && code !== tracedCode;
  const step = steps.length ? steps[Math.min(player.index, steps.length - 1)] : null;
  const prevStep = steps.length && player.index > 0 ? steps[player.index - 1] : null;
  const atLast = steps.length > 0 && player.index >= steps.length - 1;
  const error = trace?.error ?? null;

  const vars = useMemo(() => (step ? scopeVars(step.locals, step.globals) : []), [step]);
  const scope = useMemo<Record<string, Value>>(() => (step ? { ...step.globals, ...(step.locals ?? {}) } : {}), [step]);
  const prevScope = useMemo<Record<string, Value>>(() => (prevStep ? { ...prevStep.globals, ...(prevStep.locals ?? {}) } : {}), [prevStep]);
  const isPinned = (v: ScopeVar) => pins[v.key] ?? v.auto;
  const togglePin = (v: ScopeVar) => setPins((p) => ({ ...p, [v.key]: !isPinned(v) }));
  const pinned = vars.filter(isPinned);

  // At the last step the program has finished, so show everything it printed
  // (output written after the last traced line, like a final print, included).
  const output = trace ? (atLast || !step ? trace.stdout : trace.stdout.slice(0, step.out)) : "";
  const fnName = step && step.stack.length ? step.stack[step.stack.length - 1].name : null;

  const langInfo = LANGUAGES[lang];
  const runLabel = running ? "Running…" : runtime === "loading" ? "Loading Python…" : "Run and visualize";

  const banner = (() => {
    if (problem) return { tone: "error" as const, text: problem };
    if (!trace) return null;
    if (trace.killed)
      return { tone: "warn" as const, text: "Your code ran too long inside a single call, so it was stopped before anything could be recorded. Try a smaller input." };
    if (error && steps.length === 0)
      return { tone: "error" as const, text: `Line ${error.line}${error.col ? `, column ${error.col}` : ""}: ${error.type}: ${error.message}` };
    if (error)
      return {
        tone: "error" as const,
        text: `${error.type} on line ${error.line}: ${error.message}. You can replay everything up to that point.`,
        jump: true,
      };
    if (trace.stopped === "steps")
      return { tone: "warn" as const, text: `Stopped after ${DEFAULT_MAX_STEPS.toLocaleString("en-US")} steps. You can still replay what was recorded.` };
    if (trace.stopped === "time")
      return { tone: "warn" as const, text: `Stopped after ${DEFAULT_TIME_LIMIT_MS / 1000} seconds. You can still replay what was recorded.` };
    return null;
  })();

  const caption = step ? (
    <span>
      Line {step.line}
      {fnName && fnName !== "<module>" ? ` in ${fnName}()` : ""}
      {step.event === "return" && step.ret ? (
        <>
          {" · "}returns <span className="font-mono text-fg">{preview(step.ret)}</span>
        </>
      ) : null}
      {atLast && !error && !trace?.stopped ? " · program finished" : ""}
    </span>
  ) : null;

  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-5 sm:px-6 sm:py-6">
      {/* Toolbar */}
      <div className="mb-4 flex flex-wrap items-end gap-2 sm:mb-5">
        <div className="mr-auto pb-0.5">
          <p className="label">Chapter 04</p>
          <h1 className="mt-1 font-serif text-3xl leading-none sm:text-4xl">Visualize my code</h1>
        </div>
        <label className="sr-only" htmlFor="dr-lang">
          Language
        </label>
        <select
          id="dr-lang"
          value={lang}
          onChange={(e) => setLang(e.target.value as Language)}
          className="h-10 border border-border bg-surface px-2.5 text-sm"
        >
          {Object.values(LANGUAGES).map((l) => (
            <option key={l.id} value={l.id} disabled={!l.available}>
              {l.label}
            </option>
          ))}
        </select>
        <div className="relative">
          <button
            type="button"
            onClick={() => setExamplesOpen((o) => !o)}
            aria-expanded={examplesOpen}
            className="btn h-10 px-4 text-sm"
          >
            Examples <span aria-hidden="true" className="text-xs text-muted">▾</span>
          </button>
          {examplesOpen && (
            <>
              <button type="button" aria-label="Close examples" className="fixed inset-0 z-30 cursor-default" onClick={() => setExamplesOpen(false)} />
              <ul className="absolute right-0 z-40 mt-1.5 w-[min(22rem,calc(100vw-2rem))] overflow-hidden rounded-[6px] border border-fg bg-surface shadow-[4px_4px_0_0_var(--border)]">
                {EXAMPLES.map((ex) => (
                  <li key={ex.id}>
                    <button type="button" onClick={() => loadExample(ex)} className="block w-full border-b border-border px-4 py-3 text-left hover:bg-surface-2">
                      <span className="block text-sm font-medium">{ex.title}</span>
                      <span className="mt-0.5 block text-xs text-muted">{ex.blurb}</span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
        <button type="button" onClick={shareLink} className="btn h-10 px-4 text-sm">
          {share === "copied" ? "Link copied" : share === "failed" ? "Couldn't share" : "Share"}
        </button>
        <button
          type="button"
          onClick={run}
          disabled={running || !langInfo.available || runtime === "failed"}
          className="btn btn-ink h-10 px-5 text-sm"
          title="Run and visualize (Ctrl/Cmd + Enter)"
        >
          {runLabel}
        </button>
      </div>

      {!langInfo.available && (
        <p className="mb-3 rounded-[5px] border border-border bg-surface-2 px-4 py-3 text-sm">{langInfo.label.replace(" (soon)", "")} support is coming later. Switch back to Python to run code.</p>
      )}
      {runtime === "failed" && (
        <p className="mb-3 rounded-[5px] border border-border bg-surface-2 px-4 py-3 text-sm">
          Python couldn&apos;t start in this browser ({loadMsg}). Reload the page to try again.
        </p>
      )}

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* Visualization column (first on phones) */}
        <div className="order-1 flex min-w-0 flex-col gap-4 lg:order-2">
          <Card>
            {banner && (
              <div
                role="status"
                className="mb-3 flex flex-wrap items-center gap-2 rounded-[4px] border-l-2 px-3 py-2 text-sm"
                style={{
                  background: banner.tone === "error" ? "color-mix(in srgb, var(--v-swap) 12%, transparent)" : "color-mix(in srgb, var(--v-compare) 16%, transparent)",
                  borderColor: banner.tone === "error" ? "var(--v-swap)" : "var(--v-compare)",
                }}
              >
                <span className="min-w-0 flex-1">{banner.text}</span>
                {"jump" in banner && banner.jump && !atLast && (
                  <button type="button" className="btn h-7 px-2 text-xs" onClick={() => setIndex(steps.length - 1)}>
                    Go to error
                  </button>
                )}
              </div>
            )}
            {stale && <p className="mb-2 text-xs text-muted">You changed the code. Run it again to update the trace.</p>}
            {steps.length > 0 ? (
              <PlayerControls player={player} caption={caption} />
            ) : (
              <div className="py-6 text-center">
                <p className="text-sm text-muted">
                  {runtime === "loading" ? `Getting Python ready${loadMsg ? `: ${loadMsg}` : "…"}` : "Run your code to watch it step by step, line by line."}
                </p>
                <button
                  type="button"
                  onClick={run}
                  disabled={running || !langInfo.available || runtime === "failed"}
                  className="btn btn-ink mt-3 h-10 px-5 text-sm lg:hidden"
                >
                  {runLabel}
                </button>
              </div>
            )}
          </Card>

          {step && (
            <div className="flex flex-col gap-4">
              {pinned.length === 0 ? (
                <p className="rounded-[6px] border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
                  {vars.length === 0 ? "Drawings appear here once your code creates lists, grids, graphs or trees." : "Click a variable below to pin a drawing of it here."}
                </p>
              ) : (
                pinned.map((v) => (
                  <Card
                    key={v.key}
                    title={
                      <span className="font-mono">
                        {v.name}
                        <span className="ml-2 font-sans text-xs font-normal text-muted">
                          {KIND_LABEL[v.kind]} · {v.scope === "local" ? `in ${fnName}()` : "global"}
                        </span>
                      </span>
                    }
                    right={
                      <button
                        type="button"
                        onClick={() => togglePin(v)}
                        className="grid h-8 w-8 place-items-center rounded-[5px] text-muted hover:bg-surface-2 hover:text-fg"
                        aria-label={`Unpin ${v.name}`}
                        title="Unpin"
                      >
                        <PinIcon on />
                      </button>
                    }
                  >
                    <div className="max-w-full overflow-x-auto">
                      <VarViz name={v.name} kind={v.kind} value={v.value} prev={prevScope[v.name]} scope={scope} />
                    </div>
                  </Card>
                ))
              )}

              <div className="grid gap-4 sm:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
                <Card title="Variables">
                  <VariablesTable vars={vars} prevScope={prevScope} isPinned={isPinned} onToggle={togglePin} fnName={fnName} />
                </Card>
                <Card title="Call stack">
                  <ol className="flex flex-col gap-1">
                    {[...step.stack].reverse().map((f, i) => (
                      <li
                        key={step.stack.length - i}
                        className={`flex items-center justify-between gap-2 border-l-2 px-2 py-1.5 font-mono text-sm ${i === 0 ? "border-accent bg-surface-2" : "border-border"}`}
                      >
                        <span className="truncate">{f.name === "<module>" ? "main program" : `${f.name}()`}</span>
                        <span className="shrink-0 text-xs text-muted">line {f.line}</span>
                      </li>
                    ))}
                  </ol>
                </Card>
              </div>
            </div>
          )}
        </div>

        {/* Code column */}
        <div className="order-2 flex min-w-0 flex-col gap-4 lg:order-1">
          <div className="h-[55vh] min-h-[320px] overflow-hidden rounded-[6px] border border-border bg-surface lg:h-[calc(100dvh-15rem)] lg:min-h-[480px]">
            <CodeEditor
              value={code}
              onChange={onCodeChange}
              language={langInfo.monacoLanguage}
              currentLine={!stale && step ? step.line : null}
              errorLine={!stale && error && (atLast || steps.length === 0) ? error.line : null}
              onRun={run}
            />
          </div>
          <Card title="Output">
            <pre className="max-h-56 min-h-[2.5rem] overflow-auto whitespace-pre-wrap break-words font-mono text-sm">
              {output}
              {error && (atLast || steps.length === 0) && !stale && (
                <span style={{ color: "var(--v-swap)" }}>
                  {output && !output.endsWith("\n") ? "\n" : ""}
                  {error.type}: {error.message} (line {error.line})
                </span>
              )}
              {!output && !error && <span className="text-muted">{trace ? "(nothing printed yet)" : "Printed output shows here."}</span>}
            </pre>
          </Card>
          <p className="px-1 text-xs text-muted">
            Your code runs only in this browser. It is never uploaded or logged. Runs stop after {DEFAULT_MAX_STEPS.toLocaleString("en-US")} steps or{" "}
            {DEFAULT_TIME_LIMIT_MS / 1000} seconds.
          </p>
        </div>
      </div>
    </main>
  );
}

function VariablesTable({
  vars,
  prevScope,
  isPinned,
  onToggle,
  fnName,
}: {
  vars: ScopeVar[];
  prevScope: Record<string, Value>;
  isPinned: (v: ScopeVar) => boolean;
  onToggle: (v: ScopeVar) => void;
  fnName: string | null;
}) {
  if (vars.length === 0) return <p className="text-sm text-muted">No variables yet.</p>;
  const groups: [string, ScopeVar[]][] = [];
  const locals = vars.filter((v) => v.scope === "local");
  const globals = vars.filter((v) => v.scope === "global");
  if (locals.length) groups.push([`In ${fnName}()`, locals]);
  if (globals.length) groups.push([locals.length ? "Global" : "", globals]);
  return (
    <div className="flex flex-col gap-3">
      {groups.map(([label, list]) => (
        <div key={label || "g"}>
          {label && <p className="label mb-1">{label}</p>}
          <ul className="flex flex-col">
            {list.map((v) => {
              const prev = prevScope[v.name];
              const changed = prev !== undefined && preview(prev) !== preview(v.value);
              const on = isPinned(v);
              return (
                <li key={v.key}>
                  <button
                    type="button"
                    onClick={() => onToggle(v)}
                    aria-pressed={on}
                    title={on ? "Unpin drawing" : "Pin a drawing of this variable"}
                    className="flex w-full items-start gap-2 rounded-[4px] px-2 py-1.5 text-left hover:bg-surface-2"
                  >
                    <span className={`mt-0.5 shrink-0 ${on ? "text-accent" : "text-muted opacity-50"}`}>
                      <PinIcon on={on} />
                    </span>
                    <span className="shrink-0 font-mono text-sm font-medium">{v.name}</span>
                    <span className="shrink-0 text-xs leading-5 text-muted">{typeName(v.value)}</span>
                    <span
                      className="min-w-0 flex-1 truncate text-right font-mono text-sm"
                      style={changed ? { color: "var(--v-swap)" } : undefined}
                      title={preview(v.value)}
                    >
                      {preview(v.value)}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}
