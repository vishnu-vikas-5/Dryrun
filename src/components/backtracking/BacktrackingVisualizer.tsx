"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { BACKTRACKS, BT_ORDER, type BTId } from "@/lib/algorithms/backtracking";
import { useStepPlayer } from "@/components/player/useStepPlayer";
import PlayerControls from "@/components/player/PlayerControls";
import CodePanel from "@/components/CodePanel";
import InfoPanel from "@/components/InfoPanel";
import Legend from "@/components/Legend";
import DecisionTree, { treeStats } from "./DecisionTree";
import QueensBoard from "./QueensBoard";
import PathView from "./PathView";

const PHASE_LABEL: Record<string, string> = {
  start: "Start",
  try: "Try",
  prune: "Prune",
  choose: "Choose",
  explore: "Explore",
  unchoose: "Un-choose",
  found: "Found",
  done: "Done",
};

export default function BacktrackingVisualizer() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = params.get("algo") as BTId;
  const [algo, setAlgo] = useState<BTId>(BACKTRACKS[initial] ? initial : "nqueens");
  const [opt, setOpt] = useState(0);

  const bt = BACKTRACKS[algo];
  const input = bt.options[Math.min(opt, bt.options.length - 1)].value;
  const run = useMemo(() => bt.run(input), [bt, input]);
  const player = useStepPlayer(run.steps.length, { initialSpeed: 4 });
  const step = run.steps[Math.min(player.index, run.steps.length - 1)];
  const stats = treeStats(run, player.index);

  const { reset } = player;
  useEffect(() => reset(), [run, reset]);

  function chooseAlgo(id: BTId) {
    setAlgo(id);
    setOpt(0);
    router.replace(`/algorithms/backtracking?algo=${id}`, { scroll: false });
  }

  const caption = step && (
    <span>
      <span
        className="mr-2 rounded-md px-1.5 py-0.5 text-xs font-medium"
        style={{
          background:
            step.phase === "prune"
              ? "color-mix(in srgb, var(--v-swap) 18%, transparent)"
              : step.phase === "found"
                ? "color-mix(in srgb, var(--v-sorted) 18%, transparent)"
                : "var(--accent-soft)",
          color: "var(--fg)",
        }}
      >
        {PHASE_LABEL[step.phase]}
      </span>
      {step.note}
    </span>
  );

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_28rem]">
      <section className="flex min-w-0 flex-col gap-3">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1 text-sm [scrollbar-width:none]">
          {BT_ORDER.map((id) => (
            <button
              key={id}
              onClick={() => chooseAlgo(id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 ${algo === id ? "bg-surface font-medium text-fg shadow-sm" : "text-muted hover:text-fg"}`}
            >
              {BACKTRACKS[id].info.name}
            </button>
          ))}
        </div>

        <div className="card flex flex-col gap-3 p-3 sm:p-4">
          {step && (
            <div className="grid gap-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-start">
              <div className="flex flex-col gap-2 sm:w-56">
                {algo === "nqueens" ? <QueensBoard n={input[0]} step={step} /> : <PathView run={run} step={step} />}
                <p className="text-xs text-muted">
                  {algo === "nqueens" ? `Solutions found: ${step.found}. ` : ""}
                  Nodes visited: {stats.seen}, pruned: {stats.pruned}.
                </p>
              </div>
              <div className="min-w-0">
                <DecisionTree run={run} index={player.index} />
              </div>
            </div>
          )}
          <PlayerControls player={player} caption={caption} />
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-sm">
            <label className="flex items-center gap-2 text-muted">
              {algo === "nqueens" ? "Board" : "Input"}
              <select value={opt} onChange={(e) => setOpt(Number(e.target.value))} className="rounded-lg border border-border bg-surface px-2 py-1.5 text-fg">
                {bt.options.map((o, i) => (
                  <option key={o.label} value={i}>
                    {o.label}
                  </option>
                ))}
              </select>
            </label>
            <div className="w-full sm:ml-auto sm:w-auto">
              <Legend
                items={[
                  ["Current", "var(--v-active)"],
                  ["On the path", "var(--v-path)"],
                  ["Answer", "var(--v-sorted)"],
                  ["Pruned", "var(--v-swap)"],
                  ["Finished", "var(--surface-2)"],
                ]}
              />
            </div>
          </div>
        </div>
      </section>
      <aside className="flex min-w-0 flex-col gap-4">
        <CodePanel code={bt.code} line={step?.line ?? 0} />
        <InfoPanel info={bt.info} />
      </aside>
    </div>
  );
}
