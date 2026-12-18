import type { BTRun, BTStep } from "@/lib/algorithms/backtracking";

function Chips({ values, tone }: { values: number[]; tone?: "new" }) {
  return (
    <span
      className="inline-flex items-center gap-1 rounded-[4px] border px-1.5 py-1 font-mono text-sm"
      style={{ borderColor: tone ? "var(--v-sorted)" : "var(--border)", background: tone ? "color-mix(in srgb, var(--v-sorted) 15%, transparent)" : undefined }}
    >
      [{values.join(", ")}]
    </span>
  );
}

/** Current path (the choices made so far) and the answers collected. */
export default function PathView({ run, step }: { run: BTRun; step: BTStep }) {
  const found = run.answers.slice(0, step.found);
  return (
    <div className="flex flex-col gap-3">
      <div>
        <p className="label mb-1.5">Current path</p>
        <div className="flex min-h-9 flex-wrap items-center gap-1">
          {step.path.length === 0 ? (
            <span className="font-mono text-sm text-muted">[ ]</span>
          ) : (
            step.path.map((v, i) => (
              <span
                key={i}
                className="grid h-9 min-w-9 place-items-center rounded-[4px] border border-border px-2 font-mono text-base"
                style={{
                  background: i === step.path.length - 1 && step.phase === "choose" ? "var(--fg)" : "var(--surface)",
                  color: i === step.path.length - 1 && step.phase === "choose" ? "var(--bg)" : undefined,
                }}
              >
                {v}
              </span>
            ))
          )}
        </div>
      </div>
      <div>
        <p className="label mb-1.5">Answers found ({found.length})</p>
        <div className="flex max-h-32 flex-wrap gap-1 overflow-y-auto">
          {found.map((a, i) => (
            <Chips key={i} values={a} tone={i === found.length - 1 && step.phase === "found" ? "new" : undefined} />
          ))}
        </div>
      </div>
    </div>
  );
}
