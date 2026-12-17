"use client";
import { useEffect, useMemo, useState } from "react";
import { SORTS, randomArray, seededArray, type SortId } from "@/lib/algorithms/sorting";
import { useStepPlayer } from "@/components/player/useStepPlayer";
import Bars from "@/components/sorting/Bars";

const CYCLE: SortId[] = ["quick", "insertion", "merge", "heap", "bubble", "selection"];

/** Autoplaying sorting demo for the home page. Paused for reduced motion. */
export default function HomeDemo() {
  const [round, setRound] = useState(0);
  const [array, setArray] = useState(() => seededArray(28, 11));
  const algo = CYCLE[round % CYCLE.length];
  const steps = useMemo(() => SORTS[algo].run(array), [algo, array]);
  const [reduced, setReduced] = useState(false);

  const player = useStepPlayer(steps.length, {
    initialSpeed: 40,
    loop: true,
    onLoop: () => {
      setRound((r) => r + 1);
      setArray(randomArray(28));
    },
  });

  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(mq.matches);
    if (!mq.matches) player.play();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const step = steps[Math.min(player.index, steps.length - 1)];
  return (
    <div className="card relative overflow-hidden p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between text-sm">
        <span className="font-medium">{SORTS[algo].info.name}</span>
        <button onClick={player.toggle} className="rounded-md px-2 py-1 text-xs text-muted hover:bg-surface-2 hover:text-fg">
          {player.playing ? "Pause" : reduced ? "Play demo" : "Play"}
        </button>
      </div>
      <div className="h-44 sm:h-56">{step && <Bars step={step} max={100} />}</div>
      <p className="mt-3 h-5 truncate text-xs text-muted">{step?.note}</p>
    </div>
  );
}
