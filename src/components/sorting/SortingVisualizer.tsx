"use client";
import { useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SORTS, SORT_ORDER, randomArray, seededArray, type SortId } from "@/lib/algorithms/sorting";
import { useStepPlayer } from "@/components/player/useStepPlayer";
import PlayerControls from "@/components/player/PlayerControls";
import CodePanel from "@/components/CodePanel";
import InfoPanel from "@/components/InfoPanel";
import Legend from "@/components/Legend";
import Bars from "./Bars";

export default function SortingVisualizer() {
  const params = useSearchParams();
  const router = useRouter();
  const initial = (params.get("algo") as SortId) ?? "bubble";
  const [algo, setAlgo] = useState<SortId>(SORTS[initial] ? initial : "bubble");
  const [size, setSize] = useState(24);
  const [array, setArray] = useState<number[]>(() => seededArray(24));

  // Re-seed on the client only, so server and client markup match.
  useEffect(() => setArray(randomArray(size)), [size]);

  const sort = SORTS[algo];
  const steps = useMemo(() => sort.run(array), [sort, array]);
  const player = useStepPlayer(steps.length, { initialSpeed: size > 40 ? 32 : 8 });
  const step = steps[Math.min(player.index, steps.length - 1)];
  const max = useMemo(() => Math.max(1, ...array), [array]);

  const { reset } = player;
  useEffect(() => reset(), [steps, reset]);

  function chooseAlgo(id: SortId) {
    setAlgo(id);
    router.replace(`/algorithms/sorting?algo=${id}`, { scroll: false });
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_28rem]">
      <section className="flex min-w-0 flex-col gap-3">
        <div className="flex gap-1 overflow-x-auto rounded-xl bg-surface-2 p-1 text-sm [scrollbar-width:none]">
          {SORT_ORDER.map((id) => (
            <button
              key={id}
              onClick={() => chooseAlgo(id)}
              className={`shrink-0 rounded-lg px-3 py-1.5 ${algo === id ? "bg-surface font-medium text-fg shadow-sm" : "text-muted hover:text-fg"}`}
            >
              {SORTS[id].info.name.replace(" sort", "")}
            </button>
          ))}
        </div>

        <div className="card flex flex-col gap-3 p-3 sm:p-4">
          <div className="h-56 sm:h-72">{step && <Bars step={step} max={max} showValues={array.length <= 24} />}</div>
          <PlayerControls player={player} caption={step?.note} />
          <div className="flex flex-wrap items-center gap-3 border-t border-border pt-3 text-sm">
            <label className="flex items-center gap-2 text-muted">
              Size
              <input type="range" min={5} max={80} value={size} onChange={(e) => setSize(Number(e.target.value))} className="w-28" aria-label="Array size" />
              <span className="w-6 tabular-nums text-fg">{size}</span>
            </label>
            <button onClick={() => setArray(randomArray(size))} className="rounded-lg border border-border px-3 py-1.5 hover:bg-surface-2">
              Shuffle
            </button>
            <div className="w-full sm:ml-auto sm:w-auto">
              <Legend
                items={[
                  ["Comparing", "var(--v-compare)"],
                  ["Swap / write", "var(--v-swap)"],
                  ["Marked", "var(--v-pivot)"],
                  ["Sorted", "var(--v-sorted)"],
                ]}
              />
            </div>
          </div>
        </div>
      </section>
      <aside className="flex min-w-0 flex-col gap-4">
        <CodePanel code={sort.code} line={step?.line ?? 0} />
        <InfoPanel info={sort.info} />
      </aside>
    </div>
  );
}
