import type { BTStep } from "@/lib/algorithms/backtracking";

/** Chess board for N-Queens: placed queens, the square being tried, and who attacks it. */
export default function QueensBoard({ n, step }: { n: number; step: BTStep }) {
  const queens = step.path;
  const trial = step.phase === "try" || step.phase === "prune" ? step.trial : undefined;
  const attackers = new Set((trial?.attackers ?? []).map(([r, c]) => `${r},${c}`));
  return (
    <div
      className="grid aspect-square w-full max-w-[18rem] overflow-hidden rounded-xl border border-border"
      style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}
      role="img"
      aria-label={`Board with ${queens.length} queens placed`}
    >
      {Array.from({ length: n * n }, (_, k) => {
        const r = Math.floor(k / n);
        const c = k % n;
        const dark = (r + c) % 2 === 1;
        const hasQueen = queens[r] === c;
        const isTrial = trial && trial.row === r && trial.col === c;
        const isAttacker = attackers.has(`${r},${c}`);
        let bg = dark ? "var(--surface-2)" : "var(--surface)";
        if (isTrial) bg = trial!.attackers.length ? "color-mix(in srgb, var(--v-swap) 35%, transparent)" : "color-mix(in srgb, var(--v-sorted) 35%, transparent)";
        return (
          <div
            key={k}
            className="relative grid place-items-center"
            style={{ background: bg, boxShadow: isAttacker ? "inset 0 0 0 3px var(--v-swap)" : undefined }}
          >
            {(hasQueen || isTrial) && (
              <svg viewBox="0 0 24 24" className="h-3/5 w-3/5" aria-hidden style={{ opacity: hasQueen ? 1 : 0.45 }}>
                <path
                  fill={hasQueen ? (step.phase === "found" ? "var(--v-sorted)" : "var(--v-active)") : "var(--fg)"}
                  d="M5 19h14l1-2H4zM4 8l3 7h10l3-7-4 3-4-6-4 6z"
                />
                <circle cx="4" cy="7" r="1.6" fill="currentColor" />
                <circle cx="12" cy="4" r="1.6" fill="currentColor" />
                <circle cx="20" cy="7" r="1.6" fill="currentColor" />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}
