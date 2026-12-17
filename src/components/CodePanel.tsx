"use client";
import { useEffect, useMemo, useRef } from "react";

const KW = new Set(
  "def return if elif else for while in not and or is None True False break continue pass import from as class lambda yield with try except finally raise global nonlocal del assert".split(" "),
);
const BUILTIN = new Set("len range print min max abs sum sorted enumerate zip list dict set tuple int str float append pop popleft heappush heappop deque".split(" "));

type Tok = { t: "kw" | "str" | "num" | "com" | "fn" | "txt"; v: string };

function tokenize(line: string): Tok[] {
  const out: Tok[] = [];
  const re = /(#.*$)|("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)|(\s+)|(.)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(line))) {
    if (m[1]) out.push({ t: "com", v: m[1] });
    else if (m[2]) out.push({ t: "str", v: m[2] });
    else if (m[3]) out.push({ t: "num", v: m[3] });
    else if (m[4]) {
      const w = m[4];
      const next = line.slice(re.lastIndex).trimStart()[0];
      if (KW.has(w)) out.push({ t: "kw", v: w });
      else if (next === "(" || BUILTIN.has(w)) out.push({ t: "fn", v: w });
      else out.push({ t: "txt", v: w });
    } else out.push({ t: "txt", v: m[0] });
  }
  return out;
}

const COLORS: Record<Tok["t"], string | undefined> = {
  kw: "var(--code-kw)",
  str: "var(--code-str)",
  num: "var(--code-num)",
  com: "var(--code-com)",
  fn: "var(--code-fn)",
  txt: undefined,
};

interface Props {
  code: string;
  /** 1-based line to highlight (0 = none). */
  line: number;
  title?: string;
}

/** Read-only code view with the current line highlighted and kept in view. */
export default function CodePanel({ code, line, title = "Python" }: Props) {
  const lines = useMemo(() => code.split("\n").map(tokenize), [code]);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const box = boxRef.current;
    if (!box || !line) return;
    const el = box.querySelector<HTMLElement>(`[data-line="${line}"]`);
    if (!el) return;
    // Only scroll when the line leaves the visible area (keeps fast playback calm).
    const margin = el.offsetHeight * 2;
    const visible = el.offsetTop >= box.scrollTop + margin && el.offsetTop + el.offsetHeight <= box.scrollTop + box.clientHeight - margin;
    if (visible) return;
    const top = el.offsetTop - box.clientHeight / 2 + el.offsetHeight / 2;
    box.scrollTo({ top: Math.max(0, top) });
  }, [line]);

  return (
    <div className="card overflow-hidden">
      <div className="flex items-center justify-between border-b border-border px-3 py-2 text-xs text-muted">
        <span className="font-medium uppercase tracking-wide">{title}</span>
        {line > 0 && <span className="tabular-nums">line {line}</span>}
      </div>
      <div ref={boxRef} className="relative max-h-[22rem] overflow-auto py-2 font-mono text-[14px] leading-[1.6] sm:text-[15px] lg:text-[14px]">
        {lines.map((toks, i) => {
          const n = i + 1;
          const active = n === line;
          return (
            <div
              key={i}
              data-line={n}
              className="flex pr-3 transition-colors duration-150"
              style={{ background: active ? "var(--code-line)" : undefined }}
            >
              <span
                className="w-9 shrink-0 select-none pr-3 text-right tabular-nums"
                style={{
                  color: active ? "var(--accent)" : "var(--code-com)",
                  borderLeft: `3px solid ${active ? "var(--accent)" : "transparent"}`,
                }}
              >
                {n}
              </span>
              <code className="whitespace-pre">
                {toks.map((t, j) => (
                  <span key={j} style={{ color: COLORS[t.t] }}>
                    {t.v}
                  </span>
                ))}
              </code>
            </div>
          );
        })}
      </div>
    </div>
  );
}
