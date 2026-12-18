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
    <figure className="m-0">
      <div className="card overflow-hidden">
        <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
          <span className="label">
            {SORTS[algo].info.name} <span className="opacity-60">· n = {array.length}</span>
          </span>
          <button onClick={player.toggle} className="btn btn-quiet h-7 px-2 font-mono text-xs">
            {player.playing ? "pause" : reduced ? "play demo" : "play"}
          </button>
        </div>
        <div className="h-44 px-4 pt-4 sm:h-60">{step && <Bars step={step} max={100} />}</div>
        <p className="h-9 truncate border-t border-border px-4 pt-2.5 font-mono text-xs text-muted">
          {player.index + 1}/{steps.length} · {step?.note}
        </p>
      </div>
      <figcaption className="mt-2 text-sm text-muted">
        <span className="font-serif text-base italic text-fg">Fig. 1</span> — a new array every round, sorted live in your browser.
      </figcaption>
    </figure>
  );
}
