import type { SortStep } from "@/lib/algorithms/sorting";

interface Props {
  step: SortStep;
  max: number;
  showValues?: boolean;
  className?: string;
}

/** Bar chart for one sorting step. Colors: compare, swap/write, sorted, marked. */
export default function Bars({ step, max, showValues, className }: Props) {
  const n = step.array.length;
  const sorted = new Set(step.sorted);
  const cmp = new Set(step.compare ?? []);
  const sw = new Set(step.swap ?? []);
  const [rlo, rhi] = step.range ?? [-1, -1];
  const gap = n > 60 ? 1 : n > 30 ? 2 : 3;

  return (
    <div className={`relative flex h-full w-full items-end ${className ?? ""}`} style={{ gap }} role="img" aria-label={`Array: ${step.array.join(", ")}`}>
      {step.array.map((v, i) => {
        let color = "var(--v-idle)";
        if (sorted.has(i)) color = "var(--v-sorted)";
        if (i === step.mark) color = "var(--v-pivot)";
        if (cmp.has(i)) color = "var(--v-compare)";
        if (sw.has(i)) color = "var(--v-swap)";
        const inRange = i >= rlo && i <= rhi;
        return (
          <div key={i} className="relative flex h-full min-w-0 flex-1 items-end" style={{ background: inRange ? "var(--v-range)" : undefined }}>
            <div
              className="w-full rounded-t-[3px] transition-[height,background-color] duration-150 ease-out"
              style={{ height: `${Math.max(2, (v / max) * 100)}%`, background: color }}
            />
            {showValues && (
              <span className="absolute inset-x-0 bottom-1 text-center font-mono text-[10px] font-medium text-white mix-blend-normal" style={{ textShadow: "0 1px 2px rgba(0,0,0,.45)" }}>
                {v}
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
