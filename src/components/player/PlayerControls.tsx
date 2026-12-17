"use client";
import { useEffect } from "react";
import type { StepPlayer } from "./useStepPlayer";

const SPEEDS = [0.5, 1, 2, 4, 8, 16, 32, 64, 120];

function Btn(props: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  const { label, children, className, ...rest } = props;
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl text-fg hover:bg-surface-2 disabled:opacity-40 ${className ?? ""}`}
      {...rest}
    >
      {children}
    </button>
  );
}

interface Props {
  player: StepPlayer;
  /** Optional caption for the current step (shown under the controls). */
  caption?: React.ReactNode;
  /** Enable space / arrow keyboard shortcuts. */
  keyboard?: boolean;
}

export default function PlayerControls({ player, caption, keyboard = true }: Props) {
  const p = player;
  const speedIdx = SPEEDS.reduce((best, s, i) => (Math.abs(s - p.speed) < Math.abs(SPEEDS[best] - p.speed) ? i : best), 0);

  useEffect(() => {
    if (!keyboard) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.closest("input, textarea, select, [contenteditable=true], .monaco-editor") )) return;
      if (e.key === " ") {
        e.preventDefault();
        p.toggle();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        p.stepForward();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        p.stepBack();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [keyboard, p]);

  const disabled = p.total <= 1;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-1">
        <Btn label="Back to start" onClick={p.reset} disabled={disabled || p.index === 0}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 5h2v14H6zM20 6v12l-10-6z" /></svg>
        </Btn>
        <Btn label="Step back (←)" onClick={p.stepBack} disabled={disabled || p.index === 0}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M18 6v12L9 12zM6 6h2v12H6z" /></svg>
        </Btn>
        <Btn
          label={p.playing ? "Pause (space)" : "Play (space)"}
          onClick={p.toggle}
          disabled={disabled}
          className="h-11 w-11 bg-accent text-accent-fg hover:bg-accent hover:opacity-90"
        >
          {p.playing ? (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z" /></svg>
          ) : (
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
          )}
        </Btn>
        <Btn label="Step forward (→)" onClick={p.stepForward} disabled={disabled || p.atEnd}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><path d="M6 6v12l9-6zM16 6h2v12h-2z" /></svg>
        </Btn>
        <div className="ml-auto flex items-center gap-2 text-xs text-muted">
          <label htmlFor="dr-speed" className="hidden sm:inline">Speed</label>
          <input
            id="dr-speed"
            type="range"
            min={0}
            max={SPEEDS.length - 1}
            step={1}
            value={speedIdx}
            onChange={(e) => p.setSpeed(SPEEDS[Number(e.target.value)])}
            className="w-20 sm:w-28"
            aria-label="Speed"
          />
          <span className="w-10 tabular-nums">{p.speed}×</span>
        </div>
      </div>
      <div className="flex items-center gap-3">
        <input
          type="range"
          min={0}
          max={Math.max(0, p.total - 1)}
          value={p.index}
          onChange={(e) => {
            p.pause();
            p.setIndex(Number(e.target.value));
          }}
          disabled={disabled}
          className="w-full"
          aria-label="Timeline"
        />
        <span className="shrink-0 text-xs tabular-nums text-muted">
          {p.total === 0 ? "0 / 0" : `${p.index + 1} / ${p.total}`}
        </span>
      </div>
      {caption != null && <div className="min-h-[1.5rem] text-sm text-muted">{caption}</div>}
    </div>
  );
}
